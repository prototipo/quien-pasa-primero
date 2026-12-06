const assert=require('node:assert/strict');
const T=require('../../.build/network/temporal');
const {createExercise}=require('../../.build/network/configurable');
function simulate(c){
  assert.equal(T.validateTemporal(c),null);let s=T.initialTemporal(c),states=[];const before=JSON.stringify(c);
  while(s.time<300&&!s.stalled&&!T.temporalFinished(c,s)){
    const old=s,oldJSON=JSON.stringify(s);s=T.stepTemporal(c,s);assert.equal(JSON.stringify(old),oldJSON);states.push(s);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);
    for(const dir of c.scene.arms){const o=T.downstreamOccupancy(c,s,dir);assert.ok(o.reserved.length+o.held.length<=1);if(o.blocked)assert.equal(o.reserved.length+o.held.length,0);}
    for(const p of s.active.filter(p=>p.start===s.time)){const a=c.arrivals.find(a=>a.id===p.id),dir=T.temporalExit(c,a);if(dir!==undefined)assert.ok(!c.downstream.blocks.some(b=>b.dir===dir&&b.from<p.end+c.downstream.holdSeconds&&b.until>p.start));}
  }
  assert.equal(JSON.stringify(c),before);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);return {s,states};
}
let c=T.temporalDownstreamDefault(),{s,states}=simulate(c);assert.equal(s.completed.length,4);assert.match(states[0].waiting.A,/Salida retenida/);assert.equal(T.temporalScene(c,states[0]).entries.find(e=>e.dir===0).light,'green');assert.equal(s.completed.find(p=>p.id==='A').start,20);assert.equal(s.completed.find(p=>p.id==='B').start,0);assert.ok(!states.slice(0,20).some(s=>s.stalled));
const south=s.completed.filter(p=>p.id!=='B');for(let i=1;i<south.length;i++)assert.ok(south[i].start>=south[i-1].end+8);
// A future scheduled blockage overlaps a candidate traversal; admission waits in advance.
c=T.temporalDownstreamDefault();c.arrivals=[{id:'A',dir:0,turn:'straight',at:0}];c.downstream={holdSeconds:0,blocks:[{dir:2,from:1,until:12},{dir:2,from:10,until:15}]};({s,states}=simulate(c));assert.equal(s.completed[0].start,15);assert.match(states[0].waiting.A,/retención prevista/);assert.equal(T.downstreamOccupancy(c,states[0],2).blocked,false);
// No new priority can be invented, even if a downstream hold ends.
c=T.temporalDefault();c.arrivals=[{id:'A',dir:0,turn:'straight',at:0}];c.scene.entries.forEach(e=>e.light=e.dir%2?'green':'red');c.downstream={holdSeconds:0,blocks:[{dir:2,from:0,until:10}]};({s}=simulate(c));assert.equal(s.completed.length,0);assert.ok(s.stalled);
// Both movement models, roundabouts, T junctions, mixed and asymmetric approaches.
let complete=0;const cases=[];
for(const base of [T.temporalDownstreamDefault(),T.temporalRoundDefault(),T.temporalUsersDefault(),T.temporalKinematicsDefault()])for(const progressive of [false,true]){c=structuredClone(base);c.downstream={holdSeconds:4,blocks:[{dir:c.scene.arms[0],from:0,until:14}]};if(progressive)c.kinematics={acceleration:20,braking:30};else delete c.kinematics;cases.push(c);}
for(const arms of [[0,1,2],[0,1,2,3]]){const scene=createExercise('cross',arms,2,arms.map((_,i)=>i%2?1:2));cases.push({...T.temporalDefault(),scene,signalMode:'sequential',arrivals:scene.entries.map((e,i)=>({id:'ABCDEFGH'[i],dir:e.dir,lane:e.lane,turn:e.turns[0],at:i})),downstream:{holdSeconds:3,blocks:[{dir:arms[1],from:5,until:22}]}});}
for(const c of cases){const {s}=simulate(c);if(T.temporalFinished(c,s))complete++;}
const raw=JSON.parse(T.exportTemporal(T.temporalDownstreamDefault(),null));assert.equal(raw.schemaVersion,8);for(const n of [1,2,3,4,5,6,7])assert.throws(()=>T.importTemporal(JSON.stringify({...raw,schemaVersion:n})));for(const d of [null,{holdSeconds:-1,blocks:[]},{holdSeconds:61,blocks:[]},{holdSeconds:0,blocks:[{dir:5,from:0,until:20}]},{holdSeconds:0,blocks:[{dir:0,from:20,until:20}]},{holdSeconds:0,blocks:[{dir:0,from:0,until:301}]}]){const bad=structuredClone(raw);bad.config.downstream=d;assert.throws(()=>T.importTemporal(JSON.stringify(bad)));}const missing=structuredClone(raw);delete missing.config.downstream;assert.throws(()=>T.importTemporal(JSON.stringify(missing)));assert.notEqual(T.validateTemporal({...T.temporalCorridorDefault(),downstream:{holdSeconds:0,blocks:[]}}),null);
console.log(`Downstream: green-but-blocked, forecast, release, FIFO, red, historical formats; ${cases.length} additional simulations, ${complete} completed.`);
