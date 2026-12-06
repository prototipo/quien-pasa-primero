const assert=require('node:assert/strict');
const T=require('../../.build/network/temporal');
const {createExercise,buildExercise}=require('../../.build/network/configurable');
const radius=p=>Math.hypot(...p);
let routes=0,rejected=0,simulations=0,completed=0,simultaneous=0;
for(let n=3;n<=6;n++){
  const scene=createExercise('round',Array.from({length:n},(_,i)=>i),2),net=buildExercise(scene).network;
  for(const dir of scene.arms)for(const exit of scene.arms){
    const a={id:'A',dir,exit,turn:'right',at:0,ringLane:'inner'},c={...T.temporalRoundDefault(),scene,arrivals:[a]};
    const sectors=(dir-exit+n)%n||n;
    if(sectors<3){assert.ok(T.validateTemporal(c));assert.throws(()=>T.roundTemporalPath(c,a));rejected++;continue;}
    assert.equal(T.validateTemporal(c),null);const path=T.roundTemporalPath(c,a);
    assert.deepEqual(path.at(-1),net.lanes.find(l=>l.id===`out-${exit}-0`).points.at(-1));
    assert.ok(path.every(p=>p.every(Number.isFinite)));
    assert.ok(path.slice(1).every((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1])>1e-8));
    const inner=path.map((p,i)=>Math.abs(radius(p)-76)<1e-6?i:-1).filter(i=>i>=0);
    assert.ok(inner.length>=25);assert.equal(inner.at(-1)-inner[0]+1,inner.length);
    assert.ok(path.slice(0,inner[0]).some(p=>Math.abs(radius(p)-108)<1e-6));
    assert.ok(path.slice(inner.at(-1)+1).filter(p=>Math.abs(radius(p)-108)<1e-6).length>=25);
    for(let i=1;i<path.length;i++)if(radius(path[i])<=108+1e-6&&radius(path[i-1])<=108+1e-6){const [x,y]=path[i-1],[u,v]=path[i];assert.ok(x*v-y*u<1e-6);}
    const outer=T.roundTemporalPath(c,{...a,ringLane:undefined});assert.ok(outer.every(p=>radius(p)>107.9));
    routes++;
  }
}
const bad=T.temporalRoundDefault();bad.arrivals[0].ringLane='inner';assert.ok(T.validateTemporal(bad));
assert.ok(T.validateTemporal({...T.temporalDefault(),arrivals:[{...T.temporalDefault().arrivals[0],ringLane:'inner'}]}));
function run(c){
  assert.equal(T.validateTemporal(c),null);let s=T.initialTemporal(c),both=false;const entered=[];const original=JSON.stringify(c);
  while(!T.temporalFinished(c,s)&&s.time<300&&!s.stalled){
    const old=s;s=T.stepTemporal(c,s);assert.equal(s.time,old.time+1);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];
    assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);
    assert.deepEqual(Object.keys(s.waiting).sort(),s.queues.flat().sort());
    for(const [i,p] of s.active.entries())for(const q of s.active.slice(i+1)){assert.equal(T.roundPathsConflict(T.remainingRoundPath(p,s.time),T.remainingRoundPath(q,s.time)),false);both=true;}
    for(const p of s.active.filter(p=>p.start===s.time)){entered.push(p.id);const a=c.arrivals.find(a=>a.id===p.id);assert.deepEqual(p.path,T.roundTemporalPath(c,a));if(c.scene.entries.find(e=>e.dir===a.dir).sign==='stop')assert.equal(old.queues[a.dir][0],a.id);}
    for(const d of c.scene.arms){const expected=c.arrivals.filter(a=>a.dir===d).sort((a,b)=>a.at-b.at).map(a=>a.id);const actual=entered.filter(id=>expected.includes(id));assert.deepEqual(actual,expected.slice(0,actual.length));}
  }
  assert.equal(JSON.stringify(c),original);const raw=T.exportTemporal(c,s);assert.equal(JSON.parse(raw).schemaVersion,4);assert.deepEqual(T.importTemporal(raw).state,s);
  const downgraded=JSON.parse(raw);downgraded.schemaVersion=3;assert.throws(()=>T.importTemporal(JSON.stringify(downgraded)));
  simulations++;if(T.temporalFinished(c,s))completed++;if(both)simultaneous++;return s;
}
let seed=8404;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<12;i++){
  const n=3+i%4,scene=createExercise('round',Array.from({length:n},(_,i)=>i),2);
  if(i%3===0)scene.entries[i%n].sign='stop';
  const arrivals=Array.from({length:10},(_,j)=>{const dir=Math.floor(rand()*n),inner=j%2===0,k=inner?3+Math.floor(rand()*(n-2)):1+Math.floor(rand()*n);return {id:'ABCDEFGHIJKLMNOP'[j],dir,exit:(dir+n-k)%n,turn:'right',at:Math.floor(rand()*30),...(inner?{ringLane:'inner'}:{})}});
  run({...T.temporalRoundDefault(),scene,speed:45+Math.floor(rand()*36),arrivals});
}
const example=T.importTemporal(require('fs').readFileSync('content/examples/temporal-round-inner-16.json','utf8')).config;
const result=run(example);assert.equal(result.completed.length,16);
console.log({routes,rejected,simulations,completed,simultaneous,exampleTime:result.time});
const history=require('../fixtures/temporal-v083-round.json');
for(const f of history){const s=T.importTemporal(f.raw).state;const summary={...s,active:s.active.map(({path,...p})=>p),completed:s.completed.map(({path,...p})=>p)};assert.deepEqual(summary,f.state);}
console.log(`${history.length} v0.8.3 roundabout snapshots replayed with identical decisions, timing and queue states.`);
