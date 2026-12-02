import * as engine from './index';
import { startNetworkEditor } from './ui/network-editor';
import { start } from './ui/controller';
import { copyBasicCrossing } from './ui/editor-conversion';
import type { Scenario } from './domain/types';
// Compatibility for browser tests and existing educational integrations.
Object.assign(window, { Cruces: engine });
const basic = start();
const advanced = startNetworkEditor();
const toggle = document.getElementById('network-open') as HTMLInputElement;
const status = document.getElementById('editor-status')!;
let openedAdvanced = false;
function report(message: string, error = false) {
    status.textContent = message;
    status.dataset.error = String(error);
}
toggle.onchange = () => {
    if (!toggle.checked) { advanced.suspend(); basic.openBasic(); return; }
    basic.suspend();
    advanced.openAdvanced();
    if (!openedAdvanced) {
        const copy = copyBasicCrossing(basic.getDraft());
        if (copy) { advanced.importNetwork(copy); report('Se ha copiado el cruce básico. Puedes cambiar los carriles sin perder el borrador original.'); }
        else report('Esta situación no se puede trasladar al modo avanzado. Se ha abierto un ejemplo sin modificar tu borrador básico.');
        openedAdvanced = true;
    }
};
document.getElementById('copy-basic')!.onclick = () => {
    const copy = copyBasicCrossing(basic.getDraft());
    if (!copy) { report('Este cruce básico no se puede copiar sin perder información o cambiar su solución. Tu borrador avanzado no se ha modificado.', true); return; }
    if (!confirm('¿Sustituir el borrador avanzado por una copia del cruce básico?')) return;
    advanced.importNetwork(copy);
    report('Cruce básico copiado. El original se conserva.');
};
document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', advanced.suspend));
const input = document.getElementById('editor-import') as HTMLInputElement;
input.onchange = async () => {
    try {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 100000) throw Error('Archivo demasiado grande.');
        const data: unknown = JSON.parse(await file.text());
        if (data && typeof data === 'object' && 'schemaVersion' in data) {
            basic.suspend(); advanced.importNetwork(data); openedAdvanced = true;
            report('Situación importada en la configuración avanzada.');
        } else {
            if (file.size > 30000) throw Error('Archivo básico demasiado grande.');
            advanced.suspend(); basic.importScenario(data as Scenario);
            report('Situación importada en la configuración básica.');
        }
    } catch (e) {
        report('No se pudo importar: ' + (e instanceof Error ? e.message : 'JSON no válido.'), true);
    } finally { input.value = ''; }
};
