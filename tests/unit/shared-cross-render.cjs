const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {crossingForDisplay}=require('../../.build/ui/editor-conversion');
const {sceneMarkup}=require('../../.build/ui/scene');
const {drawing}=require('../../.build/ui/network-scene');
const arrows=svg=>[...svg.matchAll(/<(?:polyline|polygon)\b[^>]*(?:data-network-route=|data-cross-route-outline=|data-route-head=|class="lane-direction(?:-head)?")[^>]*\/>/g)].map(m=>m[0]);
let seed=716;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const samples=[...E.classics];
for(const level of ['basic','signs','lights','complex','mixed','users','surface','agent','arrow','lanes','round','phases','jam','special',...Object.keys(E.EXTENSIONS)])for(let i=0;i<100;i++)samples.push(E.random(level,rng));
let crossings=0,transitions=0;
function test(s){
 if(E.isRound(s)||s.extension&&['merge','change','narrow','rail'].includes(s.extension.type))return;
 const before=JSON.stringify(s),n=crossingForDisplay(s);assert.ok(n,s.title);assert.equal(E.validateExercise(n),null);
 const reference=arrows(drawing(n,false,[]));assert.ok(reference.length>0);
 for(const mode of ['classic','random','challenge','editor']){
  const svg=sceneMarkup(s,mode);assert.deepEqual(arrows(svg),reference,`${mode}: ${s.title}`);
  for(const c of s.cars){assert.ok(svg.includes(`id="route-${c.id}"`));assert.ok(svg.includes(`id="svg-${c.id}" data-car="${c.id}"`));assert.ok(svg.includes(`id="body-${c.id}"`));}
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
 }
 assert.equal(JSON.stringify(s),before);
 crossings++;
}
for(const s of samples){test(s);const next=E.nextPhase(s);if(next){test(next);transitions++;}}
console.log(`Shared crossing renderer: ${crossings} crossing snapshots (${transitions} phase transitions), identical route and lane arrows in all four legacy modes and network editor: OK`);
