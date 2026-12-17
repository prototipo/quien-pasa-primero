const assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../../.build/network/temporal');
const {createExercise,solveExercise}=require('../../.build/network/configurable');
const {createCorridor}=require('../../.build/network/corridor');
const {fromStatic,staticSnapshot}=require('../../.build/ui/temporal-draft');
const {analyzeTraffic}=require('../../.build/network/traffic');
const incomplete={stalled:{},horizon:{}};
let checked=0,finished=0,stalled=0,horizon=0,ticks=0;
function run(c,{replay=false}={}){
  assert.equal(T.validateTemporal(c),null);const input=JSON.stringify(c),states=[];
  let s=T.initialTemporal(c);const byId=new Map(c.arrivals.map(a=>[a.id,a]));
  while(s.time<300&&!s.stalled&&!T.temporalFinished(c,s)){
    const prev=s,old=JSON.stringify(prev);s=T.stepTemporal(c,s);states.push(s);ticks++;
    assert.equal(JSON.stringify(prev),old);assert.equal(s.time,prev.time+1);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];
    assert.equal(new Set(ids).size,ids.length);
    assert.deepEqual(ids.sort(),c.arrivals.filter(a=>a.at<=s.time).map(a=>a.id).sort());
    assert.deepEqual(Object.keys(s.approaches??{}).sort(),s.queues.flat().sort());
    if(c.downstream)for(const d of c.scene.arms){
      const o=T.downstreamOccupancy(c,s,d);
      assert.ok(o.reserved.length+o.held.length<=1);
      if(o.blocked)assert.equal(o.reserved.length+o.held.length,0);
    }
    const gap=c.arrivals.some(a=>a.kind&&a.kind!=='car')?76:44;
    for(const [k,q] of s.queues.entries()){
      for(const [i,id] of q.entries()){
        const a=byId.get(id);
        const effective=T.effectiveArrival(a,s);
        if(c.scene.layout==='cross')assert.equal(T.arrivalQueue(effective),k);
        if(i>0)for(const f of [0,.5,.99]){
          const lead=T.approachPosition(s.approaches[q[i-1]],s.time+f),follow=T.approachPosition(s.approaches[id],s.time+f);
          assert.ok(follow.distance>=lead.distance+gap-1e-6,'Approach separation '+id);
        }
      }
    }
    if(c.scene.layout==='cross'){
      for(const p of s.active.filter(p=>p.start===s.time&&!(p.start===0&&byId.get(p.id).initial!==undefined))){
        const a=T.effectiveArrival(byId.get(p.id),s),e=T.temporalScene(c,s).entries.find(e=>e.dir===a.dir&&e.lane===T.arrivalLane(a));
        assert.notEqual(e.light,'red');
        assert.equal(s.clearanceSince,null);
        if(byId.get(p.id).changeTo!==undefined)assert.ok(s.laneShifts.some(x=>x.id===p.id&&x.end<=p.start));
      }
      if(s.phase!==prev.phase){
        assert.equal(prev.active.length,0);assert.ok(prev.clearanceSince!==null);
        assert.ok(s.time-prev.clearanceSince>=(c.phases?.[prev.phase].clearanceSeconds??1));
      }
      for(const x of s.laneShifts??[])if(x.start<=s.time&&s.time<x.end){
        assert.ok(s.queues[T.temporalQueueIndex(x.dir,x.from)].includes(x.id));
        assert.ok(!s.active.some(p=>byId.get(p.id).dir===x.dir));
        for(const id of s.queues[T.temporalQueueIndex(x.dir,x.to)])assert.ok(Math.abs(T.approachPosition(s.approaches[id],s.time).distance-x.distance)>=gap-1e-6);
      }
    }
    for(const [i,p] of s.active.entries())for(const other of s.active.slice(i+1)){
      const margin=[p,other].some(p=>['truck','ambulance'].includes(byId.get(p.id).kind))?64:40;
      const path=x=>c.scene.layout==='round'?c.roundMode==='sector'?T.roundSectorReservation(x,s.time):T.remainingRoundPath(x,s.time,['truck','ambulance'].includes(byId.get(x.id).kind)?36:24):x.path;
      if(c.scene.layout!=='corridor')assert.equal(T.roundPathsConflict(path(p),path(other),margin),false,'Reservation collision at '+s.time);
    }
    if(replay&&s.time%7===0)assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  }
  assert.equal(JSON.stringify(c),input);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
  checked++;if(T.temporalFinished(c,s))finished++;else if(s.stalled)stalled++;else horizon++;
  if(!T.temporalFinished(c,s)){
    const d=analyzeTraffic(c,s),group=incomplete[s.stalled?'stalled':'horizon'];
    for(const k of new Set([...d.cycles.map(x=>'cycle:'+x.kind),...d.waits.map(x=>'wait:'+x.kind)]))group[k]=(group[k]??0)+1;
  }
  return {s,states};
}
const cross=T.temporalIntegratedCrossDefault(),round=T.temporalIntegratedRoundDefault();
for(const [name,c] of [['integrated-cross',cross],['integrated-round',round]]){
  assert.deepEqual(T.importTemporal(fs.readFileSync('content/examples/temporal-'+name+'.json','utf8')).config,c);
}
const x=run(cross,{replay:true});
assert.ok(T.temporalFinished(cross,x.s));assert.equal(x.s.completed[0].id,'A');
assert.equal(T.temporalScene(cross,x.states[0]).entries.find(e=>e.dir===0&&e.lane===0).light,'red');
assert.ok(x.s.laneShifts.some(p=>p.id==='B'));
assert.ok(x.states.some(s=>s.waiting.B?.includes('Salida retenida')));
assert.equal(x.s.completed.find(p=>p.id==='B').start,44);
const r=run(round,{replay:true});assert.ok(T.temporalFinished(round,r.s));
assert.ok(r.states.some(s=>s.active.some(p=>p.id==='A'&&p.end<=s.time)&&s.waiting.A?.includes('Salida retenida')));
assert.equal(r.s.completed.find(p=>p.id==='A').end,29);
assert.ok(r.s.completed.find(p=>p.id==='C').end<r.s.completed.find(p=>p.id==='A').end);
assert.ok(r.s.roundShifts.some(p=>p.id==='A'&&p.direction==='outward'));
// Newly configured cross scenarios do not reserve the historical prefix.
// Every rotation has the same two independent suffix reservations.
for(let dir=0;dir<4;dir++){
  const c={...T.temporalDefault(),scene:createExercise('cross',[0,1,2,3],2),speed:20,kinematics:{acceleration:40,braking:40},arrivals:[{id:'A',dir,lane:0,turn:'straight',at:0,initial:0},{id:'B',dir:(dir+1)%4,lane:0,turn:'straight',at:0}]};
  const fixed=run(c,{replay:true});
  assert.equal(fixed.s.completed.find(p=>p.id==='A').end,7);
  assert.equal(fixed.s.completed.find(p=>p.id==='B').start,5);
  assert.ok(fixed.states.some(s=>s.active.length===2));
  const old=JSON.parse(T.exportTemporal(c,null));assert.equal(old.schemaVersion,13);old.schemaVersion=12;
  const legacy=T.importTemporal(JSON.stringify(old)).config;assert.ok(legacy.legacyInitialReservation);
  const former=run(legacy,{replay:true});assert.equal(former.s.completed.find(p=>p.id==='B').start,7);
  assert.equal(JSON.parse(T.exportTemporal(legacy,former.s)).schemaVersion,12);
  assert.equal(JSON.parse(T.exportTemporal(legacy,former.s)).config.legacyInitialReservation,undefined);
}
// Fixtures generated with the clean, compiled v0.8.15 tree before the fix.
const crypto=require('node:crypto'),legacyFixtures=JSON.parse(fs.readFileSync('tests/fixtures/temporal-v0815-initial-cross.json','utf8'));
let legacyClocks=0;
for(const {raw,expected} of legacyFixtures)for(const e of expected){
  const {config,state}=T.importTemporal(JSON.stringify({...raw,time:e.time}));
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(state)).digest('hex'),e.sha256);
  assert.equal(JSON.parse(T.exportTemporal(config,state)).schemaVersion,12);legacyClocks++;
}
console.log('Exact historical v0.8.15 cross replay:',legacyClocks,'saved instants');
// An original static clearing sequence is reconstructable; compare the legal first mover.
for(let dir=0;dir<4;dir++)for(const type of ['car','moto']){
  const scene=createExercise('cross');scene.sequence={type:'clearing',vehicle:'B'};scene.vehicles=[{id:'A',movementId:'move-'+dir+'-0-straight',kind:type},{id:'B',movementId:'move-'+((dir+1)%4)+'-0-straight'}];
  const c=fromStatic(scene).config;assert.deepEqual(staticSnapshot(c),scene);const {s}=run(c);assert.equal(s.completed[0].id,solveExercise(scene).allowed[0]);
}
for(const condition of ['first0','first1','unknown'])for(let dir=0;dir<4;dir++){
  const scene=createCorridor(condition,dir);scene.vehicles=[{id:'A',movementId:'corridor-0',kind:'truck'},{id:'B',movementId:'corridor-1',kind:'moto'}];
  const c=fromStatic(scene).config;assert.deepEqual(staticSnapshot(c),scene);const result=run(c).s;assert.equal(result.completed[0].id,solveExercise(scene).edges[0].from);
}
assert.throws(()=>staticSnapshot(cross));assert.throws(()=>staticSnapshot(round));
const invalid=T.temporalReverseDefault();delete invalid.arrivals[0].initial;delete invalid.arrivals[1].initial;assert.throws(()=>staticSnapshot(invalid));
const signal=structuredClone(x.states[0]);assert.equal(signal.phase,0);
const short=structuredClone(cross);short.phases[0].greenSeconds=3;short.phases[0].clearanceSeconds=4;
const clearance=run(short);const phase1=clearance.states.find(s=>s.phase===1);assert.ok(phase1.time>=clearance.s.completed.find(p=>p.id==='A').end+4);
// Seeded combinations: asymmetric junctions, mixed types, lane requests,
// disjoint phased greens, future exit reservations and progressive profiles.
let seed=1234567;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),pick=a=>a[Math.floor(rnd()*a.length)];
let valid=0,rejected=0;
for(let i=0;i<200;i++){
  const arms=pick([[0,1,2,3],[0,1,2],[0,2,3],[1,2,3]]),scene=createExercise('cross',arms,2,arms.map((d,i)=>i===0?2:pick([1,2])));
  const arrivals=Array.from({length:8},(_,j)=>{const dir=pick(arms),n=scene.entries.filter(e=>e.dir===dir).length,lane=Math.floor(rnd()*n),change=j!==0&&n===2&&rnd()<.3,turn=pick(scene.entries.find(e=>e.dir===dir&&e.lane===(change?1-lane:lane)).turns);return{id:'ABCDEFGH'[j],dir,lane,turn,at:j===0?0:Math.floor(rnd()*20),kind:pick(['car','moto','truck']),...(change?{changeTo:1-lane}:{}),...(j===0?{initial:0}:{})}});
  const phases=scene.entries.map(e=>({green:[{dir:e.dir,lane:e.lane}],greenSeconds:pick([3,5,8,15]),clearanceSeconds:pick([1,2,3])}));
  const c={...T.temporalDefault(),scene,arrivals,signalMode:'custom',phases,kinematics:{acceleration:pick([2,10,20,40]),braking:pick([2,10,30,40])},downstream:{holdSeconds:pick([0,2,8]),blocks:[{dir:pick(arms),from:20,until:40}]}};
  if(T.validateTemporal(c)){rejected++;continue;}valid++;run(c);
}
assert.ok(valid>=185);assert.ok(rejected>0);
for(let i=0;i<48;i++){
  const n=3+i%4,scene=createExercise('round',Array.from({length:n},(_,i)=>i),2),sector=i%2===0;
  const arrivals=Array.from({length:7},(_,j)=>{const dir=Math.floor(rnd()*n),exit=Math.floor(rnd()*n),a={id:'ABCDEFG'[j],dir,exit,turn:'right',at:j===0?0:Math.floor(rnd()*20),kind:pick(['car','moto','truck'])};if(T.canUseInner(scene,a)&&rnd()<.5)a.ringLane='inner';if(j===0)a.initial=Math.floor(rnd()*T.roundSectorCount(scene,dir,exit));return a;});
  const c={...T.temporalRoundSectorDefault(),scene,arrivals,...(sector?{}:{roundMode:undefined}),downstream:{holdSeconds:2,blocks:[{dir:pick(scene.arms),from:sector?0:50,until:sector?25:65}]}};
  if(!T.validateTemporal(c))run(c);
}
console.log({checked,finished,stalled,horizon,ticks,seededCrossValid:valid,seededCrossRejected:rejected});

console.log('Incomplete scenario diagnostics (nonexclusive):',JSON.stringify(incomplete));
