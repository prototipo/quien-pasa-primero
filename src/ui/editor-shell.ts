/** The network editor has two views of one draft. Legacy templates are explicit compatibility mode. */
type View = 'classic' | 'random' | 'challenge' | 'basic' | 'network-simple' | 'advanced';
const el = (id: string) => document.getElementById(id)!;
export function showEditorInformation(view: 'static' | 'temporal' | null): void {
    el('editor-information').hidden = view === null;
    el('editor-information-static').hidden = view !== 'static';
    el('editor-information-temporal').hidden = view !== 'temporal';
    el('editor-status').textContent = '';
    el('editor-action-error').textContent = '';
}
export function showEditorView(view: View): void {
    const legacy = view === 'basic', advanced = view === 'advanced', network = advanced || view === 'network-simple';
    const editing = legacy || network;
    el('editor-options').hidden = !editing;
    el('legacy-workspace').hidden = network;
    el('network-editor').hidden = !network;
    el('temporal-dialog').hidden = true;
    el('network-preset').closest('label')!.hidden=legacy;
    el('network-editor').classList.toggle('network-simple',view === 'network-simple');
    (el('network-open') as HTMLInputElement).checked = advanced;
    (el('network-open') as HTMLInputElement).disabled = legacy;
    el('editor-mode-description').textContent = legacy ? 'Editor de plantillas anteriores. Se conserva para importar y editar situaciones antiguas.' : 'Elige una geometría, añade participantes y configura sus señales.';
    el('editor-mode-note').hidden = !legacy;
    el('editor-mode-note').textContent = legacy ? 'El borrador de compatibilidad es independiente. Puedes trasladarlo a la red si se conservan las decisiones.' : 'Las opciones avanzadas muestran controles adicionales del mismo escenario. No se crea otro borrador.';
    for (const id of ['network-temporal','network-export']) el(id).hidden=legacy;
    showEditorInformation(network ? 'static' : null);
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => {
        const active = button.dataset.mode === (editing ? 'editor' : view);
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
}
