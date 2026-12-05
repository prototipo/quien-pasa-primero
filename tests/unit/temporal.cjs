const assert=require('node:assert/strict');
const T=require('../../.build/network/temporal');
const {buildExercise}=require('../../.build/network/configurable');
const {movementConflict}=require('../../.build/network/geometry');
function simulate(c){
  const original=JSON.stringify(c),moves=new Map(buildExercise(c.scene).network.movements.map(m=>[m.id,m]));
  let s=T.initialTemporal(c), states=[];
  for(let i=0;i<=300&&!T.temporalFinished(c,s)&&!s.stalled;i++){
    const before=JSON.stringify(s);const next=T.stepTemporal(c,s);assert.equal(JSON.stringify(s),before);if(s.clearanceSince!==null&&s.active.length)assert.notEqual(next.clearanceSince,null);s=next;states.push(s);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);
    for(let j=0;j<s.active.length;j++)for(let k=j+1;k<s.active.length;k++)assert.equal(movementConflict(moves.get(s.active[j].movementId),moves.get(s.active[k].movementId),40),'none');
    assert.deepEqual(Object.keys(s.waiting).sort(),s.queues.flat().sort());
    const scene=T.temporalScene(c,s);
    for(const p of s.active.filter(p=>p.start===s.time)){assert.notEqual(scene.entries.find(e=>e.dir===Number(p.movementId.split('-')[1])).light,'red');assert.ok(p.end>p.start);}
  }
  for(let d=0;d<4;d++){
    const expected=c.arrivals.filter(a=>a.dir===d).sort((a,b)=>a.at-b.at).map(a=>a.id);
    const actual=[...s.completed,...s.active].filter(p=>Number(p.movementId.split('-')[1])===d).map(p=>p.id);
    assert.deepEqual(actual,expected.slice(0,actual.length));
  }
  assert.equal(JSON.stringify(c),original);return {s,states};
}
let c=T.temporalDefault(), {s,states}=simulate(c);assert.equal(s.completed.length,4);assert.ok(states.some(s=>s.active.length===2));assert.ok(s.completed.find(p=>p.id==='C').start>=s.completed.find(p=>p.id==='A').end);
c=T.temporalDefault();c.signalMode='alternating';c.greenSeconds=3;({s,states}=simulate(c));assert.equal(s.completed.length,4);assert.ok(states.some(s=>s.clearanceSince!==null&&s.active.length));assert.ok(states.some(s=>s.phase===1));
c=T.temporalDefault();c.scene.entries[0].sign='stop';c.arrivals=[{id:'A',dir:0,turn:'straight',at:0}];({s}=simulate(c));assert.equal(s.completed[0].start,1);
c=T.temporalDefault();c.arrivals=[0,1,2,3].map((dir,i)=>({id:'ABCD'[i],dir,turn:'straight',at:0}));({s}=simulate(c));assert.equal(s.completed.length,0);assert.equal(s.queues.flat().length,4);
c=T.temporalDefault();c.scene.entries.forEach(e=>e.light=e.dir%2?'red':'green');c.arrivals=[{id:'A',dir:1,turn:'straight',at:0}];({s}=simulate(c));assert.equal(s.completed.length,0);assert.equal(s.queues[1].length,1);
c=T.temporalDefault();c.arrivals[0].at=-1;assert.ok(T.validateTemporal(c));assert.throws(()=>T.initialTemporal(c));
let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
let finished=0, sequentialFinished=0;
for(let i=0;i<100;i++){c=T.temporalDefault();c.signalMode='alternating';c.greenSeconds=3+Math.floor(rng()*12);c.speed=20+Math.floor(rng()*61);c.arrivals=Array.from({length:12},(_,i)=>({id:'ABCDEFGHIJKLMNOP'[i],dir:Math.floor(rng()*4),turn:['straight','right','left'][Math.floor(rng()*3)],at:Math.floor(rng()*30)}));({s}=simulate(c));if(s.completed.length===12)finished++;for(let d=0;d<4;d++){let q=c.arrivals.filter(a=>a.dir===d).sort((a,b)=>a.at-b.at);assert.deepEqual(s.completed.filter(p=>Number(p.movementId.split('-')[1])===d).map(p=>p.id),q.slice(0,s.completed.filter(p=>Number(p.movementId.split('-')[1])===d).length).map(a=>a.id));} c.signalMode='sequential';({s,states}=simulate(c));assert.equal(s.completed.length,12);sequentialFinished++;for(const st of states){assert.ok(T.temporalScene(c,st).entries.filter(e=>e.light==='green').length<=1);const restored=T.importTemporal(T.exportTemporal(c,st));assert.deepEqual(restored.state,st);if(st.time>5)break;}}
// An unresolved opposite pair must not freeze an independent movement.
c=T.temporalDefault();c.arrivals=[{id:'A',dir:0,turn:'left',at:0},{id:'B',dir:2,turn:'left',at:0},{id:'C',dir:1,turn:'right',at:0}];({s,states}=simulate(c));assert.deepEqual(states[0].active.map(p=>p.id),['C']);assert.equal(s.stalled,true);assert.deepEqual(s.queues.flat(),['A','B']);
assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
assert.equal(T.importTemporal(T.exportTemporal(c,null)).state,null);
assert.throws(()=>T.importTemporal('{}'));assert.throws(()=>T.importTemporal('not json'));
for(const bad of [null,{}, {scene:null}, {...c,arrivals:[null]}, {...c,arrivals:[{id:'<script>',dir:0,turn:'left',at:0}]}, {...c,arrivals:[c.arrivals[0],c.arrivals[0]]}]){assert.ok(T.validateTemporal(bad));assert.throws(()=>T.importTemporal(JSON.stringify({format:'qpp-temporal',schemaVersion:1,config:bad,time:0})));}
for(const time of [-2,301,0.5,s.time+1])assert.throws(()=>T.importTemporal(JSON.stringify({format:'qpp-temporal',schemaVersion:1,config:c,time})));
// Pending future arrival prevents a premature persistent-wait decision.
c=T.temporalDefault();c.arrivals=[{id:'A',dir:0,turn:'straight',at:120}];({s}=simulate(c));assert.equal(s.completed[0].start,120);
console.log(`Temporal: 6 fixed scenarios and 100 seeded alternating scenarios passed (${finished} complete, ${100-finished} bounded with waiting vehicles); ${sequentialFinished}/100 sequential complete. JSON replay, independent movement and late arrival passed.`);
