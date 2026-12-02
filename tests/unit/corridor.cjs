const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {drawing,participantPath,poseAt}=require('../../.build/ui/network-scene');
const {copyBasicScenario}=require('../../.build/ui/editor-conversion');
const conditions=Object.keys(E.corridorConditions),kinds=['car','truck','moto'];
// Independent expected outcomes: roles, not vehicle labels or array positions.
const expected=(c,k0,k1)=>{
 if(c==='merge'||c==='first1'||c==='slope1')return ['B','A'];
 if(c==='first0'||c==='slope0')return ['A','B'];
 if(c==='work0')return ['A'];if(c==='work1')return ['B'];if(c==='workStop')return [];
 const rank=['moto','car','truck'];if(k0===k1)return null;return rank.indexOf(k0)>rank.indexOf(k1)?['A','B']:['B','A'];
};
let fixed=0;
function test(s){
 assert.equal(E.validateExercise(s),null);const r=E.solveExercise(s);const v0=s.vehicles.find(v=>v.movementId==='corridor-0'),v1=s.vehicles.find(v=>v.movementId==='corridor-1');
 const exp=expected(s.corridor.condition,E.kind(v0),E.kind(v1));
 const ids={A:v0.id,B:v1.id};assert.equal(r.status,exp===null?'uncertain':'solved');assert.deepEqual(r.orders,exp===null?[]:[exp.map(x=>ids[x])]);
 assert.deepEqual(E.solveExercise(JSON.parse(JSON.stringify(s))),r);
 const n=E.buildExercise(s);assert.equal(E.validateNetworkScene(n),null);assert.notEqual(E.movementConflict(...n.network.movements),'none');
 for(const v of s.vehicles){const m=n.network.movements.find(m=>m.id===v.movementId);const path=participantPath(n.network.lanes.find(l=>l.id===m.fromLane),m,n.network.lanes.find(l=>l.id===m.toLane),E.kind(v));for(const t of [0,.25,.5,.75,1])assert.ok(Object.values(poseAt(path,t)).every(Number.isFinite));}
 assert.ok(!/NaN|Infinity|undefined/.test(drawing(s,true,[])));
}
for(const c of conditions)for(let d=0;d<4;d++)for(const a of kinds)for(const b of kinds){const s=E.createCorridor(c,d);s.vehicles=[{id:'D',movementId:'corridor-1',kind:b},{id:'F',movementId:'corridor-0',kind:a}];test(s);fixed++;}
let seed=7761;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const counts={solved:0,uncertain:0};for(let i=0;i<3000;i++){const s=E.randomCorridor(rng);test(s);counts[E.solveExercise(s).status]++;}
let converted=0;for(const [type,variants] of [['merge',['right']],['narrow',['firstA','firstB','truck','workA','workB','slope']]])for(const variant of variants)for(let d=0;d<4;d++){const s=E.extensionCase(type,variant,d);const n=copyBasicScenario(s);assert.ok(n,s.title);assert.deepEqual(E.solve(s).orders,E.solveExercise(n).orders);converted++;}
const bad=E.createCorridor();for(const x of [{...bad,corridor:undefined},{...bad,corridor:{condition:'bad',orientation:0}},{...bad,corridor:{condition:'merge',orientation:4}},{...bad,agent:'ns'},{...bad,vehicles:[{id:'A',movementId:'corridor-0',kind:'ped'}]},{...bad,vehicles:[{id:'A',movementId:'corridor-0'},{id:'B',movementId:'corridor-0'}]}])assert.ok(E.validateExercise(x));
console.log(`Corridor: ${fixed} fixed combinations, 3000 seeded exercises ${JSON.stringify(counts)}, ${converted} rotated legacy conversions, invalid inputs and geometry: OK`);
