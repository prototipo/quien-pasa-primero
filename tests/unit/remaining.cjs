const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {drawing,participantPath,poseAt}=require('../../.build/ui/network-scene');
const {copyBasicScenario}=require('../../.build/ui/editor-conversion');
const kinds=['car','truck','moto'];
const expected={railOpen:[['A','B'],['B','A']],railClosed:[[]],railMoving:[[]],railJam0:[['B']],railJam1:[['A']],changeLeft:[['B','A']],changeRight:[['B','A']]};
const sorted=orders=>orders.map(x=>x.join(',')).sort();
function corridor(s){
 assert.equal(E.validateExercise(s),null);
 const result=E.solveExercise(s),ids=Object.fromEntries(s.vehicles.map(v=>[v.movementId==='corridor-0'?'A':'B',v.id]));
 assert.equal(result.status,'solved');assert.deepEqual(sorted(result.orders),sorted(expected[s.corridor.condition].map(o=>o.map(id=>ids[id]))));
 const net=E.buildExercise(s);assert.equal(E.validateNetworkScene(net),null);
 assert.equal(E.movementConflict(...net.network.movements)==='none',s.corridor.condition.startsWith('rail'));
 for(const v of s.vehicles){const m=net.network.movements.find(m=>m.id===v.movementId);const path=participantPath(net.network.lanes.find(l=>l.id===m.fromLane),m,net.network.lanes.find(l=>l.id===m.toLane),E.kind(v));for(const t of [0,.25,.5,.75,1])assert.ok(Object.values(poseAt(path,t)).every(Number.isFinite));}
 assert.ok(!/NaN|Infinity|undefined/.test(drawing(s,true,[])));assert.deepEqual(E.solveExercise(JSON.parse(JSON.stringify(s))),result);
}
let fixed=0;for(const c of Object.keys(expected))for(let d=0;d<4;d++)for(const a of kinds)for(const b of kinds){const s=E.createCorridor(c,d);s.vehicles=[{id:'D',movementId:'corridor-1',kind:b},{id:'F',movementId:'corridor-0',kind:a}];corridor(s);fixed++;}
// Rotations, blocked exits, arrow permission by movement and physical closure take precedence.
function cross(d){const s=E.createExercise();s.vehicles=[{id:'A',movementId:E.movementId(d,0,'right')},{id:'B',movementId:E.movementId((d+1)%4,0,'straight')}];s.entries[d].light='redRight';s.entries[(d+1)%4].light='green';return s;}
for(let d=0;d<4;d++){
 let s=cross(d);assert.deepEqual(E.solveExercise(s).orders,[['B','A']]);assert.ok(drawing(s,false,[]).includes('#5ae475'));fixed++;
 s.entries[d].sign='stop';assert.deepEqual(E.solveExercise(s).stops,[]);fixed++;
 s.blockedExits=[E.destination(d,'right')];assert.deepEqual(E.solveExercise(s).orders,[[]]);assert.ok(drawing(s,false,[]).includes('network-jam'));fixed++;
 s=cross(d);s.vehicles[0].movementId=E.movementId(d,0,'straight');assert.deepEqual(E.solveExercise(s).orders,[['B']]);fixed++;
 s=cross(d);s.entries[d].temporaryClosed=true;assert.deepEqual(E.solveExercise(s).orders,[['B']]);fixed++;
 s=cross(d);s.entries[(d+1)%4].light='none';assert.equal(E.solveExercise(s).status,'uncertain');fixed++;
 s=cross(d);s.vehicles[0].kind='bike';assert.ok(E.solveExercise(s).error);fixed++;
 s=cross(d);s.blockedExits=[9];assert.ok(E.validateExercise(s));fixed++;
}
let seed=778;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<1500;i++)corridor(E.randomAdditionalCorridor(rng));
const counts={solved:0,uncertain:0,cycle:0};
for(let i=0;i<1500;i++){
 const s=E.randomExitExercise(rng);assert.equal(E.validateExercise(s),null);const r=E.solveExercise(s);assert.ok(r.status);counts[r.status]++;
 // Independent block check, no assumed priority for geometrically unresolved pairs.
 const moves=E.buildExercise(s).network.movements;
 for(const v of s.vehicles){const m=moves.find(m=>m.id===v.movementId),entry=s.entries.find(e=>`in-${e.dir}-${e.lane}`===m.fromLane);const blocked=s.blockedExits?.includes(+m.toLane.split('-')[1])||['red','amber'].includes(entry.light)||entry.light==='redRight'&&m.turn!=='right';assert.equal(r.blocked.some(b=>b.id===v.id),!!blocked);}
 assert.deepEqual(E.solveExercise(JSON.parse(JSON.stringify(s))),r);assert.ok(!/NaN|Infinity|undefined/.test(drawing(s,true,[])));
 // Independent permutation enumeration checks completeness relative to computed edges.
 function perms(xs){if(!xs.length)return [[]];return xs.flatMap(x=>perms(xs.filter(y=>y!==x)).map(o=>[x,...o]));}
 const orders=perms(r.allowed).filter(o=>r.edges.every(e=>o.indexOf(e.from)<o.indexOf(e.to)));
 assert.deepEqual(sorted(r.orders),r.unknown.length?[]:sorted(orders));
}
let copies=0;for(const type of ['rail','change'])for(const variant of Object.keys(E.EXTENSIONS[type].variants))for(let d=0;d<4;d++){const s=E.extensionCase(type,variant,d),n=copyBasicScenario(s);assert.ok(n,s.title);assert.deepEqual(sorted(E.solve(s).orders),sorted(E.solveExercise(n).orders));copies++;}
console.log(`Remaining rules: ${fixed} fixed checks; 1500 corridor and 1500 crossing random cases ${JSON.stringify(counts)}; ${copies} rotated legacy conversions: OK`);
