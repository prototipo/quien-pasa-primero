const assert = require('node:assert/strict');
const E = require('../../.build/index');
const { copyBasicCrossing } = require('../../.build/ui/editor-conversion');
const sample = E.make({cars:[[0],[3]], signs:{0:'stop'}});
const copied = copyBasicCrossing(sample);
assert.ok(copied);
assert.equal(E.validateExercise(copied), null);
assert.equal(copied.entries.find(e=>e.dir===0).sign,'stop');
assert.deepEqual(copied.vehicles,[{id:'A',movementId:'move-0-0-straight'},{id:'B',movementId:'move-3-0-straight'}]);
const original = JSON.stringify(sample);
copied.entries[0].sign='none';
assert.equal(JSON.stringify(sample),original);
const rejected = [E.roundCase(),E.laneCase(),E.phaseCase(),E.jamCase(),E.extensionCase('rail','moving'), E.make({cars:[[0],[3]],agent:'all'}), E.make({cars:[[0],[3]],lights:{0:'flash'}}), E.make({cars:[[0],[3]],unpaved:[0,2]}), E.make({cars:[[0],[3]],skew:true})];
for(const s of rejected)assert.equal(copyBasicCrossing(s),null,s.title);
let seed=740, copiedCount=0, refusedCount=0;
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const cases=[...E.classics];for(const level of ['basic','signs','lights','complex','mixed','users','surface','agent','arrow','lanes','round','phases','jam'])for(let i=0;i<100;i++)cases.push(E.random(level,rng));
for(const s of cases){
  const before=JSON.stringify(s),n=copyBasicCrossing(s);assert.equal(JSON.stringify(s),before);
  if(!n){refusedCount++;continue;}copiedCount++;
  assert.equal(E.validateExercise(n),null);assert.equal(n.vehicles.length,s.cars.length);
  for(const v of n.vehicles){const c=s.cars.find(c=>c.id===v.id);assert.equal(v.movementId,E.crossing(c)?E.crossingMove(c.dir):E.movementId(c.dir,0,c.turn));assert.equal(E.kind(v),E.kind(c));}
  for(const e of n.entries){assert.equal(e.sign,s.controls[e.dir].sign);assert.equal(e.light,s.controls[e.dir].light);}
  const a=E.solve(s), b=E.solveExercise(n);assert.equal(a.status,b.status);assert.deepEqual(a.orders.map(o=>o.join()).sort(),b.orders.map(o=>o.join()).sort());assert.deepEqual(a.blocked.map(x=>x.id).sort(),b.blocked.map(x=>x.id).sort());assert.deepEqual([...a.stops].sort(),[...b.stops].sort());
}
assert.ok(copiedCount>0&&refusedCount>0);console.log(`Editor conversion: ${cases.length} scenarios, ${copiedCount} copied, ${refusedCount} conservatively refused; no input changes; equivalent solutions OK`);
