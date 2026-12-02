import { crossing, destination, isRound, kind, lane, twoLanes } from '../domain/constants';
import { validate } from '../domain/validate';
import { geometry, rotate } from '../geometry/paths';
import type { Scenario, Turn } from '../domain/types';
import type { Point, RoadLane, NetworkScene, Movement } from './types';
const pt = (p:number[]):Point=>[p[0],p[1]];
const r=(x:number,y:number,d:number)=>pt(rotate([x,y],d));
export function ordinaryNetwork(s:Scenario):NetworkScene|null {
    if(validate(s)||s.extension||isRound(s)||s.skew||s.cars.some(c=>crossing(c)||kind(c)==='group'))return null;
    const dirs=[0,1,2,3].filter(d=>d!==s.missing), count=twoLanes(s)?2:1;
    const network:NetworkScene['network']={schemaVersion:1,nodes:[],lanes:[],movements:[]};
    function addLane(id:string,road:string,points:Point[],control:RoadLane['control']) {const from=id+'-start',to=id+'-end';network.nodes.push({id:from,point:points[0]},{id:to,point:points[points.length-1]});network.lanes.push({id,road,from,to,points,control:{...control}});}
    for(const d of dirs)for(let l=0;l<count;l++) {const x=count===1?22:l===0?17:49;
        addLane(`in-${d}-${l}`,`road-${d}`,[r(-x,-(count===1?155:172),d),r(-x,-65,d)],s.controls[d]);
        addLane(`out-${d}-${l}`,`road-${d}`,[r(x,-65,d),r(x,-180,d)],{sign:'none',light:'none',unpaved:s.controls[d].unpaved});
    }
    for(const d of dirs)for(let l=0;l<count;l++)for(const turn of (count===2?['straight']:['straight','right','left']) as Turn[]) {
        const dest=destination(d,turn);if(!dirs.includes(dest))continue;
        const x=l===0?17:49;
        const points=count===2?[r(-x,-65,d),r(-x,65,d)]:geometry(d,turn).samples.map(pt);
        network.movements.push({id:`move-${d}-${l}-${turn}`,fromLane:`in-${d}-${l}`,toLane:`out-${dest}-${l}`,turn,points});
    }
    return {network,participants:s.cars.map(c=>({id:c.id,kind:kind(c),movementId:`move-${c.dir}-${lane(c)}-${c.turn}`}))};
}
/** Compatibility predicate: uses the previous sampled clearance exactly for ordinary turns.
 * Continuous segment geometry is exposed separately; changing the teaching model requires review. */
export function compatibleConflict(a:Movement,b:Movement):boolean {
    if(a.toLane===b.toLane)return true;
    // Straight two-point connections use segment geometry (parallel lanes are separated).
    if(a.points.length===2&&b.points.length===2) {
        const ad=[a.points[1][0]-a.points[0][0],a.points[1][1]-a.points[0][1]],bd=[b.points[1][0]-b.points[0][0],b.points[1][1]-b.points[0][1]];
        return ad[0]*bd[1]-ad[1]*bd[0]!==0;
    }
    return a.points.some(p=>b.points.some(q=>(p[0]-q[0])**2+(p[1]-q[1])**2<24**2));
}
