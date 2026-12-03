const E=require('../../.build/index'),{drawing}=require('../../.build/ui/network-scene'),{sceneMarkup}=require('../../.build/ui/scene');
const cross=E.createExercise();cross.entries[0].temporaryClosed=true;
const wide=E.createExercise('cross',[0,1,2,3],2);wide.skew=true;for(const e of wide.entries)e.temporaryClosed=true;
const round=E.networkClassics.find(c=>c.scenario.layout==='round'&&c.scenario.arms.length===5&&c.scenario.laneCount===2).scenario;
const cases={cross,wide,round};
for(const c of ['work1','merge','changeLeft','railOpen']){const s=E.createCorridor(c,0);s.vehicles=[{id:'A',movementId:'corridor-0'},{id:'B',movementId:'corridor-1'}];cases[c]=s;}
for(let i=1;i<4;i++){const s=E.createCorridor('work1',i);s.vehicles=[{id:'A',movementId:'corridor-0'},{id:'B',movementId:'corridor-1'}];cases['work'+(i+1)]=s;}
const out=Object.fromEntries(Object.entries(cases).map(([k,s])=>[k,drawing(s,false,[])]));
const classic=E.classics.find(s=>s.extension?.type==='narrow'&&s.extension.variant.startsWith('work'));out.classicWork=sceneMarkup(classic,'classic');
console.log(JSON.stringify(out));
