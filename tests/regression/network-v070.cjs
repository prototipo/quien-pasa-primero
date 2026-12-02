// Preserve the v0.7.0 generator independently of the expanded generator.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const E=require(process.env.QPP_REFERENCE_ENGINE||'../../.build/index.js');
const {createExercise,buildExercise,validateExercise,solveExercise}=E;
function oldRandom(rng,layout){
    const n=3+Math.floor(rng()*(layout==='round'?4:2)),missing=Math.floor(rng()*4),arms=layout==='round'?Array.from({length:n},(_,i)=>i):[0,1,2,3].filter(d=>n===4||d!==missing),s=createExercise(layout,arms,layout==='cross'&&rng()<.5?2:1);
    if(layout==='cross'){
        const phase=rng()<.5,axis=Math.floor(rng()*2);
        for(const e of s.entries){if(phase)e.light=e.dir%2===axis?'green':'red';else if(e.dir%2===axis)e.sign=rng()<.5?'stop':'yield';const subset=e.turns.filter(()=>rng()<.7);if(subset.length)e.turns=subset;}
    }else for(const e of s.entries)e.sign=rng()<.25?'stop':'yield';
    const moves=buildExercise(s).network.movements.slice(),sources=new Set(),target=2+Math.floor(rng()*4);
    while(moves.length&&s.vehicles.length<target){const m=moves.splice(Math.floor(rng()*moves.length),1)[0];if(sources.has(m.fromLane))continue;sources.add(m.fromLane);s.vehicles.push({id:'ABCDEF'[s.vehicles.length],movementId:m.id});}
    return s;
}
let seed=703123;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const hash=createHash('sha256');
for(let i=0;i<4000;i++){const s=oldRandom(rand,i%2?'cross':'round');assert.equal(validateExercise(s),null);hash.update(JSON.stringify([s,buildExercise(s),solveExercise(s)])+'\n');}
const digest=hash.digest('hex');
if(process.env.QPP_REFERENCE_ENGINE)console.log(digest);
else{assert.equal(digest,require('./network-v070-baseline.json').sha256);console.log('4,000 v0.7.0 network scenarios: exact graph and result regression OK');}
