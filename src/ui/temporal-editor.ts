import { fromStatic, withInfrastructure, staticSnapshot } from './temporal-draft';
import { corridorLabel, allCorridorConditions } from '../network/corridor';
import { createExercise, entryCount, type NetworkExercise } from '../network/configurable';
import { defaultSignalPhases, temporalCustomDefault, temporalDefault, temporalDownstreamDefault, temporalCongestionDefault, temporalFollowingDefault, temporalMergeDefault, reactiveFollowing, temporalLaneDeadlockDefault, temporalKinematicsDefault, temporalUsersDefault, temporalWalkDefault, temporalGroupDefault, hasWalkProgram, crossingOnArm, walkGreen, temporalRoundDefault, temporalRoundSectorDefault, temporalAdaptiveRoundDefault, temporalRoundDetourDefault, localRound, temporalInitialCrossDefault, temporalInitialRoundDefault, temporalIntegratedCrossDefault, temporalIntegratedRoundDefault, temporalReverseDefault, temporalQueuedEncounterDefault, temporalQueuedSlopeDefault, temporalRailReleaseDefault, canQueueNarrow, queuedNarrow, temporalCorridorDefault, initialTemporal, stepTemporal, temporalScene, temporalFinished, validateTemporal, exportTemporal, importTemporal, arrivalLane, currentLaneShift, canUseInner, temporalQueueCount, temporalQueueIndex, temporalKinds, temporalCrossing, arrivalTurns, arrivalMovement, temporalInfrastructure, temporalNetwork, initialPositions, initialTemporalPath, narrowEncounter, temporalHeadDistance, passageProgress, passageSpeedAt, approachPosition, type Arrival, type TemporalConfig, type TemporalState } from '../network/temporal';
import { analyzeTraffic, queueDisplay } from '../network/traffic';
import { drawing, poseAt } from './network-scene';
import { pathLength } from './route-graphics';
import { DIRNAME, TURNS, KINDS, kind } from '../domain/constants';
import { specialVehicleSymbol, pedestrianSymbol } from './vehicle-symbols';
import type { Kind, Turn } from '../domain/types';
const colors=['#246bd7','#dc524b','#e6a51a','#8957c6','#087f79','#b45586'];
const el=(id:string)=>document.getElementById(id)!;
const input=(id:string)=>el(id) as HTMLInputElement;
const select=(id:string)=>el(id) as HTMLSelectElement;
export function startTemporalEditor(importStatic:(raw:string)=>void, onOpen:()=>void){
    const panel=el('temporal-dialog');
    let c=temporalDefault(), state:TemporalState|null=null, timer:number|undefined;
    function pause(){if(timer!==undefined)window.clearInterval(timer);timer=undefined;el('temporal-play').textContent='Reproducir';}
    function reset(){pause();state=null;if(c.legacyInitialReservation){delete c.legacyInitialReservation;el('temporal-source').textContent='Simulación reiniciada con la reserva inicial actualizada.';}el('temporal-file-status').textContent='';render();}
    function settings(){const corridor=c.scene.layout==='corridor',works=corridor&&c.scene.corridor!.condition.startsWith('work'); el('temporal-mode-label').textContent=corridor?'Regulación':'Semáforos';el('temporal-green-label').textContent=works?'Duración del paso autorizado (s simulados)':'Verde (s simulados)';const mode=select('temporal-mode');mode.value=c.signalMode;mode.disabled=c.scene.layout==='round'||corridor&&!works;for(const opt of Array.from(mode.options)){opt.disabled=c.scene.layout!=='cross'&&['sequential','custom'].includes(opt.value);if(opt.value==='alternating')opt.textContent=works?'Sentidos alternos (obras)':'Dos fases alternas';}input('temporal-corridor-open').value=c.corridorOpenAt===undefined?'':String(c.corridorOpenAt);input('temporal-green').value=String(c.greenSeconds);input('temporal-speed').value=String(c.speed);select('temporal-round-mode').value=c.roundMode??'route';select('temporal-narrow-mode').value=c.corridorMode??'legacy';if(localRound(c)||narrowEncounter(c)||queuedNarrow(c))(el('temporal-waiting-panel') as HTMLDetailsElement).open=true;select('temporal-motion').value=reactiveFollowing(c)?'reactive':c.kinematics?'progressive':'constant';input('temporal-acceleration').value=String(c.kinematics?.acceleration??20);input('temporal-braking').value=String(c.kinematics?.braking??30);input('temporal-downstream-enabled').checked=!!c.downstream;input('temporal-downstream-hold').value=String(c.downstream?.holdSeconds??8);input('temporal-downstream-capacity').value=String(c.downstream?.capacity??1);(el('temporal-downstream-panel') as HTMLDetailsElement).open=!!c.downstream;renderDownstreamRows();renderCustomRows();if(c.arrivals.some(a=>a.initial!==undefined))(el('temporal-initial-panel') as HTMLDetailsElement).open=true;}
    const armLabel=(dir:number)=>c.scene.layout==='corridor'?corridorLabel(c.scene,dir/2):c.scene.layout==='round'?`Acceso ${dir+1}`:DIRNAME[dir];
    const laneLabel=(dir:number,lane:number)=>entryCount(c.scene,dir)===1?'Único':lane===0?'Derecho':'Izquierdo';
    const entryFor=(a:Arrival)=>c.scene.entries.find(e=>e.dir===a.dir&&e.lane===arrivalLane(a))!;
    function normalizeArrival(a:Arrival){
        if(c.scene.layout==='corridor'||temporalCrossing(a)){a.turn='straight';a.lane=0;delete a.changeTo;return;}
        if(arrivalLane(a)>=entryCount(c.scene,a.dir))a.lane=0;
        if(entryCount(c.scene,a.dir)!==2||a.changeTo===arrivalLane(a)||!['car','moto','truck'].includes(kind(a)))delete a.changeTo;
        if(['tram','group'].includes(kind(a))&&!arrivalTurns(c.scene,a).length){const e=c.scene.entries.find(e=>e.turns.includes('straight'));if(e){a.dir=e.dir;a.lane=e.lane;}}
        if(kind(a)==='group'){a.initial=0;a.at=0;a.lane=0;c.kinematics??={acceleration:20,braking:30};}
        const turns=arrivalTurns(c.scene,a);if(!turns.includes(a.turn)&&turns.length)a.turn=turns[0];
        if(a.ringLane&&!canUseInner(c.scene,a))delete a.ringLane;
    }
    function renderCustomRows(){
        const showWalk=c.arrivals.some(temporalCrossing)||hasWalkProgram(c);
        el('temporal-custom-rows').innerHTML=(c.phases??[]).map((p,i)=>{
            const walk=p.walk!==undefined;
            const selector=showWalk?`<label>Tipo de fase<select data-phase="${i}" data-phase-type aria-label="Tipo de fase ${i+1}"><option value="road" ${walk?'':'selected'}>Carriles de vehículos</option><option value="walk" ${walk?'selected':''}>Pasos transversales</option></select></label>`:'';
            const checks=walk?c.scene.arms.map(d=>`<label><input type="checkbox" data-phase="${i}" data-walk-dir="${d}" ${p.walk!.includes(d)?'checked':''}> Paso ${armLabel(d)}</label>`).join(''):c.scene.entries.map(e=>`<label><input type="checkbox" data-phase="${i}" data-dir="${e.dir}" data-lane="${e.lane}" ${p.green.some(g=>g.dir===e.dir&&g.lane===e.lane)?'checked':''}> ${armLabel(e.dir)} · ${laneLabel(e.dir,e.lane)}</label>`).join('');
            return `<fieldset class="temporal-custom-phase"><legend>Fase ${i+1}</legend>${selector}<div class="temporal-buttons">${checks}</div><div class="editor-top"><label>Verde (s)<input type="number" min="3" max="60" step="1" data-phase="${i}" data-duration="greenSeconds" value="${p.greenSeconds}" aria-label="Verde fase ${i+1}"></label><label>Despeje (s)<input type="number" min="1" max="30" step="1" data-phase="${i}" data-duration="clearanceSeconds" value="${p.clearanceSeconds}" aria-label="Despeje fase ${i+1}"></label></div><div class="temporal-buttons"><button type="button" class="quiet" data-move-phase="${i}" data-delta="-1" ${i===0?'disabled':''}>Subir</button><button type="button" class="quiet" data-move-phase="${i}" data-delta="1" ${i===(c.phases?.length??0)-1?'disabled':''}>Bajar</button><button type="button" class="quiet" data-remove-phase="${i}" ${(c.phases?.length??0)<=1?'disabled':''}>Eliminar</button></div></fieldset>`;
        }).join('');
        (el('temporal-custom-add') as HTMLButtonElement).disabled=(c.phases?.length??0)>=8;
    }
    function renderDownstreamRows(){
        el('temporal-downstream-blocks').innerHTML=(c.downstream?.blocks??[]).map((b,i)=>`<tr><td><select aria-label="Salida de retención ${i+1}" data-block="${i}" data-field="dir">${c.scene.arms.map(d=>`<option value="${d}" ${d===b.dir?'selected':''}>${armLabel(d)}</option>`).join('')}</select></td><td><input aria-label="Inicio de retención ${i+1}" data-block="${i}" data-field="from" type="number" min="0" max="299" step="1" value="${b.from}"></td><td><input aria-label="Fin de retención ${i+1}" data-block="${i}" data-field="until" type="number" min="1" max="300" step="1" value="${b.until}"></td><td><button class="quiet" type="button" data-remove-block="${i}" aria-label="Eliminar retención ${i+1}">×</button></td></tr>`).join('');
        (el('temporal-downstream-add') as HTMLButtonElement).disabled=(c.downstream?.blocks.length??0)>=16;
    }
    function renderRows(){
        const corridor=c.scene.layout==='corridor',round=c.scene.layout==='round', multi=!round&&!corridor&&c.scene.laneCount===2;
        el('temporal-turn-heading').textContent=round?'Salida':'Maniobra';
        const ringChoice=round&&c.scene.laneCount===2;
        el('temporal-ring-heading').hidden=!ringChoice;el('temporal-ring-heading').textContent=c.roundMode==='adaptive'?'Preferencia':'Recorrido';
        el('temporal-lane-heading').hidden=!multi;
        el('temporal-arrivals').innerHTML=c.arrivals.map(a=>`<tr><th scope="row">${a.id}</th><td><select aria-label="Tipo de ${a.id}" data-arrival="${a.id}" data-field="kind">${temporalKinds(c.scene).map(k=>`<option value="${k}" ${kind(a)===k?'selected':''}>${KINDS[k]}</option>`).join('')}</select></td><td><select aria-label="Acceso de ${a.id}" data-arrival="${a.id}" data-field="dir">${c.scene.arms.map(i=>`<option value="${i}" ${a.dir===i?'selected':''}>${armLabel(i)}</option>`).join('')}</select></td><td ${multi?'':'hidden'}><select aria-label="Carril de ${a.id}" data-arrival="${a.id}" data-field="lane" ${temporalCrossing(a)?'disabled':''}>${c.scene.entries.filter(e=>e.dir===a.dir).sort((a,b)=>a.lane-b.lane).map(e=>`<option value="${e.lane}" ${arrivalLane(a)===e.lane&&a.changeTo===undefined?'selected':''}>${laneLabel(a.dir,e.lane)}</option>`).join('')}${entryCount(c.scene,a.dir)===2&&['car','moto','truck'].includes(kind(a))?[0,1].map(l=>`<option value="${l}>${1-l}" ${arrivalLane(a)===l&&a.changeTo===1-l?'selected':''}>${laneLabel(a.dir,l)} → ${laneLabel(a.dir,1-l)}</option>`).join(''):''}</select></td><td><select aria-label="${round?'Salida':'Maniobra'} de ${a.id}" data-arrival="${a.id}" data-field="${round?'exit':'turn'}">${round?c.scene.arms.map(d=>`<option value="${d}" ${d===a.exit?'selected':''}>Salida ${d+1}${d===a.dir?' (vuelta completa)':''}</option>`).join(''):corridor?'<option value="straight">Recorrer tramo</option>':temporalCrossing(a)?'<option value="straight">Cruzar transversalmente</option>':arrivalTurns(c.scene,a).map(t=>`<option value="${t}" ${t===a.turn?'selected':''}>${TURNS[t]}</option>`).join('')}</select></td><td ${ringChoice?'':'hidden'}><select aria-label="Recorrido de ${a.id}" data-arrival="${a.id}" data-field="ringLane" ${canUseInner(c.scene,a)?'':'disabled'}><option value="outer" ${a.ringLane!=='inner'?'selected':''}>Exterior</option><option value="inner" ${a.ringLane==='inner'?'selected':''}>${c.roundMode==='adaptive'?'Interior si hay hueco':'Interior y exterior'}</option></select></td><td><input aria-label="Llegada de ${a.id}" data-arrival="${a.id}" data-field="at" type="number" min="0" max="120" step="1" value="${a.at}" ${a.initial!==undefined?'disabled':''}></td><td><button type="button" class="quiet" data-remove-arrival="${a.id}" aria-label="Eliminar ${a.id}">×</button></td></tr>`).join('');
        (el('temporal-add') as HTMLButtonElement).disabled=c.arrivals.length>=(narrowEncounter(c)&&!queuedNarrow(c)?2:16);
        renderInitialRows();renderCustomRows();
    }
    function renderInitialRows(){
        const rows=c.arrivals.filter(a=>initialPositions(c,a).length||a.initial!==undefined);
        el('temporal-initial-panel').hidden=!rows.length;
        el('temporal-initial-rows').innerHTML=rows.map(a=>{
            const options=initialPositions(c,a),invalid=a.initial!==undefined&&!options.some(o=>o.value===a.initial);
            return `<label>${a.id}<select aria-label="Posición inicial de ${a.id}" data-initial="${a.id}" ${kind(a)==='group'?'disabled':''}><option value="" ${a.initial===undefined?'selected':''}>Llegada al acceso</option>${options.map(o=>`<option value="${o.value}" ${a.initial===o.value?'selected':''}>${o.label}</option>`).join('')}${invalid?`<option value="${a.initial}" selected>Posición incompatible</option>`:''}</select></label>`;
        }).join('');
    }
    function render(){
        el('temporal-narrow-mode-field').hidden=!canQueueNarrow(c.scene);
        el('temporal-round-mode-field').hidden=c.scene.layout!=='round'||c.scene.laneCount!==2;
        el('temporal-downstream-panel').hidden=c.scene.layout==='corridor';
        el('temporal-downstream-fields').hidden=!c.downstream;
        el('temporal-downstream-status').hidden=!c.downstream;
        el('temporal-acceleration-field').hidden=el('temporal-braking-field').hidden=!c.kinematics;
        el('temporal-velocities').hidden=!c.kinematics;
        el('temporal-following-status').hidden=!reactiveFollowing(c)||!state;
        el('temporal-green-field').hidden=c.signalMode==='fixed'||c.signalMode==='custom';
        el('temporal-custom-panel').hidden=c.signalMode!=='custom';
        el('temporal-corridor-open-field').hidden=!(c.scene.layout==='corridor'&&['railClosed','railMoving','railJam0','railJam1'].includes(c.scene.corridor!.condition));
        el('temporal-corridor-open-label').textContent=c.scene.layout==='corridor'&&c.scene.corridor!.condition.startsWith('railJam')?'Liberación de salida (s; vacío = sin liberación)':'Apertura de barrera (s; vacío = sin apertura)';
        const s:TemporalState=state??{time:-1,queues:Array.from({length:temporalQueueCount(c.scene,c.arrivals)},()=>[] ),active:[],completed:[],phase:0,phaseSince:0,clearanceSince:null,note:'',waiting:{},lastProgress:-1,stalled:false};
        const infrastructure=temporalInfrastructure(c,temporalScene(c,s));
        const net=temporalNetwork(c,temporalScene(c,s));
        const error=validateTemporal(c);
        let markup=drawing(infrastructure,false,[],false,false,true,net);
        const car=(id:string,x:number,y:number,angle:number)=>{const color=colors[(id.charCodeAt(0)-65)%colors.length],k=kind(c.arrivals.find(a=>a.id===id)!);
            const custom=k==='ped'?pedestrianSymbol(color):specialVehicleSymbol(k,color)??(k==='tram'?`<g class="tram-symbol"><rect x="-11" y="-32" width="22" height="64" rx="5" fill="${color}" stroke="white"/><path d="M-8 -21 H8 M-8 0 H8 M-8 21 H8" stroke="#263b3c" stroke-width="5"/></g>`:k==='truck'?`<g class="truck-symbol"><rect x="-12" y="-30" width="24" height="60" rx="4" fill="${color}" stroke="white"/><rect x="-10" y="-27" width="20" height="37" fill="#e6e9e1"/><rect x="-10" y="16" width="20" height="10" fill="#243f45"/></g>`:undefined);
            return `<g data-temporal-car="${id}" data-temporal-kind="${k}" aria-label="${KINDS[k]} ${id}" transform="translate(${x} ${y})"><g transform="rotate(${angle})">${custom??`<rect x="-10" y="-20" width="20" height="40" rx="5" fill="${color}" stroke="#24383a" stroke-width="1.5"/><path d="M-7 -11H7L6 -4H-6Z M-6 7H6L7 12H-7Z" fill="#263a43"/>`}</g><g ${custom?'transform="translate(19 -19)"':''}><circle r="9" fill="${color}" stroke="white"/><text y="4" text-anchor="middle" fill="${id==='C'?'#222':'white'}" font-size="11" font-weight="bold">${id}</text></g></g>`;};
        let overlay='';
        const lanes=new Map(net.lanes.map(l=>[l.id,l]));
        if(hasWalkProgram(c))for(const d of c.scene.arms.filter(d=>crossingOnArm(c,d))){
            const lane=lanes.get(`walk-in-${d}`);if(!lane)continue;
            const pose=poseAt(lane.points,.1),green=walkGreen(c,s,d);
            const [a,b]=lane.points,dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
            overlay+=`<g data-temporal-cross-signal="${d}" data-signal="${green?'green':'red'}" aria-label="Paso ${armLabel(d)}: ${green?'verde':'rojo'}" transform="translate(${pose.x+28*dy/length} ${pose.y-28*dx/length})"><rect x="-9" y="-10" width="18" height="20" rx="4" fill="#26383a" stroke="white"/><circle r="6" fill="${green?'#57e38a':'#ff716b'}"/><path d="${green?'M-3 0L-1 3L4 -3':'M-3 -3L3 3M3 -3L-3 3'}" stroke="#223334" stroke-width="2" fill="none"/></g>`;
        }
        const report=error?undefined:analyzeTraffic(c,s,net);
        const exitStatus:string[]=[];
        for(const o of report?.exits??[]){
            const d=o.dir,occupied=o.blocked||o.used>0;
            const label=o.blocked?'Retención':c.downstream?.capacity!==undefined?(o.saturated?'Saturada':o.used?'Ocupación':'Libre')+` (${o.used}/${o.capacity})`+(o.reserved.length?' · reservas: '+o.reserved.join(', '):'')+(o.held.length?' · ocupados: '+o.held.join(', '):''):o.held.length?'Ocupada ('+o.held.join(', ')+')':o.reserved.length?'Reservada ('+o.reserved.join(', ')+')':'Libre';
            exitStatus.push(`${armLabel(d)}: ${label.toLowerCase()}`+(c.downstream?.capacity!==undefined&&o.nextFreeAt!==undefined?` · hueco previsto a los ${o.nextFreeAt} s`:''));
            if(occupied)for(const lane of lanes.values())if(lane.id.startsWith(`out-${d}-`)){
                const pose=poseAt(lane.points,.73),color=o.blocked?'#b42318':o.saturated?'#a66a00':'#087f79';
                overlay+=`<g data-temporal-exit="${d}" data-temporal-exit-used="${o.used}" data-temporal-exit-capacity="${o.capacity}" aria-label="${armLabel(d)}: ${label}" transform="translate(${pose.x} ${pose.y}) rotate(${pose.angle})"><rect x="-13" y="-6" width="26" height="12" rx="2" fill="${color}" stroke="white"/><path d="M-9 4L-3 -4 M1 4L7 -4" stroke="white" stroke-width="2"/></g>`;
            }
        }
        el('temporal-downstream-status').textContent='Salidas: '+exitStatus.join(' · ');
        for(const q of report?.queues??queueDisplay(c,s,net)){
            const lane=lanes.get(q.laneId);if(!lane)continue;
            const total=pathLength(lane.points);
            for(const {id,distance} of q.visible){
                const pose=poseAt(lane.points,Math.max(0,1-distance/total));
                const shift=currentLaneShift(s,id);
                if(shift){const target=lanes.get(`in-${shift.dir}-${shift.to}`)!;const other=poseAt(target.points,Math.max(0,1-distance/pathLength(target.points)));const t=(s.time-shift.start)/(shift.end-shift.start),f=t*t*(3-2*t);overlay+=car(id,pose.x+(other.x-pose.x)*f,pose.y+(other.y-pose.y)*f,pose.angle);}
                else overlay+=car(id,pose.x,pose.y,pose.angle);
            }
        }
        for(const p of s.active){const pose=poseAt(p.path,passageProgress(p,s.time));overlay+=car(p.id,pose.x,pose.y,pose.angle+(p.reverse?180:0));}
        if(!state&&!error)for(const a of c.arrivals.filter(a=>a.initial!==undefined)){const pose=poseAt(initialTemporalPath(c,a),0);overlay+=car(a.id,pose.x,pose.y,pose.angle);}
        el('temporal-drawing').innerHTML=markup.replace(/<\/svg>$/,overlay+'</svg>');
        el('temporal-clock').textContent=state?`${state.time} s`:'Sin iniciar';
        el('temporal-queues').textContent=c.scene.layout==='corridor'?s.queues.map((q,k)=>`${corridorLabel(c.scene,k)}: ${q.join(', ')||'—'}`).join(' · '):c.scene.entries.map(e=>`${armLabel(e.dir)}${entryCount(c.scene,e.dir)>1?' ('+laneLabel(e.dir,e.lane).toLowerCase()+')':''}: ${s.queues[temporalQueueIndex(e.dir,e.lane)].join(', ')||'—'}`).join(' · ')+(c.scene.layout==='cross'?c.scene.arms.filter(d=>c.arrivals.some(a=>temporalCrossing(a)&&a.dir===d)).map(d=>` · Paso ${armLabel(d)}: ${s.queues[8+d].join(', ')||'—'}`).join(''):'');
        el('temporal-status').textContent=`Pendientes de llegar: ${c.arrivals.filter(a=>a.at>s.time&&a.initial===undefined).length} · En cola: ${s.queues.flat().length} · ${c.kinematics?'En maniobra':'En movimiento'}: ${s.active.length} · Han pasado: ${s.completed.length}.${localRound(c)&&s.active.some(p=>p.end<=s.time)?' Detenidos en la glorieta: '+s.active.filter(p=>p.end<=s.time).map(p=>p.id).join(', ')+'.':''} ${!state&&c.arrivals.some(a=>a.initial!==undefined)?'Ocupación inicial: '+c.arrivals.filter(a=>a.initial!==undefined).map(a=>a.id).join(', ')+'.':''} ${s.note}${s.time>=300&&!temporalFinished(c,s)&&!s.stalled?' Se alcanzó el límite de 300 s; quedan participantes pendientes.':''}`;
        const flow=el('temporal-flow-summary');
        flow.hidden=!state||!report||(!report.totalQueued&&!s.traffic);
        flow.textContent=report?`Cola más larga: ${report.maxQueue} · Fuera del tramo visible: ${report.outside}`+(s.traffic?` · Máximo simultáneo en cola: ${s.traffic.peakTotal} · Máximo por carril: ${s.traffic.peakQueue} · Vehículo·s en cola: ${s.traffic.queuedVehicleSeconds}`:''):'';
        const diagnostic:string[]=[];
        if(report&&state){
            for(const cycle of report.cycles)diagnostic.push(`Ciclo de espera ${cycle.kind==='lane'?'por cambios de carril':cycle.kind==='priority'?'por prioridad':cycle.kind==='sector'?'por sectores':'mixto'}: ${cycle.ids.join(', ')}.`);
            if(report.cycles.length)diagnostic.push(s.stalled?'La simulación se ha detenido; no se fuerza ninguna maniobra.':'El ciclo describe el estado actual y puede cambiar.');
            if(report.uncertain.length)diagnostic.push('Prioridad indeterminada: '+report.uncertain.join(', ')+'.');
            if(report.permanentlyRed.length)diagnostic.push('Sin verde programado: '+report.permanentlyRed.join(', ')+'.');
            for(const w of report.waits.filter(w=>w.kind==='downstream'&&w.until!==undefined))diagnostic.push(`${w.id}: salida con liberación prevista a los ${w.until} s; no implica autorización de paso.`);
        }
        el('temporal-dependencies').textContent=diagnostic.join('\n');
        el('temporal-dependencies').hidden=!diagnostic.length;
        if(state?.stalled)(el('temporal-waiting-panel') as HTMLDetailsElement).open=true;
        el('temporal-velocities').textContent='Velocidad actual (u/s): '+[...s.active.map(p=>`${p.id}: ${passageSpeedAt(p,s.time).toFixed(1)}`),...s.queues.flat().map(id=>`${id}: ${(s.approaches?.[id]?approachPosition(s.approaches[id],s.time).speed:0).toFixed(1)}`)].join(' · ');
        const decisions=Object.entries(s.approaches??{}).filter(([,p])=>!!p.following);
        const braking=decisions.filter(([,p])=>p.following!.acceleration< -1e-7).map(([id])=>id);
        const accelerating=decisions.filter(([,p])=>p.following!.acceleration>1e-7).map(([id])=>id);
        const cruising=decisions.filter(([,p])=>Math.abs(p.following!.acceleration)<=1e-7&&p.following!.speed>1e-7).map(([id])=>id);
        el('temporal-following-status').textContent='Próximo segundo: '+[braking.length?'Frenan '+braking.join(', '):'',accelerating.length?'Aceleran '+accelerating.join(', '):'',cruising.length?'Mantienen velocidad '+cruising.join(', '):''].filter(Boolean).join(' · ');
        if(!braking.length&&!accelerating.length&&!cruising.length)el('temporal-following-status').hidden=true;
        el('temporal-lane-history').hidden=!localRound(c)&&!c.arrivals.some(a=>a.changeTo!==undefined);
        el('temporal-history-heading').textContent=narrowEncounter(c)||queuedNarrow(c)?'Maniobras y marcha atrás':el('temporal-lane-history').hidden?'Maniobras terminadas':'Cambios de carril y maniobras';
        el('temporal-lane-history').textContent=localRound(c)?(s.roundShifts??[]).map(x=>`${x.id}: ${x.direction==='inward'?'Exterior → Interior':'Interior → Exterior'} · Acceso ${x.sector+1} · ${x.start}–${x.end} s${s.time<x.end?' (en curso)':''}`).join(' · ')||'Sin cambios de carril realizados.':(s.laneShifts??[]).map(x=>`${x.id}: ${laneLabel(x.dir,x.from)} → ${laneLabel(x.dir,x.to)} · ${x.start}–${x.end} s${s.time<x.end?' (en curso)':''}`).join(' · ')||'Sin cambios de carril realizados.';
        el('temporal-round-decisions').hidden=c.roundMode!=='adaptive';
        el('temporal-round-decisions').textContent=(s.roundDecisions??[]).map(d=>`${d.id} · Acceso ${d.sector+1} · ${d.time} s: ${d.action==='defer-inward'?(d.reason==='downstream'?'aplaza el cambio al interior (salida no disponible)':'aplaza el cambio al interior'):d.action==='defer-outward'?'aplaza el cambio al exterior':d.reason==='interior'?'vuelta adicional (no pudo salir desde el exterior)':d.reason==='downstream'?'vuelta adicional (salida retenida)':'vuelta adicional (salida ocupada)'}`).join(' · ')||'Sin cambios aplazados ni vueltas adicionales.';
        el('temporal-reversal-history').hidden=!s.reversal;el('temporal-reversal-history').textContent=s.reversal?`${s.reversal.id}: marcha atrás · ${s.reversal.start}–${s.reversal.end} s${s.time<s.reversal.end?' (en curso)':''}`:'';
        el('temporal-history').textContent=s.completed.map(p=>`${p.id}: ${p.start}–${p.end} s ${c.arrivals.find(a=>a.id===p.id)!.initial!==undefined?'(inicialmente dentro)':`(${c.kinematics?'hasta autorización':'espera'}: ${p.start-c.arrivals.find(a=>a.id===p.id)!.at} s)`}`).join(' · ')||'Todavía no ha terminado ninguna maniobra.';
        el('temporal-waiting').textContent=[...s.queues.flat(),...s.active.filter(p=>p.rest||p.round&&p.end<=s.time).map(p=>p.id)].map(id=>`${id}: ${s.time-(s.active.find(p=>p.id===id&&p.rest)?.start??s.active.find(p=>p.id===id&&p.round)?.end??c.arrivals.find(a=>a.id===id)!.at)} s · ${c.kinematics&&s.approaches?.[id]&&approachPosition(s.approaches[id],s.time).speed>0?'Avanza en la cola':s.waiting[id]??'En cola'}`).join('\n')||'No hay vehículos esperando.';
        el('temporal-phase').textContent=c.scene.layout==='corridor'?(queuedNarrow(c)?(s.encounter&&s.encounter.phase!=='done'?'Estrechamiento · encuentro inicial':c.scene.corridor!.condition.startsWith('slope')?'Pendiente · gestión de colas':'Estrechamiento · gestión de colas'):allCorridorConditions[temporalScene(c,s).corridor!.condition]):c.scene.layout==='round'?(c.scene.laneCount===2?(c.roundMode==='adaptive'?'Glorieta · decisiones adaptativas':c.roundMode==='sector'?'Glorieta · reservas por sectores':'Glorieta · recorridos exterior e interior'):'Glorieta · carril exterior'):c.signalMode==='fixed'?'Señalización fija':c.signalMode==='custom'?`Fase ${s.phase+1}/${c.phases?.length??0} · ${s.clearanceSince!==null?'Despeje (todos en rojo)':(c.phases?.[s.phase]?.walk!==undefined?'Pasos en verde: '+c.phases[s.phase].walk!.map(armLabel).join(', ')+' · Vehículos en rojo':(c.phases?.[s.phase]?.green??[]).map(g=>armLabel(g.dir)+' · '+laneLabel(g.dir,g.lane)).join(', ')+' en verde')}`:s.clearanceSince!==null?'Despeje (todos en rojo)':`Verde: ${c.signalMode==='sequential'?DIRNAME[c.scene.arms[s.phase]]:s.phase===0?'Norte y sur':'Este y oeste'}`;
        el('temporal-error').textContent=error??'';
        const finished=!!state&&(temporalFinished(c,state)||state.time>=300||state.stalled);
        if(finished)pause();
        for(const id of ['temporal-step','temporal-play'])(el(id) as HTMLButtonElement).disabled=!!error||finished;
        (el('temporal-export') as HTMLButtonElement).disabled=!!error;
    }
    function step(){if(!state)state=initialTemporal(c);state=stepTemporal(c,state);render();}
    function loadCurrent(source:NetworkExercise){
        const converted=fromStatic(source);c=converted.config;el('temporal-source').textContent=converted.note;
        settings();renderRows();reset();
    }
    function applyInfrastructure(source:NetworkExercise){
        const next=withInfrastructure(c,source);
        if(JSON.stringify(next.scene)===JSON.stringify(c.scene))return;
        c=next;el('temporal-source').textContent='Vía y señales actualizadas. Se conservan las llegadas y los parámetros; se reinicia el reloj.';
        settings();renderRows();reset();
    }
    function show(){panel.hidden=false;render();}
    function hide(){pause();panel.hidden=true;}
    el('temporal-example').onclick=()=>{c=temporalDefault();el('temporal-source').textContent='Ejemplo independiente de llegadas y colas.';settings();renderRows();reset();};
    el('temporal-example-round').onclick=()=>{c=temporalRoundDefault();el('temporal-source').textContent='Ejemplo independiente: glorieta de cinco accesos, recorridos por el exterior.';settings();renderRows();reset();};
    el('temporal-example-round-inner').onclick=()=>{
        c=temporalRoundDefault();c.scene=createExercise('round',[0,1,2,3,4,5],2);
        c.arrivals=c.arrivals.map((a,i)=>({...a,exit:(a.dir+3)%6,...(i%2===0?{ringLane:'inner' as const}:{})}));
        el('temporal-source').textContent='Ejemplo independiente: glorieta de dos carriles. El recorrido interior requiere al menos tres sectores; se entra y sale por el exterior.';settings();renderRows();reset();
    };
    el('temporal-example-round-sector').onclick=()=>{
        c=temporalRoundSectorDefault();el('temporal-source').textContent='Ejemplo: C espera dentro de la glorieta hasta que puede volver al carril exterior.';settings();renderRows();reset();
    };
    select('temporal-round-mode').onchange=()=>{
        const mode=select('temporal-round-mode').value;
        if(mode==='sector'||mode==='adaptive'){
            c.roundMode=mode;c.kinematics??={acceleration:20,braking:30};
        }else delete c.roundMode;
        settings();renderRows();reset();
    };
    for(const [id,example,note] of [
        ['temporal-example-round-adaptive',temporalAdaptiveRoundDefault,'Los vehículos con preferencia interior deciden en cada sector si pueden cambiar de carril o continuar.'],
        ['temporal-example-round-detour',temporalRoundDetourDefault,'A encuentra su salida retenida y continúa por el exterior hasta volver a encontrarla libre.'],
        ['temporal-example-walk',temporalWalkDefault,'Peatones y ciclistas esperan una fase exclusiva; los vehículos permanecen en rojo hasta que se despejan los pasos.'],
        ['temporal-example-group',temporalGroupDefault,'A representa un grupo de ciclistas ya dentro del cruce. Los demás esperan hasta que salga el grupo completo.'],
        ['temporal-example-initial-cross',temporalInitialCrossDefault,'A ya está dentro del cruce cuando comienza el reloj; B y C esperan al despeje.'],
        ['temporal-example-initial-round',temporalInitialRoundDefault,'A comienza en el interior de la glorieta y continúa hacia su salida.'],
        ['temporal-example-integrated-cross',temporalIntegratedCrossDefault,'A despeja el cruce; B cambia de carril y espera a que se liberen su salida y el semáforo.'],
        ['temporal-example-integrated-round',temporalIntegratedRoundDefault,'A está dentro de la glorieta; espera a que se libere su salida mientras C continúa por su recorrido.'],
        ['temporal-example-following',temporalFollowingDefault,'Seguimiento reactivo en una cola con retención y dos huecos de salida.'],
        ['temporal-example-merge',temporalMergeDefault,'A se incorpora entre B y C si ambos márgenes y la distancia de frenado de C lo permiten.'],
        ['temporal-example-congestion',temporalCongestionDefault,'Diez llegadas, retención inicial y dos huecos compartidos en la salida sur.'],
        ['temporal-example-lane-deadlock',temporalLaneDeadlockDefault,'A y B solicitan cambios de carril opuestos; C puede continuar de forma independiente.'],
        ['temporal-example-reverse',temporalReverseDefault,'Dos vehículos se encuentran dentro del estrechamiento. El motor conserva la prioridad indeterminada si no puede resolverla.'],
        ['temporal-example-queued-narrow',temporalQueuedEncounterDefault,'A y B resuelven el encuentro inicial; las llegadas C–F esperan fuera de la zona de retroceso.'],
        ['temporal-example-queued-slope',temporalQueuedSlopeDefault,'A ya está dentro; al despejarse el tramo se gestionan las colas de ambos sentidos, con preferencia ascendente entre cabezas preparadas.'],
        ['temporal-example-rail-release',temporalRailReleaseDefault,'La salida del sentido 1 permanece retenida hasta los 20 s; el otro sentido puede avanzar si su recorrido está libre.']
    ] as const)el(id).onclick=()=>{c=example();el('temporal-source').textContent=note;settings();renderRows();reset();};
    el('temporal-initial-rows').onchange=ev=>{
        const t=ev.target as HTMLSelectElement,a=c.arrivals.find(a=>a.id===t.dataset.initial);if(!a)return;
        if(t.value==='')delete a.initial;else {a.initial=Number(t.value);a.at=0;c.kinematics??={acceleration:20,braking:30};}
        settings();renderRows();reset();
    };
    el('temporal-example-corridor').onclick=()=>{c=temporalCorridorDefault();el('temporal-source').textContent='Ejemplo independiente de obras con circulación alterna.';settings();renderRows();reset();};
    select('temporal-narrow-mode').onchange=()=>{
        if(select('temporal-narrow-mode').value==='queued'){c.corridorMode='queued';c.kinematics??={acceleration:20,braking:30};}
        else delete c.corridorMode;
        settings();renderRows();reset();
    };
    input('temporal-corridor-open').onchange=()=>{const v=input('temporal-corridor-open').value;if(v==='')delete c.corridorOpenAt;else c.corridorOpenAt=Number(v);reset();};
    el('temporal-example-downstream').onclick=()=>{c=temporalDownstreamDefault();el('temporal-source').textContent='Ejemplo: el norte tiene verde, pero la salida sur está retenida hasta los 20 s; después cada vehículo ocupa un hueco durante 8 s tras la maniobra.';settings();renderRows();reset();};
    input('temporal-downstream-enabled').onchange=()=>{if(input('temporal-downstream-enabled').checked)c.downstream={capacity:1,holdSeconds:8,blocks:[]};else delete c.downstream;input('temporal-downstream-hold').value=String(c.downstream?.holdSeconds??8);input('temporal-downstream-capacity').value=String(c.downstream?.capacity??1);renderDownstreamRows();reset();};
    input('temporal-downstream-capacity').onchange=()=>{if(c.downstream){c.downstream.capacity=input('temporal-downstream-capacity').value===''?NaN:Number(input('temporal-downstream-capacity').value);reset();}};
    input('temporal-downstream-hold').onchange=()=>{if(c.downstream){c.downstream.holdSeconds=input('temporal-downstream-hold').value===''?NaN:Number(input('temporal-downstream-hold').value);reset();}};
    el('temporal-downstream-add').onclick=()=>{if(c.downstream&&c.downstream.blocks.length<16){c.downstream.blocks.push({dir:c.scene.arms[0],from:0,until:20});renderDownstreamRows();reset();}};
    el('temporal-downstream-blocks').onchange=ev=>{const t=ev.target as HTMLInputElement,b=c.downstream?.blocks[Number(t.dataset.block)];if(!b)return;const field=t.dataset.field;if(field==='dir'||field==='from'||field==='until'){b[field]=t.value===''?NaN:Number(t.value);reset();}};
    el('temporal-downstream-blocks').onclick=ev=>{const t=(ev.target as Element).closest<HTMLElement>('[data-remove-block]');if(t&&c.downstream){c.downstream.blocks.splice(Number(t.dataset.removeBlock),1);renderDownstreamRows();reset();}};
    el('temporal-example-kinematics').onclick=()=>{c=temporalKinematicsDefault();el('temporal-source').textContent='Ejemplo de 16 participantes: aproximación, detención y recorrido con aceleración y frenado.';settings();renderRows();reset();};
    el('temporal-example-users').onclick=()=>{c=temporalUsersDefault();el('temporal-source').textContent='Ejemplo de participantes variados, sin semáforos.';settings();renderRows();reset();};
    el('temporal-example-multi').onclick=()=>{
        const scene=createExercise('cross',[0,1,2,3],2,[2,1,2,1]);
        c={...temporalDefault(),scene,signalMode:'sequential',arrivals:[
            {id:'A',dir:0,lane:0,turn:'right',at:0},{id:'B',dir:0,lane:1,turn:'straight',at:0},
            {id:'C',dir:0,lane:0,turn:'straight',at:2},{id:'D',dir:2,lane:1,turn:'straight',at:1},
            {id:'E',dir:1,lane:0,turn:'right',at:3},{id:'F',dir:3,lane:0,turn:'straight',at:4}]};
        el('temporal-source').textContent='Ejemplo independiente: cruce asimétrico con colas por carril.';
        settings();renderRows();reset();
    };
    select('temporal-motion').onchange=()=>{const mode=select('temporal-motion').value;if(mode!=='constant')c.kinematics={acceleration:Number(input('temporal-acceleration').value),braking:Number(input('temporal-braking').value),...(mode==='reactive'?{following:'reactive' as const}:{})};else delete c.kinematics;reset();};
    for(const id of ['temporal-acceleration','temporal-braking'])input(id).onchange=()=>{if(c.kinematics){c.kinematics={...c.kinematics,acceleration:Number(input('temporal-acceleration').value),braking:Number(input('temporal-braking').value)};reset();}};
    el('temporal-example-lane-change').onclick=()=>{
        c=temporalDefault();c.scene=createExercise('cross',[0,1,2,3],2);c.kinematics={acceleration:20,braking:30};c.signalMode='custom';c.phases=defaultSignalPhases(c.scene);
        c.arrivals=[{id:'A',dir:0,lane:0,changeTo:1,turn:'left',at:0},{id:'B',dir:0,lane:1,turn:'straight',at:0},{id:'C',dir:0,lane:1,turn:'straight',at:5},{id:'D',dir:2,lane:0,turn:'straight',at:1}];
        el('temporal-source').textContent='Ejemplo: A necesita cambiar al carril izquierdo para girar. Espera un hueco antes de incorporarse a la cola de destino.';settings();renderRows();reset();
    };
    el('temporal-example-custom').onclick=()=>{c=temporalCustomDefault();el('temporal-source').textContent='Ejemplo independiente de fases con duraciones de verde y despeje distintas.';settings();renderRows();reset();};
    el('temporal-custom-add').onclick=()=>{if(c.phases&&c.phases.length<8){c.phases.push(structuredClone(defaultSignalPhases(c.scene)[0]));renderCustomRows();reset();}};
    el('temporal-custom-rows').onchange=ev=>{const t=ev.target as HTMLInputElement,p=c.phases?.[Number(t.dataset.phase)];if(!p)return;if(t.dataset.duration==='greenSeconds'||t.dataset.duration==='clearanceSeconds')p[t.dataset.duration]=t.value===''?NaN:Number(t.value);else if(t.dataset.phaseType!==undefined){
        if(t.value==='walk'){p.green=[];p.walk=[c.arrivals.find(temporalCrossing)?.dir??c.scene.arms[0]];}
        else{delete p.walk;p.green=structuredClone(defaultSignalPhases(c.scene)[0].green);}
        renderCustomRows();
    }else if(t.dataset.walkDir!==undefined&&p.walk){const dir=Number(t.dataset.walkDir);p.walk=p.walk.filter(d=>d!==dir);if(t.checked)p.walk.push(dir);}
    else if(t.dataset.dir!==undefined){const dir=Number(t.dataset.dir),lane=Number(t.dataset.lane);p.green=p.green.filter(g=>g.dir!==dir||g.lane!==lane);if(t.checked)p.green.push({dir,lane});}reset();};
    el('temporal-custom-rows').onclick=ev=>{const t=(ev.target as Element).closest<HTMLElement>('button');if(!t||!c.phases)return;if(t.dataset.removePhase!==undefined&&c.phases.length>1)c.phases.splice(Number(t.dataset.removePhase),1);else if(t.dataset.movePhase!==undefined){const i=Number(t.dataset.movePhase),j=i+Number(t.dataset.delta);if(j>=0&&j<c.phases.length)[c.phases[i],c.phases[j]]=[c.phases[j],c.phases[i]];}else return;renderCustomRows();reset();};
    for(const id of ['temporal-mode','temporal-green','temporal-speed'])el(id).addEventListener('change',()=>{c.signalMode=select('temporal-mode').value as TemporalConfig['signalMode'];if(c.signalMode==='custom'){if(!c.phases){c.phases=defaultSignalPhases(c.scene);renderCustomRows();}}else delete c.phases;c.greenSeconds=Number(input('temporal-green').value);c.speed=Number(input('temporal-speed').value);reset();});
    el('temporal-arrivals').addEventListener('change',ev=>{const t=ev.target as HTMLInputElement;const a=c.arrivals.find(a=>a.id===t.dataset.arrival);if(!a)return;if(t.dataset.field==='kind'){if(t.value==='car')delete a.kind;else a.kind=t.value as Kind;normalizeArrival(a);if(kind(a)==='group')settings();renderRows();}if(t.dataset.field==='dir'||t.dataset.field==='lane'){if(t.dataset.field==='dir')a.dir=Number(t.value);else {const [from,to]=t.value.split('>');a.lane=Number(from);if(to!==undefined)a.changeTo=Number(to);else delete a.changeTo;}normalizeArrival(a);renderRows();}if(t.dataset.field==='turn')a.turn=t.value as Turn;if(t.dataset.field==='exit'){a.exit=Number(t.value);normalizeArrival(a);renderRows();}if(t.dataset.field==='ringLane'){if(t.value==='inner'&&canUseInner(c.scene,a))a.ringLane='inner';else delete a.ringLane;}if(t.dataset.field==='at')a.at=t.value===''?NaN:Number(t.value);reset();});
    el('temporal-arrivals').addEventListener('click',ev=>{const t=(ev.target as Element).closest<HTMLElement>('[data-remove-arrival]');if(!t)return;c.arrivals=c.arrivals.filter(a=>a.id!==t.dataset.removeArrival);renderRows();reset();});
    el('temporal-add').onclick=()=>{const id=[...'ABCDEFGHIJKLMNOP'].find(id=>!c.arrivals.some(a=>a.id===id));if(id){if(c.scene.layout==='corridor'){c.arrivals.push({id,dir:0,turn:'straight',at:0});renderRows();reset();return;}const e=c.scene.entries[0];c.arrivals.push({id,dir:e.dir,lane:e.lane,turn:e.turns[0],at:0,...(c.scene.layout==='round'?{exit:(e.dir+c.scene.arms.length-1)%c.scene.arms.length}:{})});renderRows();reset();}};
    el('temporal-export').onclick=()=>{
        pause();try{const url=URL.createObjectURL(new Blob([exportTemporal(c,state)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='simulacion-temporal.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);el('temporal-file-status').textContent='Simulación exportada.';}catch(e){el('temporal-file-status').textContent=e instanceof Error?e.message:'No se pudo exportar.';}
    };
    el('temporal-import').onclick=()=>{pause();input('temporal-file').click();};
    function openImported(raw:string){
        const saved=importTemporal(raw);pause();c=saved.config;state=saved.state;
        el('temporal-source').textContent=c.legacyInitialReservation?'Simulación importada con el modelo de reserva original (v12). Al reiniciar se aplicará el modelo actualizado.':'Simulación temporal importada.';settings();renderRows();render();
        el('temporal-file-status').textContent='Simulación recuperada.';onOpen();
    }
    input('temporal-file').onchange=async()=>{const file=input('temporal-file').files?.[0];input('temporal-file').value='';if(!file)return;pause();try{
        if(file.size>256000)throw Error('Archivo demasiado grande.');const raw=await file.text();const data=JSON.parse(raw);
        if(data?.format==='qpp-temporal')openImported(raw);else importStatic(raw);
    }catch(e){el('temporal-file-status').textContent='No se ha cambiado la simulación: '+(e instanceof Error?e.message:'archivo no válido');}};
    select('temporal-examples').onchange=()=>{const v=select('temporal-examples').value;if(v)el(v).click();select('temporal-examples').value='';};
    el('temporal-reset').onclick=reset;el('temporal-step').onclick=()=>{pause();step();};
    el('temporal-play').onclick=()=>{if(timer!==undefined){pause();return;}if(validateTemporal(c))return;timer=window.setInterval(step,500);el('temporal-play').textContent='Pausar';step();};
    return {pause,openImported,loadCurrent,show,hide,applyInfrastructure,getInfrastructure:()=>structuredClone(c.scene),getStaticSnapshot:()=>staticSnapshot(c),loadExample:(id:string)=>el(id).click()};
}
