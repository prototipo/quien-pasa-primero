const assert = require('node:assert/strict');
const E = require('../../.build/index.js');
const {specialVehicleSymbol} = require('../../.build/ui/vehicle-symbols.js');
const {sceneMarkup} = require('../../.build/ui/scene.js');
for(const kind of ['bike','cycle','group']) {
  const svg = specialVehicleSymbol(kind,'#246bd7');
  assert.match(svg,/class="bicycle-symbol"/);
  assert.doesNotMatch(svg,/motorcycle-symbol/);
  assert.equal((svg.match(/class="bicycle-tire"/g)||[]).length,kind==='group'?4:2);
}
const moto = specialVehicleSymbol('moto','#246bd7');
assert.match(moto,/motorcycle-tank/);assert.match(moto,/full-face-helmet/);assert.doesNotMatch(moto,/bicycle-symbol/);
for(const kind of ['ambulance','urgent']) {
  const svg=specialVehicleSymbol(kind,'#246bd7');
  assert.match(svg,/ambulance-symbol/);assert.match(svg,/medical-symbol/);
  assert.equal(svg.includes('emergency-rays'),kind==='urgent');
}
for(const kind of ['car','ped','pedTurn','truck','tram']) assert.equal(specialVehicleSymbol(kind,'#246bd7'),undefined);
for(const kind of ['bike','moto','ambulance','urgent']) for(let dir=0;dir<4;dir++) {
  const s=E.make({cars:[[dir,'straight',kind],[(dir+2)%4,'straight','car']]});
  const svg=sceneMarkup(s,'classic');
  assert.match(svg,/data-car="A"/);
  assert.ok(svg.includes(`class="participant-id" transform="${['ambulance','urgent'].includes(kind)?'translate(46 -40)':'translate(36 -35)'}"`));
  assert.ok(svg.indexOf('id="route-A"')<svg.indexOf('data-car="A"'));
}
console.log('Distinct bicycle, motorcycle, ambulance and emergency symbols; groups and rotated scenes: OK');
