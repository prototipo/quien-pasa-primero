const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const T=require('../../.build/network/temporal');
const {analyzeTraffic}=require('../../.build/network/traffic');
const {createCorridor}=require('../../.build/network/corridor');
const {staticSnapshot}=require('../../.build/ui/temporal-draft');
const big=a=>a.kind==='truck';
let runs=0,ticks=0,finished=0,stalled=0,horizon=0;
function simulate(c){
    assert.equal(T.validateTemporal(c),null);const original=JSON.stringify(c),byId=new Map(c.arrivals.map(a=>[a.id,a]));
    const net=T.temporalNetwork(c),queued=T.queuedNarrow(c);
    let s=T.initialTemporal(c);runs++;
    while(!s.stalled&&!T.temporalFinished(c,s)&&s.time<300){
        const prev=s;s=T.stepTemporal(c,s);ticks++;
        const known=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id),...c.arrivals.filter(a=>a.at>s.time&&a.initial===undefined).map(a=>a.id)];
        assert.equal(known.length,c.arrivals.length);assert.equal(new Set(known).size,c.arrivals.length);
        const reserve=p=>p.rest?[p.path[0],p.path[0]]:p.path;
        const margin=(a,b)=>big(byId.get(a))||big(byId.get(b))?64:40;
        for(const [i,p] of s.active.entries()){
            for(const q of s.active.slice(i+1))assert.equal(T.roundPathsConflict(reserve(p),reserve(q),margin(p.id,q.id)),false,`active ${p.id}/${q.id} at ${s.time}`);
            const old=prev.active.find(x=>x.id===p.id);
            if(old&&old.path!==p.path&&old.start!==p.start&&queued){
                const end=old.rest?old.path[0]:old.path.at(-1);
                assert.deepEqual(p.path[0],end,`continuity ${p.id} t=${s.time}`);
            }
        }
        if(queued){
            const protectedEncounter=!!s.encounter&&s.encounter.phase!=='done';
            if(!protectedEncounter)assert.ok(s.active.length<=1);
            for(const [role,q] of s.queues.entries()){
                const lane=net.lanes.find(l=>l.id===`corridor-in-${role}`),[start,end]=lane.points;
                const len=Math.hypot(start[0]-end[0],start[1]-end[1]);
                let leader;
                for(const id of q){
                    const ap=s.approaches[id],distance=T.approachPosition(ap,s.time).distance;
                    if(protectedEncounter){assert.ok(distance>=200);assert.equal(T.approachPosition(ap,s.time).speed,0);}
                    if(leader!==undefined)assert.ok(distance-leader>=T.gapFor(c)-1e-6);
                    leader=distance;
                    const point=[end[0]+(start[0]-end[0])*distance/len,end[1]+(start[1]-end[1])*distance/len];
                    for(const p of s.active)assert.equal(T.roundPathsConflict(reserve(p),[point,point],margin(p.id,id)),false,`queue ${id}/${p.id} t=${s.time}`);
                }
            }
        }
        if(T.releaseRailExit(c)&&s.time<c.corridorOpenAt){
            const blocked=Number(c.scene.corridor.condition.at(-1))*2;
            assert.ok(s.active.every(p=>byId.get(p.id).dir!==blocked));
            assert.ok(s.completed.every(p=>byId.get(p.id).dir!==blocked));
        }
        if([0,5,11,19,25,31,45,90,120,299].includes(s.time)){
            const replay=T.importTemporal(T.exportTemporal(c,s));assert.deepEqual(replay.state,s);assert.deepEqual(replay.config,c);
            const before=JSON.stringify(s);analyzeTraffic(c,s);assert.equal(JSON.stringify(s),before);
        }
    }
    assert.equal(JSON.stringify(c),original);assert.deepEqual(T.importTemporal(T.exportTemporal(c,s)).state,s);
    if(T.temporalFinished(c,s))finished++;else if(s.stalled)stalled++;else horizon++;
    return s;
}
let c=T.temporalQueuedEncounterDefault(),s=simulate(c);
assert.deepEqual(s.completed.map(p=>p.id),['A','B','C','D','E','F']);assert.equal(s.reversal.id,'B');assert.equal(s.completed[1].end,31);assert.ok(s.completed.slice(2).every(p=>p.start>=31));assert.throws(()=>staticSnapshot(c));
c=T.temporalQueuedSlopeDefault();s=simulate(c);assert.equal(s.completed[0].id,'A');assert.equal(s.completed.length,4);
c=T.temporalRailReleaseDefault();s=simulate(c);assert.equal(s.completed.length,4);assert.ok(s.completed.find(p=>p.id==='B').end<20);assert.ok(s.completed.find(p=>p.id==='A').start>=20);
let rail=JSON.parse(T.exportTemporal(c,null));assert.equal(rail.schemaVersion,18);
delete c.kinematics;assert.equal(JSON.parse(T.exportTemporal(c,null)).schemaVersion,18);simulate(c);
c=T.temporalQueuedEncounterDefault();c.arrivals[0].kind='car';s=simulate(c);assert.ok(s.stalled);assert.equal(s.encounter.phase,'uncertain');assert.equal(s.completed.length,0);assert.deepEqual(analyzeTraffic(c,s).uncertain,['A','B']);
c=T.temporalQueuedEncounterDefault();c.arrivals=[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0}];s=simulate(c);assert.ok(s.stalled);assert.equal(s.completed.length,0);assert.deepEqual(analyzeTraffic(c,s).uncertain,['A','B']);
c.arrivals[1].at=3;s=simulate(c);assert.deepEqual(s.completed.map(p=>p.id),['A','B']);
for(const orientation of [0,1,2,3]){
    for(const direction of [0,1]){
        c=T.temporalQueuedSlopeDefault();c.scene=createCorridor(`slope${direction}`,orientation);c.arrivals=[{id:'A',dir:0,turn:'straight',at:0},{id:'B',dir:2,turn:'straight',at:0}];
        s=simulate(c);assert.equal(s.completed[0].id,'AB'[direction]);
        c=T.temporalQueuedEncounterDefault();c.scene=createCorridor(`first${direction}`,orientation);c.arrivals=[{id:'A',dir:direction*2,turn:'straight',at:0,kind:'truck',initial:0},{id:'B',dir:2-direction*2,turn:'straight',at:0},{id:'C',dir:direction*2,turn:'straight',at:2},{id:'D',dir:2-direction*2,turn:'straight',at:4}];
        s=simulate(c);assert.equal(s.completed[0].id,'A');assert.equal(s.completed.length,4);
        c=T.temporalRailReleaseDefault();c.scene=createCorridor(`railJam${direction}`,orientation);c.kinematics.following='reactive';simulate(c);
    }
}
let seed=2026;const r=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
for(let i=0;i<16;i++){
    c=T.temporalQueuedEncounterDefault();c.scene=createCorridor('unknown',i%4);if(i%2)c.kinematics.following='reactive';
    c.arrivals=c.arrivals.slice(0,2).concat(Array.from({length:10},(_,j)=>({id:'CDEFGHIJKL'[j],dir:r(2)*2,turn:'straight',at:1+j*3,kind:['car','moto','truck'][r(3)]})));
    simulate(c);
}
c=T.temporalQueuedEncounterDefault();let saved=JSON.parse(T.exportTemporal(c,null));assert.equal(saved.schemaVersion,18);
for(const version of [5,7,12,15,16,17]){
    assert.throws(()=>T.importTemporal(JSON.stringify({...saved,schemaVersion:version})));assert.throws(()=>T.importTemporal(JSON.stringify({...rail,schemaVersion:version})));
}
for(const bad of [{...c,kinematics:undefined},{...c,corridorMode:'other'},{...c,arrivals:c.arrivals.filter(a=>a.id!=='B')},{...c,arrivals:c.arrivals.map(a=>a.id==='B'?{...a,dir:0}:a)},{...c,scene:createCorridor('railOpen')},{...c,corridorOpenAt:20}])assert.ok(T.validateTemporal(bad));
assert.ok(T.validateTemporal({...T.temporalDefault(),corridorMode:'queued'}));
let hashes=0;for(const [file,times] of Object.entries(require('../regression/temporal-v0821-states.json'))){
    const {config:c}=T.importTemporal(fs.readFileSync('content/examples/'+file,'utf8'));let s=T.initialTemporal(c);
    for(const [time,hash] of Object.entries(times)){while(s.time<Number(time)&&!T.temporalFinished(c,s)&&!s.stalled)s=T.stepTemporal(c,s);assert.equal(crypto.createHash('sha256').update(JSON.stringify(s)).digest('hex'),hash,file+' '+time);hashes++;}
}
console.log(`Extended corridors: ${runs} simulations, ${ticks} transitions, ${finished} finished, ${stalled} stalled, ${horizon} horizon; ${hashes} historical states identical`);
