import type { Point, Movement, MovementConflict, RoadNetwork } from './types';
const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1];
const sub=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1]];
const cross=(a:Point,b:Point)=>a[0]*b[1]-a[1]*b[0];
function pointSegment(p:Point,a:Point,b:Point) { const v=sub(b,a), w=sub(p,a), den=dot(v,v), t=den?Math.max(0,Math.min(1,dot(w,v)/den)):0; return Math.hypot(w[0]-t*v[0],w[1]-t*v[1]); }
export function segmentDistance(a:Point,b:Point,c:Point,d:Point):number {
    const v=sub(b,a),w=sub(d,c),z=sub(c,a),den=cross(v,w);
    if(den!==0) { const t=cross(z,w)/den,u=cross(z,v)/den; if(t>=0&&t<=1&&u>=0&&u<=1)return 0; }
    return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
export function movementConflict(a:Movement,b:Movement,clearance=24):MovementConflict {
    if(!Number.isFinite(clearance)||clearance<0) throw new RangeError('Invalid clearance');
    if(a.fromLane===b.fromLane)return 'shared-entry';
    if(a.toLane===b.toLane)return 'shared-exit';
    for(let i=1;i<a.points.length;i++)for(let j=1;j<b.points.length;j++) if(segmentDistance(a.points[i-1],a.points[i],b.points[j-1],b.points[j])<=clearance)return 'geometry';
    return 'none';
}
export function outgoing(network:RoadNetwork,laneId:string):Movement[] {return network.movements.filter(m=>m.fromLane===laneId);}
