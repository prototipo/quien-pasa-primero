const assert=require('node:assert/strict');
const fs=require('node:fs');
const T=require('../../.build/network/temporal');
const K=require('../../.build/network/kinematics');
const {movementConflict}=require('../../.build/network/geometry');
const {createExercise,buildExercise}=require('../../.build/network/configurable');
const eps=1e-6;
let profiles=0;
for(const distance of [0.1,10,44,88,200,600,1800])for(const limit of [5,10,20,40,80])for(const acceleration of [2,20,40])for(const braking of [2,30,40]){
  const p=K.motionProfile(distance,limit,acceleration,braking);assert.equal(K.motionAt(p,0).speed,0);assert.deepEqual(K.motionAt(p,p.duration),{distance,speed:0});
  let previous=K.motionAt(p,0);const dt=p.duration/200;
  for(let i=1;i<=200;i++){const x=K.motionAt(p,i*dt);assert.ok(x.distance>=previous.distance-eps&&x.distance<=distance+eps);assert.ok(x.speed>=0&&x.speed<=limit+eps);assert.ok(x.speed-previous.speed<=acceleration*dt+eps&&previous.speed-x.speed<=braking*dt+eps);previous=x;}
  profiles++;
}
const queue=(c,a)=>c.scene.layout==='corridor'?a.dir/2:c.scene.layout==='round'?a.dir:T.arrivalQueue(a);
const large=a=>['truck','tram','ambulance','urgent'].includes(a.kind);
function simulate(c){
  assert.equal(T.validateTemporal(c),null);const config=JSON.stringify(c),arrivals=new Map(c.arrivals.map(a=>[a.id,a]));let s=T.initialTemporal(c),states=[];
  while(s.time<300&&!s.stalled&&!T.temporalFinished(c,s)){
    const old=s,before=JSON.stringify(old);s=T.stepTemporal(c,s);assert.equal(JSON.stringify(old),before);states.push(s);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);assert.deepEqual(Object.keys(s.approaches).sort(),s.queues.flat().sort());
    const gap=c.arrivals.some(a=>a.kind&&a.kind!=='car')?76:44;
    for(const [k,q] of s.queues.entries()){
      // A follower's target is never ahead of the leader's current position minus the gap.
      // Check positions at the tick and at nine intermediate instants until the next tick.
      for(let f=0;f<1;f+=.1){let leader=-Infinity;for(const p of s.active.filter(p=>queue(c,arrivals.get(p.id))===k))leader=Math.max(leader,T.temporalHeadDistance(c,arrivals.get(p.id)));
        for(const id of q){const a=arrivals.get(id),pos=T.approachPosition(s.approaches[id],s.time+f);assert.ok(pos.distance>=T.temporalHeadDistance(c,a)-eps);assert.ok(pos.distance>=leader+gap-eps,`${id} gap at ${s.time+f}`);assert.ok(pos.speed>=0&&pos.speed<=c.speed+eps);leader=pos.distance;}}
    }
    for(const p of s.active){assert.ok(p.motion);assert.equal(p.end-p.start,p.motion.duration);assert.ok(T.passageProgress(p,s.time)>=0&&T.passageProgress(p,s.time)<=1);const prev=old.active.find(x=>x.id===p.id);if(prev)assert.ok(T.passageProgress(p,s.time)>=T.passageProgress(prev,old.time));
      if(p.start!==s.time)continue;
      const a=arrivals.get(p.id);assert.equal(T.passageSpeedAt(p,s.time),0);assert.equal(T.passageSpeedAt(p,p.end),0);assert.equal(T.passageProgress(p,p.end),1);
      if(c.scene.layout==='cross'&&!T.temporalCrossing(a))assert.notEqual(T.temporalScene(c,s).entries.find(e=>e.dir===a.dir&&e.lane===T.arrivalLane(a)).light,'red');
      for(const q of s.active.filter(q=>q.id!==p.id&&(q.start<s.time||s.active.indexOf(q)<s.active.indexOf(p)))){
        const b=arrivals.get(q.id),radius=large(a)||large(b)?64:40;
        if(c.scene.layout==='round')assert.equal(T.roundPathsConflict(p.path,T.remainingRoundPath(q,s.time,large(b)?36:24),radius),false);
        else if(c.scene.layout==='corridor'||c.arrivals.some(x=>x.kind&&x.kind!=='car'))assert.equal(T.roundPathsConflict(p.path,q.path,radius),false);
        else {const moves=buildExercise(c.scene).network.movements;assert.equal(movementConflict(moves.find(m=>m.id===p.movementId),moves.find(m=>m.id===q.movementId),40),'none');}
      }
    }
  }
  for(let k=0;k<s.queues.length;k++){const expected=c.arrivals.filter(a=>queue(c,a)===k).sort((a,b)=>a.at-b.at).map(a=>a.id);const actual=[...s.completed,...s.active].filter(p=>queue(c,arrivals.get(p.id))===k).map(p=>p.id);assert.deepEqual(actual,expected.slice(0,actual.length));}
  assert.equal(JSON.stringify(c),config);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);return {s,states};
}
const withMotion=c=>({...c,kinematics:{acceleration:20,braking:30}});
let c=withMotion(T.temporalDefault());c.arrivals=[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:0,turn:'straight',at:0},{id:'C',dir:0,turn:'right',at:1}];c.scene.entries.find(e=>e.dir===0).sign='stop';let {s,states}=simulate(c);assert.equal(s.completed.length,3);assert.ok(states.some(s=>s.approaches.A&&T.approachPosition(s.approaches.A,s.time).speed>0));assert.ok(s.completed[0].start>1);const before=states.find(x=>x.time===s.completed[0].start-1);assert.equal(T.approachPosition(before.approaches.A,before.time).speed,0);assert.equal(before.waiting.A,'Detención obligatoria (STOP).');
let total=0,done=0,simultaneous=0;
const cases=[T.temporalDefault(),T.temporalUsersDefault(),T.temporalRoundDefault(),T.temporalCorridorDefault()];
// The sector model has its own leg-level invariants: progress restarts at
// each leg, and the original full-trajectory reservation no longer applies.
for(const file of fs.readdirSync('content/examples').filter(x=>x.startsWith('temporal')&&!x.includes('kinematics'))){
  const example=T.importTemporal(fs.readFileSync('content/examples/'+file,'utf8')).config;
  if(example.roundMode!=='sector'&&!example.arrivals.some(a=>a.initial!==undefined||a.changeTo!==undefined)&&example.downstream?.capacity===undefined&&example.kinematics?.following===undefined)cases.push(example);
}
let seed=887;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<8;i++){const scene=createExercise('cross',[0,1,2,3],i%2?2:1);cases.push({...T.temporalDefault(),scene,signalMode:'sequential',arrivals:Array.from({length:6},(_,j)=>{const e=scene.entries[Math.floor(rng()*scene.entries.length)];return {id:'ABCDEF'[j],dir:e.dir,lane:e.lane,turn:e.turns[Math.floor(rng()*e.turns.length)],at:Math.floor(rng()*15)};})});}
for(const base of cases){c=withMotion(base);({s,states}=simulate(c));total++;if(T.temporalFinished(c,s))done++;if(states.some(x=>x.active.length>1))simultaneous++;}
const sample=T.importTemporal(fs.readFileSync('content/examples/temporal-kinematics-16.json','utf8')).config;({s,states}=simulate(sample));assert.equal(s.completed.length,16);assert.equal(s.time,143);assert.ok(states.some(s=>Object.values(s.approaches).filter(p=>T.approachPosition(p,s.time).speed>0).length>=4));
const exported=JSON.parse(T.exportTemporal(c,null));assert.equal(exported.schemaVersion,7);assert.throws(()=>T.importTemporal(JSON.stringify({...exported,schemaVersion:6})));const invalid=structuredClone(exported);delete invalid.config.kinematics;assert.throws(()=>T.importTemporal(JSON.stringify(invalid)));invalid.config.kinematics={acceleration:0,braking:30};assert.throws(()=>T.importTemporal(JSON.stringify(invalid)));
console.log(`Kinematics: ${profiles} analytical profiles; ${total} simulations, ${done} complete, ${simultaneous} concurrent; queue gaps, STOP dwell, reservations and JSON replay passed.`);
