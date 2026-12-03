const assert=require('node:assert/strict');
const fs=require('node:fs');
const E=require('../../.build/index'); // Historical oracle, never loaded in browser.
const P=require('../../.build/play-api');
const {projectScenario}=require('../../.build/ui/scenario-projection');
const {sceneMarkup}=require('../../.build/ui/scene');
const levels=['basic','signs','lights','complex','mixed','users','surface','agent','arrow','lanes','round','roundMulti','phases','jam','special',...Object.keys(E.EXTENSIONS)];
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
let count=0,transitions=0;
function compare(s){
  const before=JSON.stringify(s),n=projectScenario(s);assert.ok(n,s.title);
  assert.equal(P.validateExercise(n),null);
  const a=E.solve(s),b=P.solve(s);
  assert.equal(E.decisionSignature(a),E.decisionSignature(b),s.title);
  assert.deepEqual(b,P.solveExercise(n),s.title);
  const next=E.nextPhase(s),newNext=P.nextPhase(s);
  assert.deepEqual(newNext,next,s.title);
  if(next){transitions++;assert.equal(E.decisionSignature(E.solve(next)),E.decisionSignature(P.solve(newNext)),s.title);}
  assert.equal(JSON.stringify(s),before);count++;
}
for(const s of E.classics)compare(s);
for(const level of levels){const a=rng(1717),b=rng(1717);for(let i=0;i<500;i++){
  const old=E.random(level,a),current=P.random(level,b);
  assert.deepEqual(current,old,`${level} ${i}: generator changed`);compare(current);
}}
const invalid=E.make({cars:[[0],[3]]});invalid.cars=[];assert.equal(projectScenario(invalid),null);assert.ok(P.solve(invalid).error);
// A valid historical but unsupported combination must not be graded by a second solver.
const unsupported=E.phaseCase();unsupported.skew=true;
assert.equal(E.validate(unsupported),null);assert.equal(projectScenario(unsupported),null);assert.ok(P.solve(unsupported).error);assert.equal(P.nextPhase(unsupported),null);
// The production graph cannot load the historical reference implementation.
const js=fs.readFileSync(require('node:path').join(__dirname,'../../dist/assets/qpp.js'),'utf8');
for(const id of ['index.js','engine/solve.js','engine/transitions.js','scenarios/random.js','ui/editor-conversion.js'])assert.ok(!js.includes(JSON.stringify(id)+': function'),id);
assert.ok(js.includes('"ui/play-engine.js": function'));
console.log(`Production engine: ${count} equivalent exercises (59 classics + ${count-59} generated), ${transitions} matching transitions, no historical solver in browser bundle; unsupported scenario explicitly rejected: OK`);
