import { generateScenario } from './generate';
import { solveForPlay, nextPlayPhase } from '../ui/play-engine';
export function random(level='mixed',rng=Math.random){return generateScenario(level,rng,solveForPlay,nextPlayPhase);}
