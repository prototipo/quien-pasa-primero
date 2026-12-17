const assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../../.build/network/temporal');
const {createExercise}=require('../../.build/network/configurable');
const {createCorridor}=require('../../.build/network/corridor');
const {fromStatic,staticSnapshot}=require('../../.build/ui/temporal-draft');
let cases=0;
function run(c,finish=true){
  assert.equal(T.validateTemporal(c),null);const input=JSON.stringify(c),states=[T.initialTemporal(c)];
  while(!T.temporalFinished(c,states.at(-1))&&!states.at(-1).stalled&&states.at(-1).time<300){
    const s=T.stepTemporal(c,states.at(-1));states.push(s);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];
    assert.equal(new Set(ids).size,ids.length);
    assert.deepEqual(ids.sort(),c.arrivals.filter(a=>a.at<=s.time).map(a=>a.id).sort());
    if(s.time%5===0)assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
    for(const p of s.active)if(p.rest){assert.equal(T.passageProgress(p,s.time),0);assert.equal(T.passageSpeedAt(p,s.time),0);}
  }
  const last=states.at(-1);assert.equal(T.temporalFinished(c,last),finish);assert.equal(JSON.stringify(c),input);
  assert.deepEqual(T.importTemporal(T.exportTemporal(c,last)).state,last);
  const old=JSON.parse(T.exportTemporal(c,last));assert.equal(old.schemaVersion,c.scene.layout==='cross'?13:12);old.schemaVersion=7;assert.throws(()=>T.importTemporal(JSON.stringify(old)));cases++;
  return {last,states};
}
for(const [name,example] of [['initial-cross',T.temporalInitialCrossDefault],['initial-round',T.temporalInitialRoundDefault],['reverse',T.temporalReverseDefault]]){
  assert.deepEqual(T.importTemporal(fs.readFileSync('content/examples/temporal-'+name+'.json','utf8')).config,example());
}
const cross=T.temporalInitialCrossDefault(),cr=run(cross);
assert.equal(cr.states[1].active[0].id,'A');assert.equal(cr.states[1].active[0].start,0);
assert.deepEqual(cr.states[1].active[0].path,T.initialTemporalPath(cross,cross.arrivals[0]));
assert.ok(cr.states.every(s=>!s.active.some(p=>p.id==='A')||s.active.every(p=>p.id==='A')));
assert.equal(cr.last.completed[0].id,'A');
const bad=structuredClone(cross);bad.arrivals[1].initial=0;assert.ok(T.validateTemporal(bad));
for(const updates of [{initial:1},{initial:0.5},{at:1},{kind:'bike'},{changeTo:1}]){const b=structuredClone(cross);Object.assign(b.arrivals[0],updates);assert.ok(T.validateTemporal(b));}
assert.ok(T.validateTemporal({...cross,kinematics:undefined}));
const blocked=structuredClone(cross);blocked.downstream={holdSeconds:8,blocks:[{dir:2,from:0,until:20}]};assert.ok(T.validateTemporal(blocked));
for(let n=3;n<=6;n++)for(const lanes of [1,2])for(const sector of (lanes===2?[false,true]:[false])){
 const scene=createExercise('round',Array.from({length:n},(_,i)=>i),lanes);
 for(const dir of scene.arms)for(const exit of scene.arms){
  const a={id:'A',dir,exit,turn:'right',at:0,initial:0};
  if(lanes===2&&T.canUseInner(scene,a))a.ringLane='inner';
  const c={...T.temporalInitialRoundDefault(),scene,arrivals:[a],...(sector?{roundMode:'sector'}:{roundMode:undefined})};
  for(const initial of [0,T.roundSectorCount(scene,dir,exit)-1]){
   a.initial=initial;const {states}=run(c);const legs=T.roundTemporalLegs(c,a);
   assert.deepEqual(T.initialTemporalPath(c,a)[0],legs[initial].path.at(-1));
   assert.deepEqual(states[1].active[0].path[0],legs[initial].path.at(-1));
   if(sector)assert.equal(states[1].active[0].round.index,initial+1);
  }
 }
}
const round=T.temporalInitialRoundDefault();run(round);const held=structuredClone(round);held.downstream={holdSeconds:8,blocks:[{dir:3,from:0,until:35}]};const h=run(held);assert.ok(h.last.completed.find(p=>p.id==='A').end>=35);
for(let orientation=0;orientation<4;orientation++)for(const kindA of ['truck','car','moto'])for(const kindB of ['truck','car','moto']){
 const c=T.temporalReverseDefault();c.scene.corridor.orientation=orientation;c.arrivals[0].kind=kindA;c.arrivals[1].kind=kindB;
 const {last,states}=run(c,kindA!==kindB);
 if(kindA===kindB){assert.equal(last.time,0);assert.equal(last.encounter.phase,'uncertain');assert.ok(last.active.every(p=>p.rest));continue;}
 assert.equal(last.encounter.phase,'done');assert.deepEqual(last.completed.map(p=>p.id),[last.encounter.winner,last.encounter.loser]);
 const reversed=states.filter(s=>s.encounter?.phase==='reversing');assert.ok(reversed.length>1);
 for(const s of reversed){assert.equal(s.active.find(p=>p.id===last.encounter.winner).rest,true);assert.ok(s.active.find(p=>p.id===last.encounter.loser).reverse);}
 assert.equal(last.reversal.id,last.encounter.loser);assert.ok(last.completed[0].end>=last.reversal.end);
}
for(let orientation=0;orientation<4;orientation++)for(const role of [0,1]){
 const c=T.temporalReverseDefault();c.scene=createCorridor('first'+role,orientation);delete c.arrivals[1-role].initial;
 const {last}=run(c);assert.equal(last.completed[0].id,'AB'[role]);assert.equal(last.reversal,undefined);
 const source=structuredClone(c.scene);source.vehicles=c.arrivals.map(a=>({id:a.id,movementId:'corridor-'+a.dir/2,kind:a.kind}));
 const converted=fromStatic(source).config;assert.equal(converted.arrivals[role].initial,0);assert.deepEqual(staticSnapshot(converted),source);
}
const source=createExercise('cross');source.vehicles=[{id:'A',movementId:'move-0-0-straight'},{id:'B',movementId:'move-1-0-straight'}];source.sequence={type:'clearing',vehicle:'A'};
const converted=fromStatic(source).config;assert.equal(converted.arrivals[0].initial,0);assert.equal(converted.scene.sequence,undefined);assert.deepEqual(staticSnapshot(converted),source);
for(const change of [c=>delete c.arrivals[0].initial,c=>c.arrivals[1].dir=0,c=>c.arrivals.push({...c.arrivals[0],id:'C'}),c=>c.scene=createCorridor('railClosed')]){
 const c=T.temporalReverseDefault();change(c);assert.ok(T.validateTemporal(c));
}
console.log('Initial occupancy:',cases,'scenarios, replay, priority, reversal, and static conversion OK');
