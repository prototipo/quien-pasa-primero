const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const E=require(process.env.QPP_REFERENCE_ENGINE||'../../.build/index.js');
const hash=createHash('sha256');
let seed=703123;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<4000;i++){const s=E.randomExercise(rand,i%2?'cross':'round');hash.update(JSON.stringify([s,E.solveExercise(s)])+'\n');}
const digest=hash.digest('hex');
if(process.env.QPP_REFERENCE_ENGINE)console.log(digest);
else{assert.equal(digest,require('./network-v071-results.json').sha256);console.log('4,000 v0.7.1 expanded network scenarios: exact solution regression OK');}
