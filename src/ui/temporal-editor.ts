import { type NetworkExercise } from '../network/configurable';
import { temporalDefault, initialTemporal, stepTemporal, temporalScene, temporalFinished, validateTemporal, exportTemporal, importTemporal, type TemporalConfig, type TemporalState } from '../network/temporal';
import { drawing, poseAt } from './network-scene';
import { pathLength } from './route-graphics';
import { DIRNAME } from '../domain/constants';
import type { Turn } from '../domain/types';
const colors=['#246bd7','#dc524b','#e6a51a','#8957c6','#087f79','#b45586'];
const el=(id:string)=>document.getElementById(id)!;
const input=(id:string)=>el(id) as HTMLInputElement;
const select=(id:string)=>el(id) as HTMLSelectElement;
export function startTemporalEditor(getScene:()=>NetworkExercise){
    const dialog=el('temporal-dialog') as HTMLDialogElement;
    let c=temporalDefault(), state:TemporalState|null=null, timer:number|undefined;
    function pause(){if(timer!==undefined)window.clearInterval(timer);timer=undefined;el('temporal-play').textContent='Reproducir';}
    function reset(){pause();state=null;el('temporal-file-status').textContent='';render();}
    function settings(){select('temporal-mode').value=c.signalMode;input('temporal-green').value=String(c.greenSeconds);input('temporal-speed').value=String(c.speed);}
    function renderRows(){
        el('temporal-arrivals').innerHTML=c.arrivals.map(a=>`<tr><th scope="row">${a.id}</th><td><select aria-label="Acceso de ${a.id}" data-arrival="${a.id}" data-field="dir">${DIRNAME.map((n,i)=>`<option value="${i}" ${a.dir===i?'selected':''}>${n}</option>`).join('')}</select></td><td><select aria-label="Maniobra de ${a.id}" data-arrival="${a.id}" data-field="turn">${(['straight','right','left'] as const).map((t,i)=>`<option value="${t}" ${t===a.turn?'selected':''}>${['Recto','Derecha','Izquierda'][i]}</option>`).join('')}</select></td><td><input aria-label="Llegada de ${a.id}" data-arrival="${a.id}" data-field="at" type="number" min="0" max="120" step="1" value="${a.at}"></td><td><button type="button" class="quiet" data-remove-arrival="${a.id}" aria-label="Eliminar ${a.id}">×</button></td></tr>`).join('');
        (el('temporal-add') as HTMLButtonElement).disabled=c.arrivals.length>=16;
    }
    function render(){
        el('temporal-green-field').hidden=c.signalMode==='fixed';
        const s=state??{time:-1,queues:[[],[],[],[]],active:[],completed:[],phase:0,phaseSince:0,clearanceSince:null,note:'',waiting:{},lastProgress:-1,stalled:false};
        let markup=drawing(temporalScene(c,s),false,[]);
        const car=(id:string,x:number,y:number,angle:number)=>{const color=colors[(id.charCodeAt(0)-65)%colors.length];return `<g data-temporal-car="${id}" transform="translate(${x} ${y})"><g transform="rotate(${angle})"><rect x="-10" y="-20" width="20" height="40" rx="5" fill="${color}" stroke="#24383a" stroke-width="1.5"/><path d="M-7 -11H7L6 -4H-6Z M-6 7H6L7 12H-7Z" fill="#263a43"/></g><circle r="9" fill="${color}" stroke="white"/><text y="4" text-anchor="middle" fill="${id==='C'?'#222':'white'}" font-size="11" font-weight="bold">${id}</text></g>`;};
        let overlay='';
        for(const [d,q] of s.queues.entries()){
            const reserved=s.active.some(p=>p.movementId.startsWith(`move-${d}-0-`)&&pathLength(p.path)*(s.time-p.start)/(p.end-p.start)<44);
            for(const [i,id] of q.slice(0,reserved?2:3).entries()){
                const y=-76-44*(i+(reserved?1:0)),a=d*Math.PI/2;
                overlay+=car(id,-22*Math.cos(a)-y*Math.sin(a),-22*Math.sin(a)+y*Math.cos(a),180+90*d);
            }
        }
        for(const p of s.active){const pose=poseAt(p.path,(s.time-p.start)/(p.end-p.start));overlay+=car(p.id,pose.x,pose.y,pose.angle);}
        el('temporal-drawing').innerHTML=markup.replace(/<\/svg>$/,overlay+'</svg>');
        el('temporal-clock').textContent=state?`${state.time} s`:'Sin iniciar';
        el('temporal-queues').textContent=DIRNAME.map((d,i)=>`${d}: ${s.queues[i].join(', ')||'—'}`).join(' · ');
        el('temporal-status').textContent=`Pendientes de llegar: ${c.arrivals.filter(a=>a.at>s.time).length} · En cola: ${s.queues.flat().length} · En movimiento: ${s.active.length} · Han pasado: ${s.completed.length}. ${s.note}`;
        el('temporal-history').textContent=s.completed.map(p=>`${p.id}: ${p.start}–${p.end} s (espera: ${p.start-c.arrivals.find(a=>a.id===p.id)!.at} s)`).join(' · ')||'Todavía no ha terminado ninguna maniobra.';
        el('temporal-waiting').textContent=s.queues.flat().map(id=>`${id}: ${s.time-c.arrivals.find(a=>a.id===id)!.at} s · ${s.waiting[id]??'En cola'}`).join('\n')||'No hay vehículos esperando.';
        el('temporal-phase').textContent=c.signalMode==='fixed'?'Señalización fija':s.clearanceSince!==null?'Despeje (todos en rojo)':`Verde: ${c.signalMode==='sequential'?DIRNAME[s.phase]:s.phase===0?'Norte y sur':'Este y oeste'}`;
        const error=validateTemporal(c);el('temporal-error').textContent=error??'';
        const finished=!!state&&(temporalFinished(c,state)||state.time>=300||state.stalled);
        if(finished)pause();
        for(const id of ['temporal-step','temporal-play'])(el(id) as HTMLButtonElement).disabled=!!error||finished;
        (el('temporal-export') as HTMLButtonElement).disabled=!!error;
        if(state?.time===300&&!state.stalled&&!temporalFinished(c,state))el('temporal-status').textContent+=' Límite de 300 s: pueden quedar vehículos sin prioridad determinada o con rojo fijo.';
    }
    function step(){if(!state)state=initialTemporal(c);state=stepTemporal(c,state);render();}
    function loadCurrent(){
        const source=getScene(), arrivals=source.vehicles.map(v=>({id:v.id,dir:Number(v.movementId.split('-')[1]),turn:v.movementId.split('-')[3] as Turn,at:0}));
        const scene=structuredClone(source);scene.vehicles=[];
        // Do not silently drop unsupported controls or participants.
        const candidate:TemporalConfig={...temporalDefault(),scene,arrivals:arrivals.length?arrivals:temporalDefault().arrivals};
        if(source.vehicles.some(v=>v.kind&&v.kind!=='car')||validateTemporal(candidate)){c=temporalDefault();el('temporal-source').textContent='El escenario actual no es compatible. Se ha cargado un ejemplo independiente.';}
        else{c=candidate;el('temporal-source').textContent='Copia independiente del cruce actual. No modifica el ejercicio estático.';}
        settings();renderRows();reset();
    }
    el('network-temporal').onclick=()=>{loadCurrent();dialog.showModal();};
    el('temporal-close').onclick=()=>dialog.close();dialog.addEventListener('close',pause);
    el('temporal-example').onclick=()=>{c=temporalDefault();el('temporal-source').textContent='Ejemplo independiente de llegadas y colas.';settings();renderRows();reset();};
    for(const id of ['temporal-mode','temporal-green','temporal-speed'])el(id).addEventListener('change',()=>{c.signalMode=select('temporal-mode').value as TemporalConfig['signalMode'];c.greenSeconds=Number(input('temporal-green').value);c.speed=Number(input('temporal-speed').value);reset();});
    el('temporal-arrivals').addEventListener('change',ev=>{const t=ev.target as HTMLInputElement;const a=c.arrivals.find(a=>a.id===t.dataset.arrival);if(!a)return;if(t.dataset.field==='dir')a.dir=Number(t.value);if(t.dataset.field==='turn')a.turn=t.value as Turn;if(t.dataset.field==='at')a.at=t.value===''?NaN:Number(t.value);reset();});
    el('temporal-arrivals').addEventListener('click',ev=>{const t=(ev.target as Element).closest<HTMLElement>('[data-remove-arrival]');if(!t)return;c.arrivals=c.arrivals.filter(a=>a.id!==t.dataset.removeArrival);renderRows();reset();});
    el('temporal-add').onclick=()=>{const id=[...'ABCDEFGHIJKLMNOP'].find(id=>!c.arrivals.some(a=>a.id===id));if(id){c.arrivals.push({id,dir:0,turn:'straight',at:0});renderRows();reset();}};
    el('temporal-export').onclick=()=>{
        pause();try{const url=URL.createObjectURL(new Blob([exportTemporal(c,state)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='simulacion-temporal.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);el('temporal-file-status').textContent='Simulación exportada.';}catch(e){el('temporal-file-status').textContent=e instanceof Error?e.message:'No se pudo exportar.';}
    };
    el('temporal-import').onclick=()=>{pause();input('temporal-file').click();};
    input('temporal-file').onchange=async()=>{const file=input('temporal-file').files?.[0];input('temporal-file').value='';if(!file)return;pause();try{if(file.size>256000)throw Error('Archivo temporal demasiado grande.');const saved=importTemporal(await file.text());pause();c=saved.config;state=saved.state;el('temporal-source').textContent='Simulación importada. No modifica el ejercicio estático.';settings();renderRows();render();el('temporal-file-status').textContent='Simulación recuperada.';}catch(e){el('temporal-file-status').textContent='No se ha cambiado la simulación: '+(e instanceof Error?e.message:'archivo no válido');}};
    el('temporal-reset').onclick=reset;el('temporal-step').onclick=()=>{pause();step();};
    el('temporal-play').onclick=()=>{if(timer!==undefined){pause();return;}if(validateTemporal(c))return;timer=window.setInterval(step,500);el('temporal-play').textContent='Pausar';step();};
    return {pause};
}
