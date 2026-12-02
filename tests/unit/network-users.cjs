const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {drawing,participantPath,poseAt}=require('../../.build/ui/network-scene');
const {copyBasicCrossing}=require('../../.build/ui/editor-conversion');
const cases=E.networkClassics.slice(18,29);
function signature(r){return [r.status,r.orders.map(o=>o.join()).sort(),r.edges.map(e=>e.from+'>'+e.to).sort()];}
// All rotations of independently specified outcomes; orientation does not change legal precedence.
let rotations=0;
for(const c of cases){
  for(let n=0;n<4;n++){
    const s=E.createExercise();s.vehicles=c.scenario.vehicles.map(v=>({...v,movementId:v.movementId.replace(/^(move|crossing)-(\d)/,(_,p,d)=>p+'-'+((+d+n)%4))}));
    assert.equal(E.validateExercise(s),null,c.title);
    const r=E.solveExercise(s);assert.equal(r.status,c.expected.status,c.title);assert.deepEqual(r.orders,c.expected.orders,c.title);
    assert.deepEqual(signature(E.solveExercise({...s,vehicles:[...s.vehicles].reverse()})),signature(r));
    const svg=drawing(s,false,[]);assert.ok(!/NaN|Infinity|undefined/.test(svg));assert.ok(svg.includes('data-network-car="B"'));
    rotations++;
  }
}
const scene=(a,b,k)=>{const s=E.createExercise();s.vehicles=[{id:'A',movementId:a},{id:'B',movementId:b,kind:k}];return s;};
let counter=0;
function check(s,pred){assert.ok(pred(E.solveExercise(s)));counter++;}
let s=scene('move-0-0-straight','move-1-0-straight','urgent');s.entries[1].light='red';check(s,r=>!!r.error);s.entries[1].light='none';s.entries[1].sign='stop';check(s,r=>!!r.error);
s=scene('move-0-0-straight','move-1-0-straight','ambulance');s.entries[1].light='red';check(s,r=>r.orders?.length===1&&r.orders[0].join()==='A'&&r.blocked[0].id==='B');
s=scene('move-0-0-straight','crossing-2','ped');s.entries[0].light='green';check(s,r=>!!r.error);
s=scene('move-0-0-straight','crossing-2','pedTurn');check(s,r=>!!r.error);
s=scene('move-0-0-straight','move-1-0-straight','group');s.entries[0].sign='stop';check(s,r=>!!r.error);
s=scene('move-0-0-straight','move-1-0-straight','tram');s.entries[1].sign='stop';check(s,r=>r.status==='uncertain');
s=scene('move-0-0-left','move-2-0-straight','bike');s.entries[0].sign='stop';check(s,r=>r.status==='uncertain');
s=scene('move-0-0-straight','move-1-0-straight','urgent');s.vehicles[0].kind='urgent';check(s,r=>r.status==='uncertain');
s=scene('move-0-0-straight','crossing-0','ped');s.vehicles[1].kind='car';check(s,r=>!!r.error);
s=scene('move-0-0-straight','move-1-0-left','tram');check(s,r=>!!r.error);
s=scene('move-0-0-straight','move-1-0-straight','fake');check(s,r=>!!r.error);
s=E.createExercise('round',[0,1,2,3],2);s.vehicles=[{id:'A',movementId:'round-0-enter',kind:'moto'},{id:'B',movementId:'round-0-continue',kind:'ambulance'}];check(s,r=>r.orders?.[0]?.join()==='B,A');
s=E.specialCase('pedTurn');assert.ok(copyBasicCrossing(s));
function* perms(xs){if(!xs.length){yield [];return;}for(let i=0;i<xs.length;i++)for(const p of perms(xs.filter((_,j)=>i!==j)))yield [xs[i],...p];}
let seed=750123;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const counts={solved:0,uncertain:0,cycle:0}, kinds=new Set();let paths=0;
for(let i=0;i<3000;i++){
 const s=E.randomUsersExercise(rand);assert.equal(E.validateExercise(s),null);
 const r=E.solveExercise(s);assert.ok(!r.error,JSON.stringify([s,r]));counts[r.status]++;
 assert.equal(r.allowed.length+r.blocked.length,s.vehicles.length);
 const brute=[...perms(r.allowed)].filter(p=>r.edges.every(e=>p.indexOf(e.from)<p.indexOf(e.to)));
 assert.equal(r.status,r.unknown.length?'uncertain':brute.length?'solved':'cycle');assert.deepEqual(r.orders.map(p=>p.join()).sort(),(r.status==='solved'?brute:[]).map(p=>p.join()).sort());
 const net=E.buildExercise(s);assert.equal(E.validateNetworkScene(net),null);assert.deepEqual(E.buildExercise(JSON.parse(JSON.stringify(s))),net);
 for(const v of s.vehicles){kinds.add(E.kind(v));const m=net.network.movements.find(m=>m.id===v.movementId),l=net.network.lanes.find(l=>l.id===m.fromLane),exit=net.network.lanes.find(l=>l.id===m.toLane);const p=participantPath(l,m,exit,E.kind(v));for(let t=0;t<=10;t++)assert.ok(Object.values(poseAt(p,t/10)).every(Number.isFinite));paths++;}
}
assert.equal(kinds.size,11);
console.log(`Mixed participants: ${rotations} rotated expected cases, ${counter} special/invalid cases, 3000 seeded exercises ${JSON.stringify(counts)}, ${paths} paths and all 11 participant kinds: OK`);
