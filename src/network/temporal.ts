import { motionProfile, motionAt, type MotionProfile } from './kinematics';
import { createCorridor, solveCorridor, corridorMovement, corridorKinds, type CorridorCondition } from './corridor';
import { createExercise, buildExercise, solveTemporalHeads, validateExercise, entryCount, type NetworkExercise } from './configurable';
import { movementConflict, segmentDistance } from './geometry';
import type { Movement, Point } from './types';
import { crossing, kind, destination } from '../domain/constants';
import type { Kind, Turn } from '../domain/types';
export interface Arrival { id:string; dir:number; lane?:number; turn:Turn; at:number; exit?:number; ringLane?:'inner'; kind?:Kind; changeTo?:number }
// The first four indices retain the v1 order; inner lanes occupy indices 4–7.
export const temporalQueueIndex=(dir:number,lane=0)=>dir+4*lane;
export const temporalQueueCount=(scene:NetworkExercise,arrivals:Arrival[]=[])=>scene.layout==='corridor'?2:scene.layout==='round'?scene.arms.length:arrivals.some(temporalCrossing)?12:scene.laneCount===2?8:4;
export const arrivalLane=(a:Arrival)=>a.lane??0;
export const temporalCrossing=(a:Arrival)=>crossing(a);
export const arrivalQueue=(a:Arrival)=>temporalCrossing(a)?8+a.dir:temporalQueueIndex(a.dir,arrivalLane(a));
export const arrivalMovement=(a:Arrival)=>temporalCrossing(a)?`crossing-${a.dir}`:`move-${a.dir}-${arrivalLane(a)}-${a.turn}`;
export const temporalKinds=(scene:NetworkExercise):Kind[]=>scene.layout==='corridor'?corridorKinds:scene.layout==='round'?['car','moto','truck','ambulance']:['car','moto','truck','ambulance','bike','ped','cycle',...(scene.laneCount===1?['tram' as const]:[]),'urgent'];
export const arrivalTurns=(scene:NetworkExercise,a:Arrival):Turn[]=>temporalCrossing(a)||scene.layout==='corridor'?['straight']:(scene.entries.find(e=>e.dir===a.dir&&e.lane===(a.changeTo??arrivalLane(a)))?.turns??[]).filter(t=>kind(a)!=='tram'||t==='straight');
// Only markers, for drawing the permanent infrastructure and constructing the transverse lanes.
export function temporalInfrastructure(c:TemporalConfig,scene:NetworkExercise=c.scene):NetworkExercise {
    if(scene.layout!=='cross')return scene;
    const markers=new Map<string,NetworkExercise['vehicles'][number]>();
    for(const a of c.arrivals)if(temporalCrossing(a)||kind(a)==='tram'){
        const movementId=arrivalMovement(a);markers.set(movementId,{id:a.id,kind:kind(a),movementId});
    }
    return {...scene,vehicles:[...markers.values()]};
}
const mixed=(c:TemporalConfig)=>c.arrivals.some(a=>kind(a)!=='car');
const large=(a:Arrival)=>['truck','tram','ambulance','urgent'].includes(kind(a));
export const temporalHeadDistance=(c:TemporalConfig,a:Arrival)=>temporalCrossing(a)?24:c.scene.layout==='cross'&&c.arrivals.some(x=>temporalCrossing(x)&&x.dir===a.dir)?(large(a)?76:56):large(a)?36:24;
const passageSpeed=(c:TemporalConfig,a:Arrival)=>c.speed*(kind(a)==='ped'?.25:['bike','cycle'].includes(kind(a))?.5:1);
const margin=(c:TemporalConfig,a:Arrival,b:Arrival)=>large(a)||large(b)?64:40;
export const temporalMixedConflict=(c:TemporalConfig,a:Passage,b:Passage)=>roundPathsConflict(a.path,b.path,margin(c,c.arrivals.find(x=>x.id===a.id)!,c.arrivals.find(x=>x.id===b.id)!));

// Entrance and exit are always on the outer lane. An inner itinerary needs
// an outer sector before and after the two changes; at least three sectors.
export const roundSectorCount=(scene:NetworkExercise,dir:number,exit:number)=>(dir-exit+scene.arms.length)%scene.arms.length||scene.arms.length;
export const canUseInner=(scene:NetworkExercise,a:Arrival)=>scene.layout==='round'&&scene.laneCount===2&&Number.isInteger(a.exit)&&scene.arms.includes(a.dir)&&scene.arms.includes(a.exit!)&&roundSectorCount(scene,a.dir,a.exit!)>=3;
export interface ExitBlock { dir:number; from:number; until:number }
export interface Downstream { holdSeconds:number; blocks:ExitBlock[] }
export interface SignalPhase { green: {dir:number;lane:number}[]; greenSeconds:number; clearanceSeconds:number }
export interface TemporalConfig { roundMode?:'sector'; scene:NetworkExercise; arrivals:Arrival[]; speed:number; greenSeconds:number; signalMode:'fixed'|'alternating'|'sequential'|'custom'; phases?:SignalPhase[]; corridorOpenAt?:number; downstream?:Downstream; kinematics?:{acceleration:number;braking:number} }
export type RoundLegKind='entry'|'continue'|'inward'|'outward'|'exit';
export interface RoundLeg { kind:RoundLegKind; sector:number; path:Point[] }
export interface RoundStage { index:number; enteredAt:number; kind:RoundLegKind; sector:number }
export interface RoundShift { id:string; sector:number; direction:'inward'|'outward'; start:number; end:number }
export interface Passage { round?:RoundStage; id:string; movementId:string; start:number; end:number; path:Point[]; motion?:MotionProfile }
export interface Approach { from:number; to:number; start:number; motion?:MotionProfile }
export interface LaneShift { id:string; dir:number; from:number; to:number; distance:number; start:number; end:number }
export interface TemporalState { roundShifts?:RoundShift[]; laneShifts?:LaneShift[]; time:number; queues:string[][]; active:Passage[]; completed:Passage[]; phase:number; phaseSince:number; clearanceSince:number|null; note:string; waiting:Record<string,string>; lastProgress:number; stalled:boolean; approaches?:Record<string,Approach> }
const length=(p:Point[])=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
const queueFor=(c:TemporalConfig,a:Arrival)=>c.scene.layout==='corridor'?a.dir/2:c.scene.layout==='round'?a.dir:arrivalQueue(a);
// Lane changes are explicit requests, completed only after a two-tick lateral reservation.
const shiftPending=(a:Arrival,s:TemporalState)=>a.changeTo!==undefined&&!s.laneShifts?.some(x=>x.id===a.id&&x.end<=s.time);
export function effectiveArrival(a:Arrival,s:TemporalState):Arrival {
    if(a.changeTo===undefined||shiftPending(a,s))return a;
    const {changeTo,...rest}=a;return {...rest,lane:changeTo};
}
export const currentLaneShift=(s:TemporalState,id:string)=>s.laneShifts?.find(x=>x.id===id&&x.start<=s.time&&s.time<x.end);
const reservedShift=(s:TemporalState,dir:number)=>s.laneShifts?.find(x=>x.dir===dir&&x.start<=s.time&&s.time<x.end);
const gapFor=(c:TemporalConfig)=>mixed(c)?76:44;
const profileFor=(c:TemporalConfig,a:Arrival,d:number)=>motionProfile(d,passageSpeed(c,a),c.kinematics!.acceleration,c.kinematics!.braking);
export function passageProgress(p:Passage,time:number):number {
    return p.motion?motionAt(p.motion,time-p.start).distance/p.motion.distance:Math.max(0,Math.min(1,(time-p.start)/(p.end-p.start)));
}
export function passageSpeedAt(p:Passage,time:number):number {
    return p.motion?motionAt(p.motion,time-p.start).speed:time>=p.start&&time<p.end?length(p.path)/(p.end-p.start):0;
}
function makePassage(c:TemporalConfig,a:Arrival,movementId:string,start:number,path:Point[],legacySpeed:number):Passage {
    const distance=length(path);
    const motion=c.kinematics?profileFor(c,a,distance):undefined;
    return {id:a.id,movementId,start,end:start+(motion?.duration??Math.max(1,Math.ceil(distance/legacySpeed))),path,...(motion?{motion}:{})};
}
export function approachPosition(a:Approach,time:number):{distance:number;speed:number} {
    const p=a.motion?motionAt(a.motion,time-a.start):{distance:0,speed:0};
    return {distance:a.from-p.distance,speed:p.speed};
}
function ready(c:TemporalConfig,s:TemporalState,a:Arrival):boolean {
    if(shiftPending(a,s))return false;
    if(!c.kinematics)return true;
    const p=s.approaches?.[a.id];if(!p)return false;
    return (!p.motion||s.time>=p.start+p.motion.duration)&&Math.abs(p.to-temporalHeadDistance(c,a))<1e-7;
}
/** Each incoming queue advances towards fixed, rest-to-rest targets, based on
 * the leader's current position, not its predicted future position. No target
 * moves backwards; a reserved predecessor holds the first slot until clear. */
function advanceApproaches(c:TemporalConfig,s:TemporalState):void {
    if(!c.kinematics)return;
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
            if([...q,...dest].some(v=>map[v].motion&&s.time<map[v].start+map[v].motion!.duration))continue;
            if(pos<temporalHeadDistance(c,a)+48-1e-7||dest.some(v=>pos-approachPosition(map[v],s.time).distance<gap-1e-7))continue;
            if([lane,a.changeTo!].some(l=>length(lanes.find(p=>p.id===`in-${dir}-${l}`)!.points)<pos+20))continue;
            (s.laneShifts??(s.laneShifts=[])).push({id,dir,from:lane,to:a.changeTo!,distance:pos,start:s.time,end:s.time+2});
            s.waiting[id]='Cambio de carril en curso: ambos carriles reservados.';s.lastProgress=s.time;break;
        }
    }
}
function admit(s:TemporalState,id:string):void {if(s.approaches)delete s.approaches[id];}
const dirPoint=(a:Point,b:Point,d:number):Point=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l];};
/** A single conservative downstream slot per exit arm, not per lane. */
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
function downstreamWait(c:TemporalConfig,s:TemporalState,a:Arrival,p:Passage):string|undefined {
    const dir=temporalExit(c,a),d=c.downstream;if(!d||dir===undefined)return;
    const o=downstreamOccupancy(c,s,dir);
    // Do not admit a route that would overlap an already scheduled blockage,
    // including the downstream holding interval. Existing reservations never revoke.
    if(d.blocks.some(b=>b.dir===dir&&b.from<p.end+d.holdSeconds&&b.until>s.time))return 'Salida retenida o con retención prevista: no hay espacio para salir.';
    if(o.reserved.length||o.held.length)return 'Salida ocupada o reservada por otro vehículo.';
}
function futureDownstreamRelease(c:TemporalConfig,s:TemporalState):boolean {
    if(!c.downstream)return false;
    const dirs=new Set(s.queues.filter(q=>q.length).map(q=>temporalExit(c,c.arrivals.find(a=>a.id===q[0])!)));
    return c.downstream.blocks.some(b=>dirs.has(b.dir)&&b.until>s.time)||[...dirs].some(d=>d!==undefined&&downstreamOccupancy(c,s,d).held.length>0);
}
export function temporalDownstreamDefault():TemporalConfig {
    const c=temporalDefault();c.scene.entries.forEach(e=>e.light=e.dir%2?'red':'green');
    return {...c,downstream:{holdSeconds:8,blocks:[{dir:2,from:0,until:20}]},arrivals:[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0},{id:'C',dir:0,turn:'straight',at:2},{id:'D',dir:0,turn:'straight',at:4}]};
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
export const temporalCorridorConditions:CorridorCondition[]=['merge','work0','work1','workStop','slope0','slope1','railOpen','railClosed','railMoving','railJam0','railJam1','changeLeft','changeRight'];
export function temporalCorridorDefault():TemporalConfig {
    return {...temporalDefault(),scene:createCorridor('work0'),signalMode:'alternating',arrivals:Array.from({length:6},(_,i)=>({id:'ABCDEF'[i],dir:i%2*2,turn:'straight',at:i*2}))};
}
function validateTemporalCorridor(c:TemporalConfig):string|null {
    const condition=c.scene.corridor!.condition;
    if(!temporalCorridorConditions.includes(condition))return 'El encuentro con vehículos ya dentro o marcha atrás no se admite aún en simulación temporal.';
    if(c.signalMode!=='fixed'&&!(c.signalMode==='alternating'&&['work0','work1','workStop'].includes(condition)))return 'Solo las obras admiten fases alternas en tramos especiales.';
    if(c.corridorOpenAt!==undefined&&(!['railClosed','railMoving'].includes(condition)||!Number.isInteger(c.corridorOpenAt)||c.corridorOpenAt<0||c.corridorOpenAt>120))return 'La apertura programada requiere una barrera inicialmente cerrada o en movimiento y un instante entre 0 y 120 s.';
    if(!Array.isArray(c.arrivals)||c.arrivals.length<1||c.arrivals.length>16||c.arrivals.some(a=>!a||typeof a.id!=='string'||!/^[A-P]$/.test(a.id)||![0,2].includes(a.dir)||a.turn!=='straight'||!Number.isInteger(a.at)||a.at<0||a.at>120||a.lane!==undefined&&a.lane!==0||a.exit!==undefined||a.ringLane!==undefined)||new Set(c.arrivals.map(a=>a.id)).size!==c.arrivals.length)return 'Se admiten de 1 a 16 llegadas válidas por las dos trayectorias.';
    return null;
}
export function validateTemporal(value:unknown):string|null {
    if(!value||typeof value!=='object'||Array.isArray(value))return 'Formato temporal no válido.';
    const c=value as TemporalConfig,s=c.scene;
    try {
    if(validateExercise(s)||!['cross','round','corridor'].includes(s.layout)||(s.layout!=='corridor'&&s.arms.length<3)||s.skew||s.sequence||s.vehicles.length||s.agent&&s.agent!=='none'||s.unpavedArms?.length||s.blockedExits?.length||s.entries.some(e=>e.temporaryClosed||!['none','red','green'].includes(e.light)))return 'Simulación: cruce recto, glorieta o tramo especial compatible.';
    if(!['fixed','alternating','sequential','custom'].includes(c.signalMode)||!Number.isInteger(c.greenSeconds)||c.greenSeconds<3||c.greenSeconds>60||!Number.isFinite(c.speed)||c.speed<20||c.speed>80)return 'Parámetros temporales no admitidos.';
    if(c.signalMode==='custom'){
        if(s.layout!=='cross'||!Array.isArray(c.phases)||c.phases.length<1||c.phases.length>8||c.phases.some(p=>!p||!Number.isInteger(p.greenSeconds)||p.greenSeconds<3||p.greenSeconds>60||!Number.isInteger(p.clearanceSeconds)||p.clearanceSeconds<1||p.clearanceSeconds>30||!Array.isArray(p.green)||p.green.length<1||p.green.length>8||p.green.some(g=>!g||!s.entries.some(e=>e.dir===g.dir&&e.lane===g.lane))||new Set(p.green.map(g=>`${g.dir}-${g.lane}`)).size!==p.green.length||p.green.some(g=>g.dir%2!==p.green[0].dir%2)))return 'Fases personalizadas: 1–8 fases, verde de 3–60 s, despeje de 1–30 s y carriles existentes de un mismo eje por fase.';
    }else if(c.phases!==undefined)return 'Las fases personalizadas requieren el modo personalizado.';
    if(c.kinematics!==undefined&&(!c.kinematics||typeof c.kinematics!=='object'||Array.isArray(c.kinematics)||![c.kinematics.acceleration,c.kinematics.braking].every(x=>Number.isFinite(x)&&x>=2&&x<=40)))return 'Aceleración y frenado: entre 2 y 40 unidades/s².';
    if(c.roundMode!==undefined&&(c.roundMode!=='sector'||s.layout!=='round'||s.laneCount!==2||!c.kinematics))return 'Reservas por sectores: requiere una glorieta de dos carriles con aceleración y frenado.';
    if(c.downstream!==undefined){const d=c.downstream;if(s.layout==='corridor'||!d||typeof d!=='object'||Array.isArray(d)||!Number.isInteger(d.holdSeconds)||d.holdSeconds<0||d.holdSeconds>60||!Array.isArray(d.blocks)||d.blocks.length>16||d.blocks.some(b=>!b||!Number.isInteger(b.dir)||!s.arms.includes(b.dir)||!Number.isInteger(b.from)||!Number.isInteger(b.until)||b.from<0||b.until>300||b.from>=b.until))return 'Retenciones: solo cruces y glorietas; hasta 16 intervalos de 0 a 300 s y permanencia de 0 a 60 s.';}
    if(!Array.isArray(c.arrivals)||c.arrivals.some(a=>!a||a.kind!==undefined&&!temporalKinds(s).includes(a.kind)))return 'Tipo de participante no admitido en esta geometría.';
    if(c.arrivals.some(a=>a.changeTo!==undefined)){
        if(s.layout!=='cross'||!c.kinematics||c.arrivals.some(a=>temporalCrossing(a)||['tram','urgent'].includes(kind(a))))return 'Cambio de carril: requiere cruce con aceleración y frenado, sin pasos transversales, tranvías ni servicios urgentes.';
        if(c.arrivals.some(a=>a.changeTo!==undefined&&(!['car','moto','truck'].includes(kind(a))||entryCount(s,a.dir)!==2||!Number.isInteger(a.changeTo)||![0,1].includes(a.changeTo)||a.changeTo===arrivalLane(a))))return 'Cambio de carril: coche, moto o camión; dos carriles contiguos y distintos en el mismo acceso.';
    }
    if(s.layout==='corridor')return validateTemporalCorridor(c);
    if(c.arrivals.some(a=>temporalCrossing(a)||['urgent','tram'].includes(kind(a)))&&(c.signalMode!=='fixed'||s.entries.some(e=>e.light!=='none')))return 'Los pasos transversales, tranvías y servicios urgentes requieren un cruce sin semáforos en esta versión.';
    if(c.arrivals.some(a=>['urgent','tram'].includes(kind(a)))&&s.entries.some(e=>e.sign!=='none'))return 'Los tranvías y servicios urgentes requieren un cruce sin señalización en esta versión.';
    if(c.arrivals.some(a=>temporalCrossing(a)&&c.arrivals.some(b=>temporalCrossing(b)&&a.dir===b.dir&&kind(a)!==kind(b))))return 'Utiliza un único tipo de paso transversal por acceso.';
    if(c.corridorOpenAt!==undefined)return 'Apertura programada solo para pasos a nivel.';
    if(s.layout==='round'&&c.signalMode!=='fixed')return 'La simulación de glorietas no admite semáforos.';
    if(c.signalMode==='fixed'&&s.entries.some(e=>e.light!=='none')&&!s.entries.every(e=>['red','green'].includes(e.light)&&s.entries.every(x=>x.dir%2===e.dir%2?x.light===e.light:x.light!==e.light)))return 'Usa una fase fija coherente (dos sentidos opuestos) o sin semáforos.';
    if(!Array.isArray(c.arrivals)||c.arrivals.length<1||c.arrivals.length>16||c.arrivals.some(a=>!a||typeof a!=='object'||typeof a.id!=='string')||new Set(c.arrivals.map(a=>a.id)).size!==c.arrivals.length||c.arrivals.some(a=>!/^[A-P]$/.test(a.id)||!Number.isInteger(a.dir)||a.dir<0||a.dir>(s.layout==='round'?5:3)||!s.arms.includes(a.dir)||(a.lane!==undefined&&!Number.isInteger(a.lane))||!Number.isInteger(a.at)||a.at<0||a.at>120||!Number.isInteger(arrivalLane(a))||arrivalLane(a)<0||arrivalLane(a)>=entryCount(s,a.dir)||!arrivalTurns(s,a).includes(a.turn)||temporalCrossing(a)&&arrivalLane(a)!==0||(s.layout==='round'?(!Number.isInteger(a.exit)||!s.arms.includes(a.exit!)):a.exit!==undefined)))return 'Se admiten de 1 a 16 llegadas válidas, entre 0 y 120 s.';
    if(c.arrivals.some(a=>a.ringLane!==undefined&&(a.ringLane!=='inner'||!canUseInner(s,a))))return 'El recorrido interior requiere una glorieta de dos carriles y al menos tres sectores.';
    return null;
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
    if(temporalFinished(c,previous)||previous.stalled||previous.time>=300)return structuredClone(previous);
    if(c.scene.layout==='corridor')return stepCorridor(c,previous);
    if(c.scene.layout==='round')return c.roundMode==='sector'?stepRoundSectors(c,previous):stepRound(c,previous);
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    finishLaneShifts(s);
    for(const a of c.arrivals.filter(a=>a.at===s.time)){s.queues[arrivalQueue(a)].push(a.id);s.lastProgress=s.time;}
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
    if(c.downstream&&(c.downstream.blocks.some(b=>b.until===s.time)||s.completed.some(p=>p.end+c.downstream!.holdSeconds===s.time)))s.lastProgress=s.time;
    advanceApproaches(c,s);
    startLaneShifts(c,s);
    const scene=temporalScene(c,s),net=buildExercise(temporalInfrastructure(c,scene)).network;
    const arrivals=new Map(c.arrivals.map(a=>[a.id,effectiveArrival(a,s)]));
    const heads=s.queues.flatMap((q,k)=>q.length&&!shiftPending(arrivals.get(q[0])!,s)&&!reservedShift(s,arrivals.get(q[0])!.dir)?[{id:'ABCDEFGHIJKL'[k],actual:q[0],queue:k,movementId:arrivalMovement(arrivals.get(q[0])!),kind:kind(arrivals.get(q[0])!)}]:[]);
    scene.vehicles=heads.map(({id,movementId,kind})=>({id,movementId,kind}));
    const result=solveTemporalHeads(scene);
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
        const lane=net.lanes.find(l=>l.id===m.fromLane)!,exit=net.lanes.find(l=>l.id===m.toLane)!;
        const departure=temporalCrossing(a)?24:c.arrivals.some(x=>temporalCrossing(x)&&Number(m.toLane.split('-')[1])===x.dir)?(large(a)?76:56):large(a)?56:44;
        const path:Point[]=[dirPoint(lane.points[1],lane.points[0],temporalHeadDistance(c,a)),...m.points,dirPoint(exit.points[0],exit.points[1],departure)];
        const passage=makePassage(c,a,m.id,s.time,path,passageSpeed(c,a));
        const downstream=downstreamWait(c,s,a,passage);if(downstream){s.waiting[h.actual]=downstream;continue;}
        if(s.active.some(p=>mixed(c)?temporalMixedConflict(c,passage,p):conflicts(m,p))){s.waiting[h.actual]='Trayectoria ocupada por un participante en movimiento.';if(!mixed(c))s.waiting[h.actual]='Trayectoria ocupada por un vehículo en movimiento.';continue;}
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
        const a=lane(`ring-${(d+1)%n}`).at(-1)!,b=lane(`inner-${d}`)[0];
        const ra=Math.hypot(...a),rb=Math.hypot(...b),theta=Math.atan2(a[1],a[0]);
        const delta=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);
        return Array.from({length:25},(_,i):Point=>{const t=i/24,r=ra+(rb-ra)*t*t*(3-2*t),angle=theta+delta*t;return i===0?a:i===24?b:[r*Math.cos(angle),r*Math.sin(angle)];});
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
    for(const a of c.arrivals.filter(a=>a.at===s.time)){s.queues[a.dir].push(a.id);s.lastProgress=s.time;}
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
    return time>=p.end?[last,last]:p.path;
}
function stepRoundSectors(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    const byId=new Map(c.arrivals.map(a=>[a.id,a]));
    const legs=new Map(c.arrivals.map(a=>[a.id,roundTemporalLegs(c,a)]));
    for(const p of s.active.filter(p=>p.round!.kind==='exit'&&p.end<=s.time)){
        s.completed.push({id:p.id,movementId:p.movementId,start:p.round!.enteredAt,end:p.end,path:roundTemporalPath(c,byId.get(p.id)!)});
        s.lastProgress=s.time;
    }
    s.active=s.active.filter(p=>p.round!.kind!=='exit'||p.end>s.time);
    for(const a of c.arrivals.filter(a=>a.at===s.time)){s.queues[a.dir].push(a.id);s.lastProgress=s.time;}
    if(s.active.some(p=>p.end>=s.time)||c.downstream?.blocks.some(b=>b.until===s.time)||s.completed.some(p=>p.end+(c.downstream?.holdSeconds??0)===s.time))s.lastProgress=s.time;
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
    const futureRelease=c.downstream?.blocks.some(b=>b.until>s.time)||s.completed.some(p=>p.end+(c.downstream?.holdSeconds??0)>s.time);
    if(!futureRelease&&s.active.every(p=>p.end<=s.time)&&c.arrivals.every(a=>a.at<=s.time)&&!temporalFinished(c,s)&&s.time-s.lastProgress>=2){
        s.stalled=true;s.note='Sin avance posible en los sectores actuales. No se fuerza un cambio de carril.';
    }
    return s;
}
function stepCorridor(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    if(s.completed.length!==previous.completed.length)s.lastProgress=s.time;
    for(const a of c.arrivals.filter(a=>a.at===s.time)){s.queues[a.dir/2].push(a.id);s.lastProgress=s.time;}
    if(c.signalMode==='alternating'){
        if(s.clearanceSince===null&&s.time-s.phaseSince>=c.greenSeconds)s.clearanceSince=s.time;
        if(s.clearanceSince!==null){
            if(s.active.length||previous.active.length)s.clearanceSince=s.time;
            else if(s.time>s.clearanceSince){s.clearanceSince=null;s.phase=1-s.phase;s.phaseSince=s.time;}
        }
    }
    if(c.corridorOpenAt===s.time)s.lastProgress=s.time;
    advanceApproaches(c,s);
    const scene=temporalScene(c,s),net=buildExercise(scene).network;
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
    return JSON.stringify({format:'qpp-temporal',schemaVersion:c.roundMode==='sector'?11:c.arrivals.some(a=>a.changeTo!==undefined)?10:c.phases?9:c.downstream?8:c.kinematics?7:c.arrivals.some(a=>a.kind!==undefined)?6:c.scene.layout==='corridor'?5:c.scene.layout==='round'?(c.arrivals.some(a=>a.ringLane!==undefined)?4:3):c.scene.arms.length===4&&c.scene.laneCount===1&&!c.arrivals.some(a=>a.lane!==undefined)?1:2,config:c,time:s?.time??-1},null,2);
}
export function importTemporal(raw:string):{config:TemporalConfig;state:TemporalState|null} {
    if(raw.length>256000)throw Error('Archivo temporal demasiado grande.');
    const x=JSON.parse(raw);
    if(!x||x.format!=='qpp-temporal'||![1,2,3,4,5,6,7,8,9,10,11].includes(x.schemaVersion)||!Number.isInteger(x.time)||x.time< -1||x.time>300)throw Error('Formato o reloj temporal no admitido.');
    const error=validateTemporal(x.config);if(error)throw Error(error);
    const source=x.config as TemporalConfig;
    if((x.schemaVersion===11)!==(source.roundMode==='sector'))throw Error('Las reservas por sectores requieren el formato temporal v11.');
    if((x.schemaVersion===10)!==source.arrivals.some(a=>a.changeTo!==undefined))throw Error('Los cambios de carril requieren el formato temporal v10.');
    if(x.schemaVersion<10&&(x.schemaVersion===9)!==(source.phases!==undefined))throw Error('Las fases personalizadas requieren el formato temporal v9.');
    if(x.schemaVersion<9&&(x.schemaVersion===8)!==(source.downstream!==undefined))throw Error('Las retenciones requieren el formato temporal v8.');
    if(x.schemaVersion<8&&(x.schemaVersion===7)!==(source.kinematics!==undefined))throw Error('El perfil cinemático requiere el formato temporal v7.');
    if(x.schemaVersion<6&&source.arrivals.some(a=>a.kind!==undefined))throw Error('El tipo de participante requiere el formato temporal v6.');
    if(x.schemaVersion<6&&(x.schemaVersion===5)!==(source.scene.layout==='corridor'))throw Error('El formato temporal v5 requiere un tramo especial.');
    if(x.schemaVersion<6&&([3,4].includes(x.schemaVersion))!==(source.scene.layout==='round'))throw Error('Geometría no admitida por la versión del formato temporal.');
    if(x.schemaVersion===4&&source.scene.laneCount!==2)throw Error('El formato temporal v4 requiere dos carriles circulares.');
    if(![4,6,7,8,9,11].includes(x.schemaVersion)&&source.arrivals.some(a=>a.ringLane!==undefined))throw Error('El recorrido interior requiere el formato temporal v4.');
    if(x.schemaVersion===1&&(source.scene.arms.length!==4||source.scene.laneCount!==1||source.arrivals.some(a=>arrivalLane(a)!==0)))throw Error('Geometría no admitida por el formato temporal v1.');
    const scene=source.scene.layout==='corridor'?createCorridor(source.scene.corridor!.condition,source.scene.corridor!.orientation):createExercise(source.scene.layout,source.scene.arms,source.scene.laneCount,source.scene.lanesByArm);
    scene.entries=source.scene.entries.map(e=>({dir:e.dir,lane:e.lane,sign:e.sign,light:e.light,turns:[...e.turns]}));
    const config:TemporalConfig={scene,...(source.roundMode?{roundMode:source.roundMode}:{}),arrivals:source.arrivals.map(a=>({id:a.id,dir:a.dir,...(a.lane!==undefined?{lane:a.lane}:{}),...(a.changeTo!==undefined?{changeTo:a.changeTo}:{}),turn:a.turn,at:a.at,...(a.kind!==undefined?{kind:a.kind}:{}),...(a.exit!==undefined?{exit:a.exit}:{}),...(a.ringLane!==undefined?{ringLane:a.ringLane}:{})})),speed:source.speed,greenSeconds:source.greenSeconds,signalMode:source.signalMode,...(source.phases?{phases:source.phases.map(p=>({greenSeconds:p.greenSeconds,clearanceSeconds:p.clearanceSeconds,green:p.green.map(g=>({dir:g.dir,lane:g.lane}))}))}:{}),...(source.downstream?{downstream:{holdSeconds:source.downstream.holdSeconds,blocks:source.downstream.blocks.map(b=>({dir:b.dir,from:b.from,until:b.until}))}}:{}),...(source.kinematics?{kinematics:{acceleration:source.kinematics.acceleration,braking:source.kinematics.braking}}:{}),...(source.corridorOpenAt!==undefined?{corridorOpenAt:source.corridorOpenAt}:{})};
    let state:TemporalState|null=null;
    if(x.time>=0){state=initialTemporal(config);while(state.time<x.time){const next=stepTemporal(config,state);if(next.time===state.time)throw Error('El reloj supera el final de la simulación.');state=next;}}
    return {config,state};
}
