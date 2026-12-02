const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {drawing}=require('../../.build/ui/network-scene');
const {copyBasicCrossing}=require('../../.build/ui/editor-conversion');
const s0=()=>{const s=E.createExercise();s.vehicles=[{id:'A',movementId:'move-0-0-straight'},{id:'B',movementId:'move-3-0-straight'}];return s;};
let fixed=0;
function check(s,orders,blocked,stops=[]){assert.equal(E.validateExercise(s),null);const r=E.solveExercise(s);assert.equal(r.status,'solved',JSON.stringify(r));assert.deepEqual(r.orders,orders);assert.deepEqual(r.blocked.map(b=>b.id),blocked);assert.deepEqual(r.stops,stops);fixed++;}
for(const c of E.networkClassics.slice(29,37)){const r=E.solveExercise(c.scenario);assert.equal(r.status,c.expected.status,c.title);assert.deepEqual(r.orders,c.expected.orders,c.title);assert.ok(!/NaN|Infinity|undefined/.test(drawing(c.scenario,false,[])));}
let s=s0();s.agent='ns';s.entries[0].sign='stop';s.entries[0].light='red';s.entries[3].light='green';check(s,[['A']],['B']);assert.ok(drawing(s,false,[]).includes('officer-symbol'));
s.vehicles[1].kind='urgent';check(s,[['A']],['B']);s.agent='all';check(s,[[]],['A','B']);
s=s0();s.entries[0].temporaryClosed=true;s.entries[0].light='green';check(s,[['B']],['A']);assert.ok(drawing(s,false,[]).includes('network-closure'));s.agent='ns';check(s,[[]],['A','B']);
s=s0();s.unpavedArms=[3];check(s,[['A','B']],[]);assert.ok(drawing(s,false,[]).includes('#947955'));s.entries[0].sign='stop';check(s,[['B','A']],[],['A']);
s=s0();s.entries[3].light='flash';s.entries[3].sign='stop';check(s,[['A','B']],[],['B']);assert.ok(drawing(s,false,[]).includes('INT.'));
s=s0();s.entries[0].light='green';s.entries[3].light='flash';check(s,[['A','B']],[]);
s=s0();s.entries[3].light='flash';assert.equal(E.solveExercise(s).status,'uncertain');fixed++;
s=s0();s.agent='ns';s.vehicles[1]={id:'B',movementId:'crossing-0',kind:'ped'};assert.ok(E.solveExercise(s).error);fixed++;
s=s0();s.agent='ns';s.vehicles[0].movementId='move-0-0-left';s.vehicles[1].movementId='move-2-0-straight';check(s,[['B','A']],[]);
s=s0();s.agent='invalid';assert.ok(E.validateExercise(s));s=s0();s.unpavedArms=[5];assert.ok(E.validateExercise(s));s=s0();s.entries[0].temporaryClosed='yes';assert.ok(E.validateExercise(s));fixed+=3;
for(const basic of [E.make({cars:[[0],[3]],agent:'all'}),E.make({cars:[[0],[3]],unpaved:[1,3]}),E.make({cars:[[0],[3]],lights:{0:'flash',1:'flash',2:'flash',3:'flash'},signs:{3:'stop'}})])assert.ok(copyBasicCrossing(basic));
function* perms(xs){if(!xs.length){yield [];return;}for(let i=0;i<xs.length;i++)for(const p of perms(xs.filter((_,j)=>i!==j)))yield [xs[i],...p];}
let seed=760123;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const counts={solved:0,uncertain:0,cycle:0};let total=0;
for(let i=0;i<3000;i++){
 const s=E.randomRegulatedExercise(rand);assert.equal(E.validateExercise(s),null);const r=E.solveExercise(s);assert.ok(!r.error);counts[r.status]++;
 const blocked=s.vehicles.filter(v=>{const [_,d,l]=v.movementId.split('-');const e=s.entries.find(e=>e.dir===+d&&e.lane===+l);return e.temporaryClosed|| (s.agent&&s.agent!=='none'?s.agent==='all'||+d%2!==(s.agent==='ns'?0:1):['red','amber'].includes(e.light));}).map(v=>v.id);
 assert.deepEqual(r.blocked.map(b=>b.id),blocked);assert.equal(r.allowed.length+r.blocked.length,s.vehicles.length);
 const brute=[...perms(r.allowed)].filter(p=>r.edges.every(e=>p.indexOf(e.from)<p.indexOf(e.to)));
 assert.equal(r.status,r.unknown.length?'uncertain':brute.length?'solved':'cycle');assert.deepEqual(r.orders.map(p=>p.join()).sort(),(r.status==='solved'?brute:[]).map(p=>p.join()).sort());
 assert.deepEqual(E.solveExercise(JSON.parse(JSON.stringify(s))),r);total++;
}
console.log(`Regulation: 8 new classic exercises, ${fixed} fixed checks, ${total} random exercises ${JSON.stringify(counts)}: OK`);
