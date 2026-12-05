import { createExercise, buildExercise, solveExercise, validateExercise, type NetworkExercise } from './configurable';
import { movementConflict } from './geometry';
import type { Movement, Point } from './types';
import type { Turn } from '../domain/types';
export interface Arrival { id:string; dir:number; turn:Turn; at:number }
export interface TemporalConfig { scene:NetworkExercise; arrivals:Arrival[]; speed:number; greenSeconds:number; signalMode:'fixed'|'alternating' }
export interface Passage { id:string; movementId:string; start:number; end:number; path:Point[] }
export interface TemporalState { time:number; queues:string[][]; active:Passage[]; completed:Passage[]; phase:0|1; phaseSince:number; clearanceSince:number|null; note:string }
const length=(p:Point[])=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
const dirPoint=(a:Point,b:Point,d:number):Point=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l];};
export function temporalDefault():TemporalConfig {
    return {scene:createExercise('cross'),arrivals:[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0},{id:'C',dir:0,turn:'right',at:2},{id:'D',dir:1,turn:'straight',at:3}],speed:40,greenSeconds:8,signalMode:'fixed'};
}
export function validateTemporal(c:TemporalConfig):string|null {
    const s=c.scene;
    if(validateExercise(s)||s.layout!=='cross'||s.arms.length!==4||s.laneCount!==1||s.skew||s.sequence||s.vehicles.length||s.agent&&s.agent!=='none'||s.unpavedArms?.length||s.blockedExits?.length||s.entries.some(e=>e.temporaryClosed||!['none','red','green'].includes(e.light)))return 'Simulación: cruce recto de cuatro accesos y un carril, sin restricciones especiales.';
    if(!['fixed','alternating'].includes(c.signalMode)||!Number.isInteger(c.greenSeconds)||c.greenSeconds<3||c.greenSeconds>60||!Number.isFinite(c.speed)||c.speed<20||c.speed>80)return 'Parámetros temporales no admitidos.';
    if(c.signalMode==='fixed'&&s.entries.some(e=>e.light!=='none')&&!s.entries.every(e=>['red','green'].includes(e.light)&&e.light===s.entries.find(x=>x.dir===(e.dir+2)%4)?.light&&e.light!==s.entries.find(x=>x.dir===(e.dir+1)%4)?.light))return 'Usa una fase fija coherente (dos sentidos opuestos) o sin semáforos.';
    if(!Array.isArray(c.arrivals)||c.arrivals.length<1||c.arrivals.length>16||new Set(c.arrivals.map(a=>a.id)).size!==c.arrivals.length||c.arrivals.some(a=>!/^[A-P]$/.test(a.id)||!Number.isInteger(a.dir)||a.dir<0||a.dir>3||!Number.isInteger(a.at)||a.at<0||a.at>120||!s.entries.find(e=>e.dir===a.dir)?.turns.includes(a.turn)))return 'Se admiten de 1 a 16 llegadas válidas, entre 0 y 120 s.';
    return null;
}
export function initialTemporal(c:TemporalConfig):TemporalState {
    const error=validateTemporal(c);if(error)throw Error(error);
    return {time:-1,queues:[[],[],[],[]],active:[],completed:[],phase:0,phaseSince:0,clearanceSince:null,note:'Preparado'};
}
export function temporalScene(c:TemporalConfig,s:TemporalState):NetworkExercise {
    const scene=structuredClone(c.scene);
    if(c.signalMode==='alternating')scene.entries.forEach(e=>e.light=s.clearanceSince!==null?'red':e.dir%2===s.phase?'green':'red');
    return scene;
}
export function stepTemporal(c:TemporalConfig,previous:TemporalState):TemporalState {
    const s=structuredClone(previous);s.time++;s.note='';
    s.completed.push(...s.active.filter(p=>p.end<=s.time));s.active=s.active.filter(p=>p.end>s.time);
    for(const a of c.arrivals.filter(a=>a.at===s.time))s.queues[a.dir].push(a.id);
    if(c.signalMode==='alternating'){
        if(s.clearanceSince===null&&s.time-s.phaseSince>=c.greenSeconds)s.clearanceSince=s.time;
        if(s.clearanceSince!==null){
            // No new entry during clearance; one teaching tick after the last reservation ends.
            if(s.active.length)s.clearanceSince=s.time;
            else if(s.time>s.clearanceSince){s.clearanceSince=null;s.phase=s.phase===0?1:0;s.phaseSince=s.time;}
        }
    }
    const scene=temporalScene(c,s),net=buildExercise(scene).network;
    const arrivals=new Map(c.arrivals.map(a=>[a.id,a]));
    const heads=s.queues.flatMap((q,d)=>q.length?[{id:'ABCD'[d],actual:q[0],dir:d,movementId:`move-${d}-0-${arrivals.get(q[0])!.turn}`}]:[]);
    scene.vehicles=heads.map(({id,movementId})=>({id,movementId}));
    const result=solveExercise(scene);
    if(result.status!=='solved'){s.note=heads.length?'Prioridad no determinada; no se autoriza el paso.':'';return s;}
    const moves=new Map(net.movements.map(m=>[m.id,m]));
    const conflicts=(m:Movement,p:Passage)=>movementConflict(m,moves.get(p.movementId)!,40)!=='none';
    for(const h of heads){
        if(!result.allowed.includes(h.id)||result.edges.some(e=>e.to===h.id))continue;
        // A STOP head must wait at least one tick after reaching the queue head.
        if(result.stops.includes(h.id)&&previous.queues[h.dir][0]!==h.actual)continue;
        const m=moves.get(h.movementId)!;
        if(s.active.some(p=>conflicts(m,p)))continue;
        const lane=net.lanes.find(l=>l.id===m.fromLane)!,exit=net.lanes.find(l=>l.id===m.toLane)!;
        const path:Point[]=[dirPoint(lane.points[1],lane.points[0],24),...m.points,dirPoint(exit.points[0],exit.points[1],44)];
        s.active.push({id:h.actual,movementId:m.id,start:s.time,end:s.time+Math.max(1,Math.ceil(length(path)/c.speed)),path});s.queues[h.dir].shift();
    }
    if(s.clearanceSince!==null)s.note='Fase de despeje: todos en rojo.';
    return s;
}
export const temporalFinished=(c:TemporalConfig,s:TemporalState)=>s.completed.length===c.arrivals.length;
