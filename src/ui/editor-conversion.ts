import { createCorridor, corridorMovement, type CorridorCondition } from '../network/corridor';
import { agent, kind, crossing, isRound, twoLanes } from '../domain/constants';
import type { Scenario } from '../domain/types';
import { validate } from '../domain/validate';
import { solve } from '../engine/solve';
import { createExercise, movementId, crossingMove, solveExercise, validateExercise, type NetworkExercise } from '../network/configurable';

/** Copy only supported ordinary one-lane crossings; never discard unsupported information. */
export function copyBasicCrossing(s: Scenario): NetworkExercise | null {
    if (validate(s) || s.extension || isRound(s) || twoLanes(s) || s.skew || s.phasePlan || s.controls.some(c => !['none', 'off', 'red', 'green', 'amber', 'flash','redRight'].includes(c.light))) return null;
    const arms = [0,1,2,3].filter(d => d !== s.missing);
    const network = createExercise('cross', arms, 1);
    if (agent(s) !== 'none') network.agent = agent(s);
    const unpaved = arms.filter(d=>s.controls[d].unpaved);
    if (unpaved.length) network.unpavedArms=unpaved;
    if(s.blockedExits?.length)network.blockedExits=[...s.blockedExits];
    for (const e of network.entries) {
        e.sign = s.controls[e.dir].sign;
        e.light = s.controls[e.dir].light;
    }
    network.vehicles = s.cars.map(c => ({ id: c.id, movementId: crossing(c)?crossingMove(c.dir):movementId(c.dir, 0, c.turn), ...(kind(c)==='car'?{}:{kind:kind(c)}) }));
    if (validateExercise(network)) return null;
    // Models use different geometry. Do not copy if their teaching decisions differ.
    const a = solve(s), b = solveExercise(network);
    if (a.error !== undefined || b.error !== undefined) return null;
    const signature = (r: typeof a) => JSON.stringify([r.status, [...r.allowed].sort(), r.blocked.map(x => x.id).sort(), r.edges.map(x => `${x.from}>${x.to}`).sort(), r.unknown.map(x => [x.a,x.b].sort().join(':')).sort(), [...r.stops].sort(), r.orders.map(o => o.join(',')).sort()]);
    return signature(a) === signature(b) ? network : null;
}

/** Additional lossless migration of the bounded corridor exercises. */
export function copyBasicScenario(s:Scenario):NetworkExercise|null {
    if(!s.extension)return copyBasicCrossing(s);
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
