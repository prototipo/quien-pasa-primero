import { showEditorInformation } from './ui/editor-shell';
import { startTemporalEditor } from './ui/temporal-editor';
import * as engine from './play-api';
import { startNetworkEditor } from './ui/network-editor';
import { start } from './ui/controller';
import { projectScenario as copyBasicScenario } from './ui/scenario-projection';
import type { Scenario } from './domain/types';
import type { NetworkExercise } from './network/configurable';
// Compatibility for browser tests and existing educational integrations.
Object.assign(window, { Cruces: engine });
const basic = start();
const advanced = startNetworkEditor();
const temporal=startTemporalEditor(importStatic, activateImported);
const el=(id:string)=>document.getElementById(id)!;
const toggle = el('network-open') as HTMLInputElement;
const status = el('editor-status'), actionError = el('editor-action-error');
const preset=el('network-preset') as HTMLSelectElement;
const exportButton=el('network-export') as HTMLButtonElement;
const staticExport=exportButton.onclick!;
const staticPreset=preset.onchange!;
const examples=el('temporal-examples') as HTMLSelectElement;
const group=document.createElement('optgroup');group.label='Simulaciones temporales';
for(const option of Array.from(examples.options).slice(1)){const copy=option.cloneNode(true) as HTMLOptionElement;copy.textContent='Ejemplo '+copy.textContent;group.append(copy);}preset.append(group);
let view:'static'|'temporal'|'infrastructure'='static', temporalBase:string|null=null, hasTemporal=false;
let savedStatic:NetworkExercise|null=null;
function report(message: string, error = false) {status.textContent = error ? '' : message;actionError.textContent = error ? message : '';}
function syncShell(){
    const running=view==='temporal',editing=view==='infrastructure';
    el('editor-static').setAttribute('aria-pressed',String(!running&&!editing));el('network-temporal').setAttribute('aria-pressed',String(running||editing));
    (el('editor-static') as HTMLButtonElement).disabled=editing;(el('network-temporal') as HTMLButtonElement).disabled=editing;
    el('temporal-infrastructure-actions').hidden=!editing;preset.disabled=editing;
    el('temporal-recover').hidden=view!=='static'||!hasTemporal||temporalBase===JSON.stringify(advanced.getDraft());
    (el('editor-import') as HTMLInputElement).disabled=editing;exportButton.disabled=editing;
    el('network-editor').classList.toggle('infrastructure-only',editing);
    el('editor-mode-description').textContent=editing?'Configuración de la vía y las señales del escenario temporal.':running?'Configura las llegadas y reproduce la circulación.':'Elige una geometría, añade participantes y configura sus señales.';
}
function showTemporal(){basic.leavePractice();advanced.suspend();el('legacy-workspace').hidden=true;el('editor-options').hidden=false;el('network-editor').hidden=true;view='temporal';hasTemporal=true;syncShell();temporal.show();showEditorInformation('temporal');preset.value='';document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode==='editor');b.setAttribute('aria-pressed',String(b.dataset.mode==='editor'));});}
function showStatic(){temporal.hide();view='static';advanced.openSimple();syncShell();report('Se conserva el borrador temporal, incluido su reloj.');}
function restoreStatic(){if(savedStatic){const draft=savedStatic;savedStatic=null;advanced.setInfrastructureOnly(false);advanced.importNetwork(draft);}}
function activateImported(){restoreStatic();temporalBase=JSON.stringify(advanced.getDraft());showTemporal();}
function activateTemporal(){
    if(view==='temporal'||view==='infrastructure')return;
    const source=advanced.getDraft(), key=JSON.stringify(source);
    if(hasTemporal&&temporalBase===key){showTemporal();return;}
    if(hasTemporal&&!window.confirm('La situación estática ha cambiado. ¿Crear una simulación a partir de ella y sustituir el borrador temporal anterior?'))return;
    try{temporal.loadCurrent(source);temporalBase=key;showTemporal();}catch(e){report('No se puede temporalizar esta situación: '+(e instanceof Error?e.message:String(e)),true);}
}
el('network-editor').addEventListener('change',()=>syncShell());
el('network-editor').addEventListener('click',()=>syncShell());
el('network-temporal').onclick=activateTemporal;
el('editor-static').onclick=()=>{if(view==='temporal')showStatic();};
el('temporal-recover').onclick=()=>{temporalBase=JSON.stringify(advanced.getDraft());showTemporal();report('Borrador temporal recuperado; el estático se conserva.');};
el('temporal-static-snapshot').onclick=()=>{try{const snapshot=temporal.getStaticSnapshot();if(!window.confirm('¿Sustituir el borrador estático por esta situación? Se conservará la simulación temporal completa.'))return;advanced.importNetwork(snapshot);temporalBase=JSON.stringify(advanced.getDraft());showStatic();report('Situación estática actualizada. Se conserva el borrador temporal.');}catch(e){report('No se puede representar como ejercicio estático: '+(e instanceof Error?e.message:String(e)),true);}};
el('temporal-edit-infrastructure').onclick=()=>{
    savedStatic=advanced.getDraft();temporal.hide();view='infrastructure';advanced.setInfrastructureOnly(true);advanced.importNetwork(temporal.getInfrastructure());syncShell();
};
el('temporal-infrastructure-cancel').onclick=()=>{restoreStatic();showTemporal();};
el('temporal-infrastructure-apply').onclick=()=>{try{temporal.applyInfrastructure(advanced.getDraft());restoreStatic();showTemporal();report('Configuración temporal actualizada.');}catch(e){report('No se ha aplicado el cambio: '+(e instanceof Error?e.message:String(e)),true);}};
preset.onchange=ev=>{
    const v=preset.value;if(!v||view==='infrastructure')return;
    if(v.startsWith('temporal-example')){
        if(hasTemporal&&!window.confirm('¿Sustituir el borrador temporal por este ejemplo?')){preset.value='';return;}
        temporal.loadExample(v);temporalBase=JSON.stringify(advanced.getDraft());showTemporal();
    }else{
        if(view==='temporal'){showStatic();preset.value=v;}
        staticPreset.call(preset,ev);syncShell();
    }
};
exportButton.onclick=ev=>{if(view==='temporal'){const action=el('temporal-export') as HTMLButtonElement;if(action.disabled)report('No se puede exportar: '+el('temporal-error').textContent,true);else action.click();}else if(view==='static')staticExport.call(exportButton,ev);};
toggle.onchange = () => {if(toggle.checked) advanced.openAdvanced(); else advanced.openSimple();syncShell();};
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => button.addEventListener('click',()=>{
    advanced.suspend();
    if(button.dataset.mode==='editor'){basic.leavePractice();if(view==='temporal')showTemporal();else{advanced.openSimple();syncShell();}}
    else temporal.hide();
}));
window.addEventListener('qpp-edit-case',event=>{const converted=copyBasicScenario((event as CustomEvent<Scenario>).detail);if(converted){restoreStatic();basic.leavePractice();advanced.importNetwork(converted);view='static';temporal.hide();syncShell();report('Situación copiada al editor.');}});
function importStatic(raw:string){
    const data:unknown=JSON.parse(raw);
    if(raw.length>100000)throw Error('Archivo demasiado grande.');
    let next:unknown, message:string;
    if(data&&typeof data==='object'&&'schemaVersion' in data){next=data;message='Situación importada en el editor.';}
    else{if(raw.length>30000)throw Error('Archivo básico demasiado grande.');const converted=copyBasicScenario(data as Scenario);if(!converted)throw Error('El archivo antiguo no se puede representar en el modelo de carriles. No se ha modificado el borrador.');next=converted;message='Archivo antiguo convertido al editor actual.';}
    advanced.importNetwork(next);basic.leavePractice();view='static';temporal.hide();syncShell();report(message);
}
const input = el('editor-import') as HTMLInputElement;
input.onchange = async () => {
    try {const file=input.files?.[0];if(!file)return;if(file.size>256000)throw Error('Archivo demasiado grande.');const raw=await file.text(),data=JSON.parse(raw);if(data?.format==='qpp-temporal'){temporal.openImported(raw);report('Simulación temporal importada.');}else importStatic(raw);}
    catch(e){report('No se pudo importar: '+(e instanceof Error?e.message:'JSON no válido.'),true);}finally{input.value='';}
};
if(location.hash.startsWith('#cruce=')){try{importStatic(decodeURIComponent(location.hash.slice(7)));}catch(e){basic.suspend();advanced.openSimple();report('Enlace no válido: '+(e instanceof Error?e.message:'formato no admitido'),true);}}
