const { createHash } = require('node:crypto');
// Digest full serialized scenarios, outcomes, and visual routes rather than only order counts.
function snapshot(E) {
  const hash = () => createHash('sha256');
  const add = (h,s) => {
    h.update(JSON.stringify([s,E.solve(s),s.cars.map(c=>E.route(c,s)),E.nextPhase(s)]));
    h.update('\n');
  };
  const classic = hash(); E.classics.forEach(s=>add(classic,s));
  const digests = { classic: classic.digest('hex') };
  let seed=12345678;
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(const level of ['basic','signs','lights','complex','mixed','round','users','surface','agent','arrow','lanes','roundMulti','phases','jam','special',...Object.keys(E.EXTENSIONS)]) {
    const h=hash();for(let i=0;i<1000;i++)add(h,E.random(level,rng));digests[level]=h.digest('hex');
  }
  return digests;
}
module.exports=snapshot;
