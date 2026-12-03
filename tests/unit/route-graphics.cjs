const assert=require('node:assert/strict');
const E=require('../../.build/index');
const {drawing,participantPath,poseAt}=require('../../.build/ui/network-scene');
const {sceneMarkup}=require('../../.build/ui/scene');
const {pathLength,displayMovement}=require('../../.build/ui/route-graphics');
const {roadworkBarrier}=require('../../.build/ui/roadwork-symbol');
const unit=(a,b)=>{const n=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/n,(b[1]-a[1])/n]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
let rounds=0,corridors=0;
function route(s,m){
 const {network}=E.buildExercise(s),l=network.lanes.find(l=>l.id===m.fromLane),x=network.lanes.find(l=>l.id===m.toLane);
 const p=participantPath(l,m,x,'car'),q=displayMovement(l,m,x);
 assert.ok(pathLength(p)>0);assert.ok(p.every((v,i)=>!i||Math.hypot(v[0]-p[i-1][0],v[1]-p[i-1][1])>1e-7));
 assert.ok(Math.hypot(q[0][0]-m.points[0][0],q[0][1]-m.points[0][1])<1e-6);
 assert.ok(Math.hypot(q.at(-1)[0]-m.points.at(-1)[0],q.at(-1)[1]-m.points.at(-1)[1])<1e-6);
 for(let t=0;t<=100;t++)assert.ok(Object.values(poseAt(p,t/100)).every(Number.isFinite));
 const end=unit(p.at(-2),p.at(-1)),last=x.points;const tangent=x.road==='ring'?unit([0,0],[p.at(-1)[1],-p.at(-1)[0]]):unit(last[0],last[1]);
 assert.ok(dot(end,tangent)>.99,`${m.id}: final tangent`);
 if(m.id.startsWith('round-')){
   assert.ok(dot(unit(l.points.at(-2),l.points.at(-1)),unit(q[0],q[1]))>.96,`${m.id}: join from entry`);
   assert.ok(dot(unit(q.at(-2),q.at(-1)),unit(x.points[0],x.points[1]))>.96,`${m.id}: join to exit`);
 }
 s.vehicles=[{id:'A',movementId:m.id}]; const svg=drawing(s,false,[]);assert.ok(!/NaN|undefined|Infinity/.test(svg));assert.match(svg,/data-network-route="A"/);assert.match(svg,/data-route-head="A"/);
}
for(let n=3;n<=6;n++)for(const count of [1,2]){const s=E.createExercise('round',Array.from({length:n},(_,i)=>i),count);s.extendedRound=true;for(const m of E.buildExercise(s).network.movements){route(s,m);rounds++;}}
for(const c of Object.keys({...E.corridorConditions,...E.additionalCorridorConditions}))for(let d=0;d<4;d++){
 const s=E.createCorridor(c,d);for(const m of E.buildExercise(s).network.movements){route(s,m);corridors++;}
 s.vehicles=[{id:'A',movementId:'corridor-0'},{id:'B',movementId:'corridor-1'}];const svg=drawing(s,false,[]);
 assert.ok((svg.match(/class="lane-direction"/g)||[]).length>=3);
 if(c.startsWith('work')){assert.equal((svg.match(/class="roadwork-barrier"/g)||[]).length,4);assert.match(svg,/data-barrier="work-/);}
 if(c==='merge'||c.startsWith('change')){const paths=[...svg.matchAll(/<polyline points="([^"]+)"[^>]*data-network-route="([AB])"/g)].map(x=>[x[2],x[1].split(' ').at(-1)]);assert.equal(paths.length,2);assert.notEqual(paths[0][1],paths[1][1]);}
}
const s=E.createExercise();s.entries[0].temporaryClosed=true;assert.match(drawing(s,false,[]),/class="network-closure"[^>]*transform="translate\(-22 -52\) rotate\(0\)"/);
let classic=0;for(const s of E.classics.filter(s=>E.isRound(s)||s.extension&&['merge','change','narrow','rail'].includes(s.extension.type))){const svg=sceneMarkup(s,'classic');assert.ok(svg.includes('Red de carriles'));for(const c of s.cars){assert.ok(svg.includes(`id="route-${c.id}"`));assert.ok(svg.includes(`id="svg-${c.id}" data-car="${c.id}"`));assert.ok(svg.includes(`id="body-${c.id}"`));}classic++;}
console.log(`Route graphics: ${rounds} round movements, ${corridors} corridor movements, ${classic} classic scenes, shared barriers and staggered tips: OK`);
