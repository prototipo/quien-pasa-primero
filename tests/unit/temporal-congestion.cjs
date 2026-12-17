const assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../../.build/network/temporal'),D=require('../../.build/network/traffic');
const {createExercise}=require('../../.build/network/configurable');
let runs=0,ticks=0;
function run(c,{replay=false}={}){
  assert.equal(T.validateTemporal(c),null);const config=JSON.stringify(c);
  let s=T.initialTemporal(c),stats={peakQueue:0,peakTotal:0,queuedVehicleSeconds:0,peakExit:0},maxOutside=0,saturated=false;
  while(!s.stalled&&s.time<300&&!T.temporalFinished(c,s)){
    const prev=s,old=JSON.stringify(prev);s=T.stepTemporal(c,s);ticks++;
    assert.equal(JSON.stringify(prev),old);assert.equal(s.time,prev.time+1);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];
    assert.equal(new Set(ids).size,ids.length);
    assert.deepEqual(ids.sort(),c.arrivals.filter(a=>a.at<=s.time).map(a=>a.id).sort());
    const before=JSON.stringify(s),report=D.analyzeTraffic(c,s);assert.equal(JSON.stringify(s),before);
    assert.equal(report.totalQueued,s.queues.flat().length);
    assert.equal(report.outside+report.queues.flatMap(q=>q.visible).length,report.totalQueued);
    maxOutside=Math.max(maxOutside,report.outside);
    stats.peakQueue=Math.max(stats.peakQueue,report.maxQueue);
    stats.peakTotal=Math.max(stats.peakTotal,report.totalQueued);
    stats.queuedVehicleSeconds+=report.totalQueued;
    for(const e of report.exits){
      assert.ok(e.used<=e.capacity);assert.equal(e.used,e.reserved.length+e.held.length);
      assert.equal(e.saturated,e.used===e.capacity);saturated||=e.saturated;
      assert.equal(e.used,T.downstreamOccupancy(c,s,e.dir).reserved.length+T.downstreamOccupancy(c,s,e.dir).held.length);
      if(e.blocked)assert.equal(e.used,0);
      if(e.nextFreeAt!==undefined){
        assert.ok(e.nextFreeAt>s.time);assert.ok(!c.downstream.blocks.some(b=>b.dir===e.dir&&b.from<=e.nextFreeAt&&e.nextFreeAt<b.until));
        const ends=[...s.active.filter(p=>e.reserved.includes(p.id)),...s.completed.filter(p=>e.held.includes(p.id))].map(p=>p.end+c.downstream.holdSeconds);
        assert.ok(ends.filter(x=>x>e.nextFreeAt).length<e.capacity);
      }
      stats.peakExit=Math.max(stats.peakExit,e.used);
    }
    if(c.downstream?.capacity!==undefined)assert.deepEqual(s.traffic,stats);
    else assert.equal(s.traffic,undefined);
    if(replay&&s.time%19===0)assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  }
  assert.equal(JSON.stringify(c),config);
  assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  runs++;return {s,maxOutside,saturated,report:D.analyzeTraffic(c,s)};
}
const congestion=T.temporalCongestionDefault();
assert.deepEqual(T.importTemporal(fs.readFileSync('content/examples/temporal-congestion.json','utf8')).config,congestion);
const multi=run(congestion,{replay:true});
assert.equal(multi.s.completed.length,10);assert.equal(multi.s.time,107);
assert.equal(multi.maxOutside,7);assert.equal(multi.s.traffic.peakQueue,10);assert.ok(multi.saturated);
const one=run({...congestion,downstream:{...congestion.downstream,capacity:1}});
assert.equal(one.s.time,188);assert.ok(one.s.traffic.queuedVehicleSeconds>multi.s.traffic.queuedVehicleSeconds);
for(const capacity of [3,4])assert.equal(run({...congestion,downstream:{...congestion.downstream,capacity}}).s.completed.length,10);
const lane=T.temporalLaneDeadlockDefault(),dead=run(lane,{replay:true});
assert.deepEqual(T.importTemporal(fs.readFileSync('content/examples/temporal-lane-deadlock.json','utf8')).config,lane);
assert.ok(dead.s.stalled);assert.deepEqual(dead.report.cycles,[{ids:['A','B'],kind:'lane'}]);assert.deepEqual(dead.s.completed.map(p=>p.id),['C']);
const graph=[{id:'A',kind:'priority',blockers:['B']},{id:'B',kind:'priority',blockers:['C']},{id:'C',kind:'priority',blockers:['A']},{id:'D',kind:'queue',blockers:['A']}];
assert.deepEqual(D.waitCycles(graph),[{ids:['A','B','C'],kind:'priority'}]);assert.deepEqual(D.waitCycles(graph,new Set(['B'])),[]);
assert.deepEqual(D.waitCycles(graph.map(w=>w.id==='B'?{...w,kind:'ambiguous'}:w)),[]);
const unknown=T.temporalReverseDefault();unknown.arrivals[0].kind='car';const u=run(unknown);
assert.deepEqual(u.report.uncertain,['A','B']);assert.deepEqual(u.report.cycles,[]);
const red=T.temporalDownstreamDefault();red.arrivals=[{id:'A',dir:1,turn:'straight',at:0}];red.downstream={capacity:1,holdSeconds:8,blocks:[{dir:3,from:0,until:100}]};
const blocked=run(red);assert.ok(blocked.s.stalled);assert.ok(blocked.s.time<100);assert.deepEqual(blocked.report.permanentlyRed,['A']);
const legacy=structuredClone(red);delete legacy.downstream.capacity;assert.ok(run(legacy).s.time>=100);
for(const c of [T.temporalIntegratedCrossDefault(),T.temporalIntegratedRoundDefault(),T.temporalRoundDefault(),T.temporalRoundSectorDefault(),T.temporalCustomDefault(),T.temporalLaneDeadlockDefault()]){
  c.downstream={...(c.downstream??{holdSeconds:4,blocks:[]}),capacity:2};
  assert.equal(JSON.parse(T.exportTemporal(c,null)).schemaVersion,14);
  const x=run(c,{replay:true});if(c.arrivals.some(a=>a.initial!==undefined))assert.ok(T.temporalFinished(c,x.s));
}
const raw=JSON.parse(T.exportTemporal(congestion,null));
for(const cap of [0,5,1.5,null,'2']){const invalid=structuredClone(raw);invalid.config.downstream.capacity=cap;assert.throws(()=>T.importTemporal(JSON.stringify(invalid)));}
const missing=structuredClone(raw);delete missing.config.downstream.capacity;assert.throws(()=>T.importTemporal(JSON.stringify(missing)));
assert.throws(()=>T.importTemporal(JSON.stringify({...raw,schemaVersion:8})));
// Different exit capacities, multiple programmed closures and randomized arrivals.
let seed=202617;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),pick=a=>a[Math.floor(rnd()*a.length)];
for(let i=0;i<64;i++){
  const n=3+i%4,round=i%2===0;
  const scene=round?createExercise('round',Array.from({length:n},(_,j)=>j),2):createExercise('cross',[0,1,2,3],i%4===1?2:1);
  const c={...T.temporalDefault(),scene,signalMode:round?'fixed':'sequential',kinematics:{acceleration:20,braking:30},downstream:{capacity:1+i%4,holdSeconds:pick([0,5,12,20]),blocks:[{dir:pick(scene.arms),from:0,until:15},{dir:pick(scene.arms),from:22,until:44}]}};
  if(round&&i%4===0)c.roundMode='sector';
  c.arrivals=Array.from({length:8},(_,j)=>{const e=pick(scene.entries);return {id:'ABCDEFGH'[j],dir:e.dir,lane:e.lane,turn:pick(e.turns),at:Math.floor(rnd()*25),...(round?{exit:pick(scene.arms)}:{})}});
  // For cross and round, the configured lanes and turns are selected from the actual network.
  run(c);
}
console.log('Congestion:',runs,'simulations;',ticks,'ticks; capacity, queue counts, cycle diagnostics, independent traffic, programmed releases and exact replay passed.');
