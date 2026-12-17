import { motionProfile, motionAt, followingStep, followingAt, type FollowingStep, type MotionProfile } from './kinematics';
import { createCorridor, buildCorridor, solveCorridor, corridorMovement, corridorKinds, type CorridorCondition } from './corridor';
import { createExercise, buildExercise, solveTemporalHeads, validateExercise, entryCount, type NetworkExercise } from './configurable';
import { movementConflict, segmentDistance } from './geometry';
import type { Movement, Point } from './types';
import { crossing, kind, destination } from '../domain/constants';
import type { Kind, Turn, Result } from '../domain/types';
export interface Arrival { id:string; dir:number; lane?:number; turn:Turn; at:number; exit?:number; ringLane?:'inner'; kind?:Kind; changeTo?:number; initial?:number }
// The first four indices retain the v1 order; inner lanes occupy indices 4–7.
export const temporalQueueIndex=(dir:number,lane=0)=>dir+4*lane;
export const temporalQueueCount=(scene:NetworkExercise,arrivals:Arrival[]=[])=>scene.layout==='corridor'?2:scene.layout==='round'?scene.arms.length:arrivals.some(temporalCrossing)?12:scene.laneCount===2?8:4;
export const arrivalLane=(a:Arrival)=>a.lane??0;
export const temporalCrossing=(a:Arrival)=>crossing(a);
export const arrivalQueue=(a:Arrival)=>temporalCrossing(a)?8+a.dir:temporalQueueIndex(a.dir,arrivalLane(a));
export const arrivalMovement=(a:Arrival)=>temporalCrossing(a)?`crossing-${a.dir}`:`move-${a.dir}-${arrivalLane(a)}-${a.turn}`;
export const temporalKinds=(scene:NetworkExercise):Kind[]=>scene.layout==='corridor'?corridorKinds:scene.layout==='round'?['car','moto','truck','ambulance']:['car','moto','truck','ambulance','bike','ped','cycle',...(scene.laneCount===1?['tram','group'] as const:[]),'urgent'];
export const arrivalTurns=(scene:NetworkExercise,a:Arrival):Turn[]=>temporalCrossing(a)||scene.layout==='corridor'?['straight']:(scene.entries.find(e=>e.dir===a.dir&&e.lane===(a.changeTo??arrivalLane(a)))?.turns??[]).filter(t=>!['tram','group'].includes(kind(a))||t==='straight');
/** A transverse phase is exclusive: every vehicle lane is red. */
export const hasWalkProgram=(c:TemporalConfig)=>c.phases?.some(p=>p.walk!==undefined)??false;
export const hasInitialGroup=(c:TemporalConfig)=>c.arrivals.some(a=>kind(a)==='group');
export const specialTemporal=(c:TemporalConfig)=>hasWalkProgram(c)||hasInitialGroup(c);
export const walkGreen=(c:TemporalConfig,s:TemporalState,dir:number)=>hasWalkProgram(c)&&s.clearanceSince===null&&!!c.phases?.[s.phase]?.walk?.includes(dir);
export const crossingOnArm=(c:TemporalConfig,dir:number)=>c.arrivals.some(a=>temporalCrossing(a)&&a.dir===dir)||!!c.phases?.some(p=>p.walk?.includes(dir));
/** Split exclusive transverse permission from the ordinary precedence solver.
 * Its static, unsignalized crossing rules must not be used for a red walker. */
export function solveTemporalPhaseHeads(c:TemporalConfig,s:TemporalState,scene:NetworkExercise):Result {
    if(!hasWalkProgram(c))return solveTemporalHeads(scene);
    const walkers=scene.vehicles.filter(crossing);
    const result=solveTemporalHeads({...scene,vehicles:scene.vehicles.filter(v=>!crossing(v))});
    if(result.error!==undefined)return result;
    for(const v of walkers){
        const d=Number(v.movementId.split('-')[1]);
        if(walkGreen(c,s,d))result.allowed.push(v.id);
        else result.blocked.push({id:v.id,why:'Paso transversal en rojo.'});
    }
    return result;
}
// Only markers, for drawing the permanent infrastructure and constructing the transverse lanes.
export function temporalInfrastructure(c:TemporalConfig,scene:NetworkExercise=c.scene):NetworkExercise {
    if(scene.layout!=='cross')return scene;
    const markers=new Map<string,NetworkExercise['vehicles'][number]>();
    for(const a of c.arrivals)if(temporalCrossing(a)||kind(a)==='tram'){
        const movementId=arrivalMovement(a);markers.set(movementId,{id:a.id,kind:kind(a),movementId});
    }
    if(hasWalkProgram(c))for(const d of scene.arms)if(crossingOnArm(c,d)&&!markers.has(`crossing-${d}`))
        markers.set(`crossing-${d}`,{id:`walk-${d}`,kind:'ped',movementId:`crossing-${d}`});
    return {...scene,vehicles:[...markers.values()]};
}
const mixed=(c:TemporalConfig)=>c.arrivals.some(a=>kind(a)!=='car');
const large=(a:Arrival)=>['truck','tram','ambulance','urgent','group'].includes(kind(a));
export const temporalHeadDistance=(c:TemporalConfig,a:Arrival)=>queuedNarrow(c)?(c.arrivals.some(large)?110:90):temporalCrossing(a)?24:c.scene.layout==='cross'&&crossingOnArm(c,a.dir)?(large(a)?76:56):large(a)?36:24;
export const passageSpeed=(c:TemporalConfig,a:Arrival)=>c.speed*(kind(a)==='ped'?.25:['bike','cycle','group'].includes(kind(a))?.5:1);
const margin=(c:TemporalConfig,a:Arrival,b:Arrival)=>large(a)||large(b)?64:40;
export function temporalMixedConflict(c:TemporalConfig,a:Passage,b:Passage):boolean {
    const x=c.arrivals.find(v=>v.id===a.id)!,y=c.arrivals.find(v=>v.id===b.id)!;
    // Keep an initially crossing group intact, and do not mix road and
    // transverse occupancy across a signal phase (including initial residents).
    return kind(x)==='group'||kind(y)==='group'||hasWalkProgram(c)&&temporalCrossing(x)!==temporalCrossing(y)||roundPathsConflict(a.path,b.path,margin(c,x,y));
}

// Entrance and exit are always on the outer lane. An inner itinerary needs
// an outer sector before and after the two changes; at least three sectors.
export const roundSectorCount=(scene:NetworkExercise,dir:number,exit:number)=>(dir-exit+scene.arms.length)%scene.arms.length||scene.arms.length;
export const canUseInner=(scene:NetworkExercise,a:Arrival)=>scene.layout==='round'&&scene.laneCount===2&&Number.isInteger(a.exit)&&scene.arms.includes(a.dir)&&scene.arms.includes(a.exit!)&&roundSectorCount(scene,a.dir,a.exit!)>=3;
export interface ExitBlock { dir:number; from:number; until:number }
export interface Downstream { holdSeconds:number; blocks:ExitBlock[]; capacity?:number }
export interface SignalPhase { green: {dir:number;lane:number}[]; walk?:number[]; greenSeconds:number; clearanceSeconds:number }
export interface TemporalConfig { legacyInitialReservation?:true; roundMode?:'sector'|'adaptive'; corridorMode?:'queued'; scene:NetworkExercise; arrivals:Arrival[]; speed:number; greenSeconds:number; signalMode:'fixed'|'alternating'|'sequential'|'custom'; phases?:SignalPhase[]; corridorOpenAt?:number; downstream?:Downstream; kinematics?:{acceleration:number;braking:number;following?:'reactive'} }
export type RoundLegKind='entry'|'continue'|'inward'|'outward'|'exit';
export interface RoundLeg { kind:RoundLegKind; sector:number; path:Point[] }
export type RoundLane='outer'|'inner';
export interface RoundStage { index:number; enteredAt:number; kind:RoundLegKind; sector:number; lane?:RoundLane; missedExits?:number; trail?:Point[] }
export interface RoundDecision { id:string; sector:number; time:number; action:'defer-inward'|'defer-outward'|'extra-lap'; reason:'occupied'|'downstream'|'interior' }
export const localRound=(c:TemporalConfig)=>c.roundMode==='sector'||c.roundMode==='adaptive';
export interface RoundShift { id:string; sector:number; direction:'inward'|'outward'; start:number; end:number }
export interface Passage { round?:RoundStage; rest?:boolean; reverse?:boolean; id:string; movementId:string; start:number; end:number; path:Point[]; motion?:MotionProfile }
export interface Approach { from:number; to:number; start:number; motion?:MotionProfile; following?:FollowingStep }
export interface LaneShift { id:string; dir:number; from:number; to:number; distance:number; start:number; end:number }
export interface Reversal { id:string; start:number; end:number }
export interface NarrowEncounter { winner?:string; loser?:string; phase:'uncertain'|'reversing'|'clearing'|'returning'|'done' }
export interface FlowStats { peakQueue:number; peakTotal:number; queuedVehicleSeconds:number; peakExit:number }
export interface TemporalState { traffic?:FlowStats; reversal?:Reversal; encounter?:NarrowEncounter; roundShifts?:RoundShift[]; roundDecisions?:RoundDecision[]; laneShifts?:LaneShift[]; time:number; queues:string[][]; active:Passage[]; completed:Passage[]; phase:number; phaseSince:number; clearanceSince:number|null; note:string; waiting:Record<string,string>; lastProgress:number; stalled:boolean; approaches?:Record<string,Approach> }
const length=(p:Point[])=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
const queueFor=(c:TemporalConfig,a:Arrival)=>c.scene.layout==='corridor'?a.dir/2:c.scene.layout==='round'?a.dir:arrivalQueue(a);
// Lane changes are explicit requests, completed only after a two-tick lateral reservation.
export const shiftPending=(a:Arrival,s:TemporalState)=>a.changeTo!==undefined&&!s.laneShifts?.some(x=>x.id===a.id&&x.end<=s.time);
export function effectiveArrival(a:Arrival,s:TemporalState):Arrival {
    if(a.changeTo===undefined||shiftPending(a,s))return a;
    const {changeTo,...rest}=a;return {...rest,lane:changeTo};
}
export const currentLaneShift=(s:TemporalState,id:string)=>s.laneShifts?.find(x=>x.id===id&&x.start<=s.time&&s.time<x.end);
export const reservedShift=(s:TemporalState,dir:number)=>s.laneShifts?.find(x=>x.dir===dir&&x.start<=s.time&&s.time<x.end);
export const gapFor=(c:TemporalConfig)=>mixed(c)?76:44;
const profileFor=(c:TemporalConfig,a:Arrival,d:number)=>motionProfile(d,passageSpeed(c,a),c.kinematics!.acceleration,c.kinematics!.braking);
export function passageProgress(p:Passage,time:number):number {
    if(p.rest)return 0;
    return p.motion?motionAt(p.motion,time-p.start).distance/p.motion.distance:Math.max(0,Math.min(1,(time-p.start)/(p.end-p.start)));
}
export function passageSpeedAt(p:Passage,time:number):number {
    if(p.rest)return 0;
    return p.motion?motionAt(p.motion,time-p.start).speed:time>=p.start&&time<p.end?length(p.path)/(p.end-p.start):0;
}
export function makePassage(c:TemporalConfig,a:Arrival,movementId:string,start:number,path:Point[],legacySpeed:number):Passage {
    const distance=length(path);
    const motion=c.kinematics?profileFor(c,a,distance):undefined;
    return {id:a.id,movementId,start,end:start+(motion?.duration??Math.max(1,Math.ceil(distance/legacySpeed))),path,...(motion?{motion}:{})};
}
export function approachPosition(a:Approach,time:number):{distance:number;speed:number} {
    const p=a.following?followingAt(a.following,time-a.start):a.motion?motionAt(a.motion,time-a.start):{distance:0,speed:0};
    return {distance:a.from-p.distance,speed:p.speed};
}
export const reactiveFollowing=(c:TemporalConfig)=>c.kinematics?.following==='reactive';
export function approachMoving(p:Approach,time:number):boolean {
    if(p.following)return approachPosition(p,time).speed>1e-7||followingAt(p.following,1).distance>1e-7;
    return !!p.motion&&p.start+p.motion.duration>time;
}
export function ready(c:TemporalConfig,s:TemporalState,a:Arrival):boolean {
    if(shiftPending(a,s))return false;
    if(!c.kinematics)return true;
    const p=s.approaches?.[a.id];if(!p)return false;
    if(p.following){const pos=approachPosition(p,s.time);return pos.speed<1e-7&&Math.abs(pos.distance-temporalHeadDistance(c,a))<1e-6;}
    return (!p.motion||s.time>=p.start+p.motion.duration)&&Math.abs(p.to-temporalHeadDistance(c,a))<1e-7;
}
/** Each incoming queue advances towards fixed, rest-to-rest targets, based on
 * the leader's current position, not its predicted future position. No target
 * moves backwards; a reserved predecessor holds the first slot until clear. */
function advanceApproaches(c:TemporalConfig,s:TemporalState):void {
    if(!c.kinematics)return;
    if(reactiveFollowing(c)){advanceReactiveApproaches(c,s);return;}
    const map=s.approaches??(s.approaches={}), gap=gapFor(c);
    for(const [k,q] of s.queues.entries()){
        let leader=-Infinity;
        for(const p of s.active){const a=effectiveArrival(c.arrivals.find(x=>x.id===p.id)!,s);if(queueFor(c,a)===k&&(!p.round||p.round.kind==='entry'))leader=Math.max(leader,temporalHeadDistance(c,a));}
        const shift=c.scene.layout==='cross'&&k<8?reservedShift(s,k%4):undefined;
        for(const id of q){
            const a=c.arrivals.find(x=>x.id===id)!, head=temporalHeadDistance(c,a);
            // A newly arriving car must queue behind the shadow reservation in the target lane.
            if(shift&&k===temporalQueueIndex(shift.dir,shift.to)&&!map[id])leader=Math.max(leader,shift.distance);
            const target=Math.max(head+(shiftPending(a,s)?48:0),leader+gap);
            let p=map[id];
            if(!p){const from=Math.max(head+88,target);p=map[id]={from,to:from,start:s.time};}
            const pos=approachPosition(p,s.time);
            if(shift){leader=pos.distance;continue;}
            if(p.motion&&s.time<p.start+p.motion.duration){s.lastProgress=s.time;}
            else if(pos.distance>target+1e-7){p=map[id]={from:pos.distance,to:target,start:s.time,motion:profileFor(c,a,pos.distance-target)};s.lastProgress=s.time;}
            else if(p.motion&&s.time===p.start+p.motion.duration)s.lastProgress=s.time;
            leader=pos.distance;
        }
    }
}
/** Snapshot-based longitudinal control. Each leader's current position is
 * a stationary obstacle for this tick; a lateral reservation adds a shadow
 * obstacle in the target lane. Replanning at the same clock is continuous. */
function advanceReactiveApproaches(c:TemporalConfig,s:TemporalState):void {
    const map=s.approaches??(s.approaches={}),gap=gapFor(c),kine=c.kinematics!;
    const byId=new Map(c.arrivals.map(a=>[a.id,a]));
    for(const [k,q] of s.queues.entries()){
        let leader=-Infinity;
        for(const p of s.active){
            const a=effectiveArrival(byId.get(p.id)!,s);
            if(queueFor(c,a)===k&&(!p.round||p.round.kind==='entry'))leader=Math.max(leader,temporalHeadDistance(c,a));
        }
        const shift=c.scene.layout==='cross'&&k<8?reservedShift(s,k%4):undefined;
        const shadow=shift&&k===temporalQueueIndex(shift.dir,shift.to)?shift.distance:undefined;
        for(const id of q){
            const a=byId.get(id)!,head=temporalHeadDistance(c,a),fixedHead=head+(shiftPending(a,s)?48:0);
            let p=map[id];
            if(!p){
                const from=Math.max(head+3*gap,fixedHead,leader+gap,shadow===undefined?-Infinity:shadow+gap);
                p=map[id]={from,to:from,start:s.time};
            }
            const pos=approachPosition(p,s.time);
            const target=Math.max(fixedHead,leader+gap,shadow!==undefined&&pos.distance>shadow?shadow+gap:-Infinity);
            const step=followingStep(pos.distance-target,pos.speed,passageSpeed(c,a),kine.acceleration,kine.braking);
            const end=followingAt(step,1);
            // The transferring head is already stationary at its requested
            // position; no longitudinal motion during the lateral reservation.
            map[id]={from:pos.distance,to:pos.distance-end.distance,start:s.time,following:step};
            if(end.distance>1e-7||pos.speed>1e-7)s.lastProgress=s.time;
            leader=pos.distance;
        }
    }
}
/** A destination ahead of the merge point must have the spatial margin;
 * a destination vehicle behind it must also retain its stopping envelope. */
export function reactiveMergeBlockers(c:TemporalConfig,s:TemporalState,a:Arrival):string[]{
    const p=s.approaches?.[a.id];if(!p)return [];
    const pos=approachPosition(p,s.time).distance,gap=gapFor(c),braking=c.kinematics!.braking;
    return (s.queues[temporalQueueIndex(a.dir,a.changeTo!)]??[]).filter(id=>{
        const other=approachPosition(s.approaches![id],s.time);
        return other.distance<=pos?pos-other.distance<gap-1e-7:other.distance-pos<gap+other.speed*other.speed/(2*braking)-1e-7;
    });
}
function finishLaneShifts(s:TemporalState):void {
    for(const x of s.laneShifts??[])if(x.end===s.time){
        const source=s.queues[temporalQueueIndex(x.dir,x.from)],target=s.queues[temporalQueueIndex(x.dir,x.to)];
        source.splice(source.indexOf(x.id),1);
        const after=target.findIndex(id=>approachPosition(s.approaches![id],s.time).distance>x.distance);
        target.splice(after<0?target.length:after,0,x.id);
        s.lastProgress=s.time;
    }
}
function startLaneShifts(c:TemporalConfig,s:TemporalState):void {
    if(!c.arrivals.some(a=>a.changeTo!==undefined))return;
    const gap=gapFor(c), map=s.approaches!;
    const lanes=buildExercise(c.scene).network.lanes;
    for(const dir of c.scene.arms){
        const active=reservedShift(s,dir);
        if(active){s.lastProgress=s.time;s.waiting[active.id]='Cambio de carril en curso: ambos carriles reservados.';continue;}
        if(s.active.some(p=>c.arrivals.find(a=>a.id===p.id)!.dir===dir))continue;
        for(const lane of [0,1]){
            const q=s.queues[temporalQueueIndex(dir,lane)],id=q?.[0];if(!id)continue;
            const a=c.arrivals.find(a=>a.id===id)!;if(!shiftPending(a,s))continue;
            s.waiting[id]='Espera un hueco seguro en el carril de destino.';
            const dest=s.queues[temporalQueueIndex(dir,a.changeTo!)],pos=approachPosition(map[id],s.time).distance;
            // Conservative: only a stopped head, behind the entire destination queue;
            // no vehicle in either queue may still have a longitudinal motion planned.
            if(reactiveFollowing(c)){
                if(approachMoving(map[id],s.time)||reactiveMergeBlockers(c,s,a).length)continue;
                if(Math.abs(pos-temporalHeadDistance(c,a)-48)>1e-6)continue;
            }else{
                if([...q,...dest].some(v=>map[v].motion&&s.time<map[v].start+map[v].motion!.duration))continue;
                if(pos<temporalHeadDistance(c,a)+48-1e-7||dest.some(v=>pos-approachPosition(map[v],s.time).distance<gap-1e-7))continue;
            }
            if([lane,a.changeTo!].some(l=>length(lanes.find(p=>p.id===`in-${dir}-${l}`)!.points)<pos+20))continue;
            (s.laneShifts??(s.laneShifts=[])).push({id,dir,from:lane,to:a.changeTo!,distance:pos,start:s.time,end:s.time+2});
            if(reactiveFollowing(c))advanceReactiveApproaches(c,s);
            s.waiting[id]='Cambio de carril en curso: ambos carriles reservados.';s.lastProgress=s.time;break;
        }
    }
}
function admit(s:TemporalState,id:string):void {if(s.approaches)delete s.approaches[id];}
const dirPoint=(a:Point,b:Point,d:number):Point=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l];};
/** The static narrow encounter uses a shortened lane for its initially
 * present vehicle. The temporal network needs both complete approaches. */
export const canQueueNarrow=(scene:NetworkExercise)=>scene.layout==='corridor'&&['first0','first1','unknown','slope0','slope1'].includes(scene.corridor!.condition);
export const queuedNarrow=(c:TemporalConfig)=>c.corridorMode==='queued'&&canQueueNarrow(c.scene);
export const releaseRailExit=(c:TemporalConfig)=>c.scene.layout==='corridor'&&['railJam0','railJam1'].includes(c.scene.corridor!.condition)&&c.corridorOpenAt!==undefined;
export const extendedCorridor=(c:TemporalConfig)=>queuedNarrow(c)||releaseRailExit(c);
export const narrowEncounter=(c:TemporalConfig)=>c.scene.layout==='corridor'&&['first0','first1','unknown'].includes(c.scene.corridor!.condition);
export function temporalNetwork(c:TemporalConfig,scene:NetworkExercise=c.scene) {
    return narrowEncounter(c)||queuedNarrow(c)?buildCorridor(scene,true).network:buildExercise(temporalInfrastructure(c,scene)).network;
}
const isInitial=(a:Arrival)=>a.initial!==undefined;
const enteringAt=(c:TemporalConfig,time:number)=>c.arrivals.filter(a=>a.at===time&&!isInitial(a));
export function initialPositions(c:TemporalConfig,a:Arrival):{value:number;label:string}[] {
    if(kind(a)==='group')return c.scene.layout==='cross'&&c.scene.laneCount===1&&a.turn==='straight'?[{value:0,label:'Grupo ya dentro del cruce'}]:[];
    if(!['car','moto','truck','ambulance'].includes(kind(a))||a.changeTo!==undefined)return [];
    if(c.scene.layout==='corridor')return narrowEncounter(c)||queuedNarrow(c)?[{value:0,label:'Dentro del estrechamiento'}]:[];
    if(c.scene.layout==='cross')return [{value:0,label:'Dentro del cruce'}];
    if(!Number.isInteger(a.exit)||!c.scene.arms.includes(a.exit!)||!c.scene.arms.includes(a.dir))return [];
    return Array.from({length:roundSectorCount(c.scene,a.dir,a.exit!)},(_,i)=>({value:i,label:`Sector ${i+1} del recorrido (acceso ${(a.dir-i+c.scene.arms.length)%c.scene.arms.length+1})`}));
}
function splitSuffix(path:Point[],distance:number):Point[] {
    for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(distance<l-1e-8)return [dirPoint(a,b,distance),...path.slice(i)];
        if(Math.abs(distance-l)<=1e-8)return path.slice(i);
        distance-=l;
    }
    throw Error('Posición inicial fuera del recorrido.');
}
export function crossPath(c:TemporalConfig,a:Arrival,net=temporalNetwork(c)):Point[] {
    const m=net.movements.find(m=>m.id===arrivalMovement(a))!,lane=net.lanes.find(l=>l.id===m.fromLane)!,exit=net.lanes.find(l=>l.id===m.toLane)!;
    const departure=temporalCrossing(a)?24:kind(a)==='group'?100:crossingOnArm(c,Number(m.toLane.split('-')[1]))?(large(a)?76:56):large(a)?56:44;
    const part=isInitial(a)?splitSuffix(m.points,length(m.points)/2):[dirPoint(lane.points[1],lane.points[0],temporalHeadDistance(c,a)),...m.points];
    return [...part,dirPoint(exit.points[0],exit.points[1],departure)];
}
function roundTravelPath(c:TemporalConfig,a:Arrival):Point[] {
    if(!isInitial(a))return roundTemporalPath(c,a);
    return roundTemporalLegs(c,a).slice(a.initial!+1).flatMap((l,i)=>i?l.path.slice(1):l.path);
}
/** The two directions have their own outside lanes and a shared central
 * segment from -70 to +70. Retreat to the original approach, well clear
 * of the other participant's visible departure. */
function narrowPaths(c:TemporalConfig,a:Arrival) {
    const net=temporalNetwork(c),m=net.movements.find(m=>m.id===corridorMovement(a.dir/2))!,lane=net.lanes.find(l=>l.id===m.fromLane)!,out=net.lanes.find(l=>l.id===m.toLane)!;
    const refuge=dirPoint(lane.points[1],lane.points[0],105);
    const inside=dirPoint(m.points[16],m.points[17],c.scene.corridor!.condition==='unknown'?32:70);
    const end=dirPoint(out.points[0],out.points[1],large(a)?56:44);
    const retreat=[inside,...m.points.slice(0,17).reverse(),refuge];
    const onward=[inside,...m.points.slice(17),end];
    return {retreat,onward,returnPath:[refuge,...m.points,end]};
}
export function initialTemporalPath(c:TemporalConfig,a:Arrival):Point[] {
    return c.scene.layout==='cross'?crossPath(c,a):c.scene.layout==='round'?roundTravelPath(c,a):narrowPaths(c,a).onward;
}
function validateInitial(c:TemporalConfig):string|null {
    const initial=c.arrivals.filter(isInitial);
    if(queuedNarrow(c)){
        const condition=c.scene.corridor!.condition;
        if(initial.some(a=>a.at!==0||a.initial!==0||!initialPositions(c,a).length))return 'Ocupación inicial del estrechamiento: posición válida y llegada en t = 0.';
        if(condition==='unknown')return initial.length===0||initial.length===2&&new Set(initial.map(a=>a.dir)).size===2?null:'Encuentro sin orden conocido: ninguno dentro o dos vehículos opuestos dentro.';
        if(condition.startsWith('first'))return initial.length===1&&initial[0].dir===Number(condition.at(-1))*2?null:'Debe estar inicialmente dentro un único vehículo del sentido que entró primero.';
        return initial.length<=1?null:'Pendiente: como máximo un vehículo inicialmente dentro.';
    }
    if(!initial.length)return narrowEncounter(c)?'El estrechamiento requiere los participantes inicialmente dentro que indica su situación.':null;
    if(!c.kinematics||initial.some(a=>a.at!==0||!initialPositions(c,a).some(p=>p.value===a.initial)))return 'Ocupación inicial: posición compatible, llegada en t = 0 y aceleración y frenado.';
    if(narrowEncounter(c)){
        const condition=c.scene.corridor!.condition;
        if(c.arrivals.length>2||new Set(c.arrivals.map(a=>a.dir)).size!==c.arrivals.length)return 'Encuentro en estrechamiento: hasta dos vehículos, uno por sentido.';
        if(condition==='unknown')return c.arrivals.length===2&&initial.length===2?null:'Marcha atrás: dos vehículos opuestos inicialmente dentro.';
        return initial.length===1&&initial[0].dir===Number(condition.at(-1))*2?null:'Debe estar inicialmente dentro el vehículo del sentido que entró primero.';
    }
    if(c.scene.layout==='round'&&localRound(c)&&initial.length>=c.scene.arms.length)return 'Ocupación inicial: deja al menos un sector nominal libre.';
    // Full-route modes reserve every remaining path from t=0. Sector mode
    // starts from stationary endpoints only; contenders negotiate their next leg.
    const paths=initial.map(a=>initialTemporalPath(c,a));
    const reserved=paths.map(p=>localRound(c)?[p[0],p[0]]:p);
    for(let i=0;i<initial.length;i++)for(let j=i+1;j<initial.length;j++)
        if(roundPathsConflict(reserved[i],reserved[j],margin(c,initial[i],initial[j])))return 'Ocupación inicial incompatible: posiciones o recorridos pendientes en conflicto.';
    if(c.downstream&&!localRound(c)){
        const exits=initial.map(a=>temporalExit(c,a));
        if(exits.some(dir=>exits.filter(d=>d===dir).length>downstreamCapacity(c)))return 'Ocupación inicial: se supera la capacidad de una salida.';
        for(const [i,a] of initial.entries()){
            const end=profileFor(c,a,length(paths[i])).duration+c.downstream.holdSeconds;
            if(c.downstream.blocks.some(b=>b.dir===exits[i]&&b.from<end&&b.until>0))return 'Ocupación inicial: la salida está retenida durante el recorrido pendiente.';
        }
    }
    return null;
}
function seedInitial(c:TemporalConfig,s:TemporalState):void {
    if(s.time!==0)return;
    for(const a of c.arrivals.filter(isInitial)){
        if(c.scene.layout==='round'&&localRound(c)){
            const legs=roundTemporalLegs(c,a),leg=legs[a.initial!],next=roundTravelPath(c,a);
            const lane:RoundLane=legs.slice(0,a.initial!+1).reduce<RoundLane>((lane,l)=>l.kind==='inward'?'inner':l.kind==='outward'?'outer':lane,'outer');
            s.active.push({id:a.id,movementId:`round-route-${a.dir}-${a.exit}`,start:0,end:0,path:next,rest:true,round:{index:a.initial!,enteredAt:0,kind:leg.kind,sector:leg.sector,...(c.roundMode==='adaptive'?{lane,missedExits:0,trail:[next[0]]}:{})}});
        }else{
            const m=c.scene.layout==='cross'?arrivalMovement(a):c.scene.layout==='round'?`round-route-${a.dir}-${a.exit}`:corridorMovement(a.dir/2);
            s.active.push(makePassage(c,a,m,0,initialTemporalPath(c,a),c.speed));
        }
        s.lastProgress=0;
    }
}
/** Abstract downstream slots are shared by all lanes of an exit arm. */
export const downstreamCapacity=(c:TemporalConfig)=>c.downstream?.capacity??1;
export function temporalExit(c:TemporalConfig,a:Arrival):number|undefined {
    if(c.scene.layout==='corridor'||temporalCrossing(a))return undefined;
    return c.scene.layout==='round'?a.exit:destination(a.dir,a.turn);
}
export function downstreamOccupancy(c:TemporalConfig,s:TemporalState,dir:number):{blocked:boolean;reserved:string[];held:Passage[]} {
    const d=c.downstream;
    if(!d)return {blocked:false,reserved:[],held:[]};
    const exits=(p:Passage)=>temporalExit(c,c.arrivals.find(a=>a.id===p.id)!)===dir;
    return {blocked:d.blocks.some(b=>b.dir===dir&&b.from<=s.time&&s.time<b.until),reserved:s.active.filter(p=>exits(p)&&(!p.round||p.round.kind==='exit')).map(p=>p.id),held:s.completed.filter(p=>exits(p)&&p.end+d.holdSeconds>s.time)};
}
export function downstreamWait(c:TemporalConfig,s:TemporalState,a:Arrival,p:Passage):string|undefined {
    const dir=temporalExit(c,a),d=c.downstream;if(!d||dir===undefined)return;
    const o=downstreamOccupancy(c,s,dir);
    // Do not admit a route that would overlap an already scheduled blockage,
    // including the downstream holding interval. Existing reservations never revoke.
    if(d.blocks.some(b=>b.dir===dir&&b.from<p.end+d.holdSeconds&&b.until>s.time))return 'Salida retenida o con retención prevista: no hay espacio para salir.';
    if(o.reserved.length+o.held.length>=downstreamCapacity(c))return downstreamCapacity(c)===1?'Salida ocupada o reservada por otro vehículo.':'Salida saturada: todos los huecos están ocupados o reservados.';
}
/** Does the entry (after a requested lane change) ever get a permissive
 * phase? This is not a prediction of priority or admission time. */
export function hasFutureGreen(c:TemporalConfig,a:Arrival):boolean {
    if(c.scene.layout!=='cross')return true;
    if(temporalCrossing(a))return !hasWalkProgram(c)||!!c.phases?.some(p=>p.walk?.includes(a.dir));
    const lane=a.changeTo??arrivalLane(a);
    if(c.signalMode==='fixed')return c.scene.entries.find(e=>e.dir===a.dir&&e.lane===lane)?.light!=='red';
    if(c.signalMode==='custom')return c.phases!.some(p=>p.green.some(g=>g.dir===a.dir&&g.lane===lane));
    return true;
}
function relevantCrossExits(c:TemporalConfig,s:TemporalState):Set<number|undefined>{
    return new Set(s.queues.filter(q=>q.length).map(q=>effectiveArrival(c.arrivals.find(a=>a.id===q[0])!,s)).filter(a=>hasFutureGreen(c,a)).map(a=>temporalExit(c,a)));
}
function futureReleaseFor(c:TemporalConfig,s:TemporalState,dirs:Set<number|undefined>):boolean{
    if(!c.downstream)return false;
    return c.downstream.blocks.some(b=>dirs.has(b.dir)&&b.until>s.time)||[...dirs].some(d=>{
        if(d===undefined)return false;const o=downstreamOccupancy(c,s,d);
        return o.reserved.length+o.held.length>=downstreamCapacity(c)&&o.held.length>0;
    });
}
function futureDownstreamRelease(c:TemporalConfig,s:TemporalState):boolean {
    if(!c.downstream)return false;
    if(c.downstream.capacity!==undefined)return futureReleaseFor(c,s,relevantCrossExits(c,s));
    const dirs=new Set(s.queues.filter(q=>q.length).map(q=>temporalExit(c,c.arrivals.find(a=>a.id===q[0])!)));
    return c.downstream.blocks.some(b=>dirs.has(b.dir)&&b.until>s.time)||[...dirs].some(d=>d!==undefined&&downstreamOccupancy(c,s,d).held.length>0);
}
export function temporalDownstreamDefault():TemporalConfig {
    const c=temporalDefault();c.scene.entries.forEach(e=>e.light=e.dir%2?'red':'green');
    return {...c,downstream:{holdSeconds:8,blocks:[{dir:2,from:0,until:20}]},arrivals:[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0},{id:'C',dir:0,turn:'straight',at:2},{id:'D',dir:0,turn:'straight',at:4}]};
}
/** A burst accumulates behind a temporarily closed exit and drains
 * through two abstract downstream slots. */
export function temporalCongestionDefault():TemporalConfig {
    const c=temporalDefault();c.scene.entries.forEach(e=>e.light=e.dir%2?'red':'green');
    return {...c,kinematics:{acceleration:20,braking:30},downstream:{capacity:2,holdSeconds:12,blocks:[{dir:2,from:0,until:20}]},
        arrivals:Array.from({length:10},(_,i)=>({id:'ABCDEFGHIJ'[i],dir:0,turn:'straight',at:i*2}))};
}
export function temporalFollowingDefault():TemporalConfig {
    const c=temporalCongestionDefault();
    c.kinematics!.following='reactive';
    return c;
}
export function temporalMergeDefault():TemporalConfig {
    const scene=createExercise('cross',[0,1,2,3],2);
    return {...temporalDefault(),scene,signalMode:'custom',
        phases:[{green:scene.entries.filter(e=>e.dir%2===1).map(e=>({dir:e.dir,lane:e.lane})),greenSeconds:12,clearanceSeconds:2},
            {green:scene.entries.filter(e=>e.dir%2===0).map(e=>({dir:e.dir,lane:e.lane})),greenSeconds:30,clearanceSeconds:2}],
        kinematics:{acceleration:20,braking:30,following:'reactive'},
        arrivals:[{id:'A',dir:0,lane:0,turn:'left',changeTo:1,at:0},{id:'B',dir:0,lane:1,turn:'straight',at:0},{id:'C',dir:0,lane:1,turn:'straight',at:4}]};
}
export function temporalLaneDeadlockDefault():TemporalConfig {
    return {...temporalDefault(),scene:createExercise('cross',[0,1,2,3],2),kinematics:{acceleration:20,braking:30},
        arrivals:[{id:'A',dir:0,lane:0,changeTo:1,turn:'left',at:0},{id:'B',dir:0,lane:1,changeTo:0,turn:'right',at:0},{id:'C',dir:2,lane:0,turn:'straight',at:3}]};
}
export function defaultSignalPhases(scene:NetworkExercise):SignalPhase[] {
    return [0,1].map(axis=>({green:scene.entries.filter(e=>e.dir%2===axis).map(e=>({dir:e.dir,lane:e.lane})),greenSeconds:8,clearanceSeconds:2})).filter(p=>p.green.length);
}
export function temporalCustomDefault():TemporalConfig {
    const c=temporalDefault();c.signalMode='custom';c.phases=defaultSignalPhases(c.scene);
    c.phases[0].greenSeconds=6;c.phases[1].greenSeconds=10;c.phases[1].clearanceSeconds=3;return c;
}
export function temporalDefault():TemporalConfig {
    return {scene:createExercise('cross'),arrivals:[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0},{id:'C',dir:0,turn:'right',at:2},{id:'D',dir:1,turn:'straight',at:3}],speed:40,greenSeconds:8,signalMode:'fixed'};
}
export function temporalKinematicsDefault():TemporalConfig {
    const scene=createExercise('cross',[0,1,2,3],2,[2,1,2,1]);
    return {...temporalDefault(),scene,signalMode:'sequential',kinematics:{acceleration:20,braking:30},arrivals:Array.from({length:16},(_,i)=>{
        const dir=i%4,lane=dir%2?0:Math.floor(i/4)%2;
        return {id:'ABCDEFGHIJKLMNOP'[i],dir,lane,turn:lane?'straight':i%3?'straight':'right',at:Math.floor(i/4)*3,...(i%5===0?{kind:'truck' as const}:i%5===1?{kind:'moto' as const}:{})};
    })};
}
export function temporalUsersDefault():TemporalConfig {
    return {...temporalDefault(),arrivals:[
        {id:'A',dir:0,turn:'straight',at:0,kind:'truck'}, {id:'B',dir:0,turn:'straight',at:0,kind:'ped'},
        {id:'C',dir:0,turn:'right',at:3,kind:'moto'}, {id:'D',dir:2,turn:'straight',at:20,kind:'tram'},
        {id:'E',dir:1,turn:'straight',at:40,kind:'urgent'}, {id:'F',dir:3,turn:'straight',at:55,kind:'cycle'},
        {id:'G',dir:3,turn:'straight',at:55,kind:'car'}, {id:'H',dir:1,turn:'straight',at:80,kind:'bike'},
        {id:'I',dir:2,turn:'straight',at:100,kind:'ambulance'}]};
}
export function temporalWalkDefault():TemporalConfig {
    const scene=createExercise('cross',[0,1,2,3],2,[2,1,2,1]);
    return {...temporalDefault(),scene,signalMode:'custom',phases:[
        {green:scene.entries.filter(e=>e.dir%2===0).map(e=>({dir:e.dir,lane:e.lane})),greenSeconds:6,clearanceSeconds:2},
        {green:[],walk:[0,1],greenSeconds:6,clearanceSeconds:3},
        {green:scene.entries.filter(e=>e.dir%2===1).map(e=>({dir:e.dir,lane:e.lane})),greenSeconds:8,clearanceSeconds:2}
    ],arrivals:[
        {id:'A',dir:0,lane:0,turn:'straight',at:0},
        {id:'B',dir:0,turn:'straight',at:0,kind:'ped'},
        {id:'C',dir:1,turn:'straight',at:0,kind:'cycle'},
        {id:'D',dir:1,turn:'straight',at:1},
        {id:'E',dir:0,turn:'straight',at:4,kind:'ped'}
    ]};
}
export function temporalGroupDefault():TemporalConfig {
    return {...temporalDefault(),kinematics:{acceleration:20,braking:30},arrivals:[
        {id:'A',dir:0,turn:'straight',at:0,kind:'group',initial:0},
        {id:'B',dir:1,turn:'straight',at:0},
        {id:'C',dir:2,turn:'right',at:2,kind:'moto'}
    ]};
}
export function temporalRoundDefault():TemporalConfig {
    const scene=createExercise('round',[0,1,2,3,4],1);
    return {...temporalDefault(),scene,arrivals:[
        {id:'A',dir:0,turn:'right',exit:3,at:0},{id:'B',dir:2,turn:'right',exit:1,at:0},
        {id:'C',dir:0,turn:'right',exit:4,at:2},{id:'D',dir:3,turn:'right',exit:0,at:3},
        {id:'E',dir:1,turn:'right',exit:0,at:5},{id:'F',dir:4,turn:'right',exit:2,at:6}]};
}
export function temporalRoundSectorDefault():TemporalConfig {
    const scene=createExercise('round',[0,1,2,3,4,5],2);
    return {...temporalRoundDefault(),scene,roundMode:'sector',kinematics:{acceleration:20,braking:30},arrivals:[
        {id:'A',dir:0,exit:3,turn:'right',at:0,ringLane:'inner'},
        {id:'B',dir:4,exit:1,turn:'right',at:0},
        {id:'C',dir:2,exit:5,turn:'right',at:2,ringLane:'inner'},
        {id:'D',dir:0,exit:5,turn:'right',at:5}
    ]};
}
export function temporalAdaptiveRoundDefault():TemporalConfig {
    return {...temporalRoundSectorDefault(),roundMode:'adaptive',downstream:{holdSeconds:4,capacity:1,blocks:[{dir:3,from:0,until:20}]}};
}
export function temporalRoundDetourDefault():TemporalConfig {
    const scene=createExercise('round',[0,1,2,3,4],2);
    return {...temporalRoundDefault(),scene,roundMode:'adaptive',kinematics:{acceleration:20,braking:30},
        downstream:{holdSeconds:4,capacity:1,blocks:[{dir:4,from:0,until:20}]},
        arrivals:[{id:'A',dir:0,exit:4,turn:'right',at:0,initial:0}]};
}
export const temporalCorridorConditions:CorridorCondition[]=['merge','work0','work1','workStop','slope0','slope1','railOpen','railClosed','railMoving','railJam0','railJam1','changeLeft','changeRight'];
export function temporalInitialCrossDefault():TemporalConfig {
    const c=temporalDefault();c.kinematics={acceleration:20,braking:30};
    c.scene.entries.forEach(e=>e.light=e.dir%2?'green':'red');
    c.arrivals=[{id:'A',dir:0,turn:'straight',at:0,initial:0},{id:'B',dir:1,turn:'straight',at:0},{id:'C',dir:3,turn:'straight',at:2}];return c;
}
export function temporalInitialRoundDefault():TemporalConfig {
    const c=temporalRoundSectorDefault();
    c.arrivals=[{id:'A',dir:0,exit:3,turn:'right',at:0,ringLane:'inner',initial:1},{id:'B',dir:4,exit:2,turn:'right',at:0},{id:'C',dir:2,exit:5,turn:'right',at:2,ringLane:'inner'}];return c;
}
/** A resident clears an initially red approach, while a different
 * approach negotiates a lane change and a scheduled exit blockage. */
export function temporalIntegratedCrossDefault():TemporalConfig {
    const scene=createExercise('cross',[0,1,2,3],2);
    return {...temporalDefault(),scene,speed:30,kinematics:{acceleration:20,braking:30},signalMode:'custom',
        phases:[{green:[{dir:1,lane:0}],greenSeconds:12,clearanceSeconds:2},{green:[{dir:0,lane:0},{dir:0,lane:1}],greenSeconds:10,clearanceSeconds:3}],
        downstream:{holdSeconds:5,blocks:[{dir:2,from:12,until:20},{dir:0,from:0,until:44}]},
        arrivals:[{id:'A',dir:0,lane:0,turn:'straight',at:0,initial:0},{id:'B',dir:1,lane:1,changeTo:0,turn:'right',at:0},{id:'C',dir:0,lane:1,turn:'left',at:0},{id:'D',dir:1,lane:0,turn:'straight',at:3}]};
}
export function temporalIntegratedRoundDefault():TemporalConfig {
    const c=temporalInitialRoundDefault();
    c.downstream={holdSeconds:5,blocks:[{dir:3,from:0,until:24}]};
    return c;
}
export function temporalReverseDefault():TemporalConfig {
    return {...temporalDefault(),scene:createCorridor('unknown'),kinematics:{acceleration:20,braking:30},arrivals:[{id:'A',dir:0,turn:'straight',at:0,kind:'truck',initial:0},{id:'B',dir:2,turn:'straight',at:0,kind:'car',initial:0}]};
}
export function temporalQueuedEncounterDefault():TemporalConfig {
    const base=temporalReverseDefault();
    return {...base,corridorMode:'queued',arrivals:[...base.arrivals,
        {id:'C',dir:0,turn:'straight',at:3},{id:'D',dir:2,turn:'straight',at:5},
        {id:'E',dir:0,turn:'straight',at:9},{id:'F',dir:2,turn:'straight',at:13}]};
}
export function temporalQueuedSlopeDefault():TemporalConfig {
    return {...temporalDefault(),scene:createCorridor('slope0'),corridorMode:'queued',kinematics:{acceleration:20,braking:30},
        arrivals:[{id:'A',dir:2,turn:'straight',at:0,initial:0},{id:'B',dir:0,turn:'straight',at:0},{id:'C',dir:2,turn:'straight',at:1},{id:'D',dir:0,turn:'straight',at:4}]};
}
export function temporalRailReleaseDefault():TemporalConfig {
    return {...temporalDefault(),scene:createCorridor('railJam0'),corridorOpenAt:20,kinematics:{acceleration:20,braking:30},
        arrivals:[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0},{id:'C',dir:0,turn:'straight',at:4},{id:'D',dir:2,turn:'straight',at:5}]};
}
export function temporalCorridorDefault():TemporalConfig {
    return {...temporalDefault(),scene:createCorridor('work0'),signalMode:'alternating',arrivals:Array.from({length:6},(_,i)=>({id:'ABCDEF'[i],dir:i%2*2,turn:'straight',at:i*2}))};
}
function validateTemporalCorridor(c:TemporalConfig):string|null {
    const condition=c.scene.corridor!.condition;
    if(!temporalCorridorConditions.includes(condition)&&!narrowEncounter(c))return 'Tramo especial no admitido.';
    if((narrowEncounter(c)||queuedNarrow(c))&&c.signalMode!=='fixed')return 'Encuentro en estrechamiento: regulación fija.';
    if(c.signalMode!=='fixed'&&!(c.signalMode==='alternating'&&['work0','work1','workStop'].includes(condition)))return 'Solo las obras admiten fases alternas en tramos especiales.';
    if(c.corridorOpenAt!==undefined&&(!['railClosed','railMoving','railJam0','railJam1'].includes(condition)||!Number.isInteger(c.corridorOpenAt)||c.corridorOpenAt<0||c.corridorOpenAt>120))return 'La liberación programada requiere una barrera cerrada o en movimiento, o una salida retenida, y un instante entre 0 y 120 s.';
    if(!Array.isArray(c.arrivals)||c.arrivals.length<1||c.arrivals.length>16||c.arrivals.some(a=>!a||typeof a.id!=='string'||!/^[A-P]$/.test(a.id)||![0,2].includes(a.dir)||a.turn!=='straight'||!Number.isInteger(a.at)||a.at<0||a.at>120||a.lane!==undefined&&a.lane!==0||a.exit!==undefined||a.ringLane!==undefined)||new Set(c.arrivals.map(a=>a.id)).size!==c.arrivals.length)return 'Se admiten de 1 a 16 llegadas válidas por las dos trayectorias.';
    return validateInitial(c);
}
export function validateTemporal(value:unknown):string|null {
    if(!value||typeof value!=='object'||Array.isArray(value))return 'Formato temporal no válido.';
    const c=value as TemporalConfig,s=c.scene;
    try {
    if(validateExercise(s)||!['cross','round','corridor'].includes(s.layout)||(s.layout!=='corridor'&&s.arms.length<3)||s.skew||s.sequence||s.vehicles.length||s.agent&&s.agent!=='none'||s.unpavedArms?.length||s.blockedExits?.length||s.entries.some(e=>e.temporaryClosed||!['none','red','green'].includes(e.light)))return 'Simulación: cruce recto, glorieta o tramo especial compatible.';
    if(!['fixed','alternating','sequential','custom'].includes(c.signalMode)||!Number.isInteger(c.greenSeconds)||c.greenSeconds<3||c.greenSeconds>60||!Number.isFinite(c.speed)||c.speed<20||c.speed>80)return 'Parámetros temporales no admitidos.';
    if(c.signalMode==='custom'){
        if(s.layout!=='cross'||!Array.isArray(c.phases)||c.phases.length<1||c.phases.length>8||c.phases.some(p=>!p||!Number.isInteger(p.greenSeconds)||p.greenSeconds<3||p.greenSeconds>60||!Number.isInteger(p.clearanceSeconds)||p.clearanceSeconds<1||p.clearanceSeconds>30||!Array.isArray(p.green)||p.green.length>8||p.green.some(g=>!g||!s.entries.some(e=>e.dir===g.dir&&e.lane===g.lane))||new Set(p.green.map(g=>`${g.dir}-${g.lane}`)).size!==p.green.length||p.green.some(g=>g.dir%2!==p.green[0].dir%2)|| (p.walk===undefined?p.green.length<1:p.green.length!==0||!Array.isArray(p.walk)||!p.walk.length||new Set(p.walk).size!==p.walk.length||p.walk.some(d=>!s.arms.includes(d)))))return 'Fases personalizadas: 1–8 fases, verde de 3–60 s, despeje de 1–30 s; selecciona carriles de un mismo eje o pasos transversales exclusivos.';
    }else if(c.phases!==undefined)return 'Las fases personalizadas requieren el modo personalizado.';
    if(c.kinematics?.following!==undefined&&c.kinematics.following!=='reactive')return 'Modelo de seguimiento no admitido.';
    if(c.kinematics!==undefined&&(!c.kinematics||typeof c.kinematics!=='object'||Array.isArray(c.kinematics)||![c.kinematics.acceleration,c.kinematics.braking].every(x=>Number.isFinite(x)&&x>=2&&x<=40)))return 'Aceleración y frenado: entre 2 y 40 unidades/s².';
    if(c.corridorMode!==undefined&&(!queuedNarrow(c)||!c.kinematics))return 'Colas en estrechamientos: requiere una configuración compatible con aceleración y frenado.';
    if(c.roundMode!==undefined&&(!localRound(c)||s.layout!=='round'||s.laneCount!==2||!c.kinematics))return 'Reservas por sectores: requiere una glorieta de dos carriles con aceleración y frenado.';
    if(c.downstream!==undefined){const d=c.downstream;if(s.layout==='corridor'||!d||typeof d!=='object'||Array.isArray(d)||!Number.isInteger(d.holdSeconds)||d.holdSeconds<0||d.holdSeconds>60||(d.capacity!==undefined&&(!Number.isInteger(d.capacity)||d.capacity<1||d.capacity>4))||!Array.isArray(d.blocks)||d.blocks.length>16||d.blocks.some(b=>!b||!Number.isInteger(b.dir)||!s.arms.includes(b.dir)||!Number.isInteger(b.from)||!Number.isInteger(b.until)||b.from<0||b.until>300||b.from>=b.until))return 'Retenciones: solo cruces y glorietas; hasta 16 intervalos de 0 a 300 s permanencia de 0 a 60 s y capacidad de 1 a 4 huecos por salida.';}
    if(!Array.isArray(c.arrivals)||c.arrivals.some(a=>!a||a.kind!==undefined&&!temporalKinds(s).includes(a.kind)))return 'Tipo de participante no admitido en esta geometría.';
    if(c.arrivals.some(a=>a.changeTo!==undefined)){
        if(s.layout!=='cross'||!c.kinematics||hasWalkProgram(c)||c.arrivals.some(a=>temporalCrossing(a)||['tram','urgent'].includes(kind(a))))return 'Cambio de carril: requiere cruce con aceleración y frenado, sin pasos transversales, tranvías ni servicios urgentes.';
        if(c.arrivals.some(a=>a.changeTo!==undefined&&(!['car','moto','truck'].includes(kind(a))||entryCount(s,a.dir)!==2||!Number.isInteger(a.changeTo)||![0,1].includes(a.changeTo)||a.changeTo===arrivalLane(a))))return 'Cambio de carril: coche, moto o camión; dos carriles contiguos y distintos en el mismo acceso.';
    }
    if(s.layout==='corridor')return validateTemporalCorridor(c);
    if(c.arrivals.some(a=>['urgent','tram'].includes(kind(a)))&&(c.signalMode!=='fixed'||s.entries.some(e=>e.light!=='none')))return 'Los tranvías y servicios urgentes requieren un cruce sin semáforos en esta versión.';
    if(c.arrivals.some(temporalCrossing)&&!hasWalkProgram(c)&&(c.signalMode!=='fixed'||s.entries.some(e=>e.light!=='none')))return 'Los pasos transversales con semáforos necesitan un programa con fase exclusiva de pasos transversales.';
    if(hasInitialGroup(c)&&(s.layout!=='cross'||s.laneCount!==1||c.signalMode!=='fixed'||s.entries.some(e=>e.light!=='none'||e.sign!=='none')||c.arrivals.filter(a=>kind(a)==='group').length!==1||c.arrivals.some(a=>!['car','moto','group'].includes(kind(a))||kind(a)==='group'&&(a.initial!==0||a.at!==0||a.turn!=='straight')||kind(a)!=='group'&&isInitial(a))||!c.kinematics||c.downstream))return 'Grupo de ciclistas: un grupo ya dentro, recto, sin señales ni retenciones, con aceleración y frenado y coches o motos como otros participantes.';
    if(c.arrivals.some(a=>['urgent','tram'].includes(kind(a)))&&s.entries.some(e=>e.sign!=='none'))return 'Los tranvías y servicios urgentes requieren un cruce sin señalización en esta versión.';
    if(c.arrivals.some(a=>temporalCrossing(a)&&c.arrivals.some(b=>temporalCrossing(b)&&a.dir===b.dir&&kind(a)!==kind(b))))return 'Utiliza un único tipo de paso transversal por acceso.';
    if(c.corridorOpenAt!==undefined)return 'Apertura programada solo para pasos a nivel.';
    if(s.layout==='round'&&c.signalMode!=='fixed')return 'La simulación de glorietas no admite semáforos.';
    if(c.signalMode==='fixed'&&s.entries.some(e=>e.light!=='none')&&!s.entries.every(e=>['red','green'].includes(e.light)&&s.entries.every(x=>x.dir%2===e.dir%2?x.light===e.light:x.light!==e.light)))return 'Usa una fase fija coherente (dos sentidos opuestos) o sin semáforos.';
    if(!Array.isArray(c.arrivals)||c.arrivals.length<1||c.arrivals.length>16||c.arrivals.some(a=>!a||typeof a!=='object'||typeof a.id!=='string')||new Set(c.arrivals.map(a=>a.id)).size!==c.arrivals.length||c.arrivals.some(a=>!/^[A-P]$/.test(a.id)||!Number.isInteger(a.dir)||a.dir<0||a.dir>(s.layout==='round'?5:3)||!s.arms.includes(a.dir)||(a.lane!==undefined&&!Number.isInteger(a.lane))||!Number.isInteger(a.at)||a.at<0||a.at>120||!Number.isInteger(arrivalLane(a))||arrivalLane(a)<0||arrivalLane(a)>=entryCount(s,a.dir)||!arrivalTurns(s,a).includes(a.turn)||temporalCrossing(a)&&arrivalLane(a)!==0||(s.layout==='round'?(!Number.isInteger(a.exit)||!s.arms.includes(a.exit!)):a.exit!==undefined)))return 'Se admiten de 1 a 16 llegadas válidas, entre 0 y 120 s.';
    if(c.arrivals.some(a=>a.ringLane!==undefined&&(a.ringLane!=='inner'||!canUseInner(s,a))))return 'El recorrido interior requiere una glorieta de dos carriles y al menos tres sectores.';
    return validateInitial(c);
    } catch {return 'Formato temporal no válido.';}
}
export function initialTemporal(c:TemporalConfig):TemporalState {
    const error=validateTemporal(c);if(error)throw Error(error);
    return {time:-1,queues:Array.from({length:temporalQueueCount(c.scene,c.arrivals)},()=>[]),active:[],completed:[],phase:c.scene.layout==='corridor'&&c.scene.corridor!.condition==='work1'?1:0,phaseSince:0,clearanceSince:null,note:'Preparado',waiting:{},lastProgress:-1,stalled:false,...(c.kinematics?{approaches:{}}:{})};
}
export function temporalScene(c:TemporalConfig,s:TemporalState):NetworkExercise {
    const scene=structuredClone(c.scene);
    if(scene.layout==='corridor'){
        if(c.signalMode==='alternating'&&s.time>=0)scene.corridor!.condition=s.clearanceSince!==null?'workStop':`work${s.phase}` as CorridorCondition;
        else if(c.corridorOpenAt!==undefined&&s.time>=c.corridorOpenAt)scene.corridor!.condition='railOpen';
        return scene;
    }
    if(c.signalMode==='custom')scene.entries.forEach(e=>e.light=s.clearanceSince===null&&c.phases?.[s.phase]?.green.some(g=>g.dir===e.dir&&g.lane===e.lane)?'green':'red');
    else if(c.signalMode!=='fixed')scene.entries.forEach(e=>e.light=s.clearanceSince!==null?'red':(c.signalMode==='sequential'?e.dir===c.scene.arms[s.phase]:e.dir%2===s.phase)?'green':'red');
    return scene;
}
export function stepTemporal(c:TemporalConfig,previous:TemporalState):TemporalState {
    const next=advanceTemporal(c,previous);
    // Statistics are derived from ticks, never trusted from an imported
    // file. The optional v14 model does not alter older snapshot shapes.
    if(c.downstream?.capacity!==undefined&&next.time>previous.time){
        const lengths=next.queues.map(q=>q.length),total=lengths.reduce((n,k)=>n+k,0);
        const occupied=c.scene.arms.map(d=>{const o=downstreamOccupancy(c,next,d);return o.reserved.length+o.held.length;});
        const old=previous.traffic;
        next.traffic={peakQueue:Math.max(old?.peakQueue??0,...lengths),peakTotal:Math.max(old?.peakTotal??0,total),
            queuedVehicleSeconds:(old?.queuedVehicleSeconds??0)+total,peakExit:Math.max(old?.peakExit??0,...occupied)};
    }
    return next;
}
function advanceTemporal(c:TemporalConfig,previous:TemporalState):TemporalState {
    if(temporalFinished(c,previous)||previous.stalled||previous.time>=300)return structuredClone(previous);
    if(c.scene.layout==='corridor')return queuedNarrow(c)?stepQueuedNarrow(c,previous):c.scene.corridor!.condition==='unknown'?stepNarrowReverse(c,previous):stepCorridor(c,previous);
    if(c.scene.layout==='round')return c.roundMode==='adaptive'?stepRoundAdaptive(c,previous):c.roundMode==='sector'?stepRoundSectors(c,previous):stepRound(c,previous);
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    finishLaneShifts(s);
    seedInitial(c,s);
    for(const a of enteringAt(c,s.time)){s.queues[arrivalQueue(a)].push(a.id);s.lastProgress=s.time;}
    if(s.completed.length!==previous.completed.length)s.lastProgress=s.time;
    if(c.signalMode==='custom'){
        const p=c.phases![s.phase];
        if(s.clearanceSince===null&&s.time-s.phaseSince>=p.greenSeconds)s.clearanceSince=s.time;
        if(s.clearanceSince!==null){
            // Count the full configured red interval from the last completion.
            if(s.active.length||previous.active.length)s.clearanceSince=s.time;
            else if(s.time-s.clearanceSince>=p.clearanceSeconds){s.clearanceSince=null;s.phase=(s.phase+1)%c.phases!.length;s.phaseSince=s.time;}
        }
    }else if(c.signalMode!=='fixed'){
        if(s.clearanceSince===null&&s.time-s.phaseSince>=c.greenSeconds)s.clearanceSince=s.time;
        if(s.clearanceSince!==null){
            // No new entry during clearance; one teaching tick after the last reservation ends.
            if(s.active.length||previous.active.length)s.clearanceSince=s.time;
            else if(s.time>s.clearanceSince){s.clearanceSince=null;s.phase=(s.phase+1)%(c.signalMode==='sequential'?c.scene.arms.length:2);s.phaseSince=s.time;}
        }
    }
    if(c.downstream){
        const relevant=c.downstream.capacity===undefined?undefined:relevantCrossExits(c,s);
        if(c.downstream.blocks.some(b=>b.until===s.time&&(!relevant||relevant.has(b.dir)))||s.completed.some(p=>p.end+c.downstream!.holdSeconds===s.time&&(!relevant||relevant.has(temporalExit(c,c.arrivals.find(a=>a.id===p.id)!)))))s.lastProgress=s.time;
    }
    advanceApproaches(c,s);
    startLaneShifts(c,s);
    const scene=temporalScene(c,s),net=buildExercise(temporalInfrastructure(c,scene)).network;
    const arrivals=new Map(c.arrivals.map(a=>[a.id,effectiveArrival(a,s)]));
    const heads=s.queues.flatMap((q,k)=>q.length&&!shiftPending(arrivals.get(q[0])!,s)&&!reservedShift(s,arrivals.get(q[0])!.dir)?[{id:'ABCDEFGHIJKL'[k],actual:q[0],queue:k,movementId:arrivalMovement(arrivals.get(q[0])!),kind:kind(arrivals.get(q[0])!)}]:[]);
    scene.vehicles=heads.map(({id,movementId,kind})=>({id,movementId,kind}));
    const result=solveTemporalPhaseHeads(c,s,scene);
    if(result.error!==undefined){s.note='El modelo no puede evaluar esta situación: '+result.error;for(const h of heads)s.waiting[h.actual]=s.note;return s;}
    // Unknown pairs are not assigned an artificial priority. Known independent
    // sources of the precedence graph may still enter, subject to reservations.
    const ambiguous=new Set(result.unknown.flatMap(u=>[u.a,u.b]));
    const moves=new Map(net.movements.map(m=>[m.id,m]));
    const conflicts=(m:Movement,p:Passage)=>movementConflict(m,moves.get(p.movementId)!,40)!=='none';
    for(const h of heads){
        const a=arrivals.get(h.actual)!;
        if(!ready(c,s,a)){s.waiting[h.actual]='Aproximación al punto de espera.';continue;}
        if(!result.allowed.includes(h.id)){s.waiting[h.actual]=result.blocked.find(b=>b.id===h.id)?.why??'Entrada no autorizada.';continue;}
        if(ambiguous.has(h.id)){s.waiting[h.actual]='Conflicto sin prioridad determinada.';continue;}
        if(result.edges.some(e=>e.to===h.id)){s.waiting[h.actual]='Debe ceder el paso a otro vehículo.';continue;}
        // A STOP head must wait at least one tick after reaching the queue head.
        if(result.stops.includes(h.id)&&(previous.queues[h.queue][0]!==h.actual||!ready(c,previous,a))){s.waiting[h.actual]='Detención obligatoria (STOP).';continue;}
        const m=moves.get(h.movementId)!;
        const path=crossPath(c,a,net);
        const passage=makePassage(c,a,m.id,s.time,path,passageSpeed(c,a));
        const downstream=downstreamWait(c,s,a,passage);if(downstream){s.waiting[h.actual]=downstream;continue;}
        // The part of an initial resident's movement that precedes its
        // configured position was never reserved in this simulation. Use that
        // same remaining-path reservation for all vehicle types, as in
        // validateInitial; keep the historical conservative rule otherwise.
        if(s.active.some(p=>mixed(c)||!c.legacyInitialReservation&&isInitial(arrivals.get(p.id)!)?temporalMixedConflict(c,passage,p):conflicts(m,p))){s.waiting[h.actual]='Trayectoria ocupada por un participante en movimiento.';if(!mixed(c))s.waiting[h.actual]='Trayectoria ocupada por un vehículo en movimiento.';continue;}
        // Never introduce an arbitrary precedence for unresolved pairs.
        if(heads.some(other=>other.id!==h.id&&ambiguous.has(other.id)&&movementConflict(m,moves.get(other.movementId)!,mixed(c)?64:40)!=='none')){s.waiting[h.actual]='Conflicto próximo sin resolver.';continue;}
        s.active.push(passage);s.queues[h.queue].shift();admit(s,h.actual);s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const id of q)if(!s.waiting[id])s.waiting[id]=reservedShift(s,arrivals.get(id)!.dir)?'Espera: ambos carriles reservados durante un cambio.':shiftPending(arrivals.get(id)!,s)?'Espera un hueco seguro en el carril de destino.':'Espera detrás de otro vehículo de su carril.';
    if(s.clearanceSince!==null)s.note='Fase de despeje: todos en rojo.';
    // After the final arrival and all active reservations clear, a full signal
    // cycle without progress is sufficient to detect a persistent wait. Fixed
    // signals need two ticks (including the teaching STOP dwell).
    const patience=c.signalMode==='custom'?c.phases!.reduce((n,p)=>n+p.greenSeconds+p.clearanceSeconds,2):c.signalMode==='fixed'?2:(c.signalMode==='sequential'?c.scene.arms.length:2)*(c.greenSeconds+1)+2;
    if(!futureDownstreamRelease(c,s)&&!s.active.length&&s.queues.some(q=>q.length)&&c.arrivals.every(a=>a.at<=s.time)&&s.time-s.lastProgress>=patience){s.stalled=true;s.note='Sin avance posible con la configuración actual. No se asigna prioridad arbitraria.';}

    return s;
}
/** Complete route: outer entry, optional inward/outward changes, outer exit. */
export function roundTemporalPath(c:TemporalConfig,a:Arrival):Point[] {
    return roundRoute(c,a).path;
}
export function roundTemporalLegs(c:TemporalConfig,a:Arrival):RoundLeg[] {
    return roundRoute(c,a).legs;
}
function roundInwardPath(a:Point,b:Point):Point[] {
    const ra=Math.hypot(...a),rb=Math.hypot(...b),theta=Math.atan2(a[1],a[0]);
    const delta=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);
    return Array.from({length:25},(_,i):Point=>{const t=i/24,r=ra+(rb-ra)*t*t*(3-2*t),angle=theta+delta*t;return i===0?a:i===24?b:[r*Math.cos(angle),r*Math.sin(angle)];});
}
function roundRoute(c:TemporalConfig,a:Arrival):{path:Point[];legs:RoundLeg[]} {
    const net=buildExercise(c.scene).network, n=c.scene.arms.length;
    const lane=(id:string)=>net.lanes.find(l=>l.id===id)!.points;
    const move=(id:string)=>net.movements.find(m=>m.id===id)!.points;
    const entry=lane(`in-${a.dir}-0`),out=lane(`out-${a.exit}-0`);
    const path:Point[]=[dirPoint(entry[1],entry[0],temporalHeadDistance(c,a))];
    const append=(points:Point[])=>{for(const p of points){const last=path.at(-1)!;if(Math.hypot(p[0]-last[0],p[1]-last[1])>1e-8)path.push(p);}};
    append(move(`round-${a.dir}-enter`));
    const inner=a.ringLane==='inner';
    if(inner&&!canUseInner(c.scene,a))throw Error('Recorrido interior no admitido.');
    const sectors=roundSectorCount(c.scene,a.dir,a.exit!);
    // Temporal-only inward connection; same access gap and lane endpoints as
    // the static graph. Smooth radial interpolation, with zero radial slope
    // at both ends, follows the direction of circulation.
    const inward=(d:number):Point[]=>{
        return roundInwardPath(lane(`ring-${(d+1)%n}`).at(-1)!,lane(`inner-${d}`)[0]);
    };
    const legs:RoundLeg[]=[];
    let cut=0,legKind:RoundLegKind='entry';
    const finishLeg=(sector:number)=>{legs.push({kind:legKind,sector,path:path.slice(cut)});cut=path.length-1;};
    let d=a.dir,inside=false;
    for(let i=0;i<sectors;i++){
        const points=lane(`${inside?'inner':'ring'}-${d}`),mid=Math.floor(points.length/2);
        append(points.slice(0,mid+1));finishLeg(d);append(points.slice(mid+1));d=(d+n-1)%n;
        if(i===sectors-1){append(move(`round-${d}-exit`));append([out[1]]);legKind='exit';finishLeg(d);return {path,legs};}
        if(inner&&i===0){append(inward(d));inside=true;legKind='inward';}
        else if(inner&&i===sectors-2){append(move(`round-${d}-outward`));inside=false;legKind='outward';}
        else {append(move(`round-${d}-${inside?'inner-continue':'continue'}`));legKind='continue';}
    }
    throw Error('Salida no alcanzable.');
}
/** Slice the path at the rear clearance point; traversed segments are released. */
export function remainingRoundPath(p:Passage,time:number,rear=24):Point[] {
    let d=Math.max(0,(p.motion?p.motion.distance*passageProgress(p,time):length(p.path)*(time-p.start)/(p.end-p.start))-rear);
    for(let i=1;i<p.path.length;i++){
        const a=p.path[i-1],b=p.path[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(d<l)return [dirPoint(a,b,d),...p.path.slice(i)];
        d-=l;
    }
    return p.path.slice(-2);
}
export function roundPathsConflict(a:Point[],b:Point[],clearance=40):boolean {
    for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++)if(segmentDistance(a[i-1],a[i],b[j-1],b[j])<=clearance)return true;
    return false;
}
function stepRound(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    if(s.completed.length!==previous.completed.length)s.lastProgress=s.time;
    seedInitial(c,s);
    for(const a of enteringAt(c,s.time)){s.queues[a.dir].push(a.id);s.lastProgress=s.time;}
    advanceApproaches(c,s);
    const heads=s.queues.flatMap((q,d)=>q.length?[{d,a:c.arrivals.find(a=>a.id===q[0])!}]:[]);
    // FIFO between competing unentered heads is a scheduling convention, not a legal priority.
    heads.sort((x,y)=>x.a.at-y.a.at||c.arrivals.indexOf(x.a)-c.arrivals.indexOf(y.a));
    for(const {d,a} of heads){
        if(!ready(c,s,a)){s.waiting[a.id]='Aproximación al punto de espera.';continue;}
        if(c.scene.entries.find(e=>e.dir===d)!.sign==='stop'&&(previous.queues[d][0]!==a.id||!ready(c,previous,a))){s.waiting[a.id]='Detención obligatoria (STOP).';continue;}
        const path=roundTemporalPath(c,a);
        const passage=makePassage(c,a,`round-route-${d}-${a.exit}`,s.time,path,c.speed);
        const downstream=downstreamWait(c,s,a,passage);if(downstream){s.waiting[a.id]=downstream;continue;}
        if(s.active.some(p=>roundPathsConflict(path,remainingRoundPath(p,s.time,large(c.arrivals.find(x=>x.id===p.id)!)?36:24),margin(c,a,c.arrivals.find(x=>x.id===p.id)!)))){s.waiting[a.id]='Cede el paso: recorrido circular reservado u ocupado.';continue;}
        s.active.push(passage);
        s.queues[d].shift();admit(s,a.id);s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const id of q)if(!s.waiting[id])s.waiting[id]='Espera detrás de otro vehículo de su carril.';
    return s;
}
/** Until a leg finishes its whole swept path is reserved. At rest only the
 * endpoint is occupied; the next leg is never reserved speculatively. */
export function roundSectorReservation(p:Passage,time:number):Point[] {
    const last=p.path.at(-1)!;
    return p.rest?[p.path[0],p.path[0]]:time>=p.end?[last,last]:p.path;
}
function stepRoundSectors(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    const byId=new Map(c.arrivals.map(a=>[a.id,a]));
    const legs=new Map(c.arrivals.map(a=>[a.id,roundTemporalLegs(c,a)]));
    for(const p of s.active.filter(p=>p.round!.kind==='exit'&&p.end<=s.time)){
        s.completed.push({id:p.id,movementId:p.movementId,start:p.round!.enteredAt,end:p.end,path:roundTravelPath(c,byId.get(p.id)!)});
        s.lastProgress=s.time;
    }
    s.active=s.active.filter(p=>p.round!.kind!=='exit'||p.end>s.time);
    seedInitial(c,s);
    for(const a of enteringAt(c,s.time)){s.queues[a.dir].push(a.id);s.lastProgress=s.time;}
    const relevant=c.downstream?.capacity===undefined?undefined:new Set(s.active.filter(p=>p.end<=s.time&&legs.get(p.id)![p.round!.index+1]?.kind==='exit').map(p=>temporalExit(c,byId.get(p.id)!)));
    if(s.active.some(p=>p.end>=s.time)||c.downstream?.blocks.some(b=>b.until===s.time&&(!relevant||relevant.has(b.dir)))||s.completed.some(p=>p.end+(c.downstream?.holdSeconds??0)===s.time&&(!relevant||relevant.has(temporalExit(c,byId.get(p.id)!)))))s.lastProgress=s.time;
    advanceApproaches(c,s);
    const conflict=(a:Arrival,path:Point[],other:Passage)=>roundPathsConflict(path,roundSectorReservation(other,s.time),margin(c,a,byId.get(other.id)!));
    const nextLeg=(p:Passage)=>legs.get(p.id)![p.round!.index+1];
    const isShift=(leg:RoundLeg)=>leg.kind==='inward'||leg.kind==='outward';
    const make=(a:Arrival,index:number,enteredAt:number):Passage=>{
        const leg=legs.get(a.id)![index];
        return {...makePassage(c,a,`round-route-${a.dir}-${a.exit}`,s.time,leg.path,c.speed),round:{index,enteredAt,kind:leg.kind,sector:leg.sector}};
    };
    // Existing circulating vehicles take precedence over new entries. Among
    // stopped vehicles, continuations/exits are considered before changes.
    // The full swept reservation plus all stationary endpoints must be free.
    const stopped=s.active.filter(p=>p.end<=s.time).sort((a,b)=>Number(isShift(nextLeg(a)))-Number(isShift(nextLeg(b)))||a.round!.enteredAt-b.round!.enteredAt||a.id.localeCompare(b.id));
    for(const p of stopped){
        const a=byId.get(p.id)!,leg=nextLeg(p),next=make(a,p.round!.index+1,p.round!.enteredAt);
        const downstream=leg.kind==='exit'?downstreamWait(c,s,a,next):undefined;
        if(downstream){s.waiting[a.id]=downstream;continue;}
        if(s.active.some(o=>o.id!==a.id&&conflict(a,leg.path,o))){
            s.waiting[a.id]=isShift(leg)?'Espera un hueco para cambiar al carril '+(leg.kind==='inward'?'interior.':'exterior.'):'Espera: siguiente sector ocupado.';
            continue;
        }
        s.active[s.active.findIndex(o=>o.id===p.id)]=next;s.lastProgress=s.time;
        if(leg.kind==='inward'||leg.kind==='outward')(s.roundShifts??(s.roundShifts=[])).push({id:a.id,sector:leg.sector,direction:leg.kind,start:next.start,end:next.end});
    }
    const heads=s.queues.flatMap((q,d)=>q.length?[{d,a:byId.get(q[0])!}]:[]);
    heads.sort((x,y)=>x.a.at-y.a.at||c.arrivals.indexOf(x.a)-c.arrivals.indexOf(y.a));
    for(const {d,a} of heads){
        if(!ready(c,s,a)){s.waiting[a.id]='Aproximación al punto de espera.';continue;}
        if(c.scene.entries.find(e=>e.dir===d)!.sign==='stop'&&(previous.queues[d][0]!==a.id||!ready(c,previous,a))){s.waiting[a.id]='Detención obligatoria (STOP).';continue;}
        // Keep at least one nominal sector free; this is a conservative
        // admission cap, not an assurance that every configuration flows.
        if(s.active.length>=c.scene.arms.length-1){s.waiting[a.id]='Espera: límite de ocupación de la glorieta.';continue;}
        const next=make(a,0,s.time);
        if(s.active.some(o=>conflict(a,next.path,o)||(o.end<=s.time&&roundPathsConflict(next.path,nextLeg(o).path,margin(c,a,byId.get(o.id)!))))){
            s.waiting[a.id]='Cede el paso: sector de entrada ocupado o solicitado por tráfico circular.';continue;
        }
        s.active.push(next);s.queues[d].shift();admit(s,a.id);s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const id of q)if(!s.waiting[id])s.waiting[id]='Espera detrás de otro vehículo de su carril.';
    const futureRelease=c.downstream?.capacity!==undefined?futureReleaseFor(c,s,new Set(s.active.filter(p=>p.end<=s.time&&nextLeg(p)?.kind==='exit').map(p=>temporalExit(c,byId.get(p.id)!)))):c.downstream?.blocks.some(b=>b.until>s.time)||s.completed.some(p=>p.end+(c.downstream?.holdSeconds??0)>s.time);
    if(!futureRelease&&s.active.every(p=>p.end<=s.time)&&c.arrivals.every(a=>a.at<=s.time)&&!temporalFinished(c,s)&&s.time-s.lastProgress>=2){
        s.stalled=true;s.note='Sin avance posible en los sectores actuales. No se fuerza un cambio de carril.';
    }
    return s;
}
/** A candidate links exact sector midpoints. A departure can originate only
 * in the exterior; an outward change at the desired exit passes that exit. */
export interface AdaptiveRoundOption extends RoundLeg { lane:RoundLane; missed:boolean }
export function adaptiveRoundOptions(c:TemporalConfig,a:Arrival,p:Passage):AdaptiveRoundOption[] {
    const stage=p.round!,lane=stage.lane!,n=c.scene.arms.length,d=stage.sector,next=(d+n-1)%n;
    const remaining=(d-a.exit!+n)%n||n;
    const net=buildExercise(c.scene).network;
    const points=(d:number,l:RoundLane)=>net.lanes.find(x=>x.id===`${l==='inner'?'inner':'ring'}-${d}`)!.points;
    const movement=(id:string)=>net.movements.find(m=>m.id===id)!.points;
    const make=(kind:RoundLegKind):AdaptiveRoundOption=>{
        const target:RoundLane=kind==='inward'?'inner':kind==='outward'?'outer':lane;
        const from=points(d,lane),path:Point[]=from.slice(Math.floor(from.length/2));
        const append=(ps:Point[])=>{for(const x of ps){const l=path.at(-1)!;if(Math.hypot(x[0]-l[0],x[1]-l[1])>1e-8)path.push(x);}};
        if(kind==='exit'){
            append(movement(`round-${next}-exit`));append([net.lanes.find(l=>l.id===`out-${next}-0`)!.points[1]]);
        }else{
            const to=points(next,target);
            append(kind==='inward'?roundInwardPath(from.at(-1)!,to[0]):movement(`round-${next}-${kind==='outward'?'outward':lane==='inner'?'inner-continue':'continue'}`));
            append(to.slice(0,Math.floor(to.length/2)+1));
        }
        return {kind,sector:next,path,lane:target,missed:kind!=='exit'&&next===a.exit};
    };
    if(lane==='outer'){
        if(next===a.exit)return [make('exit'),make('continue')];
        if(a.ringLane==='inner'&&remaining>=3&&!stage.missedExits)return [make('inward'),make('continue')];
        return [make('continue')];
    }
    // Return before the destination when possible. After missing it, seek
    // the exterior at every subsequent access, never jump across the ring.
    return remaining<=2||stage.missedExits?[make('outward'),make('continue')]:[make('continue')];
}
export interface AdaptiveRoundChoice {option:AdaptiveRoundOption; passage:Passage; blockers:string[]; downstream?:string}
export function adaptiveRoundChoices(c:TemporalConfig,s:TemporalState,a:Arrival,p:Passage):AdaptiveRoundChoice[]{
    return adaptiveRoundOptions(c,a,p).map(option=>{
        const passage=makePassage(c,a,p.movementId,s.time,option.path,c.speed);
        return {option,passage,blockers:s.active.filter(o=>o.id!==a.id&&roundPathsConflict(option.path,roundSectorReservation(o,s.time),margin(c,a,c.arrivals.find(x=>x.id===o.id)!))).map(o=>o.id),
            ...(option.kind==='exit'?{downstream:downstreamWait(c,s,a,passage)}:{})};
    });
}
/** A new entry must not take a sector needed by a stationary circulating
 * participant, including its fallback continuation. */
export function adaptiveEntryBlockers(c:TemporalConfig,s:TemporalState,a:Arrival,path:Point[]):string[]{
    return s.active.filter(p=>{
        const other=c.arrivals.find(x=>x.id===p.id)!,m=margin(c,a,other);
        return roundPathsConflict(path,roundSectorReservation(p,s.time),m)||(p.end<=s.time&&adaptiveRoundOptions(c,other,p).some(o=>roundPathsConflict(path,o.path,m)));
    }).map(p=>p.id);
}
function stepRoundAdaptive(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};const byId=new Map(c.arrivals.map(a=>[a.id,a]));
    for(const p of s.active.filter(p=>p.round!.kind==='exit'&&p.end<=s.time)){
        s.completed.push({id:p.id,movementId:p.movementId,start:p.round!.enteredAt,end:p.end,path:p.round!.trail!});s.lastProgress=s.time;
    }
    s.active=s.active.filter(p=>p.round!.kind!=='exit'||p.end>s.time);
    seedInitial(c,s);
    for(const a of enteringAt(c,s.time)){s.queues[a.dir].push(a.id);s.lastProgress=s.time;}
    const relevantExits=()=>new Set(s.active.filter(p=>p.end<=s.time&&adaptiveRoundOptions(c,byId.get(p.id)!,p).some(o=>o.kind==='exit')).map(p=>byId.get(p.id)!.exit));
    if(s.active.some(p=>p.end>=s.time)||futureReleaseFor(c,s,relevantExits()))s.lastProgress=s.time;
    advanceApproaches(c,s);
    const isShift=(o:AdaptiveRoundOption)=>o.kind==='inward'||o.kind==='outward';
    const stopped=s.active.filter(p=>p.end<=s.time).map(p=>({p,first:adaptiveRoundOptions(c,byId.get(p.id)!,p)[0]}))
        .sort((a,b)=>Number(isShift(a.first))-Number(isShift(b.first))||a.p.round!.enteredAt-b.p.round!.enteredAt||a.p.id.localeCompare(b.p.id));
    const record=(a:Arrival,option:AdaptiveRoundOption,action:RoundDecision['action'],reason:RoundDecision['reason'])=>(s.roundDecisions??(s.roundDecisions=[])).push({id:a.id,sector:option.sector,time:s.time,action,reason});
    for(const {p} of stopped){
        const a=byId.get(p.id)!,choices=adaptiveRoundChoices(c,s,a,p);
        const first=choices[0],available=(ch:AdaptiveRoundChoice)=>!ch.blockers.length&&!ch.downstream;
        // A currently unavailable destination makes a discretionary inward
        // change less useful. Stay outside if that alternative is free;
        // reassess at the next sector. This is not a forecast of the exit.
        const exit=downstreamOccupancy(c,s,a.exit!);
        const deferInward=first.option.kind==='inward'&&!!c.downstream&&(exit.blocked||exit.reserved.length+exit.held.length>=downstreamCapacity(c));
        const chosen=(deferInward&&choices[1]&&available(choices[1])?choices[1]:choices.find(available));
        if(!chosen){
            s.waiting[a.id]=first.downstream??(isShift(first.option)?'Sin hueco para cambiar ni continuar.':'Espera: siguiente sector o salida ocupados.');continue;
        }
        const {option,passage}=chosen,stage=p.round!;
        if(chosen!==first&&isShift(first.option))record(a,option,first.option.kind==='inward'?'defer-inward':'defer-outward',deferInward?'downstream':'occupied');
        if(option.missed)record(a,option,'extra-lap',stage.lane==='inner'?'interior':first.downstream?'downstream':'occupied');
        const next:Passage={...passage,round:{index:stage.index+1,enteredAt:stage.enteredAt,kind:option.kind,sector:option.sector,lane:option.lane,missedExits:(stage.missedExits??0)+Number(option.missed),trail:[...stage.trail!,...option.path.slice(1)]}};
        s.active[s.active.findIndex(o=>o.id===p.id)]=next;s.lastProgress=s.time;
        if(option.kind==='inward'||option.kind==='outward')(s.roundShifts??(s.roundShifts=[])).push({id:a.id,sector:option.sector,direction:option.kind,start:next.start,end:next.end});
    }
    const heads=s.queues.flatMap((q,d)=>q.length?[{d,a:byId.get(q[0])!}]:[]);
    heads.sort((x,y)=>x.a.at-y.a.at||c.arrivals.indexOf(x.a)-c.arrivals.indexOf(y.a));
    for(const {d,a} of heads){
        if(!ready(c,s,a)){s.waiting[a.id]='Aproximación al punto de espera.';continue;}
        if(c.scene.entries.find(e=>e.dir===d)!.sign==='stop'&&(previous.queues[d][0]!==a.id||!ready(c,previous,a))){s.waiting[a.id]='Detención obligatoria (STOP).';continue;}
        if(s.active.length>=c.scene.arms.length-1){s.waiting[a.id]='Espera: límite de ocupación de la glorieta.';continue;}
        const leg=roundTemporalLegs(c,a)[0];
        if(adaptiveEntryBlockers(c,s,a,leg.path).length){s.waiting[a.id]='Cede el paso: sector de entrada ocupado o solicitado por tráfico circular.';continue;}
        s.active.push({...makePassage(c,a,`round-route-${d}-${a.exit}`,s.time,leg.path,c.speed),round:{index:0,enteredAt:s.time,kind:'entry',sector:d,lane:'outer',missedExits:0,trail:leg.path}});
        s.queues[d].shift();admit(s,a.id);s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const id of q)if(!s.waiting[id])s.waiting[id]='Espera detrás de otro vehículo de su carril.';
    if(!futureReleaseFor(c,s,relevantExits())&&s.active.every(p=>p.end<=s.time)&&c.arrivals.every(a=>a.at<=s.time)&&!temporalFinished(c,s)&&s.time-s.lastProgress>=2){
        s.stalled=true;s.note='Sin avance posible en los sectores actuales. No se fuerza un cambio de carril.';
    }
    return s;
}
function stepNarrowReverse(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    const byId=(id:string)=>c.arrivals.find(a=>a.id===id)!;
    const hold=(a:Arrival,path:Point[],time:number):Passage=>({id:a.id,movementId:corridorMovement(a.dir/2),start:time,end:time+1,path,rest:true});
    const travel=(a:Arrival,path:Point[],time:number)=>makePassage(c,a,corridorMovement(a.dir/2),time,path,c.speed);
    if(s.time===0){
        const scene=structuredClone(c.scene);scene.vehicles=c.arrivals.map(a=>({id:a.id,movementId:corridorMovement(a.dir/2),kind:kind(a)}));
        const result=solveCorridor(scene),edge=result.error===undefined?result.edges[0]:undefined;
        s.active=c.arrivals.map(a=>hold(a,narrowPaths(c,a).onward,0));s.lastProgress=0;
        if(!edge){s.encounter={phase:'uncertain'};s.stalled=true;s.note='Prioridad indeterminada: no se decide quién debe retroceder.';for(const a of c.arrivals)s.waiting[a.id]=s.note;return s;}
        const loser=byId(edge.to),winner=byId(edge.from),paths=narrowPaths(c,loser);
        const motion=motionProfile(length(paths.retreat),Math.min(20,c.speed),c.kinematics!.acceleration,c.kinematics!.braking);
        if(roundPathsConflict(paths.retreat,[narrowPaths(c,winner).onward[0],narrowPaths(c,winner).onward[0]],margin(c,loser,winner)))throw Error('Retroceso inicial incompatible.');
        s.active[s.active.findIndex(p=>p.id===loser.id)]={id:loser.id,movementId:corridorMovement(loser.dir/2),start:0,end:motion.duration,path:paths.retreat,motion,reverse:true};
        s.encounter={phase:'reversing',winner:winner.id,loser:loser.id};s.reversal={id:loser.id,start:0,end:motion.duration};
    }
    const e=s.encounter!;
    const winner=byId(e.winner!),loser=byId(e.loser!);
    if(e.phase==='reversing'&&s.active.find(p=>p.id===loser.id)!.end<=s.time){
        const refuge=narrowPaths(c,loser).returnPath,forward=narrowPaths(c,winner).onward;
        // The refuge is chosen so that the stationary vehicle cannot
        // intersect the winner's remaining swept reservation.
        if(roundPathsConflict(forward,[refuge[0],refuge[0]],margin(c,loser,winner)))throw Error('Apartadero incompatible.');
        s.active=[travel(winner,forward,s.time),hold(loser,refuge,s.time)];e.phase='clearing';s.lastProgress=s.time;
    }
    if(e.phase==='clearing'&&s.active.find(p=>p.id===winner.id)!.end<=s.time){
        const p=s.active.find(p=>p.id===winner.id)!;s.completed.push({id:p.id,movementId:p.movementId,start:0,end:p.end,path:p.path});s.active=[travel(loser,narrowPaths(c,loser).returnPath,s.time)];e.phase='returning';s.lastProgress=s.time;
    }
    if(e.phase==='returning'&&s.active[0].end<=s.time){
        const p=s.active[0];s.completed.push({id:p.id,movementId:p.movementId,start:0,end:p.end,path:p.path});s.active=[];e.phase='done';s.lastProgress=s.time;
    }
    if(e.phase==='reversing'){s.waiting[winner.id]='Espera a que el otro vehículo termine de retroceder.';s.note=`${loser.id} retrocede sin cambiar su orientación.`;}
    if(e.phase==='clearing'){s.waiting[loser.id]='Espera fuera del estrechamiento mientras pasa el otro vehículo.';s.note=`${winner.id} despeja el tramo.`;}
    if(e.phase==='returning')s.note=`${loser.id} reanuda la marcha hacia delante.`;
    return s;
}
/** When the single-lane section is empty, the opted-in queue scheduler
 * admits only a ready head. An exact tie remains unresolved (except the
 * configured slope priority). FIFO across directions is a simulation policy,
 * not a new traffic rule. */
export function narrowQueueChoice(c:TemporalConfig,s:TemporalState):{winner?:string;ambiguous:string[];readyIds:string[]} {
    const heads=s.queues.flatMap(q=>q.length?[c.arrivals.find(a=>a.id===q[0])!]:[]).filter(a=>ready(c,s,a));
    const readyIds=heads.map(a=>a.id);
    if(s.active.length||!heads.length)return {ambiguous:[],readyIds};
    if(heads.length===1)return {winner:heads[0].id,ambiguous:[],readyIds};
    const condition=c.scene.corridor!.condition;
    if(condition.startsWith('slope'))return {winner:heads.find(a=>a.dir===Number(condition.at(-1))*2)!.id,ambiguous:[],readyIds};
    if(heads[0].at===heads[1].at)return {ambiguous:readyIds,readyIds};
    return {winner:heads.reduce((a,b)=>a.at<b.at?a:b).id,ambiguous:[],readyIds};
}
function stepQueuedNarrow(c:TemporalConfig,previous:TemporalState):TemporalState {
    const initial=c.arrivals.filter(isInitial);
    // Resolve only the original two residents with the legacy reversal model.
    // Other arrivals stay in a protected upstream queue until BOTH have cleared,
    // including the returning vehicle. Its refuge and approach remain free.
    if(c.scene.corridor!.condition==='unknown'&&initial.length===2&&previous.encounter?.phase!=='done'){
        const s=stepNarrowReverse({...c,arrivals:initial},previous);
        for(const a of enteringAt(c,s.time))s.queues[a.dir/2].push(a.id);
        for(const q of s.queues)for(const [i,id] of q.entries()){
            const distance=200+i*gapFor(c);
            (s.approaches??(s.approaches={}))[id]??={from:distance,to:distance,start:s.time};
            s.waiting[id]='Espera fuera de la zona de retroceso hasta despejar el encuentro inicial.';
        }
        return s;
    }
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    if(s.completed.length!==previous.completed.length)s.lastProgress=s.time;
    seedInitial(c,s);
    for(const a of enteringAt(c,s.time)){s.queues[a.dir/2].push(a.id);s.lastProgress=s.time;}
    advanceApproaches(c,s);
    const choice=narrowQueueChoice(c,s),net=temporalNetwork(c);
    if(choice.winner){
        const a=c.arrivals.find(a=>a.id===choice.winner)!,m=net.movements.find(m=>m.id===corridorMovement(a.dir/2))!;
        const lane=net.lanes.find(l=>l.id===m.fromLane)!,out=net.lanes.find(l=>l.id===m.toLane)!;
        const path=[dirPoint(lane.points[1],lane.points[0],temporalHeadDistance(c,a)),...m.points,dirPoint(out.points[0],out.points[1],large(a)?56:44)];
        s.active.push(makePassage(c,a,m.id,s.time,path,c.speed));
        s.queues[a.dir/2].shift();admit(s,a.id);s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const [i,id] of q.entries()){
        const a=c.arrivals.find(a=>a.id===id)!;
        s.waiting[id]=i?'Espera detrás de otro vehículo de su sentido.':!ready(c,s,a)?'Aproximación al punto de espera.':choice.ambiguous.includes(id)?'Empate entre sentidos: ambos esperan, sin asignar prioridad arbitraria.':'Espera a que se despeje el estrechamiento.';
    }
    if(choice.ambiguous.length)s.note='Encuentro simultáneo sin turno determinado.';
    if(!s.active.length&&s.queues.some(q=>q.length)&&c.arrivals.every(a=>a.at<=s.time)&&s.time-s.lastProgress>=2){
        s.stalled=true;s.note=choice.ambiguous.length?'Encuentro simultáneo sin turno determinado. No se fuerza la entrada.':'Sin avance posible en el estrechamiento.';
    }
    return s;
}
function stepCorridor(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    if(s.completed.length!==previous.completed.length)s.lastProgress=s.time;
    seedInitial(c,s);
    for(const a of enteringAt(c,s.time)){s.queues[a.dir/2].push(a.id);s.lastProgress=s.time;}
    if(c.signalMode==='alternating'){
        if(s.clearanceSince===null&&s.time-s.phaseSince>=c.greenSeconds)s.clearanceSince=s.time;
        if(s.clearanceSince!==null){
            if(s.active.length||previous.active.length)s.clearanceSince=s.time;
            else if(s.time>s.clearanceSince){s.clearanceSince=null;s.phase=1-s.phase;s.phaseSince=s.time;}
        }
    }
    if(c.corridorOpenAt===s.time)s.lastProgress=s.time;
    advanceApproaches(c,s);
    const scene=temporalScene(c,s),net=temporalNetwork(c,scene);
    const heads=s.queues.flatMap((q,role)=>q.length?[{id:'AB'[role],actual:q[0],role,movementId:corridorMovement(role),kind:kind(c.arrivals.find(a=>a.id===q[0])!)}]:[]);
    scene.vehicles=heads.map(({id,movementId,kind})=>({id,movementId,kind}));
    const r=solveCorridor(scene);
    for(const h of heads){
        const a=c.arrivals.find(a=>a.id===h.actual)!;
        if(!ready(c,s,a)){s.waiting[h.actual]='Aproximación al punto de espera.';continue;}
        if(r.error!==undefined){s.waiting[h.actual]=r.error;continue;}
        if(!r.allowed.includes(h.id)){s.waiting[h.actual]=r.blocked.find(b=>b.id===h.id)?.why??'Entrada no autorizada.';continue;}
        if(r.unknown.some(u=>u.a===h.id||u.b===h.id)||r.edges.some(e=>e.to===h.id)){s.waiting[h.actual]='Debe esperar: prioridad del otro vehículo o prioridad indeterminada.';continue;}
        const m=net.movements.find(m=>m.id===h.movementId)!,lane=net.lanes.find(l=>l.id===m.fromLane)!,out=net.lanes.find(l=>l.id===m.toLane)!;
        const path:Point[]=[dirPoint(lane.points[1],lane.points[0],temporalHeadDistance(c,a)),...m.points,dirPoint(out.points[0],out.points[1],large(a)?56:44)];
        if(s.active.some(p=>roundPathsConflict(path,p.path,margin(c,a,c.arrivals.find(x=>x.id===p.id)!)))){s.waiting[h.actual]='Trayectoria ocupada.';continue;}
        s.active.push(makePassage(c,a,m.id,s.time,path,c.speed));s.queues[h.role].shift();admit(s,h.actual);s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const id of q)if(!s.waiting[id])s.waiting[id]='Espera detrás de otro vehículo de su trayectoria.';
    if(s.clearanceSince!==null)s.note='Despeje del tramo: ambos sentidos detenidos.';
    const futureOpening=c.corridorOpenAt!==undefined&&c.corridorOpenAt>s.time;
    if(!futureOpening&&!s.active.length&&s.queues.some(q=>q.length)&&c.arrivals.every(a=>a.at<=s.time)&&s.time-s.lastProgress>=(c.signalMode==='alternating'?2*(c.greenSeconds+1)+2:2)){s.stalled=true;s.note='Sin avance posible con la configuración actual.';}
    return s;
}
export const temporalFinished=(c:TemporalConfig,s:TemporalState)=>s.completed.length===c.arrivals.length;

// Save inputs and the clock, not derived or untrusted reservations. Replaying
// reconstructs the exact state and enforces the same simulation invariants.
export function exportTemporal(c:TemporalConfig,s:TemporalState|null):string {
    const error=validateTemporal(c);if(error)throw Error(error);
    // v12 cross snapshots retain the original timing when imported. The internal
    // compatibility flag is derived from the format, not a serialized setting.
    const {legacyInitialReservation,...config}=c;
    return JSON.stringify({format:'qpp-temporal',schemaVersion:extendedCorridor(c)?18:c.roundMode==='adaptive'?17:specialTemporal(c)?16:reactiveFollowing(c)?15:c.downstream?.capacity!==undefined?14:c.arrivals.some(isInitial)?c.scene.layout==='cross'&&!legacyInitialReservation?13:12:c.roundMode==='sector'?11:c.arrivals.some(a=>a.changeTo!==undefined)?10:c.phases?9:c.downstream?8:c.kinematics?7:c.arrivals.some(a=>a.kind!==undefined)?6:c.scene.layout==='corridor'?5:c.scene.layout==='round'?(c.arrivals.some(a=>a.ringLane!==undefined)?4:3):c.scene.arms.length===4&&c.scene.laneCount===1&&!c.arrivals.some(a=>a.lane!==undefined)?1:2,config,time:s?.time??-1},null,2);
}
export function importTemporal(raw:string):{config:TemporalConfig;state:TemporalState|null} {
    if(raw.length>256000)throw Error('Archivo temporal demasiado grande.');
    const x=JSON.parse(raw);
    if(!x||x.format!=='qpp-temporal'||![1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18].includes(x.schemaVersion)||!Number.isInteger(x.time)||x.time< -1||x.time>300)throw Error('Formato o reloj temporal no admitido.');
    const error=validateTemporal(x.config);if(error)throw Error(error);
    const source=x.config as TemporalConfig;
    if(x.schemaVersion<14&&(x.schemaVersion>=12)!==source.arrivals.some(isInitial))throw Error('La ocupación inicial requiere el formato temporal v12 o v13.');
    if((x.schemaVersion===18)!==extendedCorridor(source))throw Error('Las colas en estrechamientos y la liberación de salida ferroviaria requieren el formato temporal v18.');
    if((x.schemaVersion===17)!==(source.roundMode==='adaptive'))throw Error('La circulación adaptativa requiere el formato temporal v17.');
    if((x.schemaVersion===16)!==specialTemporal(source))throw Error('Las fases transversales y grupos iniciales requieren el formato temporal v16.');
    if(x.schemaVersion<16&&(x.schemaVersion===15)!==reactiveFollowing(source))throw Error('El seguimiento reactivo requiere el formato temporal v15.');
    if(x.schemaVersion<15&&(x.schemaVersion===14)!==(source.downstream?.capacity!==undefined))throw Error('La capacidad de salida configurable requiere el formato temporal v14.');
    if(x.schemaVersion===13&&source.scene.layout!=='cross')throw Error('El formato temporal v13 requiere ocupación inicial en un cruce.');
    if(x.schemaVersion<12&&(x.schemaVersion===11)!==(source.roundMode==='sector'))throw Error('Las reservas por sectores requieren el formato temporal v11.');
    if(x.schemaVersion<12&&(x.schemaVersion===10)!==source.arrivals.some(a=>a.changeTo!==undefined))throw Error('Los cambios de carril requieren el formato temporal v10.');
    if(x.schemaVersion<10&&(x.schemaVersion===9)!==(source.phases!==undefined))throw Error('Las fases personalizadas requieren el formato temporal v9.');
    if(x.schemaVersion<9&&(x.schemaVersion===8)!==(source.downstream!==undefined))throw Error('Las retenciones requieren el formato temporal v8.');
    if(x.schemaVersion<8&&(x.schemaVersion===7)!==(source.kinematics!==undefined))throw Error('El perfil cinemático requiere el formato temporal v7.');
    if(x.schemaVersion<6&&source.arrivals.some(a=>a.kind!==undefined))throw Error('El tipo de participante requiere el formato temporal v6.');
    if(x.schemaVersion<6&&(x.schemaVersion===5)!==(source.scene.layout==='corridor'))throw Error('El formato temporal v5 requiere un tramo especial.');
    if(x.schemaVersion<6&&([3,4].includes(x.schemaVersion))!==(source.scene.layout==='round'))throw Error('Geometría no admitida por la versión del formato temporal.');
    if(x.schemaVersion===4&&source.scene.laneCount!==2)throw Error('El formato temporal v4 requiere dos carriles circulares.');
    if(![4,6,7,8,9,11,12,14,15,16,17].includes(x.schemaVersion)&&source.arrivals.some(a=>a.ringLane!==undefined))throw Error('El recorrido interior requiere el formato temporal v4.');
    if(x.schemaVersion===1&&(source.scene.arms.length!==4||source.scene.laneCount!==1||source.arrivals.some(a=>arrivalLane(a)!==0)))throw Error('Geometría no admitida por el formato temporal v1.');
    const scene=source.scene.layout==='corridor'?createCorridor(source.scene.corridor!.condition,source.scene.corridor!.orientation):createExercise(source.scene.layout,source.scene.arms,source.scene.laneCount,source.scene.lanesByArm);
    scene.entries=source.scene.entries.map(e=>({dir:e.dir,lane:e.lane,sign:e.sign,light:e.light,turns:[...e.turns]}));
    const config:TemporalConfig={scene,...(x.schemaVersion===12&&scene.layout==='cross'?{legacyInitialReservation:true as const}:{}),...(source.roundMode?{roundMode:source.roundMode}:{}),...(source.corridorMode?{corridorMode:source.corridorMode}:{}),arrivals:source.arrivals.map(a=>({id:a.id,dir:a.dir,...(a.lane!==undefined?{lane:a.lane}:{}),...(a.changeTo!==undefined?{changeTo:a.changeTo}:{}),...(isInitial(a)?{initial:a.initial}:{}),turn:a.turn,at:a.at,...(a.kind!==undefined?{kind:a.kind}:{}),...(a.exit!==undefined?{exit:a.exit}:{}),...(a.ringLane!==undefined?{ringLane:a.ringLane}:{})})),speed:source.speed,greenSeconds:source.greenSeconds,signalMode:source.signalMode,...(source.phases?{phases:source.phases.map(p=>({greenSeconds:p.greenSeconds,clearanceSeconds:p.clearanceSeconds,green:p.green.map(g=>({dir:g.dir,lane:g.lane})),...(p.walk!==undefined?{walk:[...p.walk]}:{})}))}:{}),...(source.downstream?{downstream:{holdSeconds:source.downstream.holdSeconds,...(source.downstream.capacity!==undefined?{capacity:source.downstream.capacity}:{}),blocks:source.downstream.blocks.map(b=>({dir:b.dir,from:b.from,until:b.until}))}}:{}),...(source.kinematics?{kinematics:{acceleration:source.kinematics.acceleration,braking:source.kinematics.braking,...(source.kinematics.following?{following:source.kinematics.following}:{})}}:{}),...(source.corridorOpenAt!==undefined?{corridorOpenAt:source.corridorOpenAt}:{})};
    let state:TemporalState|null=null;
    if(x.time>=0){state=initialTemporal(config);while(state.time<x.time){const next=stepTemporal(config,state);if(next.time===state.time)throw Error('El reloj supera el final de la simulación.');state=next;}}
    return {config,state};
}
