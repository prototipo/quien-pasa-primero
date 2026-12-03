import { createCorridor, corridorMovement, type CorridorCondition } from '../network/corridor';
import { agent, kind, crossing, isRound, twoLanes, lane } from '../domain/constants';
import type { Scenario } from '../domain/types';
import { validate } from '../domain/validate';
import { createExercise, movementId, crossingMove, validateExercise, type NetworkExercise } from '../network/configurable';

export function basicCrossingGeometry(s: Scenario, allowSkew=false): NetworkExercise | null {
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

/** Structural migration only. No historical solver is consulted. */
export function projectScenario(s:Scenario):NetworkExercise|null {
    if(validate(s))return null;
    if(!s.extension && isRound(s))return projectRound(s);
    if(!s.extension) return s.phasePlan || twoLanes(s) ? sequenceOrLanesGeometry(s) : basicCrossingGeometry(s,true);
    if(['arrival','timed','turn'].includes(s.extension.type))return sequenceOrLanesGeometry(s);
    if(validate(s))return null;
    const {type,variant,d}=s.extension;
    const map:Record<string,CorridorCondition>={firstA:'first0',firstB:'first1',truck:'unknown',workA:'work0',workB:'work1',slope:'slope0'};
    const rail:Record<string,CorridorCondition>={open:'railOpen',closed:'railClosed',moving:'railMoving',jam:'railJam0'};
    const condition=type==='rail'&&Object.hasOwn(rail,variant)?rail[variant]:type==='change'?(variant==='left'?'changeLeft':'changeRight'):type==='merge'&&variant==='right'?'merge':type==='narrow'&&Object.hasOwn(map,variant)?map[variant]:null;
    if(!condition)return null;
    const net=createCorridor(condition,d);
    net.vehicles=s.cars.map(c=>({id:c.id,movementId:corridorMovement(c.id==='A'?0:1),...(kind(c)==='car'?{}:{kind:kind(c)})}));
    if(validateExercise(net))return null;
    return net;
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

/** Crossing-only view of the shared structural projection. */
export function crossingForDisplay(s:Scenario):NetworkExercise|null {
    if(isRound(s))return null;
    if(s.extension&&!['arrival','timed','turn'].includes(s.extension.type))return null;
    return s.extension||s.phasePlan||twoLanes(s)?sequenceOrLanesGeometry(s):basicCrossingGeometry(s,true);
}

function projectRound(s:Scenario):NetworkExercise|null {
    if(validate(s))return null;
    const n=createExercise('round',[0,1,2,3],s.round===2?2:1),d=s.cars[0].dir;
    n.entries.forEach(e=>e.sign=s.controls[e.dir].sign);
    if(s.roundMode==='multi'){
        n.extendedRound=true;
        n.vehicles=[{id:s.cars[0].id,movementId:`round-${d}-enter`},{id:s.cars[1].id,movementId:`round-${d}-loop`},{id:s.cars[2].id,movementId:`round-${(d+2)%4}-enter`}];
    }else n.vehicles=[{id:s.cars[0].id,movementId:`round-${d}-${s.roundMode==='change'?'outward':'enter'}`},{id:s.cars[1].id,movementId:`round-${d}-continue`}];
    return validateExercise(n)?null:n;
}
