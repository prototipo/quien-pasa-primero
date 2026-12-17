import { type NetworkExercise } from './configurable';
import { solveCorridor, corridorMovement } from './corridor';
import { movementConflict } from './geometry';
import type { RoadNetwork } from './types';
import { kind } from '../domain/constants';
import {
    solveTemporalPhaseHeads,arrivalLane,arrivalMovement,approachPosition,approachMoving,reactiveFollowing,reactiveMergeBlockers,crossPath,currentLaneShift,downstreamCapacity,downstreamOccupancy,downstreamWait,
    effectiveArrival,gapFor,hasFutureGreen,makePassage,passageSpeed,passageProgress,ready,remainingRoundPath,reservedShift,roundPathsConflict,
    adaptiveRoundChoices,adaptiveEntryBlockers,queuedNarrow,narrowQueueChoice,releaseRailExit,roundSectorReservation,roundTemporalLegs,roundTemporalPath,shiftPending,temporalCrossing,temporalExit,temporalFinished,
    temporalHeadDistance,temporalMixedConflict,temporalNetwork,temporalQueueIndex,temporalScene,
    type Arrival,type Passage,type TemporalConfig,type TemporalState
} from './temporal';

export interface QueueDisplay { index:number; laneId:string; ids:string[]; visible:{id:string;distance:number}[]; outside:number }
const length=(p:readonly (readonly number[])[])=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
/** One source of truth for drawn versus offscreen participants. No queue is
 * truncated in the model; the drawing has a finite visible approach. */
export function queueDisplay(c:TemporalConfig,s:TemporalState,net=temporalNetwork(c,temporalScene(c,s))):QueueDisplay[]{
    const lanes=new Map(net.lanes.map(l=>[l.id,l])),mixed=c.arrivals.some(a=>kind(a)!=='car');
    return s.queues.map((q,k)=>{
        const corridor=c.scene.layout==='corridor',round=c.scene.layout==='round',walk=!corridor&&!round&&k>=8,d=round?k:k%4,l=round?0:Math.floor(k/4);
        const laneId=corridor?`corridor-in-${k}`:walk?`walk-in-${d}`:`in-${d}-${l}`,lane=lanes.get(laneId);
        const reserved=s.active.some(p=>(!p.round||p.round.kind==='entry')&&p.movementId.startsWith(corridor?`corridor-${k}`:round?`round-route-${d}-`:walk?`crossing-${d}`:`move-${d}-${l}-`)&&length(p.path)*passageProgress(p,s.time)<(mixed?76:44));
        const visible:QueueDisplay['visible']=[];let distance=0;
        if(lane)for(const [i,id] of (c.kinematics?q:q.slice(0,reserved?2:3)).entries()){
            const a=c.arrivals.find(a=>a.id===id)!;
            if(c.kinematics&&s.approaches?.[id])distance=approachPosition(s.approaches[id],s.time).distance;
            else if(mixed)distance=i===0?temporalHeadDistance(c,a)+(reserved?70:0):distance+70;
            else distance=24+44*(i+(reserved?1:0));
            if((c.kinematics||mixed||round||corridor)&&distance>length(lane.points))break;
            visible.push({id,distance});
        }
        return {index:k,laneId,ids:[...q],visible,outside:q.length-visible.length};
    });
}
export type WaitKind='approach'|'queue'|'signal'|'signal-permanent'|'priority'|'ambiguous'|'lane'|'lane-shift'|'path'|'sector'|'downstream'|'barrier'|'stop'|'other';
export interface WaitDependency { id:string; kind:WaitKind; blockers:string[]; until?:number }
export interface ExitTraffic { dir:number; capacity:number; used:number; reserved:string[]; held:string[]; blocked:boolean; saturated:boolean; nextFreeAt?:number }
export interface WaitCycle { ids:string[]; kind:'priority'|'lane'|'sector'|'mixed' }
export interface TrafficReport {
    status:'ready'|'complete'|'moving'|'waiting'|'stalled'|'limit';
    queues:QueueDisplay[]; outside:number; totalQueued:number; maxQueue:number;
    exits:ExitTraffic[]; waits:WaitDependency[]; cycles:WaitCycle[]; uncertain:string[]; permanentlyRed:string[];
}
const large=(a:Arrival)=>['truck','tram','ambulance','urgent'].includes(kind(a));
const margin=(a:Arrival,b:Arrival)=>large(a)||large(b)?64:40;
/** Projection of existing reservations and programmed closures only.
 * A free slot does not imply authorization from the traffic rules. */
export function exitTraffic(c:TemporalConfig,s:TemporalState,dir:number):ExitTraffic{
    const o=downstreamOccupancy(c,s,dir),capacity=downstreamCapacity(c),used=o.reserved.length+o.held.length,blocked=o.blocked;
    const saturated=used>=capacity;
    const release:ExitTraffic={dir,capacity,used,reserved:[...o.reserved],held:o.held.map(p=>p.id),blocked,saturated};
    if(c.downstream&&(blocked||saturated)){
        const d=c.downstream,ends=[...s.active.filter(p=>o.reserved.includes(p.id)),...o.held].map(p=>p.end+d.holdSeconds);
        const until=Math.max(s.time,...ends,...d.blocks.filter(b=>b.dir===dir).map(b=>b.until));
        for(let t=s.time+1;t<=until;t++)if(ends.filter(e=>e>t).length<capacity&&!d.blocks.some(b=>b.dir===dir&&b.from<=t&&t<b.until)){release.nextFreeAt=t;break;}
    }
    return release;
}
/** Find strongly connected groups among actual stationary dependencies.
 * An uncertain legal priority is not a directed physical dependency. */
export function waitCycles(waits:WaitDependency[],moving:ReadonlySet<string>=new Set()):WaitCycle[]{
    const byId=new Map(waits.filter(w=>!moving.has(w.id)&&w.kind!=='ambiguous').map(w=>[w.id,w]));
    const reachable=(from:string):Set<string>=>{
        const seen=new Set<string>(),todo=[from];
        while(todo.length){const id=todo.pop()!;if(seen.has(id)||!byId.has(id))continue;seen.add(id);todo.push(...byId.get(id)!.blockers);}
        return seen;
    };
    const seen=new Set<string>(),out:WaitCycle[]=[];
    for(const id of [...byId.keys()].sort()){
        if(seen.has(id))continue;
        const ids=[...reachable(id)].filter(other=>reachable(other).has(id)).sort();
        for(const x of ids)seen.add(x);
        if(ids.length<2)continue;
        const kinds=new Set(ids.map(x=>byId.get(x)!.kind).filter(k=>k!=='queue'));
        const kind=kinds.size===1&&kinds.has('priority')?'priority':kinds.size===1&&kinds.has('lane')?'lane':kinds.size===1&&kinds.has('sector')?'sector':'mixed';
        out.push({ids,kind});
    }
    return out;
}
/** Inspect the current state without changing the engine or relying on
 * localized reason strings. A reported cycle describes this snapshot,
 * not a proof of permanent deadlock while future events are possible. */
export function analyzeTraffic(c:TemporalConfig,s:TemporalState,net:RoadNetwork=temporalNetwork(c,temporalScene(c,s))):TrafficReport{
    const queues=queueDisplay(c,s,net),exits=c.downstream?c.scene.arms.map(d=>exitTraffic(c,s,d)):[];
    const byId=new Map(c.arrivals.map(a=>[a.id,effectiveArrival(a,s)])),waits:WaitDependency[]=[];
    const moving=new Set<string>(s.active.filter(p=>!p.rest&&p.end>s.time).map(p=>p.id));
    for(const [id,p] of Object.entries(s.approaches??{}))if(approachMoving(p,s.time))moving.add(id);
    for(const x of s.laneShifts??[])if(x.start<=s.time&&s.time<x.end)moving.add(x.id);
    const add=(id:string,k:WaitKind,blockers:string[]=[],until?:number)=>waits.push({id,kind:k,blockers:[...new Set(blockers)].filter(b=>b!==id).sort(),...(until!==undefined&&until>s.time?{until}:{})});
    const downstream=(a:Arrival,p:Passage):boolean=>{
        if(!downstreamWait(c,s,a,p))return false;
        const dir=temporalExit(c,a),e=exits.find(v=>v.dir===dir);
        const blocks=c.downstream?.blocks.filter(b=>b.dir===dir&&b.until>s.time&&b.from<p.end+c.downstream!.holdSeconds)??[];
        // A scheduled closure has an independent release; this is not a
        // vehicle-to-vehicle graph edge even if other slots are occupied.
        if(blocks.length)add(a.id,'downstream',[],Math.max(...blocks.map(b=>b.until)));
        else add(a.id,'downstream',[...(e?.reserved??[]),...(e?.held??[])],e?.nextFreeAt);
        return true;
    };
    for(const q of s.queues)for(let i=1;i<q.length;i++)add(q[i],'queue',[q[i-1]]);
    const heads=s.queues.flatMap((q,k)=>q.length?[{q:k,a:byId.get(q[0])!,id:'ABCDEFGHIJKL'[k]}]:[]);
    if(c.scene.layout==='cross'){
        const scene:NetworkExercise=temporalScene(c,s);
        const candidates=heads.filter(h=>!shiftPending(h.a,s)&&!reservedShift(s,h.a.dir));
        scene.vehicles=candidates.map(h=>({id:h.id,movementId:arrivalMovement(h.a),kind:kind(h.a)}));
        const result=solveTemporalPhaseHeads(c,s,scene),actual=new Map(candidates.map(h=>[h.id,h.a.id])),moves=new Map(net.movements.map(m=>[m.id,m]));
        for(const h of heads){
            const a=h.a,shift=currentLaneShift(s,a.id)??reservedShift(s,a.dir);
            if(shift){add(a.id,'lane-shift',[shift.id],shift.end);continue;}
            if(shiftPending(a,s)){
                if(moving.has(a.id)){add(a.id,'approach');continue;}
                const p=s.approaches?.[a.id],distance=p?approachPosition(p,s.time).distance:0;
                const target=s.queues[temporalQueueIndex(a.dir,a.changeTo!)]??[];
                const blockers=reactiveFollowing(c)?reactiveMergeBlockers(c,s,a):target.filter(id=>!s.approaches?.[id]||distance-approachPosition(s.approaches[id],s.time).distance<gapFor(c)-1e-7);
                const active=s.active.filter(p=>byId.get(p.id)!.dir===a.dir).map(p=>p.id);
                add(a.id,'lane',[...blockers,...active,...(reactiveFollowing(c)?[]:target.filter(id=>moving.has(id)))]);continue;
            }
            if(!ready(c,s,a)){add(a.id,'approach');continue;}
            if(result.error!==undefined){add(a.id,'other');continue;}
            if(!result.allowed.includes(h.id)){add(a.id,hasFutureGreen(c,a)?'signal':'signal-permanent');continue;}
            const unknown=result.unknown.filter(u=>u.a===h.id||u.b===h.id);
            if(unknown.length){add(a.id,'ambiguous');continue;}
            const priority=result.edges.filter(e=>e.to===h.id).map(e=>actual.get(e.from)!).filter(Boolean);
            if(priority.length){add(a.id,'priority',priority);continue;}
            const m=moves.get(arrivalMovement(a));if(!m){add(a.id,'other');continue;}
            const passage=makePassage(c,a,m.id,s.time,crossPath(c,a,net),passageSpeed(c,a));
            if(downstream(a,passage))continue;
            const mixed=c.arrivals.some(a=>kind(a)!=='car');
            const blockers=s.active.filter(p=>mixed||!c.legacyInitialReservation&&byId.get(p.id)!.initial!==undefined?temporalMixedConflict(c,passage,p):movementConflict(m,moves.get(p.movementId)!,40)!=='none');
            if(blockers.length){add(a.id,'path',blockers.map(p=>p.id),Math.min(...blockers.map(p=>p.end)));continue;}
            add(a.id,result.stops.includes(h.id)?'stop':'other');
        }
    }else if(c.scene.layout==='round'&&c.roundMode==='adaptive'){
        for(const p of s.active.filter(p=>p.end<=s.time)){
            const a=byId.get(p.id)!,choices=adaptiveRoundChoices(c,s,a,p);
            if(choices.some(ch=>!ch.blockers.length&&!ch.downstream)){add(a.id,'other');continue;}
            if(choices[0].downstream&&downstream(a,choices[0].passage))continue;
            // Alternative reservations are sufficient, not cumulative. Only
            // common blockers are definite vehicle-to-vehicle dependencies.
            const common=choices[0].blockers.filter(id=>choices.every(ch=>ch.blockers.includes(id)));
            add(a.id,'sector',common);
        }
        for(const h of heads){
            const a=h.a;if(!ready(c,s,a)){add(a.id,'approach');continue;}
            if(s.active.length>=c.scene.arms.length-1){add(a.id,'sector',s.active.map(p=>p.id));continue;}
            const blockers=adaptiveEntryBlockers(c,s,a,roundTemporalLegs(c,a)[0].path);
            add(a.id,blockers.length?'sector':c.scene.entries.find(e=>e.dir===a.dir)?.sign==='stop'?'stop':'other',blockers);
        }
    }else if(c.scene.layout==='round'){
        const sector=c.roundMode==='sector';
        const legs=new Map(c.arrivals.map(a=>[a.id,roundTemporalLegs(c,a)]));
        const reservation=(p:Passage)=>sector?roundSectorReservation(p,s.time):remainingRoundPath(p,s.time,large(byId.get(p.id)!)?36:24);
        if(sector)for(const p of s.active.filter(p=>p.end<=s.time||p.rest)){
            const a=byId.get(p.id)!,leg=legs.get(p.id)![p.round!.index+1];if(!leg)continue;
            const next=makePassage(c,a,p.movementId,s.time,leg.path,c.speed);
            if(leg.kind==='exit'&&downstream(a,next))continue;
            const blockers=s.active.filter(o=>o.id!==p.id&&roundPathsConflict(leg.path,reservation(o),margin(a,byId.get(o.id)!)));
            add(a.id,'sector',blockers.map(o=>o.id));
        }
        for(const h of heads){
            const a=h.a;if(!ready(c,s,a)){add(a.id,'approach');continue;}
            if(sector&&s.active.length>=c.scene.arms.length-1){add(a.id,'sector',s.active.map(p=>p.id));continue;}
            const path=sector?legs.get(a.id)![0].path:roundTemporalPath(c,a);
            if(!sector&&downstream(a,makePassage(c,a,'round',s.time,path,c.speed)))continue;
            const blockers=s.active.filter(p=>roundPathsConflict(path,reservation(p),margin(a,byId.get(p.id)!))||(sector&&p.end<=s.time&&legs.get(p.id)![p.round!.index+1]&&roundPathsConflict(path,legs.get(p.id)![p.round!.index+1].path,margin(a,byId.get(p.id)!))));
            add(a.id,blockers.length?'sector':c.scene.entries.find(e=>e.dir===a.dir)?.sign==='stop'?'stop':'other',blockers.map(p=>p.id));
        }
    }else if(queuedNarrow(c)){
        const choice=narrowQueueChoice(c,s);
        const protectedEncounter=!!s.encounter&&s.encounter.phase!=='done';
        for(const h of heads){
            if(protectedEncounter){add(h.a.id,'path',s.active.map(p=>p.id));continue;}
            if(!ready(c,s,h.a)){add(h.a.id,'approach');continue;}
            if(choice.ambiguous.includes(h.a.id)){add(h.a.id,'ambiguous');continue;}
            if(s.active.length){add(h.a.id,'path',s.active.map(p=>p.id),Math.max(...s.active.map(p=>p.end)));continue;}
            if(choice.winner&&choice.winner!==h.a.id)add(h.a.id,'priority',[choice.winner]);
            else add(h.a.id,'other');
        }
        for(const p of s.active.filter(p=>p.rest)){
            if(s.encounter?.phase==='uncertain')add(p.id,'ambiguous');
            else add(p.id,'path',s.active.filter(x=>x.id!==p.id).map(x=>x.id));
        }
    }else{
        const scene=temporalScene(c,s);
        scene.vehicles=heads.map(h=>({id:'AB'[h.q],movementId:corridorMovement(h.q),kind:kind(h.a)}));
        const result=solveCorridor(scene),actual=new Map(heads.map(h=>['AB'[h.q],h.a.id]));
        for(const h of heads){
            const a=h.a,id='AB'[h.q];
            if(!ready(c,s,a)){add(a.id,'approach');continue;}
            if(result.error!==undefined){add(a.id,'other');continue;}
            if(!result.allowed.includes(id)){add(a.id,releaseRailExit(c)?'downstream':'barrier',[],c.corridorOpenAt);continue;}
            if(result.unknown.some(u=>u.a===id||u.b===id)){add(a.id,'ambiguous');continue;}
            const blockers=result.edges.filter(e=>e.to===id).map(e=>actual.get(e.from)!);
            add(a.id,blockers.length?'priority':'path',blockers.length?blockers:s.active.map(p=>p.id));
        }
        for(const p of s.active.filter(p=>p.rest)){
            if(s.encounter?.phase==='uncertain')add(p.id,'ambiguous');
            else add(p.id,'path',s.active.filter(x=>x.id!==p.id).map(x=>x.id));
        }
    }
    const status=s.time<0?'ready':temporalFinished(c,s)?'complete':s.stalled?'stalled':s.time>=300?'limit':moving.size?'moving':'waiting';
    return {status,queues,outside:queues.reduce((n,q)=>n+q.outside,0),totalQueued:queues.reduce((n,q)=>n+q.ids.length,0),maxQueue:Math.max(0,...queues.map(q=>q.ids.length)),exits,waits,cycles:waitCycles(waits,moving),
        uncertain:waits.filter(w=>w.kind==='ambiguous').map(w=>w.id).sort(),permanentlyRed:waits.filter(w=>w.kind==='signal-permanent').map(w=>w.id).sort()};
}
