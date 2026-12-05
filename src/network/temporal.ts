import { createExercise, buildExercise, solveTemporalHeads, validateExercise, entryCount, type NetworkExercise } from './configurable';
import { movementConflict } from './geometry';
import type { Movement, Point } from './types';
import type { Turn } from '../domain/types';
export interface Arrival { id:string; dir:number; lane?:number; turn:Turn; at:number }
// The first four indices retain the v1 order; inner lanes occupy indices 4–7.
export const temporalQueueIndex=(dir:number,lane=0)=>dir+4*lane;
export const temporalQueueCount=(scene:NetworkExercise)=>scene.laneCount===2?8:4;
export const arrivalLane=(a:Arrival)=>a.lane??0;
export interface TemporalConfig { scene:NetworkExercise; arrivals:Arrival[]; speed:number; greenSeconds:number; signalMode:'fixed'|'alternating'|'sequential' }
export interface Passage { id:string; movementId:string; start:number; end:number; path:Point[] }
export interface TemporalState { time:number; queues:string[][]; active:Passage[]; completed:Passage[]; phase:number; phaseSince:number; clearanceSince:number|null; note:string; waiting:Record<string,string>; lastProgress:number; stalled:boolean }
const length=(p:Point[])=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
const dirPoint=(a:Point,b:Point,d:number):Point=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l];};
export function temporalDefault():TemporalConfig {
    return {scene:createExercise('cross'),arrivals:[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0},{id:'C',dir:0,turn:'right',at:2},{id:'D',dir:1,turn:'straight',at:3}],speed:40,greenSeconds:8,signalMode:'fixed'};
}
export function validateTemporal(value:unknown):string|null {
    if(!value||typeof value!=='object'||Array.isArray(value))return 'Formato temporal no válido.';
    const c=value as TemporalConfig,s=c.scene;
    try {
    if(validateExercise(s)||s.layout!=='cross'||s.arms.length<3||s.skew||s.sequence||s.vehicles.length||s.agent&&s.agent!=='none'||s.unpavedArms?.length||s.blockedExits?.length||s.entries.some(e=>e.temporaryClosed||!['none','red','green'].includes(e.light)))return 'Simulación: cruce recto de tres o cuatro accesos, uno o dos carriles por sentido, sin restricciones especiales.';
    if(!['fixed','alternating','sequential'].includes(c.signalMode)||!Number.isInteger(c.greenSeconds)||c.greenSeconds<3||c.greenSeconds>60||!Number.isFinite(c.speed)||c.speed<20||c.speed>80)return 'Parámetros temporales no admitidos.';
    if(c.signalMode==='fixed'&&s.entries.some(e=>e.light!=='none')&&!s.entries.every(e=>['red','green'].includes(e.light)&&s.entries.every(x=>x.dir%2===e.dir%2?x.light===e.light:x.light!==e.light)))return 'Usa una fase fija coherente (dos sentidos opuestos) o sin semáforos.';
    if(!Array.isArray(c.arrivals)||c.arrivals.length<1||c.arrivals.length>16||c.arrivals.some(a=>!a||typeof a!=='object'||typeof a.id!=='string')||new Set(c.arrivals.map(a=>a.id)).size!==c.arrivals.length||c.arrivals.some(a=>!/^[A-P]$/.test(a.id)||!Number.isInteger(a.dir)||a.dir<0||a.dir>3||!s.arms.includes(a.dir)||(a.lane!==undefined&&!Number.isInteger(a.lane))||!Number.isInteger(a.at)||a.at<0||a.at>120||!Number.isInteger(arrivalLane(a))||arrivalLane(a)<0||arrivalLane(a)>=entryCount(s,a.dir)||!s.entries.find(e=>e.dir===a.dir&&e.lane===arrivalLane(a))?.turns.includes(a.turn)))return 'Se admiten de 1 a 16 llegadas válidas, entre 0 y 120 s.';
    return null;
    } catch {return 'Formato temporal no válido.';}
}
export function initialTemporal(c:TemporalConfig):TemporalState {
    const error=validateTemporal(c);if(error)throw Error(error);
    return {time:-1,queues:Array.from({length:temporalQueueCount(c.scene)},()=>[]),active:[],completed:[],phase:0,phaseSince:0,clearanceSince:null,note:'Preparado',waiting:{},lastProgress:-1,stalled:false};
}
export function temporalScene(c:TemporalConfig,s:TemporalState):NetworkExercise {
    const scene=structuredClone(c.scene);
    if(c.signalMode!=='fixed')scene.entries.forEach(e=>e.light=s.clearanceSince!==null?'red':(c.signalMode==='sequential'?e.dir===c.scene.arms[s.phase]:e.dir%2===s.phase)?'green':'red');
    return scene;
}
export function stepTemporal(c:TemporalConfig,previous:TemporalState):TemporalState {
    if(temporalFinished(c,previous)||previous.stalled||previous.time>=300)return structuredClone(previous);
    const s=structuredClone(previous);s.time++;s.note='';s.waiting={};
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    for(const a of c.arrivals.filter(a=>a.at===s.time)){s.queues[temporalQueueIndex(a.dir,arrivalLane(a))].push(a.id);s.lastProgress=s.time;}
    if(s.completed.length!==previous.completed.length)s.lastProgress=s.time;
    if(c.signalMode!=='fixed'){
        if(s.clearanceSince===null&&s.time-s.phaseSince>=c.greenSeconds)s.clearanceSince=s.time;
        if(s.clearanceSince!==null){
            // No new entry during clearance; one teaching tick after the last reservation ends.
            if(s.active.length||previous.active.length)s.clearanceSince=s.time;
            else if(s.time>s.clearanceSince){s.clearanceSince=null;s.phase=(s.phase+1)%(c.signalMode==='sequential'?c.scene.arms.length:2);s.phaseSince=s.time;}
        }
    }
    const scene=temporalScene(c,s),net=buildExercise(scene).network;
    const arrivals=new Map(c.arrivals.map(a=>[a.id,a]));
    const heads=s.queues.flatMap((q,k)=>q.length?[{id:'ABCDEFGH'[k],actual:q[0],queue:k,movementId:`move-${k%4}-${Math.floor(k/4)}-${arrivals.get(q[0])!.turn}`}]:[]);
    scene.vehicles=heads.map(({id,movementId})=>({id,movementId}));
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
        const m=moves.get(h.movementId)!;
        if(s.active.some(p=>conflicts(m,p))){s.waiting[h.actual]='Trayectoria ocupada por un vehículo en movimiento.';continue;}
        // Also respect the more conservative temporal clearance for unresolved pairs.
        if(heads.some(other=>other.id!==h.id&&ambiguous.has(other.id)&&movementConflict(m,moves.get(other.movementId)!,40)!=='none')){s.waiting[h.actual]='Conflicto próximo sin resolver.';continue;}
        const lane=net.lanes.find(l=>l.id===m.fromLane)!,exit=net.lanes.find(l=>l.id===m.toLane)!;
        const path:Point[]=[dirPoint(lane.points[1],lane.points[0],24),...m.points,dirPoint(exit.points[0],exit.points[1],44)];
        s.active.push({id:h.actual,movementId:m.id,start:s.time,end:s.time+Math.max(1,Math.ceil(length(path)/c.speed)),path});s.queues[h.queue].shift();s.lastProgress=s.time;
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
export const temporalFinished=(c:TemporalConfig,s:TemporalState)=>s.completed.length===c.arrivals.length;

// Save inputs and the clock, not derived or untrusted reservations. Replaying
// reconstructs the exact state and enforces the same simulation invariants.
export function exportTemporal(c:TemporalConfig,s:TemporalState|null):string {
    const error=validateTemporal(c);if(error)throw Error(error);
    return JSON.stringify({format:'qpp-temporal',schemaVersion:c.scene.arms.length===4&&c.scene.laneCount===1&&!c.arrivals.some(a=>a.lane!==undefined)?1:2,config:c,time:s?.time??-1},null,2);
}
export function importTemporal(raw:string):{config:TemporalConfig;state:TemporalState|null} {
    if(raw.length>256000)throw Error('Archivo temporal demasiado grande.');
    const x=JSON.parse(raw);
    if(!x||x.format!=='qpp-temporal'||![1,2].includes(x.schemaVersion)||!Number.isInteger(x.time)||x.time< -1||x.time>300)throw Error('Formato o reloj temporal no admitido.');
    const error=validateTemporal(x.config);if(error)throw Error(error);
    const source=x.config as TemporalConfig;
    if(x.schemaVersion===1&&(source.scene.arms.length!==4||source.scene.laneCount!==1||source.arrivals.some(a=>arrivalLane(a)!==0)))throw Error('Geometría no admitida por el formato temporal v1.');
    const scene=createExercise('cross',source.scene.arms,source.scene.laneCount,source.scene.lanesByArm);
    scene.entries=source.scene.entries.map(e=>({dir:e.dir,lane:e.lane,sign:e.sign,light:e.light,turns:[...e.turns]}));
    const config:TemporalConfig={scene,arrivals:source.arrivals.map(a=>({id:a.id,dir:a.dir,...(a.lane!==undefined?{lane:a.lane}:{}),turn:a.turn,at:a.at})),speed:source.speed,greenSeconds:source.greenSeconds,signalMode:source.signalMode};
    let state:TemporalState|null=null;
    if(x.time>=0){state=initialTemporal(config);while(state.time<x.time){const next=stepTemporal(config,state);if(next.time===state.time)throw Error('El reloj supera el final de la simulación.');state=next;}}
    return {config,state};
}
