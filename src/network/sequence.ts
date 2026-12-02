import { kind } from '../domain/constants';
import type { NetworkExercise } from './configurable';
import { solveExercise } from './configurable';
/** Discrete, bounded snapshots. Seconds are descriptive, never safety timings. */
export type Sequence = { type: 'signals'; seconds?: number } | { type: 'clearing'; vehicle: string };
export function validateSequence(s:NetworkExercise):string|null {
    const q=s.sequence;
    if(q===undefined)return null;
    if(!q||typeof q!=='object'||s.layout!=='cross'||s.arms.length!==4||s.laneCount!==1||s.agent&&s.agent!=='none'||s.unpavedArms?.length||s.blockedExits?.length||s.entries.some(e=>e.temporaryClosed)||s.vehicles.some(v=>!['car','moto'].includes(kind(v))))return 'Secuencia: solo cruces ordinarios de cuatro accesos y un carril, sin otras restricciones.';
    if(q.type==='signals'){
        if(Object.keys(q).some(k=>!['type','seconds'].includes(k)))return 'Propiedades de fase no reconocidas.';
        if(q.seconds!==undefined&&(!Number.isInteger(q.seconds)||q.seconds<5||q.seconds>120))return 'Duración nominal no válida.';
        if(s.entries.some(e=>!['green','red'].includes(e.light)||e.light!==s.entries.find(x=>x.dir===(e.dir+2)%4)?.light||e.light===s.entries.find(x=>x.dir===(e.dir+1)%4)?.light))return 'Se requieren dos fases opuestas de verde y rojo.';
        return null;
    }
    if(q.type==='clearing'){
        if(Object.keys(q).some(k=>!['type','vehicle'].includes(k)))return 'Propiedades de despeje no reconocidas.';
        const v=s.vehicles.find(v=>v.id===q.vehicle);
        if(!v||s.vehicles.length!==2||s.entries.some(e=>e.light!=='none'||e.sign!=='none')||s.vehicles.some(v=>!/^move-[0-3]-0-straight$/.test(v.movementId))||Number(s.vehicles[0].movementId.split('-')[1])%2===Number(s.vehicles[1].movementId.split('-')[1])%2)return 'Despeje: dos vehículos de frente en vías perpendiculares, sin señales; uno ya está dentro.';
        return null;
    }
    return 'Tipo de secuencia no reconocido.';
}
/** Transition only after an admitted answer and explicit confirmation of clearance. */
export function nextNetworkPhase(s:NetworkExercise, order:string[]):NetworkExercise|null {
    if(!s.sequence)return null;
    const r=solveExercise(s);
    if(r.status!=='solved'||!r.blocked.length||!r.orders.some(o=>o.length===order.length&&o.every((id,i)=>id===order[i])))return null;
    const next=structuredClone(s);
    next.vehicles=next.vehicles.filter(v=>!r.allowed.includes(v.id));
    if(s.sequence.type==='signals')next.entries.forEach(e=>e.light=e.light==='green'?'red':'green');
    delete next.sequence;
    return next;
}
