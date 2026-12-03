import { solve } from '../engine/solve';
import { nextPhase } from '../engine/transitions';
import { generateScenario } from './generate';
export function random(level='mixed',rng=Math.random){return generateScenario(level,rng,solve,nextPhase);}
