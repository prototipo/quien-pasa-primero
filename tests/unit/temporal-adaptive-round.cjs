const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const T=require('../../.build/network/temporal');
const {analyzeTraffic}=require('../../.build/network/traffic');
const {createExercise}=require('../../.build/network/configurable');
let runs=0,ticks=0,finished=0;
const big=a=>['truck','tram','ambulance','urgent','group'].includes(a.kind);
function simulate(c){
    assert.equal(T.validateTemporal(c),null);const original=JSON.stringify(c),byId=new Map(c.arrivals.map(a=>[a.id,a]));
    let s=T.initialTemporal(c);runs++;
    while(!s.stalled&&!T.temporalFinished(c,s)&&s.time<300){
        const prev=s;s=T.stepTemporal(c,s);ticks++;
        const known=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id),...c.arrivals.filter(a=>a.at>s.time&&a.initial===undefined).map(a=>a.id)];
        assert.equal(known.length,c.arrivals.length);assert.equal(new Set(known).size,c.arrivals.length);
        assert.ok(s.active.length<c.scene.arms.length);
        for(const [i,p] of s.active.entries()){
            const a=byId.get(p.id),r=p.round;assert.ok(r.lane==='outer'||r.lane==='inner');
            if(r.kind==='entry'||r.kind==='exit')assert.equal(r.lane,'outer');
            if(r.kind==='exit')assert.equal(r.sector,a.exit);
            const before=prev.active.find(o=>o.id===p.id);
            if(before&&before.round.index!==r.index){
                assert.equal(r.index,before.round.index+1);
                assert.deepEqual(p.path[0],before.rest?before.path[0]:before.path.at(-1));
                assert.equal(r.sector,(before.round.sector+c.scene.arms.length-1)%c.scene.arms.length);
                if(r.kind==='exit')assert.equal(before.round.lane,'outer');
                else if(r.kind==='inward'){assert.equal(before.round.lane,'outer');assert.equal(r.lane,'inner');}
                else if(r.kind==='outward'){assert.equal(before.round.lane,'inner');assert.equal(r.lane,'outer');}
                else assert.equal(r.lane,before.round.lane);
                assert.deepEqual(r.trail,[...before.round.trail,...p.path.slice(1)]);
                assert.equal(r.missedExits,before.round.missedExits+Number(r.kind!=='exit'&&r.sector===a.exit));
            }
            for(const q of s.active.slice(i+1)){
                const margin=big(a)||big(byId.get(q.id))?64:40;
                assert.equal(T.roundPathsConflict(T.roundSectorReservation(p,s.time),T.roundSectorReservation(q,s.time),margin),false,`reservation ${p.id}/${q.id} t=${s.time}`);
            }
        }
        if(c.downstream)for(const d of c.scene.arms){const o=T.downstreamOccupancy(c,s,d);assert.ok(o.reserved.length+o.held.length<=T.downstreamCapacity(c));assert.ok(o.reserved.every(id=>s.active.find(p=>p.id===id).round.kind==='exit'));}
        if([0,5,12,25,50,100,299].includes(s.time)){
            const replay=T.importTemporal(T.exportTemporal(c,s));assert.deepEqual(replay.state,s);assert.deepEqual(replay.config,c);
            analyzeTraffic(c,s);
        }
    }
    assert.equal(JSON.stringify(c),original);
    assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
    if(T.temporalFinished(c,s))finished++;
    return s;
}
let c=T.temporalAdaptiveRoundDefault(),s=simulate(c);assert.equal(s.completed.length,c.arrivals.length);assert.ok(s.roundShifts.some(x=>x.direction==='inward'));assert.ok(s.roundShifts.some(x=>x.direction==='outward'));assert.deepEqual(s.roundDecisions,[{id:'A',sector:5,time:8,action:'defer-inward',reason:'downstream'}]);
c=T.temporalRoundDetourDefault();s=simulate(c);
assert.deepEqual(s.roundDecisions,[{id:'A',sector:4,time:0,action:'extra-lap',reason:'downstream'}]);assert.equal(s.completed.length,1);assert.ok(s.completed[0].end>=20);assert.ok(s.completed[0].path.length>T.roundTemporalPath(c,c.arrivals[0]).length);
const detour=JSON.parse(T.exportTemporal(c,null));assert.equal(detour.schemaVersion,17);
for(const v of [11,12,14,15,16])assert.throws(()=>T.importTemporal(JSON.stringify({...detour,schemaVersion:v})));
for(const mode of ['sector',undefined])assert.throws(()=>T.importTemporal(JSON.stringify({...detour,config:{...detour.config,roundMode:mode}})));
assert.throws(()=>T.importTemporal(JSON.stringify({...detour,config:{...detour.config,kinematics:undefined}})));
c.downstream.blocks[0].until=300;s=simulate(c);assert.equal(s.time,300);assert.equal(s.completed.length,0);assert.ok(s.roundDecisions.filter(x=>x.action==='extra-lap').length>1);
c=T.temporalInitialRoundDefault();c.roundMode='adaptive';c.kinematics.following='reactive';s=simulate(c);assert.equal(s.completed.length,3);
let seed=2026;const r=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
for(let n=3;n<=6;n++)for(let i=0;i<5;i++){
    c=T.temporalAdaptiveRoundDefault();c.scene=createExercise('round',Array.from({length:n},(_,j)=>j),2);c.arrivals=Array.from({length:6},(_,j)=>{const a={id:'ABCDEF'[j],dir:r(n),exit:r(n),at:r(12),turn:'right',kind:['car','moto','truck'][r(3)]};if(T.canUseInner(c.scene,a)&&r(2))a.ringLane='inner';return a;});
    delete c.downstream;if(i%2)c.downstream={capacity:1+i%3,holdSeconds:8,blocks:[{dir:r(n),from:0,until:20}]};
    simulate(c);
}
let hashes=0;for(const [file,times] of Object.entries(require('../regression/temporal-v0820-states.json'))){
    const {config:c}=T.importTemporal(fs.readFileSync('content/examples/'+file,'utf8'));let s=T.initialTemporal(c);
    for(const [time,hash] of Object.entries(times)){while(s.time<Number(time)&&!T.temporalFinished(c,s)&&!s.stalled)s=T.stepTemporal(c,s);assert.equal(crypto.createHash('sha256').update(JSON.stringify(s)).digest('hex'),hash,file+' '+time);hashes++;}
}
console.log(`Adaptive roundabouts: ${runs} simulations, ${ticks} transitions, ${finished} finished; ${hashes} historical states identical`);
