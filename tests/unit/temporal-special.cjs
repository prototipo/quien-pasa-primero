const assert=require('node:assert/strict');
const fs=require('node:fs');
const T=require('../../.build/network/temporal');
const {analyzeTraffic}=require('../../.build/network/traffic');
const {createExercise}=require('../../.build/network/configurable');
const {fromStatic,staticSnapshot,withInfrastructure}=require('../../.build/ui/temporal-draft');
const walker=a=>T.temporalCrossing(a);
const group=a=>a.kind==='group';
const roadPhase=(scene,axis,greenSeconds=12,clearanceSeconds=2)=>({green:scene.entries.filter(e=>e.dir%2===axis).map(e=>({dir:e.dir,lane:e.lane})),greenSeconds,clearanceSeconds});
const walkPhase=(walk,greenSeconds=12,clearanceSeconds=3)=>({green:[],walk,greenSeconds,clearanceSeconds});
let ticks=0, completed=0, runs=0;
function simulate(c){
    assert.equal(T.validateTemporal(c),null);const original=JSON.stringify(c),byId=new Map(c.arrivals.map(a=>[a.id,a]));
    let s=T.initialTemporal(c);const frames=[s];runs++;
    while(!T.temporalFinished(c,s)&&!s.stalled&&s.time<300){
        const prev=s;s=T.stepTemporal(c,s);frames.push(s);ticks++;
        const known=[...s.queues.flat(),...s.active.map(p=>p.id),...s.completed.map(p=>p.id),...c.arrivals.filter(a=>a.at>s.time&&a.initial===undefined).map(a=>a.id)];
        assert.equal(known.length,c.arrivals.length);assert.equal(new Set(known).size,c.arrivals.length);
        const walks=s.active.filter(p=>walker(byId.get(p.id))),roads=s.active.filter(p=>!walker(byId.get(p.id)));
        if(T.hasWalkProgram(c)){
            assert.ok(!(walks.length&&roads.length),'crossing and road reservations may not coexist');
            const phase=c.phases[s.phase], scene=T.temporalScene(c,s);
            for(const e of scene.entries)assert.equal(e.light,s.clearanceSince===null&&phase.green.some(g=>g.dir===e.dir&&g.lane===e.lane)?'green':'red');
            for(const p of s.active.filter(p=>p.start===s.time&&byId.get(p.id).initial===undefined)){
                const a=byId.get(p.id);assert.equal(s.clearanceSince,null);
                assert.ok(walker(a)?T.walkGreen(c,s,a.dir):phase.green.some(g=>g.dir===a.dir&&g.lane===T.arrivalLane(a)));
            }
            if(prev.phase!==s.phase){assert.equal(prev.active.length,0);assert.notEqual(prev.clearanceSince,null);assert.ok(s.time-prev.clearanceSince>=c.phases[prev.phase].clearanceSeconds);}
        }
        if(T.hasInitialGroup(c)&&s.active.some(p=>group(byId.get(p.id))))assert.equal(s.active.length,1);
        for(let i=0;i<s.active.length;i++)for(let j=i+1;j<s.active.length;j++)assert.ok(!T.temporalMixedConflict(c,s.active[i],s.active[j]));
    }
    assert.equal(JSON.stringify(c),original);
    if(T.temporalFinished(c,s))completed++;
    for(const frame of frames.filter((_,i)=>i===0||i===frames.length-1||i%19===0)){
        const raw=T.exportTemporal(c,frame);assert.equal(JSON.parse(raw).schemaVersion,16);assert.deepEqual(T.importTemporal(raw).state,frame.time<0?null:frame);
    }
    return {s,frames};
}
let c=T.temporalWalkDefault(), {s,frames}=simulate(c);
assert.ok(T.temporalFinished(c,s));assert.equal(s.completed.find(p=>p.id==='A').start,0);
const b=s.completed.find(p=>p.id==='B'),d=s.completed.find(p=>p.id==='D');
assert.ok(b.start>=s.completed.find(p=>p.id==='A').end+2);assert.ok(d.start>=b.end+3);
assert.ok(frames.some(s=>s.clearanceSince!==null&&s.active.some(p=>p.id==='B')));
assert.ok(frames.some(s=>T.walkGreen(c,s,0)&&s.queues[1].includes('D')));
const raw=JSON.parse(T.exportTemporal(c,null));
for(let v=1;v<=15;v++)assert.throws(()=>T.importTemporal(JSON.stringify({...raw,schemaVersion:v})));
for(const mutate of [
    x=>x.phases[1].green.push({dir:0,lane:0}),x=>x.phases[1].walk=[],x=>x.phases[1].walk=[0,0],x=>x.phases[1].walk=[9],
    x=>x.phases[1].walk=null,x=>delete x.phases[1].walk,x=>x.signalMode='fixed',x=>x.arrivals[1].kind='urgent',
    x=>x.arrivals[0].changeTo=1,x=>x.arrivals.push({id:'F',dir:0,turn:'straight',at:0,kind:'cycle'})
]){const bad=structuredClone(c);mutate(bad);assert.notEqual(T.validateTemporal(bad),null);}
const never=structuredClone(c);never.arrivals=never.arrivals.filter(a=>a.id==='C');never.phases[1].walk=[0];({s}=simulate(never));assert.ok(s.stalled);assert.deepEqual(analyzeTraffic(never,s).permanentlyRed,['C']);
const initial=T.temporalWalkDefault();initial.arrivals=[{id:'A',dir:0,lane:0,turn:'straight',at:0,initial:0},{id:'B',dir:1,turn:'straight',at:0,kind:'ped'}];initial.kinematics={acceleration:20,braking:30};initial.phases=[walkPhase([1],30),roadPhase(initial.scene,0)];({s}=simulate(initial));assert.ok(T.temporalFinished(initial,s));assert.ok(s.completed.find(p=>p.id==='B').start>=s.completed.find(p=>p.id==='A').end);
const reactive=T.temporalWalkDefault();reactive.kinematics={acceleration:20,braking:30,following:'reactive'};reactive.downstream={capacity:2,holdSeconds:3,blocks:[{dir:2,from:0,until:15}]};reactive.phases=reactive.phases.map(p=>({...p,greenSeconds:24}));({s}=simulate(reactive));assert.ok(T.temporalFinished(reactive,s));
// A group is not an ordinary arrival. Reserve the complete teaching
// encounter until its tail has cleared the drawing.
c=T.temporalGroupDefault();({s,frames}=simulate(c));assert.ok(T.temporalFinished(c,s));assert.equal(s.completed[0].id,'A');assert.ok(s.completed.slice(1).every(p=>p.start>=s.completed[0].end));assert.equal(s.completed[0].start,0);
assert.ok(s.completed[0].path.length>2);
for(const mutate of [
    x=>delete x.arrivals[0].initial,x=>x.arrivals[0].at=1,x=>x.arrivals[0].turn='right',x=>x.scene.entries[0].sign='stop',
    x=>x.signalMode='alternating',x=>delete x.kinematics,x=>x.arrivals[1].kind='group',x=>x.arrivals[1].kind='bike',
    x=>x.arrivals[1].initial=0,x=>x.downstream={holdSeconds:0,blocks:[]},x=>x.scene=createExercise('cross',[0,1,2,3],2)
]){const bad=structuredClone(c);mutate(bad);assert.notEqual(T.validateTemporal(bad),null);}
const source=createExercise('cross');source.vehicles=[{id:'A',movementId:'move-0-0-straight',kind:'group'},{id:'B',movementId:'move-1-0-straight'}];
const projected=fromStatic(source).config;assert.equal(projected.arrivals[0].initial,0);assert.deepEqual(staticSnapshot(projected),source);
assert.throws(()=>withInfrastructure(projected,createExercise('round')));
const old=JSON.parse(T.exportTemporal(T.temporalDefault(),null));assert.throws(()=>T.importTemporal(JSON.stringify({...old,schemaVersion:16})));
// Rotations, asymmetric geometry, a variety of phase timings and arrivals.
let seed=202618;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<24;i++){
    const arms=i%3===0?[0,1,2]:[0,1,2,3],counts=arms.map((_,j)=>i%2&&j%2===0?2:1),scene=createExercise('cross',arms,Math.max(...counts),counts);
    const x={...T.temporalDefault(),scene,speed:60,signalMode:'custom',
        phases:[roadPhase(scene,0,12+Math.floor(rand()*10)),walkPhase(arms,18+Math.floor(rand()*12)),roadPhase(scene,1,12+Math.floor(rand()*10))],
        arrivals:arms.map((dir,j)=>({id:'ABCD'[j],dir,kind:j%2?'cycle':'ped',turn:'straight',at:Math.floor(rand()*12)}))};
    for(let j=0;j<4;j++){const e=scene.entries[Math.floor(rand()*scene.entries.length)];x.arrivals.push({id:'EFGH'[j],dir:e.dir,lane:e.lane,turn:e.turns[Math.floor(rand()*e.turns.length)],at:Math.floor(rand()*20)});}
    if(i%3===1)x.kinematics={acceleration:20,braking:30};
    if(i%3===2)x.kinematics={acceleration:20,braking:30,following:'reactive'};
    simulate(x);
}
assert.ok(completed>=25,completed);
console.log(`Special temporal participants: ${runs} simulations, ${completed} complete, ${ticks} ticks; exclusive crossing phases, initial group, diagnosis, replay and invalid combinations OK`);

// Independent reference: hashes generated by the unmodified v0.8.19 engine.
const {createHash}=require('node:crypto'),path=require('node:path');
const fixtures=require('../regression/temporal-v0819-states.json');let historical=0;
for(const [name,frames] of Object.entries(fixtures)){
    const c=T.importTemporal(fs.readFileSync(path.join(__dirname,'../../content/examples',name),'utf8')).config;let state=T.initialTemporal(c);
    for(const [clock,hash] of Object.entries(frames)){
        while(state.time<Number(clock)){const next=T.stepTemporal(c,state);assert.ok(next.time>state.time);state=next;}
        assert.equal(createHash('sha256').update(JSON.stringify(state)).digest('hex'),hash,name+' @ '+clock);historical++;
    }
}
console.log('Exact v0.8.19 state hashes: '+historical);
