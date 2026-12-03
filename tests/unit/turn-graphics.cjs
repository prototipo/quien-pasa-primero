const assert = require('node:assert/strict');
const E = require('../../.build/index.js');
const {displayRoute} = require('../../.build/ui/display-route.js');
const {vehiclePath, drawing} = require('../../.build/ui/network-scene.js');
const {rotate} = require('../../.build/geometry/paths.js');
let count=0;
const near=(a,b)=>Math.abs(a-b)<1e-8;
// In all supported crossing shapes, right-turn curves stay in their corner
// and travel monotonically towards the exit, with no backward hook.
for(const missing of [-1,0,1,2,3]){
  const arms=[0,1,2,3].filter(d=>d!==missing);
  for(let mask=0;mask<2**arms.length;mask++){
    const widths=arms.map((_,i)=>1+((mask>>i)&1));
    const s=E.createExercise('cross',arms,Math.max(...widths),widths);
    const {network}=E.buildExercise(s);
    for(const m of network.movements.filter(m=>m.turn==='right')){
      const d=Number(m.id.split('-')[1]), points=m.points.map(p=>rotate(p,(4-d)%4));
      const a=points[0], b=points.at(-1);
      for(let i=1;i<points.length;i++){
        assert.ok(points[i][0]<=points[i-1][0]+1e-8, m.id);
        assert.ok(points[i][1]>=points[i-1][1]-1e-8, m.id);
        assert.ok(points[i][0]>=b[0]-1e-8 && points[i][1]<=b[1]+1e-8,m.id);
      }
      const l=network.lanes.find(l=>l.id===m.fromLane), exit=network.lanes.find(l=>l.id===m.toLane);
      const path=vehiclePath(l,m,exit).map(p=>rotate(p,(4-d)%4));
      assert.ok(path[0][1]<a[1]);
      assert.ok(near(path.at(-1)[1],b[1])&&path.at(-1)[0]<b[0]);
      s.vehicles=[{id:'A',movementId:m.id}];
      const svg=drawing(s,false,[]);
      assert.match(svg,/data-network-route="A"/);
      assert.match(svg,/data-route-head="A"/);
      assert.doesNotMatch(svg,/data-network-route="A"[^>]*marker-end=/);
      assert.ok(svg.indexOf('data-network-route')<svg.indexOf('data-network-car'));
      count++;
    }
  }
}
for(const variant of ['left','right'])for(let d=0;d<4;d++){
  const s=E.extensionCase('turn',variant,d), c=s.cars[0], r=displayRoute(c,s), orig=E.route(c,s);
  assert.deepEqual(r.start,orig.start);assert.deepEqual(r.end,orig.end);
  const coords=r.path.match(/-?\d+(?:\.\d+)?/g).map(Number);
  assert.equal(coords.length,12);
  const pts=Array.from({length:6},(_,i)=>rotate(coords.slice(2*i,2*i+2),(4-d)%4));
  const [start,a,b,cc,z,end]=pts;
  assert.equal(start[0],a[0]);assert.equal(a[0],b[0]);assert.equal(cc[1],z[1]);assert.equal(z[1],end[1]);
  assert.ok(b[1]>a[1]&&b[1]<z[1]);assert.ok(variant==='left'?a[0]<cc[0]&&cc[0]<z[0]:a[0]>cc[0]&&cc[0]>z[0]);
}
console.log(`Turn graphics: ${count} right-turn connections in all 48 crossing widths and 8 rotated legacy turns: OK`);
