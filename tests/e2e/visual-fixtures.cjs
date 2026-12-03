const E=require('../../.build/index'),{drawing}=require('../../.build/ui/network-scene'),{sceneMarkup}=require('../../.build/ui/scene');
const cross=E.createExercise();cross.entries[0].temporaryClosed=true;
const wide=E.createExercise('cross',[0,1,2,3],2);wide.skew=true;for(const e of wide.entries)e.temporaryClosed=true;
const round=E.networkClassics.find(c=>c.scenario.layout==='round'&&c.scenario.arms.length===5&&c.scenario.laneCount===2).scenario;
const cases={cross,wide,round};
for(const c of ['work1','merge','changeLeft','railOpen']){const s=E.createCorridor(c,0);s.vehicles=[{id:'A',movementId:'corridor-0'},{id:'B',movementId:'corridor-1'}];cases[c]=s;}
for(let i=1;i<4;i++){const s=E.createCorridor('work1',i);s.vehicles=[{id:'A',movementId:'corridor-0'},{id:'B',movementId:'corridor-1'}];cases['work'+(i+1)]=s;}
const out=Object.fromEntries(Object.entries(cases).map(([k,s])=>[k,drawing(s,false,[])]));
// All crossing orientations, widths and bends, plus the old drawing path.
for(let d=0;d<4;d++){
  const s=E.createExercise('cross',[0,1,2,3],1);s.entries.forEach(e=>e.temporaryClosed=true);
  // Use actual movement IDs, not inferred spellings.
  const moves=E.buildExercise({...s,vehicles:[]}).network.movements;
  s.vehicles=[{id:'A',movementId:moves.find(m=>m.fromLane===`in-${d}-0`&&m.turn==='right').id},{id:'B',movementId:moves.find(m=>m.fromLane===`in-${(d+1)%4}-0`&&m.turn==='left').id}];
  out[`crossTurns${d}`]=drawing(s,false,[]);
}
out.classicCross=sceneMarkup(E.make({cars:[[0,'right'],[1,'left']]}),'classic');
out.classicSkew=sceneMarkup({...E.make({cars:[[0,'straight'],[1,'right']]}),skew:true},'classic');
const classic=E.classics.find(s=>s.extension?.type==='narrow'&&s.extension.variant.startsWith('work'));out.classicWork=sceneMarkup(classic,'classic');
console.log(JSON.stringify(out));
