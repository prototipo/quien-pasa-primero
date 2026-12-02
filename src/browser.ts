import * as engine from './index';
import { startNetworkEditor } from './ui/network-editor';
import { start } from './ui/controller';
import { copyBasicScenario } from './ui/editor-conversion';
import type { Scenario } from './domain/types';
// Compatibility for browser tests and existing educational integrations.
Object.assign(window, { Cruces: engine });
const basic = start();
const advanced = startNetworkEditor();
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
    if (!copy) { report('Este cruce básico no se puede copiar sin perder información o cambiar su solución. Tu borrador de red no se ha modificado.', true); return; }
    if (!confirm('¿Sustituir el borrador de red por una copia de la plantilla antigua?')) return;
    basic.suspend(); advanced.importNetwork(copy);
    report('Cruce básico copiado. El original se conserva.');
};
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => button.addEventListener('click',()=>{
    advanced.suspend();
    if(button.dataset.mode==='editor'){basic.suspend(); advanced.openSimple();}
}));
const input = document.getElementById('editor-import') as HTMLInputElement;
input.onchange = async () => {
    try {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 100000) throw Error('Archivo demasiado grande.');
        const data: unknown = JSON.parse(await file.text());
        if (data && typeof data === 'object' && 'schemaVersion' in data) {
            basic.suspend(); advanced.importNetwork(data);
            report('Situación importada en la configuración avanzada.');
        } else {
            if (file.size > 30000) throw Error('Archivo básico demasiado grande.');
            advanced.suspend(); basic.importScenario(data as Scenario);
            report('Situación importada en el editor de plantillas antiguas.');
        }
    } catch (e) {
        report('No se pudo importar: ' + (e instanceof Error ? e.message : 'JSON no válido.'), true);
    } finally { input.value = ''; }
};
