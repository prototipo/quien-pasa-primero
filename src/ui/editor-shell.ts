/** The network editor has two views of one draft. Legacy templates are explicit compatibility mode. */
type View = 'classic' | 'random' | 'challenge' | 'basic' | 'network-simple' | 'advanced';
const el = (id: string) => document.getElementById(id)!;
export function showEditorView(view: View): void {
    const legacy = view === 'basic', advanced = view === 'advanced', network = advanced || view === 'network-simple';
    const editing = legacy || network;
    el('editor-options').hidden = !editing;
    el('legacy-workspace').hidden = network;
    el('network-editor').hidden = !network;
    el('network-editor').classList.toggle('network-simple',view === 'network-simple');
    (el('network-open') as HTMLInputElement).checked = advanced;
    (el('network-open') as HTMLInputElement).disabled = legacy;
    el('editor-mode-description').textContent = legacy ? 'Editor de plantillas anteriores. Se conserva para importar y editar situaciones antiguas.' : advanced ? 'Configura los detalles de la geometría, señalización, participantes, estado de la vía y visualización.' : 'Elige una geometría, añade participantes y configura sus señales. Puedes ampliar las opciones sin cambiar de situación.';
    el('editor-mode-note').hidden = !editing;
    el('editor-mode-note').textContent = legacy ? 'El borrador de compatibilidad es independiente. Puedes trasladarlo a la red si se conservan las decisiones.' : 'Las opciones avanzadas muestran controles adicionales del mismo escenario. No se crea otro borrador.';
    el('copy-basic').hidden = !legacy;
    for (const id of ['network-temporal','network-export','network-random','network-random-users','network-random-regulated','network-random-remaining']) el(id).hidden=legacy;
    el('legacy-editor-toggle').textContent = legacy ? 'Volver al editor de red' : 'Editor de plantillas antiguas';
    el('legacy-editor-toggle').dataset.legacy = String(legacy);
    el('editor-status').textContent = '';
    delete el('editor-status').dataset.error;
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => {
        const active = button.dataset.mode === (editing ? 'editor' : view);
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
}
