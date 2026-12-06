import { createCorridor, solveCorridor, corridorMovement, corridorKinds, type CorridorCondition } from './corridor';
import { createExercise, buildExercise, solveTemporalHeads, validateExercise, entryCount, type NetworkExercise } from './configurable';
import { movementConflict, segmentDistance } from './geometry';
import type { Movement, Point } from './types';
import { crossing, kind } from '../domain/constants';
import type { Kind, Turn } from '../domain/types';
export interface Arrival { id:string; dir:number; lane?:number; turn:Turn; at:number; exit?:number; ringLane?:'inner'; kind?:Kind }
// The first four indices retain the v1 order; inner lanes occupy indices 4–7.
export const temporalQueueIndex=(dir:number,lane=0)=>dir+4*lane;
export const temporalQueueCount=(scene:NetworkExercise,arrivals:Arrival[]=[])=>scene.layout==='corridor'?2:scene.layout==='round'?scene.arms.length:arrivals.some(temporalCrossing)?12:scene.laneCount===2?8:4;
export const arrivalLane=(a:Arrival)=>a.lane??0;
export const temporalCrossing=(a:Arrival)=>crossing(a);
export const arrivalQueue=(a:Arrival)=>temporalCrossing(a)?8+a.dir:temporalQueueIndex(a.dir,arrivalLane(a));
export const arrivalMovement=(a:Arrival)=>temporalCrossing(a)?`crossing-${a.dir}`:`move-${a.dir}-${arrivalLane(a)}-${a.turn}`;
export const temporalKinds=(scene:NetworkExercise):Kind[]=>scene.layout==='corridor'?corridorKinds:scene.layout==='round'?['car','moto','truck','ambulance']:['car','moto','truck','ambulance','bike','ped','cycle',...(scene.laneCount===1?['tram' as const]:[]),'urgent'];
export const arrivalTurns=(scene:NetworkExercise,a:Arrival):Turn[]=>temporalCrossing(a)||scene.layout==='corridor'?['straight']:(scene.entries.find(e=>e.dir===a.dir&&e.lane===arrivalLane(a))?.turns??[]).filter(t=>kind(a)!=='tram'||t==='straight');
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
export interface TemporalConfig { scene:NetworkExercise; arrivals:Arrival[]; speed:number; greenSeconds:number; signalMode:'fixed'|'alternating'|'sequential'; corridorOpenAt?:number }
export interface Passage { id:string; movementId:string; start:number; end:number; path:Point[] }
export interface TemporalState { time:number; queues:string[][]; active:Passage[]; completed:Passage[]; phase:number; phaseSince:number; clearanceSince:number|null; note:string; waiting:Record<string,string>; lastProgress:number; stalled:boolean }
const length=(p:Point[])=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
const dirPoint=(a:Point,b:Point,d:number):Point=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l];};
export function temporalDefault():TemporalConfig {
    return {scene:createExercise('cross'),arrivals:[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0},{id:'C',dir:0,turn:'right',at:2},{id:'D',dir:1,turn:'straight',at:3}],speed:40,greenSeconds:8,signalMode:'fixed'};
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
    if(!['fixed','alternating','sequential'].includes(c.signalMode)||!Number.isInteger(c.greenSeconds)||c.greenSeconds<3||c.greenSeconds>60||!Number.isFinite(c.speed)||c.speed<20||c.speed>80)return 'Parámetros temporales no admitidos.';
    if(!Array.isArray(c.arrivals)||c.arrivals.some(a=>!a||a.kind!==undefined&&!temporalKinds(s).includes(a.kind)))return 'Tipo de participante no admitido en esta geometría.';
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
    return {time:-1,queues:Array.from({length:temporalQueueCount(c.scene,c.arrivals)},()=>[]),active:[],completed:[],phase:c.scene.layout==='corridor'&&c.scene.corridor!.condition==='work1'?1:0,phaseSince:0,clearanceSince:null,note:'Preparado',waiting:{},lastProgress:-1,stalled:false};
}
export function temporalScene(c:TemporalConfig,s:TemporalState):NetworkExercise {
    const scene=structuredClone(c.scene);
    if(scene.layout==='corridor'){
        if(c.signalMode==='alternating'&&s.time>=0)scene.corridor!.condition=s.clearanceSince!==null?'workStop':`work${s.phase}` as CorridorCondition;
        else if(c.corridorOpenAt!==undefined&&s.time>=c.corridorOpenAt)scene.corridor!.condition='railOpen';
        return scene;
    }
    if(c.signalMode!=='fixed')scene.entries.forEach(e=>e.light=s.clearanceSince!==null?'red':(c.signalMode==='sequential'?e.dir===c.scene.arms[s.phase]:e.dir%2===s.phase)?'green':'red');
    return scene;
}
export function stepTemporal(c:TemporalConfig,previous:TemporalState):TemporalState {
    if(temporalFinished(c,previous)||previous.stalled||previous.time>=300)return structuredClone(previous);
    if(c.scene.layout==='corridor')return stepCorridor(c,previous);
    if(c.scene.layout==='round')return stepRound(c,previous);
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    for(const a of c.arrivals.filter(a=>a.at===s.time)){s.queues[arrivalQueue(a)].push(a.id);s.lastProgress=s.time;}
    if(s.completed.length!==previous.completed.length)s.lastProgress=s.time;
    if(c.signalMode!=='fixed'){
        if(s.clearanceSince===null&&s.time-s.phaseSince>=c.greenSeconds)s.clearanceSince=s.time;
        if(s.clearanceSince!==null){
            // No new entry during clearance; one teaching tick after the last reservation ends.
            if(s.active.length||previous.active.length)s.clearanceSince=s.time;
            else if(s.time>s.clearanceSince){s.clearanceSince=null;s.phase=(s.phase+1)%(c.signalMode==='sequential'?c.scene.arms.length:2);s.phaseSince=s.time;}
        }
    }
    const scene=temporalScene(c,s),net=buildExercise(temporalInfrastructure(c,scene)).network;
    const arrivals=new Map(c.arrivals.map(a=>[a.id,a]));
    const heads=s.queues.flatMap((q,k)=>q.length?[{id:'ABCDEFGHIJKL'[k],actual:q[0],queue:k,movementId:arrivalMovement(arrivals.get(q[0])!),kind:kind(arrivals.get(q[0])!)}]:[]);
    scene.vehicles=heads.map(({id,movementId,kind})=>({id,movementId,kind}));
    const result=solveTemporalHeads(scene);
    if(result.error!==undefined){s.note='El modelo no puede evaluar esta situación: '+result.error;for(const h of heads)s.waiting[h.actual]=s.note;return s;}
    // Unknown pairs are not assigned an artificial priority. Known independent
    // sources of the precedence graph may still enter, subject to reservations.
    const ambiguous=new Set(result.unknown.flatMap(u=>[u.a,u.b]));
    const moves=new Map(net.movements.map(m=>[m.id,m]));
    const conflicts=(m:Movement,p:Passage)=>movementConflict(m,moves.get(p.movementId)!,40)!=='none';
    for(const h of heads){
        if(!result.allowed.includes(h.id)){s.waiting[h.actual]=result.blocked.find(b=>b.id===h.id)?.why??'Entrada no autorizada.';continue;}
        if(ambiguous.has(h.id)){s.waiting[h.actual]='Conflicto sin prioridad determinada.';continue;}
        if(result.edges.some(e=>e.to===h.id)){s.waiting[h.actual]='Debe ceder el paso a otro vehículo.';continue;}
        // A STOP head must wait at least one tick after reaching the queue head.
        if(result.stops.includes(h.id)&&previous.queues[h.queue][0]!==h.actual){s.waiting[h.actual]='Detención obligatoria (STOP).';continue;}
        const m=moves.get(h.movementId)!,a=arrivals.get(h.actual)!;
        const lane=net.lanes.find(l=>l.id===m.fromLane)!,exit=net.lanes.find(l=>l.id===m.toLane)!;
        const departure=temporalCrossing(a)?24:c.arrivals.some(x=>temporalCrossing(x)&&Number(m.toLane.split('-')[1])===x.dir)?(large(a)?76:56):large(a)?56:44;
        const path:Point[]=[dirPoint(lane.points[1],lane.points[0],temporalHeadDistance(c,a)),...m.points,dirPoint(exit.points[0],exit.points[1],departure)];
        const passage:Passage={id:h.actual,movementId:m.id,start:s.time,end:s.time+Math.max(1,Math.ceil(length(path)/passageSpeed(c,a))),path};
        if(s.active.some(p=>mixed(c)?temporalMixedConflict(c,passage,p):conflicts(m,p))){s.waiting[h.actual]='Trayectoria ocupada por un participante en movimiento.';if(!mixed(c))s.waiting[h.actual]='Trayectoria ocupada por un vehículo en movimiento.';continue;}
        // Never introduce an arbitrary precedence for unresolved pairs.
        if(heads.some(other=>other.id!==h.id&&ambiguous.has(other.id)&&movementConflict(m,moves.get(other.movementId)!,mixed(c)?64:40)!=='none')){s.waiting[h.actual]='Conflicto próximo sin resolver.';continue;}
        s.active.push(passage);s.queues[h.queue].shift();s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const id of q)if(!s.waiting[id])s.waiting[id]='Espera detrás de otro vehículo de su carril.';
    if(s.clearanceSince!==null)s.note='Fase de despeje: todos en rojo.';
    // After the final arrival and all active reservations clear, a full signal
    // cycle without progress is sufficient to detect a persistent wait. Fixed
    // signals need two ticks (including the teaching STOP dwell).
    const patience=c.signalMode==='fixed'?2:(c.signalMode==='sequential'?c.scene.arms.length:2)*(c.greenSeconds+1)+2;
    if(!s.active.length&&s.queues.some(q=>q.length)&&c.arrivals.every(a=>a.at<=s.time)&&s.time-s.lastProgress>=patience){s.stalled=true;s.note='Sin avance posible con la configuración actual. No se asigna prioridad arbitraria.';}

    return s;
}
/** Complete route: outer entry, optional inward/outward changes, outer exit. */
export function roundTemporalPath(c:TemporalConfig,a:Arrival):Point[] {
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
    let d=a.dir,inside=false;
    for(let i=0;i<sectors;i++){
        append(lane(`${inside?'inner':'ring'}-${d}`));d=(d+n-1)%n;
        if(i===sectors-1){append(move(`round-${d}-exit`));append([out[1]]);return path;}
        if(inner&&i===0){append(inward(d));inside=true;}
        else if(inner&&i===sectors-2){append(move(`round-${d}-outward`));inside=false;}
        else append(move(`round-${d}-${inside?'inner-continue':'continue'}`));
    }
    throw Error('Salida no alcanzable.');
}
/** Slice the path at the rear clearance point; traversed segments are released. */
export function remainingRoundPath(p:Passage,time:number,rear=24):Point[] {
    let d=Math.max(0,length(p.path)*(time-p.start)/(p.end-p.start)-rear);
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
    const heads=s.queues.flatMap((q,d)=>q.length?[{d,a:c.arrivals.find(a=>a.id===q[0])!}]:[]);
    // FIFO between competing unentered heads is a scheduling convention, not a legal priority.
    heads.sort((x,y)=>x.a.at-y.a.at||c.arrivals.indexOf(x.a)-c.arrivals.indexOf(y.a));
    for(const {d,a} of heads){
        if(c.scene.entries.find(e=>e.dir===d)!.sign==='stop'&&previous.queues[d][0]!==a.id){s.waiting[a.id]='Detención obligatoria (STOP).';continue;}
        const path=roundTemporalPath(c,a);
        if(s.active.some(p=>roundPathsConflict(path,remainingRoundPath(p,s.time,large(c.arrivals.find(x=>x.id===p.id)!)?36:24),margin(c,a,c.arrivals.find(x=>x.id===p.id)!)))){s.waiting[a.id]='Cede el paso: recorrido circular reservado u ocupado.';continue;}
        s.active.push({id:a.id,movementId:`round-route-${d}-${a.exit}`,start:s.time,end:s.time+Math.max(1,Math.ceil(length(path)/c.speed)),path});
        s.queues[d].shift();s.lastProgress=s.time;
    }
    for(const q of s.queues)for(const id of q)if(!s.waiting[id])s.waiting[id]='Espera detrás de otro vehículo de su carril.';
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
    const scene=temporalScene(c,s),net=buildExercise(scene).network;
    const heads=s.queues.flatMap((q,role)=>q.length?[{id:'AB'[role],actual:q[0],role,movementId:corridorMovement(role),kind:kind(c.arrivals.find(a=>a.id===q[0])!)}]:[]);
    scene.vehicles=heads.map(({id,movementId,kind})=>({id,movementId,kind}));
    const r=solveCorridor(scene);
    for(const h of heads){
        if(r.error!==undefined){s.waiting[h.actual]=r.error;continue;}
        if(!r.allowed.includes(h.id)){s.waiting[h.actual]=r.blocked.find(b=>b.id===h.id)?.why??'Entrada no autorizada.';continue;}
        if(r.unknown.some(u=>u.a===h.id||u.b===h.id)||r.edges.some(e=>e.to===h.id)){s.waiting[h.actual]='Debe esperar: prioridad del otro vehículo o prioridad indeterminada.';continue;}
        const m=net.movements.find(m=>m.id===h.movementId)!,lane=net.lanes.find(l=>l.id===m.fromLane)!,out=net.lanes.find(l=>l.id===m.toLane)!;
        const a=c.arrivals.find(a=>a.id===h.actual)!;
        const path:Point[]=[dirPoint(lane.points[1],lane.points[0],temporalHeadDistance(c,a)),...m.points,dirPoint(out.points[0],out.points[1],large(a)?56:44)];
        if(s.active.some(p=>roundPathsConflict(path,p.path,margin(c,a,c.arrivals.find(x=>x.id===p.id)!)))){s.waiting[h.actual]='Trayectoria ocupada.';continue;}
        s.active.push({id:h.actual,movementId:m.id,start:s.time,end:s.time+Math.max(1,Math.ceil(length(path)/c.speed)),path});s.queues[h.role].shift();s.lastProgress=s.time;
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
    return JSON.stringify({format:'qpp-temporal',schemaVersion:c.arrivals.some(a=>a.kind!==undefined)?6:c.scene.layout==='corridor'?5:c.scene.layout==='round'?(c.arrivals.some(a=>a.ringLane!==undefined)?4:3):c.scene.arms.length===4&&c.scene.laneCount===1&&!c.arrivals.some(a=>a.lane!==undefined)?1:2,config:c,time:s?.time??-1},null,2);
}
export function importTemporal(raw:string):{config:TemporalConfig;state:TemporalState|null} {
    if(raw.length>256000)throw Error('Archivo temporal demasiado grande.');
    const x=JSON.parse(raw);
    if(!x||x.format!=='qpp-temporal'||![1,2,3,4,5,6].includes(x.schemaVersion)||!Number.isInteger(x.time)||x.time< -1||x.time>300)throw Error('Formato o reloj temporal no admitido.');
    const error=validateTemporal(x.config);if(error)throw Error(error);
    const source=x.config as TemporalConfig;
    if(x.schemaVersion!==6&&source.arrivals.some(a=>a.kind!==undefined))throw Error('El tipo de participante requiere el formato temporal v6.');
    if(x.schemaVersion!==6&&(x.schemaVersion===5)!==(source.scene.layout==='corridor'))throw Error('El formato temporal v5 requiere un tramo especial.');
    if(x.schemaVersion!==6&&([3,4].includes(x.schemaVersion))!==(source.scene.layout==='round'))throw Error('Geometría no admitida por la versión del formato temporal.');
    if(x.schemaVersion===4&&source.scene.laneCount!==2)throw Error('El formato temporal v4 requiere dos carriles circulares.');
    if(![4,6].includes(x.schemaVersion)&&source.arrivals.some(a=>a.ringLane!==undefined))throw Error('El recorrido interior requiere el formato temporal v4.');
    if(x.schemaVersion===1&&(source.scene.arms.length!==4||source.scene.laneCount!==1||source.arrivals.some(a=>arrivalLane(a)!==0)))throw Error('Geometría no admitida por el formato temporal v1.');
    const scene=source.scene.layout==='corridor'?createCorridor(source.scene.corridor!.condition,source.scene.corridor!.orientation):createExercise(source.scene.layout,source.scene.arms,source.scene.laneCount,source.scene.lanesByArm);
    scene.entries=source.scene.entries.map(e=>({dir:e.dir,lane:e.lane,sign:e.sign,light:e.light,turns:[...e.turns]}));
    const config:TemporalConfig={scene,arrivals:source.arrivals.map(a=>({id:a.id,dir:a.dir,...(a.lane!==undefined?{lane:a.lane}:{}),turn:a.turn,at:a.at,...(a.kind!==undefined?{kind:a.kind}:{}),...(a.exit!==undefined?{exit:a.exit}:{}),...(a.ringLane!==undefined?{ringLane:a.ringLane}:{})})),speed:source.speed,greenSeconds:source.greenSeconds,signalMode:source.signalMode,...(source.corridorOpenAt!==undefined?{corridorOpenAt:source.corridorOpenAt}:{})};
    let state:TemporalState|null=null;
    if(x.time>=0){state=initialTemporal(config);while(state.time<x.time){const next=stepTemporal(config,state);if(next.time===state.time)throw Error('El reloj supera el final de la simulación.');state=next;}}
    return {config,state};
}
