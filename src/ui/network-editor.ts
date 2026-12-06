import { migrateGeometry } from './geometry-migration';
import { groupedOptions } from './case-groups';
import { nextNetworkPhase } from '../network/sequence';
import { allCorridorConditions as corridorConditions, randomAdditionalCorridor, createCorridor, type CorridorCondition } from '../network/corridor';
import { createExercise, buildExercise, validateExercise, solveExercise, randomExercise, randomUsersExercise, randomRegulatedExercise, randomExitExercise, movementsForKind, movementLabel, possibleTurns, entryCount, type NetworkExercise, type Layout } from '../network/configurable';
import { DIRNAME, LIGHTS, SIGNS, TURNS, KINDS, COLORS, kind } from '../domain/constants';
import type { Agent, Kind, Light, Sign, Turn } from '../domain/types';
import { drawing, participantPath, poseAt } from './network-scene';
import { networkClassics } from '../scenarios/network-classics';
import { clone } from './helpers';
import { showEditorView } from './editor-shell';
import { esc } from './helpers';
const options = (items: [
    string,
    string
][], selected: string) => items.map(([v, t]) => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(t)}</option>`).join('');
// A short family selector avoids mixing road geometries with their individual states.
const corridorFamilies: {id:string; label:string; conditions:[CorridorCondition,string][]}[] = [
    {id:'narrow',label:'Estrechamiento',conditions:[['first0','Ya ha entrado el vehículo del sentido 1'],['first1','Ya ha entrado el vehículo del sentido 2'],['unknown','No se sabe quién entró primero']]},
    {id:'works',label:'Obras',conditions:[['work0','Paso autorizado al sentido 1'],['work1','Paso autorizado al sentido 2'],['workStop','Ambos sentidos detenidos']]},
    {id:'merge',label:'Incorporación',conditions:[['merge','Desde un carril de aceleración']]},
    {id:'rail',label:'Paso a nivel',conditions:[['railOpen','Barrera abierta y salidas libres'],['railClosed','Barrera cerrada'],['railMoving','Barrera en movimiento'],['railJam0','Barrera abierta, salida del sentido 1 ocupada'],['railJam1','Barrera abierta, salida del sentido 2 ocupada']]},
    {id:'change',label:'Cambio de carril',conditions:[['changeLeft','Al carril izquierdo'],['changeRight','Al carril derecho']]},
    {id:'slope',label:'Estrechamiento en pendiente',conditions:[['slope0','Sentido 1 ascendente'],['slope1','Sentido 2 ascendente']]}
];
const select = (id: string) => document.getElementById(id) as HTMLSelectElement;
const el = (id: string) => document.getElementById(id)!;
export function startNetworkEditor() {
    let s = clone(networkClassics[0].scenario), order: string[] = [];
    let revealedEmpty = false;
    let previousGeometry:NetworkExercise|null=null;
    let animation = 0, lastValid: string[] | null = null;
    const panel = el('network-editor');
    let section='geometry', testing=false, selectedEntry=0, selectedVehicle='', infrastructureOnly=false;
    function context() {
        const simple=panel.classList.contains('network-simple');
        const corridor=s.layout==='corridor';
        if(corridor&&(section==='signals'||section==='environment')||infrastructureOnly&&section==='vehicles')section='geometry';
        panel.querySelectorAll<HTMLButtonElement>('[data-edit-section]').forEach(b=>b.hidden=(corridor&&(b.dataset.editSection==='signals'||b.dataset.editSection==='environment'))||(infrastructureOnly&&b.dataset.editSection==='vehicles'));
        const multi=s.layout==='cross'&&s.arms.some(d=>entryCount(s,d)>1);
        el('network-lane-detail-label').hidden=!multi;
        selectedEntry=Math.min(selectedEntry,Math.max(0,s.entries.length-1));
        if(simple&&multi&&s.entries[selectedEntry]?.lane!==0)selectedEntry=s.entries.findIndex(e=>e.dir===s.entries[selectedEntry].dir&&e.lane===0);
        const target=s.entries[selectedEntry], dir=target?.dir;
        const entries=s.entries.map((e,i)=>({e,i})).filter(({e})=>!simple||!multi||e.lane===0);
        select('network-signal-target').innerHTML=options(entries.map(({e,i})=>[String(i),s.layout==='round'?`Acceso ${e.dir+1}`:DIRNAME[e.dir]+(!simple&&multi?` · carril ${e.lane+1}`:'')]),String(simple&&multi?entries.find(x=>x.e.dir===dir)?.i??0:selectedEntry));
        el('network-signal-target-label').hidden=s.layout==='corridor';
        el('network-controls').querySelectorAll<HTMLElement>('.approach').forEach((x,i)=>x.hidden=i!==selectedEntry&&!(simple&&multi));
        el('network-access-controls').querySelectorAll<HTMLElement>('.approach').forEach((x,i)=>x.hidden=s.arms[i]!==dir);
        if(!s.vehicles.some(v=>v.id===selectedVehicle))selectedVehicle=s.vehicles[0]?.id??'';
        select('network-vehicle-target').innerHTML=options(s.vehicles.map(v=>[v.id,`${v.id} · ${KINDS[kind(v)]}`]),selectedVehicle);
        el('network-vehicle-target-label').hidden=!s.vehicles.length;
        el('network-vehicles').querySelectorAll<HTMLElement>('.approach').forEach((x,i)=>x.hidden=s.vehicles[i].id!==selectedVehicle);
        for(const x of Array.from(panel.querySelectorAll<HTMLElement>('[data-edit-panel]')))x.hidden=x.dataset.editPanel!==section;
        for(const x of Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-edit-section]')))x.setAttribute('aria-pressed',String(x.dataset.editSection===section));
        el('network-try').hidden=infrastructureOnly;el('network-config').hidden=testing;el('network-answer').hidden=!testing;el('network-back').hidden=!testing;
        el('network-drawing-hint').textContent=testing?'Selecciona los participantes en el orden de paso.':corridor?'Pulsa un participante para editarlo.':'Pulsa un participante o un carril de entrada para editarlo.';
        el('network-drawing').classList.toggle('editing-network',!testing);
        el('network-drawing').querySelectorAll<SVGElement>('[data-network-entry]').forEach(x=>{x.setAttribute('tabindex',testing?'-1':'0');x.classList.toggle('selected-entry',!testing&&section==='signals'&&Number(x.dataset.networkEntry)===selectedEntry);});
        el('network-drawing').querySelectorAll<SVGElement>('[data-network-car]').forEach(x=>x.classList.toggle('selected-participant',!testing&&section==='vehicles'&&x.dataset.networkCar===selectedVehicle));
    }
    function switchSection(value:string){section=value;context();}
    function editMode(value:boolean){testing=value;reset();redraw();context();}
    panel.querySelectorAll<HTMLButtonElement>('[data-edit-section]').forEach(b=>b.onclick=()=>switchSection(b.dataset.editSection!));
    select('network-signal-target').onchange=()=>{selectedEntry=Number(select('network-signal-target').value);context();};
    select('network-vehicle-target').onchange=()=>{selectedVehicle=select('network-vehicle-target').value;context();};
    el('network-try').onclick=()=>editMode(true);
    el('network-back').onclick=()=>editMode(false);
    select('network-preset').innerHTML = '<option value="">Situación personalizada</option><optgroup label="Crear"><option value="empty">Escenario vacío</option></optgroup><optgroup label="Generar aleatoriamente"><option value="random">Tipo de vía actual</option><option value="users">Distintos participantes</option><option value="regulated">Regulación</option><option value="remaining">Tramos y restricciones especiales</option></optgroup>'+groupedOptions(networkClassics,({scenario:s})=>s.layout==='corridor'?'Tramos especiales':s.layout==='round'?'Glorietas':s.vehicles.some(v=>kind(v)!=='car')?'Participantes especiales':s.sequence?'Situaciones sucesivas':s.agent&&s.agent!=='none'||s.entries.some(e=>e.light!=='none')?'Semáforos y agentes':s.entries.some(e=>e.sign!=='none')?'Señalización vertical':s.laneCount===2||s.skew||s.blockedExits?.length||s.unpavedArms?.length?'Geometría y entorno':'Prioridad y giros',(c,i)=>`${i+1}. ${c.title}`);
    select('network-preset').onchange = () => { const v = select('network-preset').value; if (!v)return; testing=false;
        if(v==='empty'){s=createExercise(s.layout);s.vehicles=[];}
        else if(v==='random')s=s.layout==='corridor'&&(s.corridor!.condition.startsWith('rail')||s.corridor!.condition.startsWith('change'))?randomAdditionalCorridor():randomExercise(Math.random,s.layout);
        else if(v==='regulated')s=randomRegulatedExercise();
        else if(v==='remaining')s=Math.random()<.5?randomAdditionalCorridor():randomExitExercise();
        else if(v==='users')s=randomUsersExercise();
        else s=clone(networkClassics[Number(v)].scenario);
        render();
    };
    const reset = () => { (el('network-next-phase') as HTMLButtonElement).disabled=true; animation++; revealedEmpty=false; lastValid=null; (el('network-replay') as HTMLButtonElement).disabled=true; order = []; (el('network-uncertain') as HTMLInputElement).checked = false; el('network-feedback').textContent = ''; };
    function redraw() { (el('network-undo') as HTMLButtonElement).disabled=!order.length; animation++; el('network-drawing').innerHTML = drawing(s, (el('network-overlay') as HTMLInputElement).checked, order); el('network-order').textContent = (el('network-uncertain') as HTMLInputElement).checked ? 'Sin orden completo' : order.join(' → ') || (revealedEmpty?'Ningún participante puede pasar':'Sin seleccionar'); for (const b of Array.from(el('network-picks').querySelectorAll<HTMLButtonElement>('button')))
        { b.disabled = (el('network-uncertain') as HTMLInputElement).checked;b.classList.toggle('selected',order.includes(b.dataset.netPick!)); b.setAttribute('aria-pressed',String(order.includes(b.dataset.netPick!))); const v=s.vehicles.find(v=>v.id===b.dataset.netPick)!;b.querySelector('.car-position')!.textContent=order.includes(v.id)?(order.indexOf(v.id)+1)+'º · ×':'+'; } context(); }
    function render() {
        previousGeometry=null;el('network-undo-geometry').hidden=true;
        const surfaceOpen=(document.getElementById('network-surface-detail') as HTMLDetailsElement|null)?.open??false;const turnOpen=Array.from(el('network-controls').querySelectorAll<HTMLDetailsElement>('details')).map(x=>x.open);
        const match = networkClassics.findIndex(c => JSON.stringify(c.scenario) === JSON.stringify(s));
        select('network-preset').value = match < 0 ? '' : String(match);
        select('network-layout').value = s.layout;
        const round = s.layout === 'round', corridor = s.layout === 'corridor';
        el('network-next-phase').hidden=!s.sequence;
        el('network-next-phase').textContent=s.sequence?.type==='clearing'?'Continuar cuando se despeje el cruce':'Siguiente fase (tras despejar el cruce)';
        el('network-sequence-config').hidden=round||corridor;
        const seqOptions:[string,string][]=[['static','Situación estática'],['ns','Dos fases: norte-sur primero'],['ew','Dos fases: este-oeste primero'],...s.vehicles.map(v=>['clear:'+v.id,`${v.id} ya está dentro del cruce`] as [string,string])];
        select('network-sequence-mode').innerHTML=options(seqOptions,s.sequence?.type==='clearing'?'clear:'+s.sequence.vehicle:s.sequence?.type==='signals'?(s.entries[0].light==='green'?'ns':'ew'):'static');
        el('network-context').hidden=!corridor&&!s.sequence;
        el('network-context').textContent=corridor?corridorConditions[s.corridor!.condition]+'.':s.sequence?.type==='clearing'?`${s.sequence.vehicle} ya está atravesando legalmente el cruce; los demás esperan a que lo despeje.`:s.sequence?.type==='signals'?`Dos fases por ejes. Avance manual después de despejar el cruce y respetar el intervalo de seguridad.`:'';
        el('network-arms-field').hidden=corridor;
        el('network-lanes-field').hidden=corridor;
        el('network-corridor-geometry').hidden=!corridor;
        if(corridor){
            const family=corridorFamilies.find(f=>f.conditions.some(([v])=>v===s.corridor!.condition))!;
            el('network-corridor-geometry').innerHTML=`<label>Tipo de tramo<select id="corridor-family">${options(corridorFamilies.map(f=>[f.id,f.label]),family.id)}</select></label><label ${family.conditions.length===1?'hidden':''}>Situación<select id="corridor-condition">${options(family.conditions,s.corridor!.condition)}</select></label><label>Orientación<select id="corridor-orientation">${options(DIRNAME.map((name,i)=>[String(i),name]),String(s.corridor!.orientation))}</select></label>`;
        }else el('network-corridor-geometry').innerHTML='';
        select('network-arms').disabled = corridor;
        select('network-arms').innerHTML = corridor ? options([['2','Dos trayectorias']], '2') : options(round ? [3, 4, 5, 6].map(n => [String(n), `${n} accesos`]) : [['4', 'Cuatro accesos'], ...DIRNAME.map((n, d): [
                string,
                string
            ] => ['t' + d, `En T · sin ${n.toLowerCase()}`])], round ? String(s.arms.length) : s.arms.length === 4 ? '4' : 't' + [0, 1, 2, 3].find(d => !s.arms.includes(d)));
        select('network-lanes').value = String(s.laneCount);
        select('network-lanes').disabled = corridor;
        el('network-lane-label').textContent=round?'Carriles circulares':'Carriles por sentido (todos)';
        el('network-arm-lanes').hidden=round||corridor;
        el('network-arm-lanes').innerHTML=round||corridor?'':s.arms.map((d,i)=>`<label>${DIRNAME[d]}<select data-net-arm="${i}">${options([['1','Un carril'],['2','Dos carriles']],String(entryCount(s,d)))}</select></label>`).join('');
        el('network-geometry-extra').hidden=corridor;el('network-geometry-detail').hidden=corridor;
        el('network-geometry-extra').innerHTML=corridor?'':round?`<label class="checkrow"><input type="checkbox" id="network-extended-round" ${s.extendedRound?'checked':''}>Recorridos por varios sectores (carril exterior)</label>`:`<label class="checkrow"><input type="checkbox" id="network-skew" ${s.skew?'checked':''}>Cruce oblicuo</label>`;
        el('network-regulation-heading').hidden=round||corridor;
        el('network-regulation').hidden=round||corridor;
        el('network-regulation').innerHTML=round||corridor?'':`<label class="network-agent-label">Agente de circulación<select id="network-agent">${options([['none','Sin agente'],['ns','Permite norte-sur'],['ew','Permite este-oeste'],['all','Brazo levantado: todos detenidos']],s.agent??'none')}</select></label>`;
        el('network-road-state').hidden=round;
        el('network-road-state').innerHTML=corridor?'':round?'':`<div><strong>Salidas ocupadas (retención)</strong>${s.arms.map(d=>`<label class="checkrow"><input type="checkbox" data-net-jam="${d}" ${s.blockedExits?.includes(d)?'checked':''}>${DIRNAME[d]}</label>`).join('')}</div><details class="rules" id="network-surface-detail"><summary>Accesos sin pavimentar</summary>${s.arms.map(d=>`<label class="checkrow"><input type="checkbox" data-net-surface="${d}" ${s.unpavedArms?.includes(d)?'checked':''}>${DIRNAME[d]}</label>`).join('')}</details>`;
        el('network-road-heading').hidden=false;
        el('network-road-heading').hidden=round;
        el('network-controls-heading').hidden=corridor;
        el('network-controls').hidden=corridor;
        const multi=!round&&!corridor&&s.arms.some(d=>entryCount(s,d)>1);
        el('network-controls').classList.toggle('advanced-only',multi);
        el('network-access-controls').hidden=!multi;
        const lightsFor=(e:NetworkExercise['entries'][number])=>Object.entries(LIGHTS).filter(([v])=>['none','off','red','green','amber','flash'].includes(v)||v==='redRight'&&e.turns.includes('right'));
        el('network-access-controls').innerHTML=multi?s.arms.map(d=>{
            const entries=s.entries.filter(e=>e.dir===d), sign=entries.every(e=>e.sign===entries[0].sign)?entries[0].sign:'mixed', light=entries.every(e=>e.light===entries[0].light)?entries[0].light:'mixed';
            const mixed=(v:string)=>v==='mixed'?'<option value="mixed" selected disabled>Distintos por carril</option>':'';
            const commonLights=lightsFor(entries[0]).filter(([v])=>entries.every(e=>lightsFor(e).some(([x])=>x===v)));
            return `<div class="approach"><h4>${DIRNAME[d]}</h4><label>Señal (todos los carriles)<select data-net-access-sign="${d}">${mixed(sign)}${options(Object.entries(SIGNS),sign)}</select></label><label>Semáforo (todos los carriles)<select data-net-access-light="${d}">${mixed(light)}${options(commonLights,light)}</select></label></div>`;
        }).join(''):'';
        el('network-controls').innerHTML = s.entries.map((e, i) => `<div class="approach"><h4>${round ? `Acceso ${e.dir + 1}` : DIRNAME[e.dir] + (multi?' · carril ' + (e.lane + 1):'')}</h4><label>Señal<select data-net-sign="${i}">${options(Object.entries(SIGNS).filter(([v]) => !round || v !== 'priority'), e.sign)}</select></label>${round ? '' : `<label>Semáforo<select data-net-light="${i}">${options(lightsFor(e), e.light)}</select></label><details class="network-turn-list rules"><summary>Movimientos permitidos</summary>${possibleTurns(s.arms, entryCount(s,e.dir), e.dir, e.lane).map(t => `<label class="checkrow"><input type="checkbox" data-net-turn="${i}:${t}" ${e.turns.includes(t) ? 'checked' : ''}>${TURNS[t]}</label>`).join('')}</details>`}</div>`).join('');
        el('network-road-closures').hidden=corridor;
        el('network-road-closures').innerHTML=corridor?'':s.entries.map((e,i)=>`<div class="approach"><h4>${round?`Acceso ${e.dir+1}`:DIRNAME[e.dir]+(multi?' · carril '+(e.lane+1):'')}</h4><label class="checkrow"><input type="checkbox" data-net-closed="${i}" ${e.temporaryClosed?'checked':''}>Carril cerrado por barrera de obras</label></div>`).join('');
        const surfaceDetail=document.getElementById('network-surface-detail') as HTMLDetailsElement|null;if(surfaceDetail)surfaceDetail.open=surfaceOpen;el('network-controls').querySelectorAll<HTMLDetailsElement>('details').forEach((d,i)=>d.open=turnOpen[i]??false);
        const active:string[]=[];
        if(s.skew)active.push('cruce oblicuo');if(s.extendedRound)active.push('recorridos por varios sectores');if(s.sequence)active.push('fases u ocupación inicial');if(s.unpavedArms?.length)active.push('accesos sin pavimentar');if(s.entries.some(e=>e.temporaryClosed))active.push('cierres de carril');
        if(multi)active.push('configuración por carril');
        if(!round&&!corridor&&s.entries.some(e=>e.turns.length!==possibleTurns(s.arms,entryCount(s,e.dir),e.dir,e.lane).length))active.push('movimientos restringidos');
        el('network-advanced-summary').hidden=!active.length;
        el('network-advanced-summary').textContent=active.length?'Configuración especial: '+active.join(', ')+'.':'';
        const moves = buildExercise(s).network.movements;
        const occupied = new Set(s.vehicles.map(v => moves.find(m => m.id === v.movementId)!.fromLane));
        const freeFor = (v: NetworkExercise['vehicles'][number], k: Kind) => movementsForKind(s,k).filter(m => !occupied.has(m.fromLane) || m.fromLane === moves.find(x=>x.id===v.movementId)!.fromLane);
        el('network-vehicles').innerHTML = s.vehicles.map((v, i) => `<div class="approach"><h4>Participante ${v.id}</h4><label>Tipo<select data-net-kind="${i}">${options(Object.entries(KINDS).filter(([k])=>freeFor(v,k as Kind).length),kind(v))}</select></label><label>Trayectoria<select data-net-vehicle="${i}">${options(freeFor(v,kind(v)).map(m => [m.id, movementLabel(s, m)]), v.movementId)}</select></label><button class="quiet" data-net-remove="${i}">Quitar</button></div>`).join('');
        el('network-picks').innerHTML = s.vehicles.map(v => `<button class="carbtn" data-net-pick="${v.id}" aria-pressed="false"><span class="car-letter" style="background:${COLORS[v.id.charCodeAt(0)-65]??'#b45586'};color:${v.id==='C'?'#272f2e':'white'}">${v.id}</span><span class="car-info">${esc(KINDS[kind(v)])} ${v.id}<small>${esc(movementLabel(s,moves.find(m=>m.id===v.movementId)!))}</small></span><span class="car-position">+</span></button>`).join('');
        (el('network-add') as HTMLButtonElement).disabled = s.vehicles.length === 6 || [...movementsForKind(s,'car'),...movementsForKind(s,'ped')].every(m => occupied.has(m.fromLane));
        // These bounded sequence presets are solved as snapshots. Editing starts a fresh static case.
        reset();
        el('network-edit-status').textContent='';
        redraw();
    }
    function update() { const valid = new Set(buildExercise(s).network.movements.map(m => m.id)); const before = s.vehicles.length; s.vehicles = s.vehicles.filter(v => valid.has(v.movementId)); render(); if (before !== s.vehicles.length)
        el('network-edit-status').textContent = 'Se han retirado los coches cuyo movimiento ya no está permitido.'; }
    function changeGeometry(next:NetworkExercise){const previous=clone(s);s=migrateGeometry(previous,next);render();previousGeometry=previous;el('network-undo-geometry').hidden=false;const removed=previous.vehicles.filter(v=>!s.vehicles.some(w=>w.id===v.id)).map(v=>v.id);el('network-edit-status').textContent=`Geometría actualizada. Se conservan ${s.vehicles.length} de ${previous.vehicles.length} participantes.${removed.length?' Retirados: '+removed.join(', ')+'.':''} Revisa las señales y movimientos; puedes deshacer el cambio.`;}
    el('network-undo-geometry').onclick=()=>{if(previousGeometry){s=previousGeometry;render();el('network-edit-status').textContent='Situación anterior recuperada.';}};
    function configure() { const layout = select('network-layout').value as Layout, a = select('network-arms').value; const arms = layout === 'round' ? Array.from({ length: Number(a) || 4 }, (_, i) => i) : [0, 1, 2, 3].filter(d => a !== 't' + d); changeGeometry(createExercise(layout, arms, select('network-lanes').value === '2' ? 2 : 1)); }
    function openAdvanced() { showEditorView('advanced'); redraw(); }
    function openSimple() { showEditorView('network-simple'); redraw(); }
    function suspend() { animation++; testing=false; }
    select('network-layout').onchange = () => { changeGeometry(createExercise(select('network-layout').value as Layout)); };
    select('network-arms').onchange = configure;
    select('network-lanes').onchange = configure;
    (el('network-overlay') as HTMLInputElement).onchange = redraw;
    panel.addEventListener('change', ev => { const t = ev.target; if (!(t instanceof HTMLInputElement || t instanceof HTMLSelectElement))
        return; const d = t.dataset;
    if(t.closest('#network-regulation, #network-controls, #network-vehicles, #network-geometry-extra, #network-road-state, #network-road-closures, #network-access-controls')) delete s.sequence;
    if(t.id==='network-skew'&&t instanceof HTMLInputElement){if(t.checked)s.skew=true;else delete s.skew;update();}
    else if(t.id==='network-extended-round'&&t instanceof HTMLInputElement){if(t.checked)s.extendedRound=true;else delete s.extendedRound;update();}
    else if(t.id==='corridor-family') { const family=corridorFamilies.find(f=>f.id===t.value)!; s.corridor!.condition=family.conditions[0][0];update(); }
    else if(t.id==='corridor-condition') { s.corridor!.condition=t.value as CorridorCondition;update(); }
    else if(t.id==='corridor-orientation') { s.corridor!.orientation=Number(t.value);update(); }
    else if(t.id==='network-agent') { const a=t.value as Agent;if(a==='none')delete s.agent;else s.agent=a;update(); }
    else if(d.netSurface!==undefined && t instanceof HTMLInputElement){const v=+d.netSurface; const dirs=new Set(s.unpavedArms??[]);if(t.checked)dirs.add(v);else dirs.delete(v);if(dirs.size)s.unpavedArms=[...dirs].sort();else delete s.unpavedArms;update();}
    else if(d.netJam!==undefined && t instanceof HTMLInputElement){const v=+d.netJam;const dirs=new Set(s.blockedExits??[]);if(t.checked)dirs.add(v);else dirs.delete(v);if(dirs.size)s.blockedExits=[...dirs].sort();else delete s.blockedExits;update();}
    else if(d.netClosed!==undefined && t instanceof HTMLInputElement){const e=s.entries[+d.netClosed];if(t.checked)e.temporaryClosed=true;else delete e.temporaryClosed;update();}
    else if (d.netArm !== undefined) {
        const counts=s.arms.map(dir=>entryCount(s,dir));counts[+d.netArm]=t.value==='2'?2:1;
        changeGeometry(createExercise('cross',s.arms,Math.max(...counts) as 1|2,counts));
    } else if(d.netAccessSign!==undefined) {
        if(t.value!=='mixed') { for(const e of s.entries.filter(e=>e.dir===+d.netAccessSign!)) e.sign=t.value as Sign; update(); }
    } else if(d.netAccessLight!==undefined) {
        if(t.value!=='mixed') { for(const e of s.entries.filter(e=>e.dir===+d.netAccessLight!)) e.light=t.value as Light; update(); }
    } else if (d.netSign !== undefined) {
        s.entries[+d.netSign].sign = t.value as Sign;
        update();
    }
    else if (d.netLight !== undefined) {
        s.entries[+d.netLight].light = t.value as Light;
        update();
    }
    else if (d.netTurn) {
        const [i, v] = d.netTurn.split(':'), e = s.entries[+i], turn = v as Turn;
        if (t instanceof HTMLInputElement && t.checked)
            e.turns.push(turn);
        else if (e.turns.length > 1)
            e.turns = e.turns.filter(x => x !== turn);
        if(e.light==='redRight'&&!e.turns.includes('right'))e.light='red';
        update();
    }
    else if (d.netKind !== undefined) {
        const v=s.vehicles[+d.netKind], k=t.value as Kind, net=buildExercise(s).network;
        const occupied=new Set(s.vehicles.filter(x=>x!==v).map(x=>net.movements.find(m=>m.id===x.movementId)!.fromLane));
        const candidates=movementsForKind(s,k).filter(m=>!occupied.has(m.fromLane));
        const chosen=candidates.find(m=>m.id===v.movementId)??candidates[0];
        if(chosen){v.movementId=chosen.id;if(k==='car')delete v.kind;else v.kind=k;}
        render();
    }
    else if (d.netVehicle !== undefined) {
        s.vehicles[+d.netVehicle].movementId = t.value;
        update();
    } });
    panel.addEventListener('click', ev => { const t = ev.target instanceof Element?ev.target.closest('button'):null; if (!(t instanceof HTMLButtonElement))
        return; const d = t.dataset; if (d.netRemove !== undefined) {
        delete s.sequence; s.vehicles.splice(+d.netRemove, 1);
        render();
    }
    else if (d.netPick) {
        pick(d.netPick);
    } });
    function pick(id: string) {
        if((el('network-uncertain') as HTMLInputElement).checked) return;
        revealedEmpty=false;
        (el('network-next-phase') as HTMLButtonElement).disabled=true; lastValid=null;(el('network-replay') as HTMLButtonElement).disabled=true;
        el('network-feedback').textContent='';if(order.includes(id))order=order.filter(x=>x!==id);else order.push(id);redraw();
    }
    function drawingSelection(target:Element){
        const car=target.closest('[data-network-car]');
        if(car){const id=car.getAttribute('data-network-car')!;if(testing)pick(id);else {selectedVehicle=id;switchSection('vehicles');}return true;}
        const entry=target.closest('[data-network-entry],[data-network-signal]');
        if(entry&&!testing){selectedEntry=Number(entry.getAttribute('data-network-entry')??entry.getAttribute('data-network-signal'));if(s.layout==='cross'&&s.arms.some(d=>entryCount(s,d)>1))showEditorView('advanced');switchSection('signals');return true;}
        return false;
    }
    el('network-drawing').addEventListener('click',ev=>{drawingSelection(ev.target as Element);});
    el('network-drawing').addEventListener('keydown',ev=>{if(ev.key!=='Enter'&&ev.key!==' ')return;const target=ev.target as Element, id=target.closest('[data-network-car]')?.getAttribute('data-network-car');if(drawingSelection(target)){ev.preventDefault();if(id)el('network-drawing').querySelector<SVGElement>(`[data-network-car="${id}"]`)?.focus();}});
    async function replay() {
        if(!lastValid?.length)return;
        const sequence=[...lastValid];redraw();const token=animation;
        const {network}=buildExercise(s);
        for(const id of sequence){
            if(token!==animation)return;
            const v=s.vehicles.find(v=>v.id===id)!,m=network.movements.find(m=>m.id===v.movementId)!,l=network.lanes.find(l=>l.id===m.fromLane)!;
            const path=participantPath(l,m,network.lanes.find(l=>l.id===m.toLane),kind(v),s.sequence?.type==='clearing'&&s.sequence.vehicle===v.id),car=el('network-drawing').querySelector<SVGGElement>(`[data-network-car="${id}"]`)!;
            const body=car.querySelector<SVGGElement>('[data-network-body]')!;
            await new Promise<void>(resolve=>{let start:number|undefined;function frame(now:number){if(token!==animation){resolve();return;}start??=now;const f=Math.min(1,(now-start)/850),pose=poseAt(path,f);car.setAttribute('transform',`translate(${pose.x} ${pose.y})`);body.setAttribute('transform',`rotate(${pose.angle})`);if(f<1)requestAnimationFrame(frame);else{car.style.opacity='0';car.style.pointerEvents='none';resolve();}}requestAnimationFrame(frame);});
        }
    }
    el('network-replay').onclick=()=>{void replay();};
    el('network-add').onclick = () => { const moves = buildExercise(s).network.movements, occupied = new Set(s.vehicles.map(v => moves.find(m => m.id === v.movementId)!.fromLane)), road = movementsForKind(s,'car').find(m => !occupied.has(m.fromLane)), m = road ?? movementsForKind(s,'ped').find(m=>!occupied.has(m.fromLane)), id = 'ABCDEF'.split('').find(id => !s.vehicles.some(v => v.id === id)); if (m && id) {
        delete s.sequence; selectedVehicle=id; s.vehicles.push({ id, movementId: m.id, ...(road?{}:{kind:'ped' as const}) });
        render();
    } };
    el('network-undo').onclick=()=>{order.pop();lastValid=null;el('network-feedback').textContent='';(el('network-replay') as HTMLButtonElement).disabled=true;(el('network-next-phase') as HTMLButtonElement).disabled=true;redraw();};
    el('network-reset').onclick = () => { reset(); redraw(); };
    function checkAnswer(reveal=false) { const r = solveExercise(s); if (r.status === undefined) {
        el('network-feedback').textContent = r.error;
        return;
    } if (!s.vehicles.length) {
        el('network-feedback').textContent = 'Añade al menos un vehículo.';
        return;
    } if(reveal){reset(); const uncertain=r.status!=='solved'; (el('network-uncertain') as HTMLInputElement).checked=uncertain; order=uncertain?[]:[...(r.orders[0]??[])]; revealedEmpty=!uncertain&&!order.length; redraw();}
    const uncertain=(el('network-uncertain') as HTMLInputElement).checked; const good = r.status === 'solved' ? !uncertain && r.orders.some(o => o.join() === order.join()) : uncertain; (el('network-next-phase') as HTMLButtonElement).disabled=!(good&&nextNetworkPhase(s,order)); lastValid=good&&r.status==='solved'&&order.length&&s.corridor?.condition!=='unknown'?[...order]:null;(el('network-replay') as HTMLButtonElement).disabled=!lastValid; el('network-feedback').innerHTML = `<h4 class="${reveal ? '' : good ? 'good' : 'bad'}">${reveal ? 'Solución de la situación' : good ? 'Respuesta correcta' : 'Revisa tu respuesta'}</h4><p>${r.status === 'solved' ? `Orden válido de ejemplo: ${r.orders[0].join(' → ') || 'Ningún vehículo puede avanzar'}. (${r.orders.length} secuencias admitidas).` : r.status === 'cycle' ? 'Dependencia circular: no hay orden completo.' : 'El modelo no determina un orden completo para estos conflictos.'}</p>${r.edges.map(e => `<p>${esc(e.from)} antes de ${esc(e.to)}: ${esc(e.why)} (${esc(e.ref)})</p>`).join('')}${r.unknown.map(e => `<p>${esc(e.a)} / ${esc(e.b)}: ${esc(e.why)}</p>`).join('')}${r.blocked.map(e => `<p>${esc(e.id)}: ${esc(e.why)}</p>`).join('')}${r.stops.length ? `<p>STOP: ${r.stops.join(', ')} deben detenerse.</p>` : ''}${s.corridor?.condition==='unknown'?'<p>No se anima este encuentro: es necesario representar antes la marcha atrás de uno de los vehículos.</p>':''}`; };
    el('network-check').onclick=()=>checkAnswer();
    el('network-reveal').onclick=()=>checkAnswer(true);
    (el('network-uncertain') as HTMLInputElement).onchange=()=>{const checked=(el('network-uncertain') as HTMLInputElement).checked; reset();(el('network-uncertain') as HTMLInputElement).checked=checked;redraw();};
    el('network-sequence-apply').onclick=()=>{
        const candidate=clone(s), value=select('network-sequence-mode').value;
        if(value==='static')delete candidate.sequence;
        else if(value==='ns'||value==='ew'){
            candidate.sequence={type:'signals',seconds:s.sequence?.type==='signals'?s.sequence.seconds??20:20};
            candidate.entries.forEach(e=>e.light=e.dir%2===(value==='ns'?0:1)?'green':'red');
        }else candidate.sequence={type:'clearing',vehicle:value.slice(6)};
        const err=validateExercise(candidate);if(err){el('network-edit-status').textContent=err+' Se conserva la configuración anterior.';return;}
        s=candidate;render();
    };
    el('network-next-phase').onclick=()=>{const next=nextNetworkPhase(s,order);if(next){s=next;render();}};
    el('network-export').onclick = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'red-circulacion.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    function importNetwork(data: unknown) {
        const error = validateExercise(data);
        if (error) throw Error(error);
        s = clone(data as NetworkExercise); testing=false;
        render();
        openAdvanced();
    }
    render();
    return { openAdvanced, openSimple, importNetwork, suspend, getDraft:()=>clone(s), setInfrastructureOnly:(value:boolean)=>{infrastructureOnly=value;testing=false;section='geometry';context();} };
}
