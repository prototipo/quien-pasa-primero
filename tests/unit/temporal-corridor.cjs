const assert=require('node:assert/strict');
const T=require('../../.build/network/temporal'), C=require('../../.build/network/corridor');
const configs=[];
for(const condition of T.temporalCorridorConditions)for(let orientation=0;orientation<4;orientation++)configs.push({...T.temporalCorridorDefault(),scene:C.createCorridor(condition,orientation),signalMode:condition.startsWith('work')?'alternating':'fixed',...(['railClosed','railMoving'].includes(condition)?{corridorOpenAt:10}:{})});
// Fixed barriers and work orders must not let prohibited traffic through.
for(const condition of ['work0','work1','workStop','railClosed','railMoving'])configs.push({...T.temporalCorridorDefault(),scene:C.createCorridor(condition),signalMode:'fixed'});
let seed=8501;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<60;i++){
    const condition=['work0','work1','merge','changeLeft','slope1','railClosed'][i%6];
    configs.push({...T.temporalCorridorDefault(),scene:C.createCorridor(condition,i%4),signalMode:condition.startsWith('work')?'alternating':'fixed',speed:20+Math.floor(rng()*61),greenSeconds:3+Math.floor(rng()*15),...(condition==='railClosed'?{corridorOpenAt:10+Math.floor(rng()*30)}:{}),arrivals:Array.from({length:16},(_,j)=>({id:'ABCDEFGHIJKLMNOP'[j],dir:rng()<.5?0:2,turn:'straight',at:Math.floor(rng()*30)}))});
}
let completed=0,stopped=0,simultaneous=0,replays=0;
for(const c of configs){
    assert.equal(T.validateTemporal(c),null);let s=T.initialTemporal(c),parallel=false;
    while(!s.stalled&&!T.temporalFinished(c,s)&&s.time<300){
        const prev=s;s=T.stepTemporal(c,s);assert.equal(s.time,prev.time+1);
        const ids=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id)];assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,c.arrivals.filter(a=>a.at<=s.time).length);
        const condition=T.temporalScene(c,s).corridor.condition;
        for(const p of s.active.filter(p=>p.start===s.time)){
            const role=Number(p.movementId.at(-1));assert.ok(!['railClosed','railMoving','workStop',`railJam${role}`].includes(condition));if(condition.startsWith('work'))assert.equal(condition,`work${role}`);
            const a=c.arrivals.find(a=>a.id===p.id);assert.equal(role,a.dir/2);
            const others=c.arrivals.filter(x=>x.dir===a.dir&&x.at<=s.time&&(x.at<a.at||x.at===a.at&&c.arrivals.indexOf(x)<c.arrivals.indexOf(a)));
            assert.ok(others.every(x=>s.active.some(q=>q.id===x.id&&q.start<=p.start)||s.completed.some(q=>q.id===x.id)));
        }
        for(let i=0;i<s.active.length;i++)for(let j=i+1;j<s.active.length;j++)assert.equal(T.roundPathsConflict(s.active[i].path,s.active[j].path),false);
        if(s.active.length>1)parallel=true;
    }
    if(T.temporalFinished(c,s))completed++;else{stopped++;assert.ok(s.stalled||s.time===300);}
    if(parallel)simultaneous++;
    if(replays<20){const restored=T.importTemporal(T.exportTemporal(c,s));assert.deepEqual(restored.state,s);assert.deepEqual(restored.config,c);replays++;}
}
for(const condition of ['unknown','first0','first1'])assert.ok(T.validateTemporal({...T.temporalCorridorDefault(),scene:C.createCorridor(condition),signalMode:'fixed'}));
assert.ok(T.validateTemporal({...T.temporalCorridorDefault(),corridorOpenAt:3}));
assert.ok(T.validateTemporal({...T.temporalCorridorDefault(),signalMode:'sequential'}));
console.log(`Temporal corridors: ${configs.length} simulations, ${completed} complete, ${stopped} waiting or time limit, ${simultaneous} parallel, ${replays} exact replays: OK`);
