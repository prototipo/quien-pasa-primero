const assert=require('node:assert/strict');
const fs=require('node:fs');
const T=require('../../.build/network/temporal');
const {createExercise}=require('../../.build/network/configurable');
const {staticSnapshot,withInfrastructure}=require('../../.build/ui/temporal-draft');
const fixture=T.importTemporal(fs.readFileSync('content/examples/temporal-kinematics-lane-change.json','utf8')).config;
const basic=()=>({...T.temporalDefault(),scene:createExercise('cross',[0,1,2,3],2),kinematics:{acceleration:20,braking:30},arrivals:[{id:'A',dir:0,lane:0,changeTo:1,turn:'left',at:0}]});
function simulate(c){
  assert.equal(T.validateTemporal(c),null);const config=JSON.stringify(c);let s=T.initialTemporal(c),frames=[];
  while(s.time<300&&!s.stalled&&!T.temporalFinished(c,s)){
    const old=s,before=JSON.stringify(old);s=T.stepTemporal(c,s);assert.equal(JSON.stringify(old),before);frames.push(s);
    const ids=[...s.queues.flat(),...s.active.map(x=>x.id),...s.completed.map(x=>x.id)];assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);assert.deepEqual(Object.keys(s.approaches).sort(),s.queues.flat().sort());
    const gap=c.arrivals.some(a=>a.kind&&a.kind!=='car')?76:44;
    for(let k=0;k<s.queues.length;k++)for(let f=0;f<1;f+=.25){
      let leader=-Infinity;
      for(const p of s.active){const a=T.effectiveArrival(c.arrivals.find(a=>a.id===p.id),s);if(T.arrivalQueue(a)===k)leader=Math.max(leader,T.temporalHeadDistance(c,a));}
      for(const id of s.queues[k]){const a=c.arrivals.find(a=>a.id===id),pos=T.approachPosition(s.approaches[id],s.time+f);assert.ok(pos.distance>=leader+gap-1e-6,`queue gap ${id} at ${s.time+f}`);leader=pos.distance;assert.equal(T.arrivalQueue(T.effectiveArrival(a,s)),k);}
    }
    for(const x of s.laneShifts??[]){
      assert.equal(x.end-x.start,2);if(x.start<=s.time&&s.time<x.end){
        assert.ok(s.queues[T.temporalQueueIndex(x.dir,x.from)].includes(x.id));
        assert.ok(!s.active.some(p=>c.arrivals.find(a=>a.id===p.id).dir===x.dir));
        for(const id of s.queues[T.temporalQueueIndex(x.dir,x.to)])assert.ok(Math.abs(T.approachPosition(s.approaches[id],s.time).distance-x.distance)>=gap-1e-6,`reserved gap ${id}`);
        assert.ok([...s.queues[T.temporalQueueIndex(x.dir,x.from)],...s.queues[T.temporalQueueIndex(x.dir,x.to)]].every(id=>T.approachPosition(s.approaches[id],s.time).speed===0));
      }
    }
    for(const p of s.active.filter(p=>p.start===s.time)){const a=c.arrivals.find(a=>a.id===p.id);assert.equal(p.movementId,T.arrivalMovement(T.effectiveArrival(a,s)));if(a.changeTo!==undefined)assert.ok(s.laneShifts.some(x=>x.id===p.id&&x.end<=p.start));const e=T.temporalScene(c,s).entries.find(e=>e.dir===a.dir&&e.lane===T.arrivalLane(T.effectiveArrival(a,s)));assert.notEqual(e.light,'red');}
    if(s.laneShifts?.some(x=>x.start===s.time||x.end===s.time))assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  }
  assert.equal(JSON.stringify(c),config);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);return {s,frames};
}
let {s,frames}=simulate(fixture);assert.equal(s.completed.length,4);assert.equal(s.laneShifts.length,1);assert.ok(s.completed.find(p=>p.id==='A').movementId.endsWith('1-left'));assert.ok(frames.some(s=>s.time===5&&s.queues[4].includes('C')&&T.currentLaneShift(s,'A')));
let c=basic();c.arrivals.push({id:'B',dir:0,lane:1,turn:'straight',at:0},{id:'C',dir:0,lane:1,turn:'straight',at:0});({s,frames}=simulate(c));assert.equal(s.completed.length,3);assert.ok(s.laneShifts[0].start>4);assert.ok(frames.some(s=>s.waiting.A?.includes('hueco')));
c=basic();c.scene.entries.find(e=>e.dir===0&&e.lane===1).sign='stop';({s,frames}=simulate(c));assert.equal(s.completed.length,1);assert.ok(frames.some(s=>s.waiting.A?.includes('STOP')));
c=basic();c.arrivals[0]={id:'A',dir:1,lane:1,changeTo:0,turn:'right',at:0,kind:'truck'};({s}=simulate(c));assert.equal(s.completed.length,1);assert.equal(s.completed[0].movementId,'move-1-0-right');
c=basic();c.arrivals.push({id:'B',dir:0,lane:1,changeTo:0,turn:'right',at:0});({s}=simulate(c));assert.ok(s.stalled);assert.equal(s.completed.length,0);assert.ok(!s.laneShifts?.length);
c=basic();c.downstream={holdSeconds:8,blocks:[{dir:1,from:0,until:20}]};({s}=simulate(c));assert.equal(s.completed.length,1);assert.ok(s.completed[0].start>=20);
c=basic();c.signalMode='custom';c.phases=[{green:[{dir:0,lane:0}],greenSeconds:15,clearanceSeconds:2},{green:[{dir:0,lane:1}],greenSeconds:15,clearanceSeconds:2}];({s,frames}=simulate(c));assert.equal(s.completed.length,1);assert.ok(s.completed[0].start>=17);assert.ok(frames.some(s=>s.time>9&&s.time<15&&s.waiting.A?.toLowerCase().includes('rojo')));
for(const change of [x=>delete x.kinematics,x=>x.arrivals[0].changeTo=0,x=>x.arrivals[0].changeTo=2,x=>x.arrivals[0].turn='right',x=>x.scene=createExercise('cross',[0,1,2,3],1),x=>x.arrivals[0].kind='bike',x=>x.arrivals[0].changeTo=null]){const c=basic();change(c);assert.ok(T.validateTemporal(c));}
const raw=JSON.parse(T.exportTemporal(basic(),null));assert.equal(raw.schemaVersion,10);assert.throws(()=>T.importTemporal(JSON.stringify({...raw,schemaVersion:7})));assert.throws(()=>staticSnapshot(basic()));assert.throws(()=>withInfrastructure(basic(),createExercise('cross',[0,1,2,3],1)));
// Rotations, timing and arrival order. Both directions and all axes exercised.
let seed=881;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);let completed=0,shifts=0;
for(let i=0;i<32;i++){
  const c=basic();c.signalMode='sequential';const dir=i%4,from=i%2,to=1-from;c.arrivals=[{id:'A',dir,lane:from,changeTo:to,turn:to?'left':'right',at:Math.floor(rng()*8)},{id:'B',dir,lane:to,turn:'straight',at:Math.floor(rng()*10)},{id:'C',dir,lane:to,turn:'straight',at:Math.floor(rng()*10)},{id:'D',dir:(dir+2)%4,lane:0,turn:'straight',at:Math.floor(rng()*10)}];
  const {s}=simulate(c);completed+=T.temporalFinished(c,s)?1:0;shifts+=s.laneShifts?.length??0;
}
console.log(`Lane changes: 7 targeted and 32 seeded simulations; ${completed}/32 seeded complete, ${shifts} transfers; queue spacing, STOP, red, downstream, replay and invalid inputs OK`);
