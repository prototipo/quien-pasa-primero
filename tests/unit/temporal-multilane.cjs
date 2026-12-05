const assert=require('node:assert/strict');
const T=require('../../.build/network/temporal');
const {createExercise,buildExercise,solveExercise,solveTemporalHeads}=require('../../.build/network/configurable');
const {movementConflict}=require('../../.build/network/geometry');
function simulate(c){
  assert.equal(T.validateTemporal(c),null);const original=JSON.stringify(c);
  const moves=new Map(buildExercise(c.scene).network.movements.map(m=>[m.id,m]));
  let s=T.initialTemporal(c), states=[];
  const entries=c.scene.entries;
  const entered=[];
  while(!T.temporalFinished(c,s)&&!s.stalled&&s.time<300){
    const before=JSON.stringify(s);const next=T.stepTemporal(c,s);assert.equal(JSON.stringify(s),before);assert.equal(next.time,s.time+1);s=next;states.push(s);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);
    assert.deepEqual(Object.keys(s.waiting).sort(),s.queues.flat().sort());
    for(const [i,p] of s.active.entries())for(const other of s.active.slice(i+1))assert.equal(movementConflict(moves.get(p.movementId),moves.get(other.movementId),40),'none');
    for(const p of s.active.filter(p=>p.start===s.time)){
      const a=c.arrivals.find(a=>a.id===p.id);assert.equal(p.movementId,`move-${a.dir}-${T.arrivalLane(a)}-${a.turn}`);
      assert.notEqual(T.temporalScene(c,s).entries.find(e=>e.dir===a.dir&&e.lane===T.arrivalLane(a)).light,'red');entered.push(p.id);
      assert.ok(p.end>p.start);assert.ok(p.path.every(x=>x.every(Number.isFinite)));
    }
    if(c.signalMode==='sequential')assert.ok(new Set(T.temporalScene(c,s).entries.filter(e=>e.light==='green').map(e=>e.dir)).size<=1);
    if(s.clearanceSince!==null)assert.ok(T.temporalScene(c,s).entries.every(e=>e.light==='red'));
    for(const e of entries){const expected=c.arrivals.filter(a=>a.dir===e.dir&&T.arrivalLane(a)===e.lane).sort((a,b)=>a.at-b.at).map(a=>a.id);const actual=entered.filter(id=>expected.includes(id));assert.deepEqual(actual,expected.slice(0,actual.length));}
  }
  assert.equal(JSON.stringify(c),original);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  return {s,states};
}
const cfg=(arms,counts,arrivals,signalMode='sequential')=>({...T.temporalDefault(),scene:createExercise('cross',arms,Math.max(...counts),counts),arrivals,signalMode});
// All eight heads use the common resolver, not the static six-car validator.
const arms=[0,1,2,3], counts=[2,2,2,2];
let c=cfg(arms,counts,arms.flatMap(dir=>[0,1].map(lane=>({id:'ABCDEFGH'[dir+4*lane],dir,lane,turn:'straight',at:0}))));
let {s,states}=simulate(c);assert.equal(s.completed.length,8);assert.ok(states.some(st=>st.queues.length===8));
const heads=structuredClone(c.scene);heads.vehicles=c.arrivals.map(a=>({id:a.id,movementId:`move-${a.dir}-${a.lane}-${a.turn}`}));assert.ok(solveExercise(heads).error);assert.equal(solveTemporalHeads(heads).error,undefined);
// Separate FIFO queues, restricted turns, different lane counts and shared exit.
c=cfg(arms,[2,1,2,1],[{id:'A',dir:0,lane:0,turn:'right',at:0},{id:'B',dir:0,lane:1,turn:'straight',at:0},{id:'C',dir:0,lane:0,turn:'straight',at:2},{id:'D',dir:2,lane:1,turn:'straight',at:1},{id:'E',dir:1,lane:0,turn:'right',at:3},{id:'F',dir:3,lane:0,turn:'straight',at:4}]);
({s,states}=simulate(c));assert.equal(s.completed.length,6);assert.ok(s.completed.find(p=>p.id==='C').start>=s.completed.find(p=>p.id==='A').end);assert.equal(JSON.parse(T.exportTemporal(c,s)).schemaVersion,2);
for(const bad of [{...c.arrivals[0],lane:2},{...c.arrivals[0],lane:1,turn:'right'},{...c.arrivals[0],dir:1,lane:1},{...c.arrivals[0],lane:null}])assert.ok(T.validateTemporal({...c,arrivals:[bad]}));
const downgrade=JSON.parse(T.exportTemporal(c,null));downgrade.schemaVersion=1;assert.throws(()=>T.importTemporal(JSON.stringify(downgrade)));
// When a T has no northern approach, sequential phases start on the first existing one.
c=cfg([1,2,3],[2,1,2],[{id:'A',dir:1,lane:0,turn:'straight',at:0},{id:'B',dir:2,lane:0,turn:'left',at:0},{id:'C',dir:3,lane:1,turn:'left',at:0}]);
// Westbound left turn here is toward north (missing); use an allowed turn from the graph.
c.arrivals.forEach(a=>a.turn=c.scene.entries.find(e=>e.dir===a.dir&&e.lane===a.lane).turns[0]);
({s,states}=simulate(c));assert.equal(s.completed.length,3);assert.ok(T.temporalScene(c,states[0]).entries.filter(e=>e.light==='green').every(e=>e.dir===1));assert.ok(states.every(st=>st.phase<3));
// Two straight movements from the same access merge into the only exit lane.
// A green phase does not establish a precedence between them.
c=cfg(arms,[2,1,1,1],[{id:'A',dir:0,lane:0,turn:'straight',at:0},{id:'B',dir:0,lane:1,turn:'straight',at:0}]);
({s,states}=simulate(c));assert.equal(s.stalled,true);assert.equal(s.completed.length,0);assert.deepEqual(s.queues.flat(),['A','B']);
assert.ok(states.some(st=>st.waiting.A==='Conflicto sin prioridad determinada.'));
let seed=8202;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const tally={fixed:0,alternating:0,sequential:0};let stalled=0,limit=0,simultaneous=0;
for(let i=0;i<100;i++){
  const a=arms.filter(d=>i%2===0||d!==Math.floor(i/2)%4);const counts=a.map(()=>rng()<.5?1:2);counts[0]=2;
  const scene=createExercise('cross',a,2,counts);c={...T.temporalDefault(),scene,greenSeconds:3+Math.floor(rng()*12),speed:20+Math.floor(rng()*61),arrivals:Array.from({length:12},(_,i)=>{const e=scene.entries[Math.floor(rng()*scene.entries.length)];return {id:'ABCDEFGHIJKLMNOP'[i],dir:e.dir,lane:e.lane,turn:e.turns[Math.floor(rng()*e.turns.length)],at:Math.floor(rng()*30)}})};
  for(const mode of Object.keys(tally)){c.signalMode=mode;({s,states}=simulate(c));if(s.completed.length===12)tally[mode]++;else if(s.stalled)stalled++;else {assert.equal(s.time,300);limit++;}if(states.some(st=>st.active.length>1))simultaneous++;}
}
console.log('Multilane: 4 fixed scenarios, 300 randomized simulations, per-lane FIFO and JSON replay passed. Complete: '+JSON.stringify(tally)+`; stalled ${stalled}, horizon ${limit}, simultaneous ${simultaneous}.`);
const historical=require('../fixtures/temporal-v081.json');
for(const fixture of historical)assert.deepEqual(T.importTemporal(fixture.raw).state,fixture.state);
console.log(`${historical.length} actual v0.8.1 snapshots replayed exactly.`);
