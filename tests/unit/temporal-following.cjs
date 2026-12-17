const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const T=require('../../.build/network/temporal'),K=require('../../.build/network/kinematics'),D=require('../../.build/network/traffic');
const {createExercise}=require('../../.build/network/configurable');
const {createCorridor}=require('../../.build/network/corridor');
let seed=812018;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),pick=a=>a[Math.floor(rnd()*a.length)];
const eps=1e-6;
function close(a,b,msg){assert.ok(Math.abs(a-b)<eps,msg+' '+a+' != '+b)}
// Sample continuous motion across each tick, including stops within a tick.
for(let i=0;i<1200;i++){
 const a=2+rnd()*38,b=2+rnd()*38,limit=20+rnd()*60,v=rnd()*limit,free=v*v/(2*b)+(i%4===0?0:rnd()*200);
 const p=K.followingStep(free,v,limit,a,b);
 assert.ok(p.acceleration<=a+eps&&p.acceleration>=-b-eps);
 const start=K.followingAt(p,0);close(start.speed,v,'Initial speed');
 let prev=0;
 for(let f=0;f<=1;f+=.05){
  const pos=K.followingAt(p,f);assert.ok(pos.speed>=-eps&&pos.speed<=limit+eps);
  assert.ok(pos.distance>=prev-eps);prev=pos.distance;
  assert.ok(pos.distance+pos.speed*pos.speed/(2*b)<=free+eps,'Stopping envelope');
 }
}
let historical=0;
for(const {file,expected} of JSON.parse(fs.readFileSync('tests/fixtures/temporal-v0817-replay.json','utf8'))){
 const raw=JSON.parse(fs.readFileSync('content/examples/'+file,'utf8'));
 for(const e of expected){
  const {state}=T.importTemporal(JSON.stringify({...raw,time:e.time}));
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(state)).digest('hex'),e.sha256,file+' at '+e.time);historical++;
 }
}
let runs=0,ticks=0,finished=0,stalled=0,horizon=0,braked=0,merges=0;
function run(c,replay=false){
 assert.equal(T.validateTemporal(c),null);const config=JSON.stringify(c),gap=T.gapFor(c),{acceleration,braking}=c.kinematics;
 let s=T.initialTemporal(c),states=[];const byId=new Map(c.arrivals.map(a=>[a.id,a]));
 while(!s.stalled&&s.time<300&&!T.temporalFinished(c,s)){
  const prev=s,old=JSON.stringify(prev);s=T.stepTemporal(c,s);states.push(s);ticks++;
  assert.equal(JSON.stringify(prev),old);assert.equal(s.time,prev.time+1);
  const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(ids.sort(),c.arrivals.filter(a=>a.at<=s.time).map(a=>a.id).sort());
  assert.deepEqual(Object.keys(s.approaches??{}).sort(),s.queues.flat().sort());
  for(const [k,q] of s.queues.entries()){
   for(const [i,id] of q.entries()){
    const p=s.approaches[id],v=p.following,old=prev.approaches?.[id],a=byId.get(id);
    assert.ok(v);assert.ok(v.acceleration<=acceleration+eps&&v.acceleration>=-braking-eps);
    if(v.acceleration< -eps)braked++;
    if(old){const before=T.approachPosition(old,s.time),now=T.approachPosition(p,s.time);close(now.distance,before.distance,'Distance continuity '+id);close(now.speed,before.speed,'Velocity continuity '+id);}
    for(const f of [0,.25,.5,.75,.999,1]){
     const pos=T.approachPosition(p,s.time+f);assert.ok(pos.speed<=T.passageSpeed(c,a)+eps&&pos.speed>=-eps);
     assert.ok(pos.distance>=T.temporalHeadDistance(c,a)-eps);
     if(i>0){const lead=T.approachPosition(s.approaches[q[i-1]],s.time+f);assert.ok(pos.distance-lead.distance>=gap-eps,'Gap '+id);}
    }
    const now=T.approachPosition(p,s.time),next=T.approachPosition(p,s.time+1);
    assert.ok(next.distance<=now.distance+eps);
    if(i>0){
     const lead=T.approachPosition(s.approaches[q[i-1]],s.time);
     assert.ok(next.distance-next.speed*next.speed/(2*braking)>=lead.distance+gap-eps,'Following reserve '+id);
    }
   }
  }
  for(const x of s.laneShifts??[])if(x.start<=s.time&&s.time<x.end){
   assert.ok(s.queues[T.temporalQueueIndex(x.dir,x.from)].includes(x.id));
   assert.ok(!s.active.some(p=>byId.get(p.id).dir===x.dir));
   const fixed=T.approachPosition(s.approaches[x.id],s.time);close(fixed.distance,x.distance,'Lateral distance');close(fixed.speed,0,'Lateral speed');
   for(const id of s.queues[T.temporalQueueIndex(x.dir,x.to)]){
    for(const f of [0,.25,.5,.75,1])assert.ok(Math.abs(T.approachPosition(s.approaches[id],s.time+f).distance-x.distance)>=gap-eps,'Shadow gap '+id);
    const p=T.approachPosition(s.approaches[id],s.time+1);
    if(p.distance>x.distance)assert.ok(p.distance-p.speed*p.speed/(2*braking)>=x.distance+gap-eps,'Shadow braking reserve');
   }
   if(x.start===s.time)merges++;
  }
  if(c.scene.layout!=='corridor')for(const [i,p] of s.active.entries())for(const other of s.active.slice(i+1)){
   const wide=x=>['truck','tram','ambulance','urgent'].includes(byId.get(x.id).kind);
   const path=x=>c.scene.layout==='round'?c.roundMode==='sector'?T.roundSectorReservation(x,s.time):T.remainingRoundPath(x,s.time,wide(x)?36:24):x.path;
   assert.equal(T.roundPathsConflict(path(p),path(other),wide(p)||wide(other)?64:40),false,'Active trajectory collision at '+s.time);
  }
  if(c.downstream)for(const d of c.scene.arms){const o=T.downstreamOccupancy(c,s,d);assert.ok(o.reserved.length+o.held.length<=T.downstreamCapacity(c));if(o.blocked)assert.equal(o.reserved.length+o.held.length,0);}
  if(c.scene.layout==='cross')for(const p of s.active.filter(p=>p.start===s.time&&!(p.start===0&&byId.get(p.id).initial!==undefined))){
   const a=T.effectiveArrival(byId.get(p.id),s);const e=T.temporalScene(c,s).entries.find(e=>e.dir===a.dir&&e.lane===T.arrivalLane(a));
   assert.notEqual(e.light,'red');assert.equal(s.clearanceSince,null);
   const p0=prev.approaches?.[p.id];if(p0){const pos=T.approachPosition(p0,s.time);close(pos.speed,0,'Admitted speed');close(pos.distance,T.temporalHeadDistance(c,a),'Admitted position');}
  }
  if(replay&&s.time%9===0)assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
 }
 assert.equal(JSON.stringify(c),config);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
 runs++;if(T.temporalFinished(c,s))finished++;else if(s.stalled)stalled++;else horizon++;
 return {s,states};
}
const merge=T.temporalMergeDefault(),m=run(merge,true);
assert.deepEqual(T.importTemporal(fs.readFileSync('content/examples/temporal-reactive-merge.json','utf8')).config,merge);
assert.deepEqual(m.s.completed.map(p=>p.id),['B','A','C']);assert.equal(m.s.time,44);
const change=m.s.laneShifts[0];assert.equal(change.start,5);assert.equal(change.end,7);
assert.deepEqual(m.states[change.start].queues[4],['B','C']);assert.deepEqual(m.states[change.end].queues[4],['B','A','C']);
assert.ok(m.states[change.start].approaches.C.following.speed>0);
assert.ok(m.states[6].approaches.C.following.acceleration<0);
const before=structuredClone(merge);delete before.kinematics.following;const orig=runLegacy(before);
assert.notEqual(orig.laneShifts?.[0]?.start,5);
function runLegacy(c){let s=T.initialTemporal(c);while(!T.temporalFinished(c,s)&&s.time<300&&!s.stalled)s=T.stepTemporal(c,s);return s;}
const f=T.temporalFollowingDefault();assert.deepEqual(T.importTemporal(fs.readFileSync('content/examples/temporal-reactive-following.json','utf8')).config,f);
assert.equal(run(f,true).s.completed.length,10);
const dead=T.temporalLaneDeadlockDefault();dead.kinematics.following='reactive';const d=run(dead,true);assert.ok(d.s.stalled);assert.deepEqual(D.analyzeTraffic(dead,d.s).cycles,[{ids:['A','B'],kind:'lane'}]);assert.deepEqual(d.s.completed.map(p=>p.id),['C']);
for(const c of [T.temporalIntegratedCrossDefault(),T.temporalIntegratedRoundDefault(),T.temporalRoundDefault(),T.temporalRoundSectorDefault(),T.temporalCustomDefault(),T.temporalUsersDefault(),T.temporalCorridorDefault(),T.temporalReverseDefault()]){
 c.kinematics={...(c.kinematics??{acceleration:20,braking:30}),following:'reactive'};run(c,true);
}
// Repeat varied geometries, phases, mixed participants, lane requests and
// downstream intervals. No arbitrary release of unresolved priorities.
for(let i=0;i<100;i++){
 const round=i%4===0,corridor=i%4===1,n=3+i%4;
 const scene=round?createExercise('round',Array.from({length:3+i%3},(_,j)=>j),2):corridor?createCorridor(pick(['work0','work1','railClosed','railOpen'])):createExercise('cross',[0,1,2,3],2,[2,1,2,1]);
 const c={...T.temporalDefault(),scene,signalMode:corridor?(scene.corridor.condition.startsWith('work')?'alternating':'fixed'):round?'fixed':'custom',kinematics:{acceleration:pick([2,10,20,40]),braking:pick([2,10,30,40]),following:'reactive'}};
 if(round&&i%8===0)c.roundMode='sector';
 if(corridor&&scene.corridor.condition==='railClosed')c.corridorOpenAt=25;
 if(!corridor)c.downstream={capacity:1+i%4,holdSeconds:pick([0,5,12]),blocks:[{dir:pick(scene.arms),from:10,until:35}]};
 if(!round&&!corridor)c.phases=T.defaultSignalPhases(scene);
 c.arrivals=Array.from({length:8},(_,j)=>{
  const e=corridor?{dir:pick([0,2]),lane:0,turns:['straight']}:pick(scene.entries),change=!round&&!corridor&&scene.entries.filter(x=>x.dir===e.dir).length===2&&rnd()<.35;
  const target=change?scene.entries.find(x=>x.dir===e.dir&&x.lane===1-e.lane):e;
  return {id:'ABCDEFGH'[j],dir:e.dir,lane:e.lane,turn:corridor?'straight':pick(target.turns),at:Math.floor(rnd()*25),kind:pick(['car','moto','truck']),...(round?{exit:pick(scene.arms)}:{}),...(change?{changeTo:1-e.lane}:{})};
 });
 run(c);
}
const raw=JSON.parse(T.exportTemporal(merge,null));assert.equal(raw.schemaVersion,15);
const bad=structuredClone(raw);delete bad.config.kinematics.following;assert.throws(()=>T.importTemporal(JSON.stringify(bad)));
bad.config.kinematics.following='unknown';assert.throws(()=>T.importTemporal(JSON.stringify(bad)));
assert.throws(()=>T.importTemporal(JSON.stringify({...raw,schemaVersion:10})));
console.log({historical,analytical:1200,runs,ticks,finished,stalled,horizon,braked,merges});
