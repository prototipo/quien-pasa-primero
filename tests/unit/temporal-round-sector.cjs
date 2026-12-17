const assert=require('node:assert/strict');
const fs=require('node:fs');
const T=require('../../.build/network/temporal');
const {createExercise}=require('../../.build/network/configurable');
let routes=0,simulations=0,waits=0,simultaneous=0;
for(let n=3;n<=6;n++){
  const scene=createExercise('round',Array.from({length:n},(_,i)=>i),2);
  for(const dir of scene.arms)for(const exit of scene.arms)for(const inner of [false,true]){
    const a={id:'A',dir,exit,turn:'right',at:0,...(inner?{ringLane:'inner'}:{})},c={...T.temporalRoundSectorDefault(),scene,arrivals:[a]};
    if(inner&&!T.canUseInner(scene,a)){assert.ok(T.validateTemporal(c));continue;}
    const legs=T.roundTemporalLegs(c,a);
    assert.equal(T.validateTemporal(c),null);
    assert.equal(legs.length,T.roundSectorCount(scene,dir,exit)+1);
    assert.equal(legs[0].kind,'entry');assert.equal(legs.at(-1).kind,'exit');
    assert.equal(legs.filter(l=>l.kind==='inward').length,+inner);assert.equal(legs.filter(l=>l.kind==='outward').length,+inner);
    assert.deepEqual(legs.flatMap((l,i)=>i?l.path.slice(1):l.path),T.roundTemporalPath(c,a));
    for(let i=1;i<legs.length;i++)assert.deepEqual(legs[i-1].path.at(-1),legs[i].path[0]);
    routes++;
  }
}
function run(c,{replay=false}={}){
  assert.equal(T.validateTemporal(c),null);
  const immutable=JSON.stringify(c),entered=[],starts=new Map(),allStages=new Map(),waitHistory=[];let s=T.initialTemporal(c),both=false;
  const byId=new Map(c.arrivals.map(a=>[a.id,a]));
  while(!T.temporalFinished(c,s)&&s.time<300&&!s.stalled){
    const old=s;s=T.stepTemporal(c,s);assert.equal(s.time,old.time+1);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];
    assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);
    assert.ok(s.active.length<c.scene.arms.length);
    for(const [i,p] of s.active.entries()){
      const a=byId.get(p.id),stage=p.round,legs=T.roundTemporalLegs(c,a),previous=old.active.find(o=>o.id===p.id);
      assert.deepEqual(p.path,legs[stage.index].path);assert.equal(stage.kind,legs[stage.index].kind);
      if(!previous){
        assert.equal(stage.index,0);assert.equal(p.start,s.time);assert.equal(stage.enteredAt,s.time);entered.push(p.id);starts.set(p.id,s.time);
        if(c.scene.entries.find(e=>e.dir===a.dir).sign==='stop')assert.equal(old.queues[a.dir][0],a.id);
      }else if(previous.round.index!==stage.index){
        assert.equal(stage.index,previous.round.index+1);assert.ok(previous.end<=s.time);assert.deepEqual(p.path[0],previous.path.at(-1));
        assert.equal(p.start,s.time);assert.equal(stage.enteredAt,previous.round.enteredAt);
      }else assert.deepEqual(p,previous);
      const oldStage=allStages.get(p.id);if(oldStage!==stage.index)allStages.set(p.id,stage.index);
      if(p.end<=s.time){assert.ok(s.waiting[p.id]);assert.equal(T.passageSpeedAt(p,s.time),0);assert.equal(T.passageProgress(p,s.time),1);if(s.waiting[p.id].includes('hueco')){waits++;waitHistory.push([s.time,p.id,s.waiting[p.id]]);}}
      else assert.equal(s.waiting[p.id],undefined);
      if(stage.kind==='exit'&&c.downstream)assert.ok(c.downstream.blocks.every(b=>b.dir!==a.exit||b.from>=p.end+c.downstream.holdSeconds||b.until<=p.start));
      for(const q of s.active.slice(i+1)){
        const margin=[a,byId.get(q.id)].some(v=>['truck','ambulance'].includes(v.kind))?64:40;
        assert.equal(T.roundPathsConflict(T.roundSectorReservation(p,s.time),T.roundSectorReservation(q,s.time),margin),false);
        if(p.end>s.time&&q.end>s.time)both=true;
      }
    }
    for(const d of c.scene.arms){
      const expected=c.arrivals.filter(a=>a.dir===d).sort((a,b)=>a.at-b.at).map(a=>a.id);
      assert.deepEqual(entered.filter(id=>expected.includes(id)),expected.slice(0,entered.filter(id=>expected.includes(id)).length));
      if(c.downstream){const o=T.downstreamOccupancy(c,s,d);assert.ok(o.reserved.length+o.held.length<=1);assert.ok(o.reserved.every(id=>s.active.find(p=>p.id===id).round.kind==='exit'));}
    }
    if(replay&&s.time%5===0)assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  }
  assert.equal(JSON.stringify(c),immutable);assert.ok(T.temporalFinished(c,s),JSON.stringify({time:s.time,completed:s.completed.map(p=>p.id),waiting:s.waiting}));
  for(const p of s.completed){const a=byId.get(p.id);assert.equal(p.start,starts.get(p.id));assert.deepEqual(p.path,T.roundTemporalPath(c,a));assert.equal(allStages.get(p.id),T.roundTemporalLegs(c,a).length-1);}
  for(const a of c.arrivals)assert.deepEqual((s.roundShifts??[]).filter(x=>x.id===a.id).map(x=>x.direction),a.ringLane?['inward','outward']:[]);
  const raw=T.exportTemporal(c,s);assert.equal(JSON.parse(raw).schemaVersion,11);assert.deepEqual(T.importTemporal(raw).state,s);
  const downgraded=JSON.parse(raw);downgraded.schemaVersion=7;assert.throws(()=>T.importTemporal(JSON.stringify(downgraded)));simulations++;if(both)simultaneous++;
  return {s,waitHistory};
}
const example=T.temporalRoundSectorDefault(),saved=T.importTemporal(fs.readFileSync('content/examples/temporal-round-sector.json','utf8')).config;
assert.deepEqual(saved,example);
const demo=run(example,{replay:true});assert.equal(demo.s.time,32);assert.deepEqual(demo.waitHistory.map(w=>w.slice(0,2)),Array.from({length:7},(_,i)=>[15+i,'C']));
assert.equal(demo.s.roundShifts.find(x=>x.id==='C'&&x.direction==='outward').start,22);
const blocked=structuredClone(example);blocked.downstream={holdSeconds:8,blocks:[{dir:3,from:0,until:35}]};blocked.scene.entries[0].sign='stop';
const result=run(blocked,{replay:true});assert.ok(result.s.completed.find(p=>p.id==='A').end>=35);
for(const bad of [{...example,kinematics:undefined},{...example,roundMode:'other'},{...example,scene:createExercise('round',[0,1,2,3,4,5],1)},{...T.temporalDefault(),roundMode:'sector'}])assert.ok(T.validateTemporal(bad));
const missing=JSON.parse(T.exportTemporal(example,null));delete missing.config.roundMode;assert.throws(()=>T.importTemporal(JSON.stringify(missing)));
let seed=8414,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<48;i++){
  const n=3+i%4,scene=createExercise('round',Array.from({length:n},(_,i)=>i),2);
  if(i%4===0)scene.entries[i%n].sign='stop';
  const arrivals=Array.from({length:10},(_,j)=>{const dir=Math.floor(rand()*n),inner=j%2===0,k=inner?3+Math.floor(rand()*(n-2)):1+Math.floor(rand()*n);return {id:'ABCDEFGHIJKLMNOP'[j],dir,exit:(dir+n-k)%n,turn:'right',at:Math.floor(rand()*30),...(inner?{ringLane:'inner'}:{}),...(i%3===0&&j%3===0?{kind:'truck'}:{})}});
  run({...example,scene,arrivals});
}
console.log({routes,simulations,waits,simultaneous,exampleTime:demo.s.time,retentionTime:result.s.time});
