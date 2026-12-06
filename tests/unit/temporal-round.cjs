const assert=require('node:assert/strict');
const T=require('../../.build/network/temporal');
const {createExercise,buildExercise}=require('../../.build/network/configurable');
const length=p=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
let routes=0, simulations=0, completed=0, simultaneous=0, releases=0;
for(let n=3;n<=6;n++)for(const count of [1,2]){
  const scene=createExercise('round',Array.from({length:n},(_,i)=>i),count);
  const net=buildExercise(scene).network;
  for(const dir of scene.arms)for(const exit of scene.arms){
    const c={...T.temporalRoundDefault(),scene,arrivals:[{id:'A',dir,exit,turn:'right',at:0}]};
    assert.equal(T.validateTemporal(c),null);const path=T.roundTemporalPath(c,c.arrivals[0]);
    assert.deepEqual(path.at(-1),net.lanes.find(l=>l.id===`out-${exit}-0`).points.at(-1));
    assert.ok(path.every(p=>p.every(Number.isFinite)));
    assert.ok(path.slice(1).every((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1])>1e-8));
    const short=T.roundTemporalPath(c,{...c.arrivals[0],exit:(dir+n-1)%n});
    if(exit===dir)assert.ok(length(path)>length(short)+300);
    routes++;
  }
}
function run(c){
  assert.equal(T.validateTemporal(c),null);let s=T.initialTemporal(c),both=false,early=false;
  const entered=[]; const original=JSON.stringify(c);
  while(!T.temporalFinished(c,s)&&s.time<300&&!s.stalled){
    const old=s;s=T.stepTemporal(c,s);assert.equal(s.time,old.time+1);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];
    assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);
    assert.deepEqual(Object.keys(s.waiting).sort(),s.queues.flat().sort());
    for(const [i,p] of s.active.entries())for(const q of s.active.slice(i+1)){
      assert.equal(T.roundPathsConflict(T.remainingRoundPath(p,s.time),T.remainingRoundPath(q,s.time)),false);
      both=true;if(T.roundPathsConflict(p.path,q.path))early=true;
    }
    for(const p of s.active.filter(p=>p.start===s.time)){
      entered.push(p.id);const a=c.arrivals.find(a=>a.id===p.id);
      assert.deepEqual(p.path,T.roundTemporalPath(c,a));
      if(c.scene.entries.find(e=>e.dir===a.dir).sign==='stop')assert.equal(old.queues[a.dir][0],a.id);
    }
    for(const d of c.scene.arms){const expected=c.arrivals.filter(a=>a.dir===d).sort((a,b)=>a.at-b.at).map(a=>a.id);const actual=entered.filter(id=>expected.includes(id));assert.deepEqual(actual,expected.slice(0,actual.length));}
  }
  assert.equal(JSON.stringify(c),original);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  simulations++;if(T.temporalFinished(c,s))completed++;if(both)simultaneous++;if(early)releases++;return s;
}
const example=T.temporalRoundDefault();assert.equal(run(example).completed.length,6);
for(const bad of [{...example.arrivals[0],exit:undefined},{...example.arrivals[0],exit:5},{...example.arrivals[0],lane:1},{...example.arrivals[0],turn:'left'}])assert.ok(T.validateTemporal({...example,arrivals:[bad]}));
assert.ok(T.validateTemporal({...example,signalMode:'sequential'}));
const downgraded=JSON.parse(T.exportTemporal(example,null));downgraded.schemaVersion=2;assert.throws(()=>T.importTemporal(JSON.stringify(downgraded)));
let seed=8303;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<24;i++){
  const n=3+i%4,scene=createExercise('round',Array.from({length:n},(_,i)=>i),i%2+1);
  if(i%3===0)scene.entries[i%n].sign='stop';
  run({...example,scene,speed:30+Math.floor(rand()*51),arrivals:Array.from({length:12},(_,j)=>({id:'ABCDEFGHIJKLMNOP'[j],dir:Math.floor(rand()*n),exit:Math.floor(rand()*n),turn:'right',at:Math.floor(rand()*35)}))});
}
console.log({routes,simulations,completed,simultaneous,releases});
