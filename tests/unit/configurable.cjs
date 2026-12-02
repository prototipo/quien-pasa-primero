const assert=require('node:assert/strict');
const E=require('../../.build/index.js');
const {createExercise,buildExercise,validateExercise,solveExercise,randomExercise}=E;
let n=0;
function test(layout,arms,lanes,vehicles,edit,expected){const s=createExercise(layout,arms,lanes);s.vehicles=vehicles.map(([id,movementId])=>({id,movementId}));edit?.(s);assert.equal(validateExercise(s),null);const r=solveExercise(s);assert.ok(!r.error);assert.deepEqual(r.orders,expected);n++;return s;}
const cross=[0,1,2,3], r5=[0,1,2,3,4];
test('cross',cross,1,[['A','move-0-0-straight'],['B','move-3-0-straight']],null,[['B','A']]);
test('cross',cross,1,[['A','move-0-0-straight'],['B','move-3-0-straight']],s=>s.entries.find(e=>e.dir===3).sign='stop',[['A','B']]);
test('cross',cross,1,[['A','move-0-0-straight'],['B','move-3-0-straight']],s=>{s.entries.find(e=>e.dir===3).light='red';s.entries.find(e=>e.dir===0).light='green'},[['A']]);
test('cross',cross,2,[['A','move-0-0-straight'],['B','move-0-1-straight']],null,[['A','B'],['B','A']]);
test('cross',cross,2,[['A','move-0-0-right'],['B','move-0-1-left']],null,[['A','B'],['B','A']]);
test('round',r5,1,[['A','round-0-enter'],['B','round-0-continue']],null,[['B','A']]);
test('round',r5,1,[['A','round-0-enter'],['B','round-2-enter']],null,[['A','B'],['B','A']]);
for(const c of E.networkClassics){const r=solveExercise(c.scenario);assert.equal(r.status,c.expected.status,c.title);assert.deepEqual(r.orders,c.expected.orders,c.title);} 
let x=createExercise();x.vehicles=[{id:'A',movementId:'move-0-0-left'},{id:'B',movementId:'move-0-0-straight'}];assert.ok(validateExercise(x));assert.ok(validateExercise({}));assert.ok(validateExercise(null));
function* perms(xs){if(!xs.length){yield [];return;}for(let i=0;i<xs.length;i++)for(const p of perms(xs.filter((_,j)=>i!==j)))yield [xs[i],...p];}
let seed=703123;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const counts={cross:0,round:0,solved:0,cycle:0,uncertain:0};
for(let i=0;i<4000;i++){const layout=i%2?'cross':'round',s=randomExercise(rand,layout);assert.equal(validateExercise(s),null);const net=buildExercise(s),r=solveExercise(s);assert.ok(!r.error);counts[layout]++;counts[r.status]++;assert.equal(r.allowed.length+r.blocked.length,s.vehicles.length);assert.equal(new Set([...r.allowed,...r.blocked.map(b=>b.id)]).size,s.vehicles.length);const brute=[...perms(r.allowed)].filter(p=>r.edges.every(e=>p.indexOf(e.from)<p.indexOf(e.to)));assert.equal(r.status,r.unknown.length?'uncertain':brute.length?'solved':'cycle');assert.deepEqual(r.orders.map(p=>p.join()).sort(),(r.status==='solved'?brute:[]).map(p=>p.join()).sort());assert.equal(validateExercise(JSON.parse(JSON.stringify(s))),null);assert.equal(E.validateNetworkScene(net),null);}
console.log(`${E.networkClassics.length} selectable network cases, ${n} additional fixed checks, 4000 random network scenarios: ${JSON.stringify(counts)}: OK`);
