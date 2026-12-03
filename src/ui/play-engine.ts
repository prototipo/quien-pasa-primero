import { projectScenario } from './scenario-projection';
import { solveExercise } from '../network/configurable';
import { nextNetworkPhase } from '../network/sequence';
import { validate } from '../domain/validate';
import { extensionCase } from '../scenarios/extensions';
import type { Result, Scenario } from '../domain/types';
/** Production resolution: no comparison or fallback to the historical solver. */
export function solveForPlay(s:Scenario):Result {
    const error=validate(s);
    if(error)return {error};
    const n=projectScenario(s);
    return n?solveExercise(n):{error:'Esta configuración antigua no se puede representar en el modelo de carriles. Modifica el escenario en el editor.'};
}
/** Compatibility serialization of the next network snapshot, not another solver. */
export function nextPlayPhase(s:Scenario):Scenario|null {
    const n=projectScenario(s);
    if(!n)return null;
    const r=solveExercise(n);
    if(r.error!==undefined)return null;
    const next=nextNetworkPhase(n,r.orders[0]??[]);
    if(!next)return null;
    if(s.extension){const {type,variant,d,seconds}=s.extension;return extensionCase(type,variant,d,seconds,1);}
    const t=structuredClone(s);
    t.cars=t.cars.filter(c=>next.vehicles.some(v=>v.id===c.id));
    t.controls.forEach((c,d)=>{c.light=next.entries.find(e=>e.dir===d)?.light??c.light;});
    t.description='Los participantes autorizados de la fase anterior ya han salido. Tras el intervalo de seguridad, se muestra la fase siguiente.';
    return t;
}
