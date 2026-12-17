"""Check the documented JSON contract against actual engine exports."""
from pathlib import Path
import json, subprocess
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[2]
code="""const E=require('./.build/index.js');let seed=12345678;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};const cases=[...E.classics];for(const level of ['basic','signs','lights','complex','mixed','round','users','surface','agent','arrow','lanes','roundMulti','phases','jam','special',...Object.keys(E.EXTENSIONS)])for(let i=0;i<10;i++)cases.push(E.random(level,rng));console.log(JSON.stringify(cases));"""
cases=json.loads(subprocess.check_output(['node','-e',code],cwd=root))
schema=json.loads((root/'content/schemas/scenario.schema.json').read_text(encoding='utf-8'))
Draft202012Validator.check_schema(schema);validator=Draft202012Validator(schema)
for i,s in enumerate(cases):
    errors=list(validator.iter_errors(s));assert not errors,(i,s.get('title'),[e.message for e in errors])
print(f'JSON Schema: {len(cases)} exported scenarios (59 classic + 220 random) conform')
network_code="""const E=require('./.build/index.js');let seed=707;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const cases=E.networkClassics.map(c=>c.scenario);cases.push(...E.classics.map(E.copyBasicScenario));for(let i=0;i<200;i++)cases.push(E.randomExercise(rng,i%2?'cross':'round'),E.randomUsersExercise(rng),E.randomRegulatedExercise(rng),E.randomCorridor(rng),E.randomAdditionalCorridor(rng),E.randomExitExercise(rng));console.log(JSON.stringify(cases));"""
network_cases=json.loads(subprocess.check_output(['node','-e',network_code],cwd=root))
network_schema=json.loads((root/'content/schemas/network-exercise.schema.json').read_text(encoding='utf-8'))
Draft202012Validator.check_schema(network_schema);network_validator=Draft202012Validator(network_schema)
for i,s in enumerate(network_cases):
    errors=list(network_validator.iter_errors(s));assert not errors,(i,[e.message for e in errors])
print(f'Network exercise JSON Schema: {len(network_cases)} exported scenarios conform')

# Temporal snapshots use a separate format and contain no derived reservations.
temporal_code="""const T=require('./.build/network/temporal');const cases=[];for(const mode of ['fixed','alternating','sequential']){const c=T.temporalDefault();c.signalMode=mode;let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}const {createExercise}=require('./.build/network/configurable');for(const arms of [[0,1,2,3],[1,2,3]]){const counts=arms.map((d,i)=>i%2?1:2),scene=createExercise('cross',arms,2,counts),c={...T.temporalDefault(),scene,signalMode:'sequential',arrivals:scene.entries.map((e,i)=>({id:'ABCDEFGH'[i],dir:e.dir,lane:e.lane,turn:e.turns[0],at:0}))};let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}const c=T.temporalRoundDefault();let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}const mixed=T.importTemporal(require("fs").readFileSync("content/examples/temporal-round-inner-16.json","utf8")).config;let m=T.initialTemporal(mixed);cases.push(JSON.parse(T.exportTemporal(mixed,null)));for(let i=0;i<20;i++){m=T.stepTemporal(mixed,m);cases.push(JSON.parse(T.exportTemporal(mixed,m)));}console.log(JSON.stringify(cases));"""
temporal_cases=json.loads(subprocess.check_output(['node','-e',temporal_code],cwd=root))
temporal_schema=json.loads((root/'content/schemas/temporal.schema.json').read_text(encoding='utf-8'))
Draft202012Validator.check_schema(temporal_schema)
for s in temporal_cases: Draft202012Validator(temporal_schema).validate(s)
print(f'Temporal JSON Schema: {len(temporal_cases)} snapshots conform')

# Version 5 corridor snapshots and both bundled examples.
corridor_code="""const T=require('./.build/network/temporal');const fs=require('fs');const cases=[];for(const name of ['temporal-works-16','temporal-rail-16']){const c=T.importTemporal(fs.readFileSync('content/examples/'+name+'.json','utf8')).config;let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
corridor_cases=json.loads(subprocess.check_output(['node','-e',corridor_code],cwd=root))
for s in corridor_cases: Draft202012Validator(temporal_schema).validate(s)
print(f'Corridor temporal JSON Schema: {len(corridor_cases)} snapshots conform')

# Version 6 mixed participant snapshots for each geometry.
users_code="""const T=require('./.build/network/temporal');const cases=[];for(const c of [T.temporalUsersDefault(),T.temporalRoundDefault(),T.temporalCorridorDefault()]){if(c.scene.layout!=='cross')c.arrivals.forEach((a,i)=>a.kind=i%2?'truck':'moto');let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
users_cases=json.loads(subprocess.check_output(['node','-e',users_code],cwd=root))
for s in users_cases: Draft202012Validator(temporal_schema).validate(s)
print(f'Mixed participant temporal JSON Schema: {len(users_cases)} snapshots conform')

# Version 7: rest-to-rest profiles are reconstructed, not serialized.
kinematics_code="""const T=require('./.build/network/temporal');const cases=[];for(const c of [T.temporalDefault(),T.temporalUsersDefault(),T.temporalRoundDefault(),T.temporalCorridorDefault()]){c.kinematics={acceleration:20,braking:30};let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}cases.push(JSON.parse(require('fs').readFileSync('content/examples/temporal-kinematics-16.json','utf8')));console.log(JSON.stringify(cases));"""
kinematics_cases=json.loads(subprocess.check_output(['node','-e',kinematics_code],cwd=root))
for s in kinematics_cases: Draft202012Validator(temporal_schema).validate(s)
print(f'Kinematic temporal JSON Schema: {len(kinematics_cases)} snapshots conform')

downstream_code="""const T=require('./.build/network/temporal');const cases=[];for(const c of [T.temporalDownstreamDefault(),T.temporalRoundDefault()])for(const progressive of [false,true]){c.downstream={holdSeconds:8,blocks:[{dir:c.scene.arms[0],from:0,until:20}]};if(progressive)c.kinematics={acceleration:20,braking:30};else delete c.kinematics;let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
downstream_cases=json.loads(subprocess.check_output(['node','-e',downstream_code],cwd=root))
for s in downstream_cases: Draft202012Validator(temporal_schema).validate(s)
print(f'Downstream temporal JSON Schema: {len(downstream_cases)} snapshots conform')

custom_code="""const T=require('./.build/network/temporal');const cases=[];for(const progressive of [false,true])for(const downstream of [false,true]){const c=T.temporalCustomDefault();if(progressive)c.kinematics={acceleration:20,braking:30};if(downstream)c.downstream={holdSeconds:8,blocks:[{dir:2,from:0,until:20}]};let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
custom_cases=json.loads(subprocess.check_output(['node','-e',custom_code],cwd=root))
for s in custom_cases: Draft202012Validator(temporal_schema).validate(s)
print(f'Custom signal temporal JSON Schema: {len(custom_cases)} snapshots conform')

lane_code="""const T=require('./.build/network/temporal'),fs=require('fs');const base=T.importTemporal(fs.readFileSync('content/examples/temporal-kinematics-lane-change.json','utf8')).config;const cases=[];for(const mode of ['fixed','alternating','sequential','custom']){const c=structuredClone(base);c.signalMode=mode;if(mode!=='custom')delete c.phases;for(const downstream of [false,true]){if(downstream)c.downstream={holdSeconds:8,blocks:[{dir:1,from:0,until:20}]};let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}}console.log(JSON.stringify(cases));"""
lane_cases=json.loads(subprocess.check_output(['node','-e',lane_code],cwd=root))
for s in lane_cases:
    Draft202012Validator(temporal_schema).validate(s)
    invalid={**s,'schemaVersion':9 if 'phases' in s['config'] else 7}
    assert not Draft202012Validator(temporal_schema).is_valid(invalid)
print(f'Lane-change temporal JSON Schema: {len(lane_cases)} snapshots conform; legacy version rejected')

# Version 11: sector reservations are reconstructed from inputs and clock.
sector_code="""const T=require('./.build/network/temporal');const cases=[];for(const downstream of [false,true]){const c=T.temporalRoundSectorDefault();if(downstream)c.downstream={holdSeconds:8,blocks:[{dir:3,from:0,until:35}]};let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));while(!T.temporalFinished(c,s)&&s.time<300&&!s.stalled){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
sector_cases=json.loads(subprocess.check_output(['node','-e',sector_code],cwd=root))
for s in sector_cases:
    validator=Draft202012Validator(temporal_schema)
    validator.validate(s)
    assert not validator.is_valid({**s,'schemaVersion':7})
    invalid=json.loads(json.dumps(s));del invalid['config']['roundMode'];assert not validator.is_valid(invalid)
    invalid=json.loads(json.dumps(s));del invalid['config']['kinematics'];assert not validator.is_valid(invalid)
    invalid=json.loads(json.dumps(s));invalid['config']['scene']['laneCount']=1;assert not validator.is_valid(invalid)
print(f'Sector temporal JSON Schema: {len(sector_cases)} snapshots conform; legacy and invalid modes rejected')

# Version 12 includes explicitly positioned occupants, never derived trajectories.
initial_code="""const T=require('./.build/network/temporal');const {createCorridor}=require('./.build/network/corridor');const cases=[];const first=T.temporalReverseDefault();first.scene=createCorridor('first0');delete first.arrivals[1].initial;const full=T.temporalInitialRoundDefault();delete full.roundMode;for(const c of [T.temporalInitialCrossDefault(),T.temporalInitialRoundDefault(),T.temporalReverseDefault(),first,full,T.temporalIntegratedCrossDefault(),T.temporalIntegratedRoundDefault()]){let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));while(!T.temporalFinished(c,s)&&s.time<300&&!s.stalled){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
initial_cases=json.loads(subprocess.check_output(['node','-e',initial_code],cwd=root))
for s in initial_cases:
    validator.validate(s)
    assert not validator.is_valid({**s,'schemaVersion':7})
    invalid=json.loads(json.dumps(s));del invalid['config']['kinematics'];assert not validator.is_valid(invalid)
    invalid=json.loads(json.dumps(s))
    for a in invalid['config']['arrivals']:a.pop('initial',None)
    assert not validator.is_valid(invalid)
    invalid=json.loads(json.dumps(s));next(a for a in invalid['config']['arrivals'] if 'initial' in a)['at']=1
    assert not validator.is_valid(invalid)
print(f'Initial temporal JSON Schema: {len(initial_cases)} snapshots conform; legacy and invalid occupancy rejected')

# v13 changes replay semantics only for crosses with initial occupancy.
latest=[s for s in initial_cases if s['schemaVersion']==13]
assert latest and all(s['config']['scene']['layout']=='cross' for s in latest)
for s in latest:
    validator.validate({**s,'schemaVersion':12})
for s in initial_cases:
    if s['config']['scene']['layout']!='cross':
        assert not validator.is_valid({**s,'schemaVersion':13})
print(f'Updated initial cross schema: {len(latest)} v13 snapshots; v12-compatible layout and geometry checks OK')

# v14 capacity composes with fixed/custom green, lane requests, both round
# modes and initial occupancy. Stored states remain derived from the clock.
capacity_code="""const T=require('./.build/network/temporal');const cases=[];for(const c of [T.temporalCongestionDefault(),T.temporalDownstreamDefault(),T.temporalCustomDefault(),T.temporalLaneDeadlockDefault(),T.temporalIntegratedCrossDefault(),T.temporalRoundDefault(),T.temporalRoundSectorDefault(),T.temporalIntegratedRoundDefault()]){c.downstream={...(c.downstream??{holdSeconds:8,blocks:[]}),capacity:2};let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<30&&!T.temporalFinished(c,s)&&!s.stalled;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
capacity_cases=json.loads(subprocess.check_output(['node','-e',capacity_code],cwd=root))
validator=Draft202012Validator(temporal_schema)
for s in capacity_cases:
    assert s['schemaVersion']==14
    validator.validate(s)
from copy import deepcopy
for capa in [0,5,1.5,None,'2']:
    bad=deepcopy(capacity_cases[0]);bad['config']['downstream']['capacity']=capa
    assert not validator.is_valid(bad)
bad=deepcopy(capacity_cases[0]);del bad['config']['downstream']['capacity'];assert not validator.is_valid(bad)
bad=deepcopy(capacity_cases[0]);bad['schemaVersion']=8;assert not validator.is_valid(bad)
print(f'Capacity temporal JSON Schema: {len(capacity_cases)} snapshots conform, invalid capacity and version rejected')

# v15 shares the structural definitions with previous formats. The mode is
# explicit, and capacity is optional even in the reactive model.
following_code="""const T=require('./.build/network/temporal');const cases=[];for(const c of [T.temporalDefault(),T.temporalFollowingDefault(),T.temporalMergeDefault(),T.temporalIntegratedCrossDefault(),T.temporalIntegratedRoundDefault(),T.temporalRoundDefault(),T.temporalRoundSectorDefault(),T.temporalCorridorDefault(),T.temporalReverseDefault(),T.temporalLaneDeadlockDefault(),T.temporalUsersDefault()]){c.kinematics={...(c.kinematics??{acceleration:20,braking:30}),following:'reactive'};let s=T.initialTemporal(c);cases.push(JSON.parse(T.exportTemporal(c,null)));for(let i=0;i<20&&!T.temporalFinished(c,s)&&!s.stalled;i++){s=T.stepTemporal(c,s);cases.push(JSON.parse(T.exportTemporal(c,s)));}}console.log(JSON.stringify(cases));"""
following_cases=json.loads(subprocess.check_output(['node','-e',following_code],cwd=root))
for s in following_cases:
    assert s['schemaVersion']==15
    validator.validate(s)
bad=deepcopy(following_cases[0]);del bad['config']['kinematics']['following'];assert not validator.is_valid(bad)
bad=deepcopy(following_cases[0]);bad['config']['kinematics']['following']='unknown';assert not validator.is_valid(bad)
bad=deepcopy(following_cases[0]);bad['schemaVersion']=7;assert not validator.is_valid(bad)
bad=deepcopy(following_cases[21]);bad['schemaVersion']=14;assert not validator.is_valid(bad)
print(f'Reactive following temporal JSON Schema: {len(following_cases)} snapshots conform, invalid model and downgrade rejected')

# v16: separate signal permissions for transverse participants and one
# initially crossing group. Reject downgrades and incompatible phase shapes.
special_code="""const T=require('./.build/network/temporal');const cases=[];const a=T.temporalWalkDefault(),b=T.temporalGroupDefault(),c=T.temporalWalkDefault();c.kinematics={acceleration:20,braking:30,following:'reactive'};c.downstream={capacity:2,holdSeconds:3,blocks:[]};c.arrivals[0].initial=0;for(const x of [a,b,c]){let s=T.initialTemporal(x);cases.push(JSON.parse(T.exportTemporal(x,null)));for(let i=0;i<35&&!T.temporalFinished(x,s)&&!s.stalled;i++){s=T.stepTemporal(x,s);cases.push(JSON.parse(T.exportTemporal(x,s)));}}console.log(JSON.stringify(cases));"""
special_cases=json.loads(subprocess.check_output(['node','-e',special_code],cwd=root))
for s in special_cases:
    assert s['schemaVersion']==16
    validator.validate(s)
    for v in (6,9,13,14,15):
        assert not validator.is_valid({**s,'schemaVersion':v})
walk=deepcopy(special_cases[0])
p=walk['config']['phases'][1]
p['green']=[{'dir':0,'lane':0}]
assert not validator.is_valid(walk)
walk=deepcopy(special_cases[0]);walk['config']['phases'][1]['walk']=[]
assert not validator.is_valid(walk)
walk=deepcopy(special_cases[0]);walk['config']['phases'][1]['walk']=[1,1]
assert not validator.is_valid(walk)
group=next(s for s in special_cases if s['config']['arrivals'][0].get('kind')=='group')
for mutate in (lambda x: x['config']['arrivals'][0].pop('initial'),lambda x: x['config']['arrivals'][0].update(at=1),lambda x: x['config']['scene']['entries'][0].update(light='green'),lambda x: x['config']['arrivals'][1].update(kind='group',initial=0)):
    invalid=deepcopy(group);mutate(invalid);assert not validator.is_valid(invalid)
print(f'Special temporal participants JSON Schema: {len(special_cases)} v16 snapshots conform; incompatible permissions, groups and downgrades rejected')

# Version 17: adaptive roundabouts support initial occupancy and reactive approach.
adaptive_cases=[]
for name in ['temporal-round-adaptive','temporal-round-detour']:
    snapshot=json.loads((root/'content/examples'/f'{name}.json').read_text(encoding='utf-8'))
    for t in [-1,0,12,33,90]:
        case=json.loads(json.dumps(snapshot))
        case['time']=t
        Draft202012Validator(temporal_schema).validate(case)
        adaptive_cases.append(case)
validator=Draft202012Validator(temporal_schema)
sample=adaptive_cases[-1]
reactive=json.loads(json.dumps(sample))
reactive['config']['kinematics']['following']='reactive'
validator.validate(reactive)
for version in (11,12,14,15,16):
    case=json.loads(json.dumps(sample))
    case['schemaVersion']=version
    assert not validator.is_valid(case)
for field,value in [('roundMode','sector'),('kinematics',None)]:
    case=json.loads(json.dumps(sample))
    case['config'][field]=value
    assert not validator.is_valid(case)
case=json.loads(json.dumps(sample))
case['config']['scene']['laneCount']=1
assert not validator.is_valid(case)
print(f'Adaptive roundabout v17 JSON Schema: {len(adaptive_cases)+1} snapshots conform; invalid modes and downgrades rejected')

# Version 18: queues in narrow sections and release of a blocked rail exit.
extended=[]
for name in ['temporal-queued-narrow','temporal-queued-slope','temporal-rail-release']:
    saved=json.loads((root/'content/examples'/f'{name}.json').read_text(encoding='utf-8'))
    for t in [-1,0,11,31,42,84]:
        case=deepcopy(saved)
        case['time']=t
        validator.validate(case)
        extended.append(case)
    for version in (5,7,12,15,16,17):
        case=deepcopy(saved)
        case['schemaVersion']=version
        assert not validator.is_valid(case)
narrow=extended[0]
for mutate in (lambda x:x['config'].pop('corridorMode'),lambda x:x['config'].pop('kinematics'),lambda x:x['config']['arrivals'][1].pop('initial'),lambda x:x['config']['arrivals'][1].update(dir=0),lambda x:x['config'].update(corridorOpenAt=20),lambda x:x['config']['scene']['corridor'].update(condition='railOpen')):
    invalid=deepcopy(narrow)
    mutate(invalid)
    assert not validator.is_valid(invalid)
empty=deepcopy(narrow)
for a in empty['config']['arrivals']:
    a.pop('initial',None)
validator.validate(empty)
rail=deepcopy(extended[-1])
rail['config'].pop('kinematics')
validator.validate(rail)
rail['config'].pop('corridorOpenAt')
assert not validator.is_valid(rail)
print(f'Extended corridor v18 JSON Schema: {len(extended)+2} snapshots conform; invalid occupancy and downgrades rejected')
