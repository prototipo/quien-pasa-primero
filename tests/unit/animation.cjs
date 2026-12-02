const assert = require('node:assert/strict');
const E = require('../../.build/index.js');
const { animationGroups } = require('../../.build/ui/animation-plan.js');
const opposite = E.make({cars:[[0],[2]]});
const result = E.solve(opposite);
assert.equal(result.status, 'solved');
assert.deepEqual(animationGroups(opposite,result,['A','B']),[['A','B']]);
assert.deepEqual(animationGroups(opposite,result,['B','A']),[['B','A']]);
const stop = E.make({cars:[[0],[2]],signs:{0:'stop'}});
const stopped = E.solve(stop);
assert.ok(stopped.stops.includes('A'));
assert.deepEqual(animationGroups(stop,stopped,stopped.orders[0]), stopped.orders[0].map(id=>[id]));
let checked = 0;
function verify(s) {
  const r = E.solve(s);
  if (r.status !== 'solved') return;
  for (const order of r.orders) {
    const groups = animationGroups(s,r,order);
    assert.deepEqual(groups.flat(),order);
    const groupOf = id => groups.findIndex(g=>g.includes(id));
    for (const e of r.edges) assert.ok(groupOf(e.from)<groupOf(e.to));
    for (const group of groups) for(let i=0;i<group.length;i++) for(let j=i+1;j<group.length;j++) {
      const a=s.cars.find(c=>c.id===group[i]), b=s.cars.find(c=>c.id===group[j]);
      assert.equal(E.conflict(a,b,s),false);
      assert.equal(r.stops.includes(a.id)||r.stops.includes(b.id),false);
      assert.ok(!s.extension&&!s.skew&&!E.isRound(s));
    }
    checked++;
  }
}
E.classics.forEach(verify);
let seed=918273;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
for(const level of ['basic','signs','lights','complex','mixed','round','users','surface','agent','arrow','lanes','roundMulti','phases','jam','special',...Object.keys(E.EXTENSIONS)])for(let i=0;i<100;i++)verify(E.random(level,rng));
console.log(`Animation grouping: ${checked} valid orders checked (59 classics and 2,200 seeded scenarios)`);
