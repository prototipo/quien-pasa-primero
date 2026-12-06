import { validateExercise, entryCount, movementsForKind, type NetworkExercise } from '../network/configurable';
import { kind } from '../domain/constants';
import { clone } from './helpers';
/** Preserve only unambiguous controls and legal trajectories. Never silently reroute a participant. */
export function migrateGeometry(previous: NetworkExercise, target: NetworkExercise): NetworkExercise {
 const next=clone(target);
 if(previous.layout!==next.layout || next.layout==='corridor' || (next.layout==='round' && previous.arms.join()!==next.arms.join())) return next;
 if(next.layout==='cross'){
  if(previous.skew && next.arms.length===4)next.skew=true;
  if(previous.agent)next.agent=previous.agent;
  for(const key of ['blockedExits','unpavedArms'] as const){const values=previous[key]?.filter(d=>next.arms.includes(d));if(values?.length)next[key]=values;}
 }else if(previous.extendedRound)next.extendedRound=true;
 for(const e of next.entries){
  const old=previous.entries.find(o=>o.dir===e.dir&&o.lane===e.lane);
  if(!old)continue;
  // When two lanes merge with conflicting controls, retain neither rather than choosing arbitrarily.
  const siblings=previous.entries.filter(o=>o.dir===e.dir);
  if(entryCount(previous,e.dir)>entryCount(next,e.dir)&&siblings.some(o=>o.sign!==old.sign||o.light!==old.light||!!o.temporaryClosed!==!!old.temporaryClosed))continue;
  e.sign=old.sign;e.light=old.light;
  if(old.temporaryClosed)e.temporaryClosed=true;
  if(entryCount(previous,e.dir)===entryCount(next,e.dir)){
   const turns=e.turns.filter(t=>old.turns.includes(t));if(turns.length)e.turns=turns;
  }
  if(e.light==='redRight'&&!e.turns.includes('right'))e.light='red';
 }
 if(validateExercise(next))return clone(target);
 for(const v of previous.vehicles){
  // A movement ID refers to the same entry, lane and turn in a crossing.
  if(!movementsForKind(next,kind(v)).some(m=>m.id===v.movementId))continue;
  next.vehicles.push(clone(v));if(validateExercise(next))next.vehicles.pop();
 }
 return next;
}
