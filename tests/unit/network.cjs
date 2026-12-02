const assert=require('node:assert/strict');
const E=require('../../.build/index.js');
const {compatibleConflict}=require('../../.build/network/legacy.js');
const make=E.make({cars:[[0],[1]]});
const base=E.ordinaryNetwork(make);assert.ok(base);assert.equal(base.network.lanes.length,8);assert.equal(base.network.movements.length,12);assert.equal(base.network.nodes.length,16);assert.equal(E.validateNetworkScene(base),null);assert.equal(E.outgoing(base.network,'in-0-0').length,3);
const t=E.ordinaryNetwork(E.make({missing:2,cars:[[0,'left'],[1,'right']]}));assert.ok(t);assert.equal(t.network.lanes.length,6);assert.equal(t.network.movements.length,6);assert.equal(E.validateNetworkScene(t),null);
const lanes=E.ordinaryNetwork(E.laneCase());assert.equal(lanes.network.lanes.length,16);assert.equal(lanes.network.movements.length,8);assert.equal(E.validateNetworkScene(lanes),null);assert.equal(E.outgoing(lanes.network,'in-0-0').length,1);
assert.equal(E.segmentDistance([0,0],[10,10],[0,10],[10,0]),0);
assert.equal(E.segmentDistance([0,0],[10,0],[0,3],[10,3]),3);
assert.equal(E.segmentDistance([0,0],[10,0],[12,0],[15,0]),2);
assert.equal(E.segmentDistance([0,0],[10,0],[2,0],[4,0]),0);
assert.equal(E.segmentDistance([0,0],[0,0],[3,4],[3,4]),5);
const m=(id,fromLane,toLane,points)=>({id,fromLane,toLane,turn:'straight',points});
const a=m('a','i','o',[[0,0],[10,10]]),b=m('b','j','p',[[0,10],[10,0]]);
assert.equal(E.movementConflict(a,b,0),'geometry');assert.equal(E.movementConflict(a,{...b,fromLane:'i'},0),'shared-entry');assert.equal(E.movementConflict(a,{...b,toLane:'o'},0),'shared-exit');assert.equal(E.movementConflict(a,m('c','k','q',[[0,30],[10,40]]),1),'none');assert.throws(()=>E.movementConflict(a,b,-1));
for(const modify of [s=>s.network.schemaVersion=2,s=>s.network.nodes[0].point=[NaN,0],s=>s.network.nodes.push(s.network.nodes[0]),s=>s.network.lanes[0].from='missing',s=>s.network.lanes[0].points[0]=[0,0],s=>s.network.lanes[0].control.sign='fake',s=>s.network.movements[0].toLane='missing',s=>s.network.movements[0].points[0]=[0,0],s=>s.network.movements.push({...s.network.movements[0],id:'duplicate-pair'}),s=>s.participants[0].movementId='missing',s=>s.participants.push(s.participants[0])]) {const s=structuredClone(base);modify(s);assert.ok(E.validateNetworkScene(s));}
for(const x of [null,{},[],{schemaVersion:1,nodes:[null],lanes:[{}],movements:[]}])assert.ok(E.validateNetwork(x));
// Per-lane control data is independent and survives JSON serialization. No legal inference for arbitrary network.
const changed=structuredClone(lanes);changed.network.lanes[0].control.sign='stop';assert.notEqual(changed.network.lanes[0].control.sign,changed.network.lanes[2].control.sign);assert.equal(E.validateNetworkScene(JSON.parse(JSON.stringify(changed))),null);
let seed=90358;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};let converted=0,pairs=0;
function verify(s){const n=E.ordinaryNetwork(s);if(!n)return;converted++;assert.equal(E.validateNetworkScene(n),null,s.title);assert.equal(n.participants.length,s.cars.length);for(const [i,p] of n.participants.entries())for(let j=i+1;j<n.participants.length;j++){const q=n.participants[j],a=n.network.movements.find(m=>m.id===p.movementId),b=n.network.movements.find(m=>m.id===q.movementId);assert.ok(a&&b);assert.equal(compatibleConflict(a,b),E.conflict(s.cars[i],s.cars[j],s),s.title);assert.equal(E.movementConflict(a,b),E.movementConflict(b,a));pairs++;}}
for(const s of E.classics)verify(s);
for(const level of ['basic','signs','lights','complex','mixed','round','users','surface','agent','arrow','lanes','roundMulti','phases','jam','special',...Object.keys(E.EXTENSIONS)])for(let k=0;k<200;k++)verify(E.random(level,rng));
assert.ok(converted>1000);assert.equal(E.ordinaryNetwork(E.roundCase(1,0)),null);assert.equal(E.ordinaryNetwork(E.extensionCase('merge','right')),null);
console.log(`Network: ${converted} converted scenarios, ${pairs} pair comparisons; structure, geometry and invalid inputs OK`);
