import { startTemporalEditor } from './ui/temporal-editor';
import * as engine from './play-api';
import { startNetworkEditor } from './ui/network-editor';
import { start } from './ui/controller';
import { projectScenario as copyBasicScenario } from './ui/scenario-projection';
import type { Scenario } from './domain/types';
// Compatibility for browser tests and existing educational integrations.
Object.assign(window, { Cruces: engine });
const basic = start();
const advanced = startNetworkEditor();
const temporal=startTemporalEditor(advanced.getDraft, importStatic);
const toggle = document.getElementById('network-open') as HTMLInputElement;
const status = document.getElementById('editor-status')!;

function report(message: string, error = false) {
    status.textContent = message;
    status.dataset.error = String(error);
}
toggle.onchange = () => {
    basic.suspend(); advanced.suspend();
    if (toggle.checked) advanced.openAdvanced(); else advanced.openSimple();
};
const legacyToggle = document.getElementById('legacy-editor-toggle')!;
legacyToggle.onclick = () => {
    if (legacyToggle.dataset.legacy === 'true') { basic.suspend(); advanced.openSimple(); }
    else { advanced.suspend(); basic.openBasic(); }
};
document.getElementById('copy-basic')!.onclick = () => {
    const copy = copyBasicScenario(basic.getDraft());
    if (!copy) { report('Este cruce básico no se puede copiar sin perder información. Tu borrador de red no se ha modificado.', true); return; }
    if (!confirm('¿Sustituir el borrador de red por una copia de la plantilla antigua?')) return;
    basic.suspend(); advanced.importNetwork(copy);
    report('Cruce básico copiado. El original se conserva.');
};
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => button.addEventListener('click',()=>{
    advanced.suspend();
    if(button.dataset.mode==='editor'){basic.suspend(); advanced.openSimple();}
}));
function importStatic(raw:string){
    const data:unknown=JSON.parse(raw);
    if(raw.length>100000)throw Error('Archivo demasiado grande.');
    if(data&&typeof data==='object'&&'schemaVersion' in data){
        basic.suspend();advanced.importNetwork(data);report('Situación importada en la configuración avanzada.');
    }else{
        if(raw.length>30000)throw Error('Archivo básico demasiado grande.');
        if(!copyBasicScenario(data as Scenario))throw Error('El archivo antiguo no se puede representar en el modelo de carriles. No se ha modificado el borrador.');
        advanced.suspend();basic.importScenario(data as Scenario);report('Situación importada en el editor de plantillas antiguas.');
    }
}
const input = document.getElementById('editor-import') as HTMLInputElement;
input.onchange = async () => {
    try {
        const file=input.files?.[0];if(!file)return;
        if(file.size>256000)throw Error('Archivo demasiado grande.');
        const raw=await file.text(),data=JSON.parse(raw);
        if(data?.format==='qpp-temporal'){temporal.openImported(raw);report('Simulación temporal importada.');}
        else importStatic(raw);
    }catch(e){report('No se pudo importar: '+(e instanceof Error?e.message:'JSON no válido.'),true);}
    finally{input.value='';}
};
