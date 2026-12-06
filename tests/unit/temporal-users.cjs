const assert=require('node:assert/strict');
const T=require('../../.build/network/temporal');
const {createExercise}=require('../../.build/network/configurable');
const {createCorridor}=require('../../.build/network/corridor');
const fs=require('node:fs');
const a=(id,dir,kind,turn='straight',at=0)=>({id,dir,kind,turn,at});
function simulate(c){
  const original=JSON.stringify(c);let s=T.initialTemporal(c),states=[];
  for(let i=0;i<=300&&!T.temporalFinished(c,s)&&!s.stalled;i++){
    const old=s,before=JSON.stringify(s);s=T.stepTemporal(c,s);assert.equal(JSON.stringify(old),before);states.push(s);
    const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);assert.deepEqual(Object.keys(s.waiting).sort(),s.queues.flat().sort());
    const heads=s.active.filter(p=>p.start===s.time);
    for(const p of heads){
      const x=c.arrivals.find(a=>a.id===p.id);assert.ok(p.end>p.start);
      if(c.scene.layout==='cross'&&!T.temporalCrossing(x))assert.notEqual(T.temporalScene(c,s).entries.find(e=>e.dir===x.dir&&e.lane===T.arrivalLane(x)).light,'red');
      for(const q of s.active.filter(q=>q.id!==p.id)){
        if(c.scene.layout==='round'){
          const rear=['truck','ambulance'].includes(c.arrivals.find(x=>x.id===q.id).kind)?36:24;
          const radius=[x,c.arrivals.find(x=>x.id===q.id)].some(x=>['truck','ambulance'].includes(x.kind))?64:40;
          if(q.start===s.time||old.active.some(r=>r.id===q.id))assert.equal(T.roundPathsConflict(p.path,T.remainingRoundPath(q,s.time,rear),radius),false);
        }else assert.equal(T.temporalMixedConflict(c,p,q),false);
      }
    }
  }
  const queue=x=>c.scene.layout==='corridor'?x.dir/2:c.scene.layout==='round'?x.dir:T.arrivalQueue(x);
  for(let k=0;k<s.queues.length;k++){
    const expected=c.arrivals.filter(x=>queue(x)===k).sort((a,b)=>a.at-b.at).map(x=>x.id);
    const actual=[...s.completed,...s.active].filter(p=>queue(c.arrivals.find(x=>x.id===p.id))===k).map(p=>p.id);
    assert.deepEqual(actual,expected.slice(0,actual.length));
  }
  assert.equal(JSON.stringify(c),original);return {s,states};
}
const cross=arrivals=>({...T.temporalDefault(),arrivals});
let c=T.temporalUsersDefault(),{s,states}=simulate(c);assert.equal(s.completed.length,9);assert.equal(s.completed[0].id,'B');assert.ok(s.completed.find(p=>p.id==='G').start>=s.completed.find(p=>p.id==='F').end);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);assert.equal(JSON.parse(T.exportTemporal(c,s)).schemaVersion,6);
for(const type of ['ped','cycle']){
  c=cross([a('A',0,'truck'),a('B',0,type),a('C',0,type,'straight',1)]);({s,states}=simulate(c));assert.equal(s.completed.length,3);assert.equal(states[0].queues[0][0],'A');assert.equal(states[0].active[0].id,'B');assert.ok(s.completed.find(p=>p.id==='A').start>=s.completed.find(p=>p.id==='C').end);
}
for(const type of ['urgent','tram']){
  c=cross([a('A',0,'car'),a('B',1,type)]);({s}=simulate(c));assert.equal(s.completed[0].id,'B');assert.equal(s.completed.length,2);
}
c=cross([a('A',0,'moto','right'),a('B',1,'bike')]);({s}=simulate(c));assert.equal(s.completed.length,2);
c=cross([a('A',0,'truck'),a('B',0,'moto','straight',1)]);c.signalMode='sequential';({s}=simulate(c));assert.equal(s.completed.length,2);
c=cross([a('A',0,'ped'),a('B',0,'cycle')]);assert.ok(T.validateTemporal(c));
for(const type of ['ped','cycle','tram','urgent']){c=cross([a('A',0,type)]);c.signalMode='alternating';assert.ok(T.validateTemporal(c));}
for(const type of ['group','pedTurn','unknown',null]){c=cross([a('A',0,type)]);assert.ok(T.validateTemporal(c));}
c=cross([a('A',0,'tram','left')]);assert.ok(T.validateTemporal(c));
c=cross([a('A',0,'car')]);const bad=JSON.parse(T.exportTemporal(c,null));bad.schemaVersion=1;assert.throws(()=>T.importTemporal(JSON.stringify(bad)));
c=cross([]);c.scene=createExercise('cross',[0,1,2,3],2);c.arrivals=[...c.scene.entries.map((e,i)=>({...a('ABCDEFGHIJKL'[i],e.dir,'moto',e.turns[0]),lane:e.lane})),...c.scene.arms.map((d,i)=>a('IJKL'[i],d,'ped'))];({s,states}=simulate(c));assert.equal(states[0].queues.length,12);assert.ok(!states.some(x=>x.note.includes('no puede evaluar')));
let seed=631;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const choose=xs=>xs[Math.floor(rng()*xs.length)];let completed=0,simultaneous=0;
for(let i=0;i<24;i++){
 if(i<12){c=cross([]);c.scene=createExercise('cross',[0,1,2,3],i%2?2:1);c.arrivals=Array.from({length:8},(_,j)=>{const e=choose(c.scene.entries),k=choose(['car','truck','moto','ambulance','bike','ped']);return {...a('ABCDEFGH'[j],e.dir,k,k==='ped'?'straight':choose(e.turns),Math.floor(rng()*30)),lane:k==='ped'?0:e.lane};});}
 else if(i<18){c=T.temporalRoundDefault();c.arrivals=c.arrivals.map(x=>({...x,kind:choose(['truck','moto','ambulance'])}));}
 else{c=T.temporalCorridorDefault();c.arrivals=c.arrivals.map(x=>({...x,kind:choose(['truck','moto','car'])}));}
 ({s,states}=simulate(c));if(T.temporalFinished(c,s))completed++;if(states.some(x=>x.active.length>1))simultaneous++;
 assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
}
c=T.importTemporal(fs.readFileSync('content/examples/temporal-users-16.json','utf8')).config;({s,states}=simulate(c));assert.equal(s.completed.length,16);assert.equal(s.time,122);assert.equal(Math.max(...states.map(x=>x.active.length)),2);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
console.log(`Mixed participants: 24 seeded runs, ${completed} complete, ${simultaneous} concurrent; targeted priority, twelve heads, invalid combinations, JSON replay passed.`);
