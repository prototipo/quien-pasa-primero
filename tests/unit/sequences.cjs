const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {drawing}=require('../../.build/ui/network-scene');
const cases=[];
for(let d=0;d<4;d++){
  cases.push(E.phaseCase(d), E.laneCase(d,true),E.laneCase(d,false),E.roundCase(1,d),E.roundCase(2,d),E.roundCase(2,d,'change'));
  for(const [type,variants] of [['timed',['ns','ew']],['arrival',['clear','simultaneous']],['turn',['left','right']]])for(const variant of variants)cases.push(E.extensionCase(type,variant,d));
}
for(const s of cases){
  const n=E.copyBasicScenario(s);assert.ok(n,s.title);assert.equal(E.validateExercise(n),null);
  const a=E.solve(s), b=E.solveExercise(n);assert.equal(E.decisionSignature(a),E.decisionSignature(b));
  assert.ok(!/NaN|undefined|Infinity/.test(drawing(n,false,[])));
  const before=JSON.stringify(n),oldNext=E.nextPhase(s),newNext=E.nextNetworkPhase(n,b.orders[0]);
  assert.equal(!!oldNext,!!newNext);assert.equal(JSON.stringify(n),before);
  if(newNext){assert.equal(E.decisionSignature(E.solve(oldNext)),E.decisionSignature(E.solveExercise(newNext)));assert.equal(E.nextNetworkPhase(n,['Z']),null);assert.equal(E.nextNetworkPhase(newNext,E.solveExercise(newNext).orders[0]),null);}
}
const invalid=structuredClone(E.networkClassics.at(-1).scenario);invalid.sequence.vehicle='Z';assert.ok(E.validateExercise(invalid));assert.equal(E.nextNetworkPhase(invalid,['A']),null);
const bad=structuredClone(E.networkClassics.at(-2).scenario);bad.entries[1].light='green';assert.ok(E.validateExercise(bad));
let seed=740;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const audit=[...E.classics];for(const level of ['basic','signs','lights','complex','mixed','users','surface','agent','arrow','lanes','round','phases','jam'])for(let i=0;i<100;i++)audit.push(E.random(level,rng));
let count=0;const refused={};for(const s of audit){const n=E.copyBasicScenario(s);if(n)count++;else{const k=s.extension?.type??(s.round?'round':s.skew?'skew':s.phasePlan?'phase':s.lanes===2?'lanes':'ordinary');refused[k]=(refused[k]??0)+1;}assert.equal(E.decisionSignature(E.solveForPlay(s)),E.decisionSignature(E.solve(s)));}
console.log(`Sequences: ${cases.length} fixed conversions with state checks; audit ${count}/${audit.length} copied, refused ${JSON.stringify(refused)}; all game decisions equivalent`);

// Randomised phase snapshots with different subsets and turns; no forbidden transition.
let phaseCount=0;
for(let i=0;i<2000;i++){
  const s=E.createExercise(),axis=i%2;
  for(const e of s.entries)e.light=e.dir%2===axis?'green':'red';
  for(const e of s.entries)if(rng()<.75){const t=e.turns[Math.floor(rng()*e.turns.length)];s.vehicles.push({id:'ABCD'[e.dir],movementId:E.movementId(e.dir,0,t)});}
  s.sequence={type:'signals',seconds:5+Math.floor(rng()*116)};
  assert.equal(E.validateExercise(s),null);
  const r=E.solveExercise(s);assert.ok(['solved','uncertain','cycle'].includes(r.status));if(r.status!=='solved'){assert.equal(E.nextNetworkPhase(s,r.allowed),null);continue;}
  assert.deepEqual(r.allowed,s.vehicles.filter(v=>Number(v.movementId.split('-')[1])%2===axis).map(v=>v.id));
  assert.equal(E.nextNetworkPhase(s,['Z']),null);
  for(const o of r.orders){const t=E.nextNetworkPhase(s,o);assert.equal(!!t,!!r.blocked.length);if(t){assert.equal(E.validateExercise(t),null);assert.deepEqual(t.vehicles.map(v=>v.id),r.blocked.map(v=>v.id));assert.equal(E.solveExercise(t).allowed.length,t.vehicles.length);assert.equal(E.nextNetworkPhase(t,[]),null);phaseCount++;}}
}
console.log(`2000 seeded signal sequences: ${phaseCount} admitted transitions checked`);
