const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {drawing,vehiclePath,poseAt}=require('../../.build/ui/network-scene');
const {readFileSync}=require('node:fs');
let arms=0, paths=0;
for(let n=3;n<=6;n++)for(const count of [1,2]){
  const s=E.createExercise('round',Array.from({length:n},(_,i)=>i),count);s.extendedRound=true;
  assert.equal(E.validateExercise(s),null);
  const {network}=E.buildExercise(s);
  for(const d of s.arms){
    const a=network.lanes.find(l=>l.id===`in-${d}-0`).points,b=network.lanes.find(l=>l.id===`out-${d}-0`).points;
    const dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
    assert.ok(Math.abs(dist(a[0],b[1])-32)<1e-8);assert.ok(Math.abs(dist(a[1],b[0])-32)<1e-8);
    assert.ok(Math.abs((a[1][0]-a[0][0])*(b[1][1]-b[0][1])-(a[1][1]-a[0][1])*(b[1][0]-b[0][0]))<1e-8);
    assert.ok((a[1][0]-a[0][0])*(b[1][0]-b[0][0])+(a[1][1]-a[0][1])*(b[1][1]-b[0][1])<0);arms++;
    const m=network.movements.find(m=>m.id===`round-${d}-loop`);assert.ok(m.fromLane.startsWith('ring-'));assert.ok(m.toLane.startsWith('out-'));assert.equal(m.toLane,`out-${(d+1)%n}-0`);
    const l=network.lanes.find(l=>l.id===m.fromLane),x=network.lanes.find(l=>l.id===m.toLane),p=vehiclePath(l,m,x);for(let t=0;t<=100;t++)assert.ok(Object.values(poseAt(p,t/100)).every(Number.isFinite));paths++;
  }
  assert.equal((drawing(s,true,[]).match(/class="round-access"/g)||[]).length,n);
}
const historic=require('../../docs/migration-pending-v0.7.9.json');
for(const {scenario:s} of historic.failed){const n=E.copyBasicScenario(s);assert.ok(n,s.title);assert.equal(E.validateExercise(n),null);assert.equal(E.decisionSignature(E.solve(s)),E.decisionSignature(E.solveExercise(n)));assert.ok(!/NaN|undefined|Infinity/.test(drawing(n,true,[])));}
for(const s of E.classics){const n=E.copyBasicScenario(s);assert.ok(n,s.title);assert.equal(E.decisionSignature(E.solve(s)),E.decisionSignature(E.solveExercise(n)));}
for(const bad of [{...E.createExercise(),skew:'true'},{...E.createExercise(),extendedRound:true},{...E.createExercise('round'),skew:true}])assert.ok(E.validateExercise(bad));
const html=readFileSync('dist/index.html','utf8'),logo=readFileSync('dist/icon.svg','utf8'),fav=readFileSync('dist/favicon.svg','utf8');assert.match(html,/class="brand-icon"[^>]*><svg/);assert.match(html,/href="favicon.svg"/);assert.match(logo,/stroke-width="3.5"/);assert.match(fav,/stroke-width="8"/);assert.doesNotMatch(fav,/M10 50/);assert.match(readFileSync('.build/standalone.html','utf8'),/href="data:image\/svg\+xml;base64,/);
console.log(`Compact roundabouts: ${arms} parallel access pairs, ${paths} multisector animation paths, ${historic.failed.length} pending conversions and all ${E.classics.length} classics; icons OK`);
let seed=117159;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const levels=['basic','signs','lights','complex','mixed','users','surface','agent','arrow','lanes','round','roundMulti','phases','jam','special',...Object.keys(E.EXTENSIONS)];
let total=0;for(const level of levels)for(let i=0;i<100;i++){const s=E.random(level,rng),n=E.copyBasicScenario(s);assert.ok(n,level+': '+s.title);assert.equal(E.decisionSignature(E.solve(s)),E.decisionSignature(E.solveExercise(n)));total++;}
console.log(`Independent seed: ${total} additional legacy scenarios convert with identical decision signatures`);
