import { nextPhase } from '../engine/transitions';
import { nextNetworkPhase } from '../network/sequence';
import { lane } from '../domain/constants';
import { createCorridor, corridorMovement, type CorridorCondition } from '../network/corridor';
import { agent, kind, crossing, isRound, twoLanes } from '../domain/constants';
import type { Scenario } from '../domain/types';
import { validate } from '../domain/validate';
import { solve } from '../engine/solve';
import { createExercise, movementId, crossingMove, solveExercise, validateExercise, type NetworkExercise } from '../network/configurable';

/** Copy only supported ordinary one-lane crossings; never discard unsupported information. */
function basicCrossingGeometry(s: Scenario, allowSkew=false): NetworkExercise | null {
    if (validate(s) || s.extension || isRound(s) || twoLanes(s) || s.skew&&!allowSkew || s.phasePlan || s.controls.some(c => !['none', 'off', 'red', 'green', 'amber', 'flash','redRight'].includes(c.light))) return null;
    const arms = [0,1,2,3].filter(d => d !== s.missing);
    const network = createExercise('cross', arms, 1);
    if(s.skew)network.skew=true;
    if (agent(s) !== 'none') network.agent = agent(s);
    const unpaved = arms.filter(d=>s.controls[d].unpaved);
    if (unpaved.length) network.unpavedArms=unpaved;
    if(s.blockedExits?.length)network.blockedExits=[...s.blockedExits];
    for (const e of network.entries) {
        e.sign = s.controls[e.dir].sign;
        e.light = s.controls[e.dir].light;
    }
    network.vehicles = s.cars.map(c => ({ id: c.id, movementId: crossing(c)?crossingMove(c.dir):movementId(c.dir, 0, c.turn), ...(kind(c)==='car'?{}:{kind:kind(c)}) }));
    return validateExercise(network) ? null : network;
}
export function copyBasicCrossing(s: Scenario, allowSkew=false): NetworkExercise | null {
    const network=basicCrossingGeometry(s,allowSkew);
    if(!network)return null;
    // Models use different geometry. Do not copy if their teaching decisions differ.
    const a = solve(s), b = solveExercise(network);
    if (a.error !== undefined || b.error !== undefined) return null;
    const signature = (r: typeof a) => JSON.stringify([r.status, [...r.allowed].sort(), r.blocked.map(x => x.id).sort(), r.edges.map(x => `${x.from}>${x.to}`).sort(), r.unknown.map(x => [x.a,x.b].sort().join(':')).sort(), [...r.stops].sort(), r.orders.map(o => o.join(',')).sort()]);
    return signature(a) === signature(b) ? network : null;
}

/** Additional lossless migration of the bounded corridor exercises. */
export function copyBasicScenario(s:Scenario):NetworkExercise|null {
    if(!s.extension && isRound(s))return copyLocalRound(s);
    if(!s.extension) return s.phasePlan || twoLanes(s) ? copySequenceOrLanes(s) : copyBasicCrossing(s,true);
    if(['arrival','timed','turn'].includes(s.extension.type))return copySequenceOrLanes(s);
    if(validate(s))return null;
    const {type,variant,d}=s.extension;
    const map:Record<string,CorridorCondition>={firstA:'first0',firstB:'first1',truck:'unknown',workA:'work0',workB:'work1',slope:'slope0'};
    const rail:Record<string,CorridorCondition>={open:'railOpen',closed:'railClosed',moving:'railMoving',jam:'railJam0'};
    const condition=type==='rail'&&Object.hasOwn(rail,variant)?rail[variant]:type==='change'?(variant==='left'?'changeLeft':'changeRight'):type==='merge'&&variant==='right'?'merge':type==='narrow'&&Object.hasOwn(map,variant)?map[variant]:null;
    if(!condition)return null;
    const net=createCorridor(condition,d);
    net.vehicles=s.cars.map(c=>({id:c.id,movementId:corridorMovement(c.id==='A'?0:1),...(kind(c)==='car'?{}:{kind:kind(c)})}));
    if(validateExercise(net))return null;
    const a=solve(s),b=solveExercise(net);
    if(a.error!==undefined||b.error!==undefined)return null;
    const signature=(r:typeof a)=>JSON.stringify([r.status,[...r.allowed].sort(),r.blocked.map(x=>x.id).sort(),r.edges.map(x=>`${x.from}>${x.to}`).sort(),r.unknown.map(x=>[x.a,x.b].sort().join(':')).sort(),[...r.stops].sort(),r.orders.map(o=>o.join(',')).sort()]);
    return signature(a)===signature(b)?net:null;
}

/** Compare decisions, including the next snapshot, not only the first ordering. */
export function decisionSignature(r: ReturnType<typeof solve>):string {
    if(r.error!==undefined)return JSON.stringify(['error']);
    return JSON.stringify([r.status,[...r.allowed].sort(),r.blocked.map(x=>x.id).sort(),r.edges.map(x=>`${x.from}>${x.to}`).sort(),r.unknown.map(x=>[x.a,x.b].sort().join(':')).sort(),[...r.stops].sort(),r.orders.map(o=>o.join(',')).sort()]);
}
function sequenceOrLanesGeometry(s:Scenario):NetworkExercise|null {
    if(validate(s)||s.skew||isRound(s))return null;
    const n=createExercise('cross',[0,1,2,3],twoLanes(s)?2:1);
    for(const e of n.entries){e.sign=s.controls[e.dir].sign;e.light=s.controls[e.dir].light;if(twoLanes(s)&&s.extension?.type!=='turn')e.turns=['straight'];}
    if(s.controls.some(c=>c.unpaved))n.unpavedArms=[0,1,2,3].filter(d=>s.controls[d].unpaved);
    n.vehicles=s.cars.map(c=>({id:c.id,movementId:movementId(c.dir,twoLanes(s)?1-lane(c):0,c.turn),...(kind(c)==='car'?{}:{kind:kind(c)})}));
    if(s.phasePlan||s.extension?.type==='timed'&&!s.extension.stage)n.sequence={type:'signals',...(s.extension?.type==='timed'?{seconds:s.extension.seconds}:{})};
    if(s.extension?.type==='arrival'&&s.extension.variant==='clear'&&!s.extension.stage)n.sequence={type:'clearing',vehicle:s.cars[0].id};
    return validateExercise(n)?null:n;
}
function copySequenceOrLanes(s:Scenario):NetworkExercise|null {
    const n=sequenceOrLanesGeometry(s);
    if(!n)return null;
    const a=solve(s),b=solveExercise(n);
    if(a.error!==undefined||b.error!==undefined||decisionSignature(a)!==decisionSignature(b))return null;
    const oldNext=nextPhase(s),newNext=nextNetworkPhase(n,b.orders[0]??[]);
    if(!!oldNext!==!!newNext||oldNext&&newNext&&decisionSignature(solve(oldNext))!==decisionSignature(solveExercise(newNext)))return null;
    return n;
}
/** A visual projection only: use the same lane geometry without making any
 * assumption about equivalence of the two solvers. Never use this for grading. */
export function crossingForDisplay(s:Scenario):NetworkExercise|null {
    if(isRound(s))return null;
    if(s.extension&&!['arrival','timed','turn'].includes(s.extension.type))return null;
    return s.extension||s.phasePlan||twoLanes(s)?sequenceOrLanesGeometry(s):basicCrossingGeometry(s,true);
}
/** Staged routing: only substitute the general solver after an exact decision comparison. */
export function solveForPlay(s:Scenario):ReturnType<typeof solve> {
    const n=copyBasicScenario(s);
    return n?solveExercise(n):solve(s);
}

/** Only local two-vehicle manoeuvres: the old multi-entry exercise spans two sectors. */
function copyLocalRound(s:Scenario):NetworkExercise|null {
    if(validate(s))return null;
    const n=createExercise('round',[0,1,2,3],s.round===2?2:1),d=s.cars[0].dir;
    n.entries.forEach(e=>e.sign=s.controls[e.dir].sign);
    if(s.roundMode==='multi'){
        n.extendedRound=true;
        n.vehicles=[{id:s.cars[0].id,movementId:`round-${d}-enter`},{id:s.cars[1].id,movementId:`round-${d}-loop`},{id:s.cars[2].id,movementId:`round-${(d+2)%4}-enter`}];
    }else n.vehicles=[{id:s.cars[0].id,movementId:`round-${d}-${s.roundMode==='change'?'outward':'enter'}`},{id:s.cars[1].id,movementId:`round-${d}-continue`}];
    const a=solve(s),b=solveExercise(n);
    return a.error===undefined&&b.error===undefined&&decisionSignature(a)===decisionSignature(b)?n:null;
}
