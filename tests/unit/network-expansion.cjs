const assert=require('node:assert/strict');
const E=require('../../.build/index.js');
const {vehiclePath,poseAt,drawing}=require('../../.build/ui/network-scene.js');
const {createExercise,validateExercise,buildExercise,solveExercise,randomExercise,entryCount}=E;
let n=0;
// Every possible mixture of one and two lanes for all supported T and cross shapes.
for(const missing of [-1,0,1,2,3]){
  const arms=[0,1,2,3].filter(d=>d!==missing);
  for(let mask=0;mask<2**arms.length;mask++){
    const counts=arms.map((_,i)=>1+((mask>>i)&1)),s=createExercise('cross',arms,Math.max(...counts),counts);
    assert.equal(validateExercise(s),null);const {network}=buildExercise(s);
    assert.equal(network.lanes.length,2*counts.reduce((a,b)=>a+b));
    for(const d of arms)assert.equal(entryCount(s,d),counts[arms.indexOf(d)]);
    for(const m of network.movements){const [,d,l]=m.toLane.split('-');assert.ok(+l<entryCount(s,+d));}
    n++;
  }
}
const r=createExercise('round',[0,1,2,3,4],2);
assert.equal(validateExercise(r),null);const net=buildExercise(r).network;
assert.equal(net.lanes.length,20);assert.equal(net.movements.length,25);
assert.ok(net.movements.every(m=>!m.fromLane.startsWith('inner-')||!m.toLane.startsWith('out-')));
assert.ok(net.movements.every(m=>!m.fromLane.startsWith('in-')||m.toLane.startsWith('ring-')));
for(let d=0;d<5;d++){
  for(const kind of ['continue','exit']){r.vehicles=[{id:'A',movementId:`round-${d}-outward`},{id:'B',movementId:`round-${d}-${kind}`}];const x=solveExercise(r);assert.deepEqual(x.orders,[['B','A']]);assert.equal(x.edges[0].ref,'Art. 74.2');n++;}
  r.vehicles=[{id:'A',movementId:`round-${d}-inner-continue`},{id:'B',movementId:`round-${d}-continue`}];assert.deepEqual(solveExercise(r).orders,[['A','B'],['B','A']]);n++;
}
for(const bad of [{...r,lanesByArm:[1,1,1,1,1]},{...r,laneCount:1},{...createExercise(),lanesByArm:[1,2]},{...createExercise(),lanesByArm:[1,2,1,1]}])assert.ok(validateExercise(bad));
let seed=715;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
// Render every canonical network with and without the graph; verify vehicle IDs, no invalid coordinates and selected state.
for(const c of E.networkClassics)for(const overlay of [false,true]){
  const selected=c.scenario.vehicles[0]?.id;
  const svg=drawing(c.scenario,overlay,selected?[selected]:[]);
  assert.ok(svg.startsWith('<svg')&&svg.endsWith('</svg>'));
  assert.ok(!/NaN|Infinity|undefined/.test(svg));
  for(const v of c.scenario.vehicles)assert.ok(svg.includes(`data-network-car="${v.id}"`));
  assert.equal((svg.match(/aria-pressed="true"/g)||[]).length,selected?1:0);
  if(overlay)assert.ok(svg.includes('#9be9cb'));
}
let paths=0,asym=0,multi=0;
for(let i=0;i<2000;i++){
  const s=randomExercise(rng,i%2?'cross':'round');assert.equal(validateExercise(s),null);
  if(s.layout==='cross'&&s.lanesByArm&&new Set(s.lanesByArm).size>1)asym++;
  if(s.layout==='round'&&s.laneCount===2)multi++;
  const {network}=buildExercise(s);
  for(const v of s.vehicles){const m=network.movements.find(m=>m.id===v.movementId),l=network.lanes.find(l=>l.id===m.fromLane),p=vehiclePath(l,m);const first=poseAt(p,0),last=poseAt(p,1);assert.deepEqual([first.x,first.y],p[0]);assert.ok(Math.hypot(last.x-p.at(-1)[0],last.y-p.at(-1)[1])<1e-8);for(let t=0;t<=10;t++)assert.ok(Object.values(poseAt(p,t/10)).every(Number.isFinite));paths++;}
}
assert.ok(asym>0&&multi>0);
console.log(`Network expansion: ${n} fixed configurations, 2,000 seeded scenes (${asym} mixed-width, ${multi} two-ring), ${paths} animation paths: OK`);
