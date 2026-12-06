import { caseTitle, caseDescription, filteredRandom, type SizeFilter } from './practice-settings';
import { groupedOptions, caseGroup } from './case-groups';
import { solveForPlay } from './play-engine';
import { projectScenario as copyBasicScenario } from './scenario-projection';
import { buildExercise } from '../network/configurable';
import * as E from "../play-api";
import { esc, clone, options } from "./helpers";
import { participant, description } from "./labels";
import { explain } from "./feedback";
import { sceneMarkup } from "./scene";
import { readStats, writeStats } from "../storage/progress";
import { element as $, optional } from './dom';
import { showEditorView } from './editor-shell';
import { animationGroups } from './animation-plan';
import type { Scenario, Turn, Kind, Sign, Light, Agent } from '../domain/types';
type Mode = 'classic' | 'random' | 'challenge' | 'editor';
const turns = Object.keys(E.TURNS) as Turn[];
function message(error: unknown): string { return error instanceof Error ? error.message : String(error); }
export function start() {
    let mode: Mode = 'classic', idx = 0, level = 'mixed', scenario = clone(E.classics[0]), custom = E.make({ cars: [[0], [3]] }), order: string[] = [], answered = false, choice = false, revealedEmpty = false, animation = 0, challenge = { n: 1, correct: 0, done: false };
    let stats = readStats();
    let challengeResults: {title:string;good:boolean;scenario:Scenario;order:string[];choice:boolean}[]=[];
    let challengeDraft: {scenario:Scenario;order:string[];answered:boolean;choice:boolean;feedback:string;replayDisabled:boolean}|null=null;
    let randomDraft: Scenario|null=null;let size:SizeFilter='any';let randomNotice='';
    function newRandom(){const next=filteredRandom(()=>E.random(level),size);if(next){randomNotice='';load(next);}else{randomNotice='No se ha encontrado una situación con ambos filtros. Se mantiene la anterior; cambia el número de participantes o el tipo de situación.';render();}}
    const ui=(id:string)=>document.getElementById(id)!;
    const progressDialog=ui('progress-dialog') as HTMLDialogElement;
    const counts=(table: 'modes'|'cases'|'topics', key:string, good:boolean)=>{const t=stats[table]??(stats[table]={});const c=t[key]??(t[key]={correct:0,total:0});c.total++;if(good)c.correct++;};
    function progress(){const labels:Record<string,string>={classic:'Casos clásicos',random:'Aleatorio',challenge:'Desafío'};const rows=(data:typeof stats.modes, names:Record<string,string>={})=>Object.entries(data??{}).map(([k,v])=>`<li>${esc(names[k]??k)}: ${v.correct} / ${v.total} (${v.total?Math.round(v.correct/v.total*100):0} %)</li>`).join('')||'<li>Sin intentos registrados</li>';ui('progress-summary').innerHTML=`<p><strong>${stats.correct} / ${stats.total}</strong> aciertos · ${stats.total?Math.round(stats.correct/stats.total*100):0} %</p><p>Casos clásicos superados: ${Object.values(stats.cases??{}).filter(c=>c.correct>0).length} / ${E.classics.length}</p><h3>Por modo</h3><ul>${rows(stats.modes,labels)}</ul><h3>Por tema</h3><ul>${rows(stats.topics)}</ul><p class="muted small">Los totales conservan el historial anterior. El desglose empieza con la versión 0.8.10.</p>`;}
    ui('progress-open').onclick=()=>{progress();progressDialog.showModal();};ui('progress-close').onclick=()=>progressDialog.close();
    ui('undo-pick').onclick=()=>{if(!answered&&!choice){order.pop();renderAnswer();}};
    function challengeTrack(){const el=ui('challenge-track');el.hidden=mode!=='challenge';el.innerHTML=mode==='challenge'?Array.from({length:5},(_,i)=>{const r=challengeResults[i];return `<span class="challenge-dot ${r?(r.good?'correct':'incorrect'):i===challenge.n-1?'current':''}" aria-label="Pregunta ${i+1}: ${r?(r.good?'correcta':'incorrecta'):i===challenge.n-1?'actual':'pendiente'}">${i+1}${r?(r.good?' ✓':' ×'):''}</span>`;}).join(''):'';}

    const levels = { mixed: 'Cualquier situación', basic: 'Cruces sin señales', signs: 'Señales verticales', lights: 'Semáforos', complex: 'Regulación combinada', round: 'Glorietas', users: 'Peatones, ciclistas y urgencias', surface: 'Superficie y geometría', agent: 'Agentes', arrow: 'Flechas semafóricas', lanes: 'Dos carriles', roundMulti: 'Glorietas con tres coches', phases: 'Fases sucesivas', jam: 'Retenciones', special: 'Tranvías, grupos y peatones', ...Object.fromEntries(Object.entries(E.EXTENSIONS).map(([k, v]) => [k, v.label])) };
    function save() { writeStats(stats); $('score').textContent = `${stats.correct} / ${stats.total}`; if(progressDialog.open)progress(); }
    let timerId: number | null = null, timerRemaining = 0;
    function resetTimer() { if (timerId !== null)
        clearInterval(timerId); timerId = null; timerRemaining = scenario.extension?.type === 'timed' ? scenario.extension.seconds : 0; $('phase-clock').hidden = !timerRemaining; $('clock-value').textContent = timerRemaining + ' s'; $('clock-toggle').textContent = 'Iniciar cuenta'; $('clock-toggle').disabled = false; }
    function clearAnswer() { animation++; order = []; answered = false; choice = false; revealedEmpty = false; $('uncertain').checked = false; $('feedback').innerHTML = ''; $('replay').disabled = true; }
    function load(s: Scenario) { scenario = clone(s); clearAnswer(); resetTimer(); render(); }
    function setMode(m: Mode, restart=false) {
        if(m==='challenge'&&mode===m&&!restart)return;
        if(mode==='challenge' && m!=='challenge')challengeDraft={scenario:clone(scenario),order:[...order],answered,choice,feedback:$('feedback').innerHTML,replayDisabled:$('replay').disabled};
        if(mode==='random' && m!=='random')randomDraft=clone(scenario);
        mode=m;showEditorView(m==='editor'?'basic':m);
        if(m==='classic')load(E.classics[idx]);
        if(m==='random')load(randomDraft??E.random(level));
        if(m==='challenge'){
            if(restart){challengeDraft=null;challengeResults=[];challenge={n:1,correct:0,done:false};}
            if(challengeDraft){const draft=challengeDraft;challengeDraft=null;load(draft.scenario);order=draft.order;answered=draft.answered;choice=draft.choice;$('uncertain').checked=choice;$('feedback').innerHTML=draft.feedback;$('replay').disabled=draft.replayDisabled;renderAnswer();const next=optional<HTMLButtonElement>('next-challenge');if(next)next.disabled=!answered&&!challenge.done;}
            else load(E.random('basic'));
        }
        if(m==='editor')load(custom);
    }
    function render() { const err = E.validate(scenario) ?? (copyBasicScenario(scenario) ? null : "Configuración no representable en el motor de carriles."); $('editor').hidden = mode !== 'editor'; $('kicker').textContent = mode === 'classic' ? `CASO ${String(idx + 1).padStart(2, '0')} / ${E.classics.length}` : mode === 'random' ? 'ENTRENAMIENTO ALEATORIO' : mode === 'challenge' ? `DESAFÍO · ${challenge.n} / 5` : 'EDITOR DE CRUCES'; $('title').textContent = mode==='classic'?caseTitle(scenario,idx):scenario.title; $('description').textContent = (mode==='classic'?caseDescription(scenario,idx):scenario.description) || 'Configura los accesos y comprueba la solución.'; let nav = ''; if (mode === 'classic')
        nav = `<button class="secondary" id="prev" ${idx === 0 ? 'disabled' : ''} aria-label="Caso anterior">←</button><select id="case-select" aria-label="Elegir caso">${groupedOptions(E.classics,s=>caseGroup(s),(s,i)=>`${i+1}. ${caseTitle(s,i)}${stats.cases?.[i]?.correct?' ✓':stats.cases?.[i]?.total?' ·':''}`,idx)}</select><button class="secondary" id="next" ${idx === E.classics.length - 1 ? 'disabled' : ''} aria-label="Caso siguiente">→</button><input id="case-search" type="search" aria-label="Buscar caso" placeholder="Buscar caso…"><button class="quiet" id="edit-case">Editar caso</button>`; if (mode === 'random')
        nav = `<select id="level" aria-label="Tipo de situación">${'<optgroup label="Selección general">'+options(Object.fromEntries(Object.entries(levels).filter(([k])=>['mixed','basic','complex'].includes(k))),level)+'</optgroup><optgroup label="Por tipo de situación">'+options(Object.fromEntries(Object.entries(levels).filter(([k])=>!['mixed','basic','complex'].includes(k))),level)+'</optgroup>'}</select><select id="random-size" aria-label="Número de participantes">${options({any:'Cualquier número de participantes',two:'Hasta 2 participantes',many:'3 o más participantes'},size)}</select><button class="primary" id="new">Nueva situación ↻</button><button class="quiet" id="edit-case">Editar situación</button><p id="random-notice" class="small" role="status">${esc(randomNotice)}</p>`; if (mode === 'challenge')
        nav = `<button class="primary" id="next-challenge" ${!answered && !challenge.done ? 'disabled' : ''}>${challenge.done ? 'Otro desafío' : 'Siguiente →'}</button>`; $('navigation').innerHTML = nav;
        const search=optional<HTMLInputElement>('case-search');if(search)search.oninput=()=>{const q=search.value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const sel=optional<HTMLSelectElement>('case-select')!;for(const opt of Array.from(sel.options))opt.hidden=opt.value!==String(idx)&&!(opt.textContent!+' '+(opt.parentElement?.getAttribute('label')??'')).toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q);for(const g of Array.from(sel.querySelectorAll('optgroup')))g.hidden=Array.from(g.querySelectorAll('option')).every(o=>o.hidden);};
        const edit=optional<HTMLButtonElement>('edit-case');if(edit){edit.disabled=!copyBasicScenario(scenario);edit.onclick=()=>window.dispatchEvent(new CustomEvent('qpp-edit-case',{detail:clone(scenario)}));}
        $('hint').hidden=mode==='challenge';$('reveal').hidden=mode==='challenge';challengeTrack(); if (optional<HTMLButtonElement>('prev'))
        optional<HTMLButtonElement>('prev')!.onclick = () => { idx--; load(E.classics[idx]); }; if (optional<HTMLButtonElement>('next'))
        optional<HTMLButtonElement>('next')!.onclick = () => { idx++; load(E.classics[idx]); }; if (optional<HTMLSelectElement>('case-select'))
        optional<HTMLSelectElement>('case-select')!.onchange = e => { idx = Number((e.currentTarget as HTMLInputElement | HTMLSelectElement).value); load(E.classics[idx]); }; if (optional<HTMLButtonElement>('new'))
        optional<HTMLButtonElement>('new')!.onclick = newRandom; if (optional<HTMLSelectElement>('level'))
        optional<HTMLSelectElement>('level')!.onchange = e => { level = (e.currentTarget as HTMLInputElement | HTMLSelectElement).value; newRandom(); }; const sizeSelect=optional<HTMLSelectElement>('random-size');if(sizeSelect)sizeSelect.onchange=()=>{size=sizeSelect.value as SizeFilter;newRandom();}; if (optional<HTMLButtonElement>('next-challenge'))
        optional<HTMLButtonElement>('next-challenge')!.onclick = () => { if (challenge.done)
            return setMode('challenge',true); if (challenge.n < 5) {
            challenge.n++;
            load(E.random(['basic', 'signs', 'lights', 'users', 'mixed'][challenge.n - 1]));
        } }; $('challenge-status').textContent = mode === 'challenge' ? `${challenge.correct} aciertos` : ''; $('advance-phase').hidden = !(scenario.phasePlan || E.nextPhase(scenario)) || mode === 'challenge'; $('advance-phase').textContent = scenario.extension?.type === 'arrival' ? 'Continuar cuando A despeje el cruce' : 'Siguiente fase (tras despejar el cruce)'; $('advance-phase').disabled = true; draw(); renderAnswer(); renderNetwork(); if (mode === 'editor')
        renderEditor(err); }
    function renderNetwork() {
        const target = optional<HTMLElement>('network-info')!;
        const converted=copyBasicScenario(scenario);
        const model = converted?buildExercise(converted):null;
        if (!model) { target.textContent = 'Este escenario no se puede proyectar al modelo de carriles.'; return; }
        const {network, participants} = model;
        target.innerHTML = `<p>${network.lanes.length} carriles dirigidos · ${network.movements.length} conexiones permitidas · ${network.nodes.length} nodos.</p><p class="muted small">Los carriles de entrada y salida se modelan por separado. Las conexiones describen movimientos posibles, no autorización de paso.</p><ul>${participants.map(p => {const m=network.movements.find(m=>m.id===p.movementId)!;const a=network.lanes.find(l=>l.id===m.fromLane)!;const b=network.lanes.find(l=>l.id===m.toLane)!;const label=(l:typeof a)=>l.road.startsWith('road-')&&l.id.split('-').length===3?`${converted?.layout==='round'?'Acceso '+(Number(l.road.split('-')[1])+1):E.DIRNAME[Number(l.road.split('-')[1])]}, carril ${Number(l.id.split('-')[2])+1}`:l.road==='ring'?`${l.id.startsWith('inner')?'Interior':'Exterior'}, sector ${Number(l.id.split('-')[1])+1}`:l.id;return `<li>${esc(p.id)}: ${label(a)} → ${label(b)} (${E.TURNS[m.turn]}). ${E.SIGNS[a.control.sign]}; ${E.LIGHTS[a.control.light]}.</li>`;}).join('')}</ul><p class="muted small">Modelo de geometría simplificada, sin distancias reales. La resolución utiliza el motor de carriles.</p>`;
    }
    function draw() { const s = scenario; const svg = sceneMarkup(s, mode); $('scene').innerHTML = svg; $('scene').querySelectorAll<SVGGElement>('[data-car]').forEach(el => { el.onclick = () => selectCar(el.dataset.car); el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectCar(el.dataset.car);
    } }; if (mode === 'editor' && !s.extension && !E.isRound(s) && !E.twoLanes(s) && !s.phasePlan && !s.skew && s.cars.some(c => c.id === el.dataset.car && !E.crossing(c))) {
        el.style.touchAction = 'none';
        let start: [number, number] | null = null;
        el.onpointerdown = e => { start = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); };
        el.onpointerup = e => { if (!start)
            return; const dist = Math.hypot(e.clientX - start[0], e.clientY - start[1]); start = null; if (dist < 12)
            return; const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<SVGElement>('[data-road-drop]'); if (!target)
            return; const c = custom.cars.find(c => c.id === el.dataset.car), d = Number(target.dataset.roadDrop); if (!c || custom.cars.some(x => !E.crossing(x) && x.dir === d))
            return; c.dir = d; if (E.destination(d, c.turn) === custom.missing)
            c.turn = turns.find(t => E.destination(d, t) !== custom.missing)!; syncCustom(); };
        el.onpointercancel = () => { start = null; };
    } }); }
    function selectCar(id: string | undefined) { if (!id || answered || choice || E.validate(scenario) || !copyBasicScenario(scenario))
        return; if (order.includes(id))
        order = order.filter(x => x !== id);
    else
        order.push(id); renderAnswer(); }
    function renderAnswer() { const err = E.validate(scenario) ?? (copyBasicScenario(scenario) ? null : "Configuración no representable en el motor de carriles."); $('cars').innerHTML = scenario.cars.map(c => { const desc = description(c, scenario); return `<button class="carbtn ${order.includes(c.id) ? 'selected' : ''}" data-pick="${c.id}" ${answered || choice || err ? 'disabled' : ''} aria-pressed="${order.includes(c.id)}"><span class="car-letter" style="background:${E.COLORS[c.id.charCodeAt(0) - 65]};color:${c.id === 'C' ? '#272f2e' : 'white'}">${c.id}</span><span class="car-info">${esc(participant(c))} ${c.id}<small>${esc(desc)}</small></span><span class="car-position">${order.includes(c.id) ? (order.indexOf(c.id) + 1) + 'º · ×' : '+'}</span></button>`; }).join(''); $('cars').querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => selectCar(b.dataset.pick)); $('order').innerHTML = choice ? '<span class="placeholder">Sin orden completo</span>' : order.length ? order.map(c => answered?`<span class="token">${c}</span>`:`<button type="button" class="token" data-remove-pick="${c}" aria-label="Retirar ${c}">${c}</button>`).join('<span aria-hidden="true">→</span>') : `<span class="placeholder">${revealedEmpty?'Ningún participante puede pasar':'Ningún participante seleccionado'}</span>`; (ui('undo-pick') as HTMLButtonElement).disabled=answered||choice||!order.length; $('uncertain').disabled = answered || !!err; $('check').disabled = answered || !!err; $('reveal').disabled = !!err; $('hint').disabled = answered || !!err; $('reset').disabled = mode === 'challenge' && answered; $('order').querySelectorAll<HTMLButtonElement>('[data-remove-pick]').forEach(b=>b.onclick=()=>selectCar(b.dataset.removePick)); $('scene').querySelectorAll<SVGGElement>('[data-car]').forEach(g => g.classList.toggle('selected-car', order.includes(g.dataset.car ?? ""))); }
    function submit(showOnly = false) { if (showOnly && mode==='challenge')return; if (answered && !showOnly)
        return; const r = solveForPlay(scenario); if (r.error !== undefined) {
        $('feedback').innerHTML = `<div class="feedback"><p class="bad">${esc(r.error)}</p></div>`;
        return;
    } if (showOnly && !answered) { animation++; draw(); choice = r.status !== 'solved'; order = choice ? [] : [...(r.orders[0] ?? [])]; revealedEmpty = !choice && !order.length; $('uncertain').checked = choice; } const good = E.check(r, order, choice ? 'uncertain' : 'order'); answered = true; if (!showOnly && mode !== 'editor') {
        stats.total++;
        if (good)
            stats.correct++;
        counts('modes',mode,good);counts('topics',caseGroup(scenario),good);if(mode==='classic')counts('cases',String(idx),good);
        if(mode==='challenge')challengeResults.push({title:scenario.title,good,scenario:clone(scenario),order:[...order],choice});
        save();
        if(mode==='classic'){const sel=optional<HTMLSelectElement>('case-select');const opt=sel?.querySelector(`option[value="${idx}"]`);if(opt)opt.textContent=`${idx+1}. ${caseTitle(E.classics[idx],idx)}${stats.cases?.[idx]?.correct?' ✓':' ·'}`;}
        if (mode === 'challenge' && good)
            challenge.correct++;
    } if (mode === 'challenge' && challenge.n === 5) challenge.done = true; let html = `<div class="feedback"><h4 class="${showOnly ? '' : good ? 'good' : 'bad'}">${showOnly ? 'Solución del cruce' : good ? '✓ Respuesta correcta' : '✕ Revisa tu respuesta'}</h4>${explain(r)}`; if (mode === 'challenge' && challenge.done)
        html += `<p><b>Desafío terminado: ${challenge.correct} / 5 aciertos.</b></p><ol class="challenge-review">${challengeResults.map((a,i)=>`<li><details><summary>${a.good?'✓':'×'} ${esc(a.title)}</summary><p>Tu respuesta: ${a.choice?'Sin orden completo':esc(a.order.join(' → ')||'Nadie')}</p>${explain(solveForPlay(a.scenario))}</details></li>`).join('')}</ol>`; html += '</div>'; $('feedback').innerHTML = html; challengeTrack(); $('replay').disabled = r.status !== 'solved' || !r.allowed.length || scenario.extension?.type==='narrow'&&scenario.extension.variant==='truck'; $('advance-phase').disabled = mode === 'challenge' || !E.nextPhase(scenario); renderAnswer(); $('challenge-status').textContent = mode === 'challenge' ? `${challenge.correct} aciertos` : ''; if (optional<HTMLButtonElement>('next-challenge')) {
        optional<HTMLButtonElement>('next-challenge')!.disabled = false;
        if (challenge.done)
            optional<HTMLButtonElement>('next-challenge')!.textContent = 'Otro desafío';
    } }
    async function play() { if(scenario.extension?.type==='narrow'&&scenario.extension.variant==='truck')return; const r = solveForPlay(scenario); if (r.error !== undefined || r.status !== 'solved' || !r.allowed.length)
        return; draw(); renderAnswer(); let token = ++animation; $('replay').disabled = true; const seq = E.check(r, order, 'order') ? order : r.orders[0]; const groups = animationGroups(scenario, r, seq); const stops = r.stops; async function move(id: string) { if (token !== animation)
        return; const p = optional<SVGPathElement>('route-' + id), g = optional<SVGGElement>('svg-' + id), body = optional<SVGGElement>('body-' + id); if (!p || !g || !body)
        return; const len = p.getTotalLength(), stop = stops.includes(id), stopDist = Math.min(len, p.hasAttribute('data-stop-distance') ? Number(p.getAttribute('data-stop-distance')) : E.isRound(scenario) ? 35 : 50); if (stop)
        await new Promise<void>(resolve => { let start: number | undefined; function approach(now: number) { if (token !== animation)
            return resolve(); start ??= now; let f = Math.min(1, (now - start) / 460), q = p!.getPointAtLength(f * stopDist); g!.setAttribute('transform', `translate(${q.x} ${q.y})`); if (f < 1)
            requestAnimationFrame(approach);
        else
            resolve(); } requestAnimationFrame(approach); }); if (stop)
        await new Promise<void>(resolve => setTimeout(resolve, 350)); await new Promise<void>(resolve => { let start: number | undefined; function step(now: number) { if (token !== animation)
        return resolve(); start ??= now; let f = Math.min(1, (now - start) / 850), d = (stop ? stopDist : 0) + f * (len - (stop ? stopDist : 0)), q = p!.getPointAtLength(d), q2 = p!.getPointAtLength(Math.min(len, d + 1)), q0 = p!.getPointAtLength(Math.max(0, d - 1)), angle = Math.atan2(q2.y - q0.y, q2.x - q0.x) * 180 / Math.PI - 90; g!.setAttribute('transform', `translate(${q.x} ${q.y})`); body!.setAttribute('transform', `rotate(${angle})`); if (f < 1)
        requestAnimationFrame(step);
    else {
        g!.style.opacity = '0';
        resolve();
    } } requestAnimationFrame(step); }); } for (const group of groups) {
        if (token !== animation)
            return;
        await Promise.all(group.map(move));
    } if (token === animation)
        $('replay').disabled = false; }
    function syncCustom() { if (custom.extension) {
        load(custom);
        return;
    } custom.title = 'Cruce personalizado'; custom.description = custom.phasePlan ? 'Fases por ejes. Cambia de fase una vez despejado el cruce.' : custom.blockedExits?.length ? 'Las salidas marcadas están ocupadas; entrar hacia ellas obstruiría el cruce.' : E.twoLanes(custom) ? 'Dos carriles por sentido: solo movimientos de frente, sin cambiar de carril.' : E.isRound(custom) ? custom.roundMode === 'multi' ? 'Dos entradas opuestas y un coche que circula por el exterior y pasa por ambas.' : custom.roundMode === 'change' ? 'A quiere cambiar del carril interior al exterior; B circula por el exterior.' : 'El primer vehículo entra; el segundo ya circula por el carril exterior.' : 'Configura los accesos y comprueba la solución.'; load(custom); }
    function renderEditor(err: string | null) { const ext = scenario.extension; $('extension-config').hidden = !ext; if (ext) {
        $('shape').value = 'ext:' + ext.type;
        $('extension-variant').innerHTML = options(E.EXTENSIONS[ext.type].variants, ext.variant);
        $('extension-dir').value = String(ext.d);
        $('extension-seconds-label').hidden = ext.type !== 'timed';
        $('extension-seconds').value = String(ext.seconds);
        for (const id of ['round-config', 'standard-config', 'extra-config', 'approaches', 'lane-config', 'jam-config'])
            $(id as 'round-config' | 'standard-config' | 'extra-config' | 'approaches' | 'lane-config' | 'jam-config').hidden = true;
        $('editor-error').textContent = err || '';
        for (const id of ['solve-editor', 'share', 'export'])
            $(id as 'solve-editor' | 'share' | 'export').disabled = !!err;
        return;
    } const round = E.isRound(scenario), lanes = E.twoLanes(scenario); $('lane-config').hidden = !lanes; $('jam-config').hidden = round || lanes || !!scenario.phasePlan; $('jam-exits').innerHTML = E.DIRNAME.map((name, d) => d === scenario.missing ? '' : `<label class="checkrow"><input type="checkbox" data-jam="${d}" ${(scenario.blockedExits || []).includes(d) ? 'checked' : ''}> ${name}</label>`).join(''); $('jam-exits').querySelectorAll<HTMLInputElement>('[data-jam]').forEach(el => el.onchange = () => { const d = Number(el.dataset.jam); custom.blockedExits = (custom.blockedExits || []).filter(x => x !== d); if (el.checked)
        custom.blockedExits.push(d); syncCustom(); }); $('lane-cars').innerHTML = lanes ? E.DIRNAME.map((name, d) => `<div><b>${name}</b>${[0, 1].map(l => `<label class="checkrow"><input type="checkbox" data-lane-dir="${d}" data-lane="${l}" ${scenario.cars.some(c => c.dir === d && E.lane(c) === l) ? 'checked' : ''}> ${l ? 'Derecho' : 'Izquierdo'}</label>`).join('')}</div>`).join('') : ''; $('lane-cars').querySelectorAll<HTMLInputElement>('[data-lane]').forEach(el => el.onchange = () => { const d = Number(el.dataset.laneDir), l = Number(el.dataset.lane); if (el.checked) {
        const id = ['A', 'B', 'C', 'D', 'E'].find(x => !custom.cars.some(c => c.id === x));
        if (!id) {
            el.checked = false;
            $('editor-error').textContent = 'Máximo cinco coches.';
            return;
        }
        custom.cars.push({ id, dir: d, turn: 'straight', kind: 'car', lane: l });
    }
    else
        custom.cars = custom.cars.filter(c => c.dir !== d || E.lane(c) !== l); syncCustom(); }); $('shape').value = round ? 'round' + scenario.round : lanes ? 'lanes' : scenario.skew ? 'skew' : scenario.missing === null ? 'cross' : String(scenario.missing); $('round-config').hidden = !round; $('standard-config').hidden = round; $('extra-config').hidden = round || lanes || !!scenario.phasePlan; $('approaches').hidden = round; $('round-dir').value = String(scenario.cars[0]?.dir || 0); $('round-maneuver').value = scenario.roundMode || 'entry'; $('round-maneuver').disabled = false; $('round-maneuver').querySelector<HTMLOptionElement>('[value=change]')!.disabled = scenario.round !== 2; $('round-sign').title = scenario.roundMode === 'multi' ? 'Aplica la misma señal a ambas entradas' : 'Señal de entrada'; $('round-sign').disabled = scenario.roundMode === 'change'; $('round-sign').value = scenario.controls[scenario.cars[0]?.dir || 0].sign; $('agent').value = scenario.agent || 'none'; const walker = scenario.cars.find(E.crossing); $('crossing-kind').value = walker ? E.kind(walker) : 'none'; $('crossing-dir').innerHTML = options(Object.fromEntries(E.DIRNAME.map((n, d) => [d, n]).filter(([d]) => d !== scenario.missing)), walker?.dir ?? [0, 1, 2, 3].find(d => d !== scenario.missing)); $('crossing-dir').disabled = !walker; $('approaches').innerHTML = E.DIRNAME.map((name, d) => { if (d === scenario.missing)
        return ''; const c = scenario.cars.find(c => c.dir === d && !E.crossing(c)), ctrl = scenario.controls[d]; const validTurns = Object.fromEntries(Object.entries(E.TURNS).filter(([t]) => E.destination(d, t as Turn) !== scenario.missing)); return `<div class="approach" data-drop="${d}"><h4>${name}</h4><label class="checkrow"><input type="checkbox" data-dir="${d}" data-field="present" ${c ? 'checked' : ''}> Vehículo ${c ? '(' + c.id + ')' : ''}</label>${c ? `<button type="button" class="drag-car secondary" draggable="true" data-drag="${d}" title="Arrastra a un acceso vacío">↔ Mover ${c.id}</button>` : ''}<label>Tipo<select data-dir="${d}" data-field="kind" ${c ? '' : 'disabled'}>${options(Object.fromEntries(Object.entries(E.KINDS).filter(([k]) => !['ped', 'cycle', 'pedTurn', 'truck'].includes(k))), c ? E.kind(c) : 'car')}</select></label><label>Trayectoria<select data-dir="${d}" data-field="turn" ${c ? '' : 'disabled'}>${options(validTurns, c?.turn || Object.keys(validTurns)[0])}</select></label><label>Superficie<select data-dir="${d}" data-field="unpaved">${options({ false: 'Pavimentada', true: 'Sin pavimentar' }, !!ctrl.unpaved)}</select></label><label>Señal vertical<select data-dir="${d}" data-field="sign">${options(E.SIGNS, ctrl.sign)}</select></label><label>Semáforo<select data-dir="${d}" data-field="light">${options(E.LIGHTS, ctrl.light)}</select></label></div>`; }).join(''); $('approaches').querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-field]').forEach(el => el.onchange = () => { const d = Number(el.dataset.dir), field = el.dataset.field; if (field === 'present') {
        if (el instanceof HTMLInputElement && el.checked) {
            const turn = turns.find(t => E.destination(d, t) !== custom.missing)!;
            const id = ['A', 'B', 'C', 'D', 'E'].find(id => !custom.cars.some(c => c.id === id));
            if (!id) { (el as HTMLInputElement).checked = false; return; }
            custom.cars.push({ id, dir: d, turn, kind: 'car' });
        }
        else
            custom.cars = custom.cars.filter(c => c.dir !== d || E.crossing(c));
        custom.cars.sort((a, b) => a.id.localeCompare(b.id));
    }
    else if (field === 'turn' || field === 'kind') {
        const car = custom.cars.find(c => c.dir === d && !E.crossing(c));
        if (!car) return;
        if (field === 'turn') car.turn = el.value as Turn;
        else car.kind = el.value as Kind;
    }
    else {
        if (field === 'unpaved') custom.controls[d].unpaved = el.value === 'true';
        else if (field === 'sign') custom.controls[d].sign = el.value as Sign;
        else if (field === 'light') custom.controls[d].light = el.value as Light;
        else return;
        if (field === 'unpaved')
            custom.controls[(d + 2) % 4].unpaved = el.value === 'true';
        if (field === 'light')
            $('phase').value = 'custom';
    } syncCustom(); }); $('approaches').querySelectorAll<HTMLButtonElement>('[data-drag]').forEach(el => el.ondragstart = e => e.dataTransfer?.setData('text/plain', el.dataset.drag ?? '')); $('approaches').querySelectorAll<HTMLElement>('[data-drop]').forEach(el => { el.ondragover = e => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; }; el.ondrop = e => { e.preventDefault(); const data = e.dataTransfer?.getData('text/plain'); if (!data || !/^[0-3]$/.test(data))
        return; const from = Number(data), to = Number(el.dataset.drop), c = custom.cars.find(c => c.dir === from && !E.crossing(c)); if (!c || custom.cars.some(c => c.dir === to && !E.crossing(c)))
        return; c.dir = to; if (E.destination(to, c.turn) === custom.missing)
        c.turn = turns.find(t => E.destination(to, t) !== custom.missing)!; syncCustom(); }; }); if (lanes) {
        $('approaches').querySelectorAll<HTMLElement>('[data-field=present],[data-field=kind],[data-field=turn],[data-field=unpaved],[data-drag]').forEach(el => el.closest('label') ? el.closest('label')!.hidden = true : el.hidden = true);
    } $('editor-error').textContent = err || ''; $('solve-editor').disabled = !!err; $('share').disabled = !!err; $('export').disabled = !!err; }
    $('shape').onchange = e => { const v = (e.currentTarget as HTMLInputElement | HTMLSelectElement).value; if (v.startsWith('ext:')) {
        const type = v.slice(4);
        custom = E.extensionCase(type, Object.keys(E.EXTENSIONS[type].variants)[0]);
        syncCustom();
        return;
    } if (custom.extension)
        custom = E.make({ cars: [[0], [3]] }); if (v === 'lanes') {
        custom = E.laneCase();
        syncCustom();
        return;
    } if (v.startsWith('round')) {
        custom = E.roundCase(Number(v.slice(-1)));
        $('phase').value = 'none';
        syncCustom();
        return;
    } if (E.isRound(custom) || E.twoLanes(custom) || custom.phasePlan)
        custom = E.make({ cars: [[0], [3]] }); custom.round = 0; custom.skew = v === 'skew'; custom.missing = ['cross', 'skew'].includes(v) ? null : Number(v); custom.blockedExits = (custom.blockedExits || []).filter(d => d !== custom.missing); custom.cars = custom.cars.filter(c => c.dir !== custom.missing); for (const c of custom.cars)
        if (!E.crossing(c) && E.destination(c.dir, c.turn) === custom.missing)
            c.turn = turns.find(t => E.destination(c.dir, t) !== custom.missing)!; syncCustom(); };
    for (const id of ['extension-variant', 'extension-dir', 'extension-seconds'])
        $(id as 'extension-variant' | 'extension-dir' | 'extension-seconds').onchange = () => { custom = E.extensionCase(custom.extension!.type, $('extension-variant').value, Number($('extension-dir').value), Math.max(5, Math.min(120, Math.round(Number($('extension-seconds').value) || 20)))); syncCustom(); };
    $('round-dir').onchange = e => { const sign = $('round-sign').value as Sign; custom = custom.roundMode === 'multi' ? E.multiRound(custom.round, Number((e.currentTarget as HTMLInputElement | HTMLSelectElement).value)) : E.roundCase(custom.round, Number((e.currentTarget as HTMLInputElement | HTMLSelectElement).value), custom.roundMode); if (custom.roundMode !== 'change') {
        custom.controls[custom.cars[0].dir].sign = sign;
        if (custom.roundMode === 'multi')
            custom.controls[custom.cars[2].dir].sign = sign;
    } syncCustom(); };
    $('round-maneuver').onchange = e => { custom = (e.currentTarget as HTMLInputElement | HTMLSelectElement).value === 'multi' ? E.multiRound(custom.round, custom.cars[0].dir) : E.roundCase(custom.round, custom.cars[0].dir, (e.currentTarget as HTMLSelectElement).value as Scenario['roundMode']); syncCustom(); };
    $('round-sign').onchange = e => { custom.controls[custom.cars[0].dir].sign = (e.currentTarget as HTMLSelectElement).value as Sign; if (custom.roundMode === 'multi')
        custom.controls[custom.cars[2].dir].sign = (e.currentTarget as HTMLSelectElement).value as Sign; syncCustom(); };
    $('agent').onchange = e => { custom.agent = (e.currentTarget as HTMLSelectElement).value as Agent; syncCustom(); };
    $('crossing-kind').onchange = e => { const d = Number($('crossing-dir').value); custom.cars = custom.cars.filter(c => !E.crossing(c)); if ((e.currentTarget as HTMLInputElement | HTMLSelectElement).value !== 'none') {
        const id = ['A', 'B', 'C', 'D', 'E'].find(id => !custom.cars.some(c => c.id === id));
        if (!id) return; custom.cars.push({ id, dir: d, turn: 'straight', kind: (e.currentTarget as HTMLSelectElement).value as Kind });
    } syncCustom(); };
    $('crossing-dir').onchange = e => { const c = custom.cars.find(E.crossing); if (c)
        c.dir = Number((e.currentTarget as HTMLInputElement | HTMLSelectElement).value); syncCustom(); };
    $('phase').onchange = e => { const p = (e.currentTarget as HTMLInputElement | HTMLSelectElement).value; if (p === 'custom')
        return; for (let i = 0; i < 4; i++) {
        custom.controls[i].light = p === 'none' ? 'none' : p === 'off' ? 'off' : p === 'allred' ? 'red' : p === 'ns' ? (i % 2 === 0 ? 'green' : 'red') : p === 'ew' ? (i % 2 === 1 ? 'green' : 'red') : p === 'flashNS' ? (i % 2 === 0 ? 'flash' : 'green') : (i % 2 === 1 ? 'flash' : 'green');
    } syncCustom(); };
    $('clock-toggle').onclick = () => { if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
        $('clock-toggle').textContent = 'Continuar cuenta';
        return;
    } if (!timerRemaining)
        return; $('clock-toggle').textContent = 'Pausar'; timerId = setInterval(() => { timerRemaining = Math.max(0, timerRemaining - 1); $('clock-value').textContent = timerRemaining + ' s'; if (!timerRemaining) {
        if (timerId !== null) clearInterval(timerId);
        timerId = null;
        $('clock-value').textContent = '0 s · espera a que el cruce quede libre';
        $('clock-toggle').disabled = true;
        $('clock-toggle').textContent = 'Cuenta terminada';
    } }, 1000); };
    $('clock-reset').onclick = resetTimer;
    $('share').onclick = async () => { const link = location.href.split('#')[0] + '#cruce=' + encodeURIComponent(JSON.stringify(custom)); try {
        await navigator.clipboard.writeText(link);
        $('editor-error').textContent = 'Enlace copiado. Funcionará para quienes tengan acceso a la misma aplicación.';
    }
    catch {
        window.prompt('Copia este enlace:', link);
    } };
    $('export').onclick = () => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(custom, null, 2)], { type: 'application/json' })); a.href = url; a.download = 'cruce.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); };
    function importScenario(s: Scenario) { const error = E.validate(s); if (error !== null)
        throw new Error(error); if (s.extension) {
        custom = E.extensionCase(s.extension.type, s.extension.variant, s.extension.d, s.extension.seconds, s.extension.stage);
        setMode('editor');
        return;
    } custom = { title: 'Cruce personalizado', description: 'Configura los accesos y comprueba la solución.', missing: s.missing, round: s.round || 0, roundMode: s.roundMode || 'entry', lanes: s.lanes || 1, phasePlan: !!s.phasePlan, blockedExits: [...(s.blockedExits || [])], skew: !!s.skew, agent: s.agent || 'none', cars: s.cars.map(({ id, dir, turn, kind, lane }) => ({ id, dir, turn, kind: kind || 'car', lane: lane || 0 })), controls: s.controls.map(({ sign, light, unpaved }) => ({ sign, light, unpaved: !!unpaved })) }; $('phase').value = 'custom'; setMode('editor'); }
    $('preset').onchange = e => { const v = (e.currentTarget as HTMLInputElement | HTMLSelectElement).value; if (v === 'none')
        return; custom = clone(E.classics[Number(v)]); $('phase').value = 'custom'; syncCustom(); (e.currentTarget as HTMLInputElement | HTMLSelectElement).value = 'none'; };
    $('preset').innerHTML = '<option value="none">Cargar un ejemplo editable…</option>' + E.classics.map((s, i) => `<option value="${i}">${esc(s.title)}</option>`).join('');
    $('advance-phase').onclick = () => { const next = E.nextPhase(scenario); if (!next)
        return; if (mode === 'challenge')
        return; if (mode === 'editor')
        custom = clone(next); load(next); };
    $('solve-editor').onclick = () => submit(true);
    $('uncertain').onchange = e => { choice = (e.currentTarget as HTMLInputElement).checked; if (choice)
        order = []; renderAnswer(); };
    $('check').onclick = () => submit();
    $('reveal').onclick = () => submit(true);
    $('reset').onclick = () => { clearAnswer(); draw(); renderAnswer(); };
    $('replay').onclick = play;
    $('hint').onclick = () => { const r = solveForPlay(scenario); if (r.error !== undefined)
        return; const hint = r.blocked.length ? `Fíjate en la señalización que afecta a ${r.blocked[0].id}.` : r.edges.length ? `Compara los participantes ${r.edges[0].from} y ${r.edges[0].to}: ¿qué norma regula su conflicto?` : r.unknown.length ? 'Comprueba si la señalización identifica una vía preferente.' : 'Observa si las trayectorias llegan a interferirse.'; $('feedback').innerHTML = `<div class="feedback"><h4>Pista</h4><p>${esc(hint)}</p></div>`; };
    $('clear-score').onclick = () => { if (confirm('¿Borrar todos los aciertos e intentos guardados en este navegador?')) {
        stats = { correct: 0, total: 0 };
        save();
    } };
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b => b.onclick = () => { if(b.dataset.mode!=='editor')setMode(b.dataset.mode as Mode); });
    save();
    setMode('classic');
    function suspend() { animation++; if (timerId !== null) { clearInterval(timerId); timerId = null; } }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && document.querySelector('link[rel=manifest]')) {
        // A registration failure must be observable, not silently swallowed.
        navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
            console.error('Service worker registration failed:', error);
        });
    }
    return { openBasic: () => setMode('editor'), importScenario, getDraft: () => clone(custom), suspend, leavePractice:()=>{if(mode==='challenge')challengeDraft={scenario:clone(scenario),order:[...order],answered,choice,feedback:$('feedback').innerHTML,replayDisabled:$('replay').disabled};if(mode==='random')randomDraft=clone(scenario);mode='editor';suspend();} };
}
