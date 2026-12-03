import { nextPhase } from '../engine/transitions';
import { nextNetworkPhase } from '../network/sequence';
import type { Scenario } from '../domain/types';
import { solve } from '../engine/solve';
import { solveExercise, type NetworkExercise } from '../network/configurable';
import { basicCrossingGeometry, projectScenario } from './scenario-projection';
export { crossingForDisplay } from './scenario-projection';
/** Historical comparison oracle, used by Node regression tests. */
import { decisionSignature } from '../engine/decision-signature';
export { decisionSignature } from '../engine/decision-signature';
export function copyBasicCrossing(s:Scenario, allowSkew=false):NetworkExercise|null {
    const n=basicCrossingGeometry(s,allowSkew);
    return n&&decisionSignature(solve(s))===decisionSignature(solveExercise(n))?n:null;
}
export function copyBasicScenario(s:Scenario):NetworkExercise|null {
    const n=projectScenario(s);
    if(!n)return null;
    const a=solve(s),b=solveExercise(n);
    if(a.error!==undefined||b.error!==undefined||decisionSignature(a)!==decisionSignature(b))return null;
    const oldNext=nextPhase(s),newNext=nextNetworkPhase(n,b.orders[0]??[]);
    if(!!oldNext!==!!newNext||oldNext&&newNext&&decisionSignature(solve(oldNext))!==decisionSignature(solveExercise(newNext)))return null;
    return n;
}
export { solveForPlay } from './play-engine';
