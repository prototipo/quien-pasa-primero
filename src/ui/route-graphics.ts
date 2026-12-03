import type { Point, RoadLane, Movement } from '../network/types';
const dist=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const unit=(a:Point,b:Point):Point=>{const d=dist(a,b);return d?[(b[0]-a[0])/d,(b[1]-a[1])/d]:[0,0];};
export const pathLength=(p:Point[])=>p.slice(1).reduce((n,b,i)=>n+dist(p[i],b),0);
export function cleanPath(p:Point[]):Point[]{return p.filter((b,i)=>!i||dist(b,p[i-1])>1e-7);}
export function pointAtDistance(p:Point[],s:number):Point {
    let left=Math.max(0,s);for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],d=dist(a,b);if(d&&left<=d)return [a[0]+(b[0]-a[0])*left/d,a[1]+(b[1]-a[1])*left/d];left-=d;}return p.at(-1)!;
}
/** Arc-length slicing, including intermediate vertices: never replace a bend by its chord. */
export function pathSlice(p:Point[],start:number,end:number):Point[]{
    const total=pathLength(p);start=Math.max(0,Math.min(start,total));end=Math.max(start,Math.min(end,total));
    let d=0;const out=[pointAtDistance(p,start)];for(let i=1;i<p.length;i++){d+=dist(p[i-1],p[i]);if(d>start&&d<end)out.push(p[i]);}out.push(pointAtDistance(p,end));return cleanPath(out);
}
const circleTangent=(p:Point):Point=>unit([0,0],[p[1],-p[0]]);
function cubic(a:Point,b:Point,ta:Point,tb:Point,handle:number):Point[]{
    const c:Point=[a[0]+handle*ta[0],a[1]+handle*ta[1]],d:Point=[b[0]-handle*tb[0],b[1]-handle*tb[1]];
    return Array.from({length:33},(_,i)=>{const t=i/32,u=1-t;return [u**3*a[0]+3*u*u*t*c[0]+3*u*t*t*d[0]+t**3*b[0],u**3*a[1]+3*u*u*t*c[1]+3*u*t*t*d[1]+t**3*b[1]];});
}
/** Presentation-only smoothing. Keep graph endpoints, travel direction and movement IDs. */
export function displayMovement(l:RoadLane,m:Movement,exit?:RoadLane):Point[]{
    if(!exit||!m.id.startsWith('round-'))return m.points;
    const a=m.points[0],b=m.points.at(-1)!;
    if(m.id.endsWith('-enter'))return cubic(a,b,unit(l.points[0],a),circleTangent(b),Math.min(18,dist(a,b)*.53));
    if(m.id.endsWith('-exit'))return cubic(a,b,circleTangent(a),unit(b,exit.points.at(-1)!),Math.min(18,dist(a,b)*.53));
    if(m.id.endsWith('-loop')){
        const ring=m.points.slice(0,-32),start=ring.at(-1)!;
        return [...ring,...cubic(start,b,circleTangent(start),unit(b,exit.points.at(-1)!),Math.min(18,dist(start,b)*.53)).slice(1)];
    }
    if(m.id.endsWith('-outward')){
        const r0=Math.hypot(...a),r1=Math.hypot(...b),theta=Math.atan2(a[1],a[0]);
        let angle=Math.atan2(b[1],b[0])-theta;while(angle>0)angle-=2*Math.PI;
        return Array.from({length:33},(_,i)=>{const t=i/32,r=r0+(r1-r0)*t*t*(3-2*t),v=theta+t*angle;return [r*Math.cos(v),r*Math.sin(v)];});
    }
    return m.points;
}

/** Distance along a path at its closest point to an anchor. */
export function distanceAtPoint(p:Point[],anchor:Point):number {
    let best=Infinity,at=0,passed=0;
    for(let i=1;i<p.length;i++){
        const a=p[i-1],b=p[i],d=dist(a,b);if(!d)continue;
        const t=Math.max(0,Math.min(1,((anchor[0]-a[0])*(b[0]-a[0])+(anchor[1]-a[1])*(b[1]-a[1]))/(d*d)));
        const q:Point=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],err=dist(q,anchor);
        if(err<best){best=err;at=passed+t*d;}passed+=d;
    }
    return at;
}

/** Explicit tip, independent of stroke caps and SVG marker clipping. */
export function arrowHead(path:Point[],color:string,length:number,halfWidth:number,attrs:string,outlined:boolean):string {
    const tip=path.at(-1)!,prev=path.at(-2)!;
    const [dx,dy]=unit(prev,tip),base:Point=[tip[0]-length*dx,tip[1]-length*dy];
    const points=[tip,[base[0]-halfWidth*dy,base[1]+halfWidth*dx],[base[0]+halfWidth*dy,base[1]-halfWidth*dx]].map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ');
    return `<polygon ${attrs} points="${points}" fill="${color}" ${outlined?'stroke="#faf8eb" stroke-width="1.1" stroke-linejoin="round"':''} pointer-events="none"/>`;
}
