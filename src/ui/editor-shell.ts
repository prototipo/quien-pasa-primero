/** A single editor entry in the main menu; only one workspace is visible. */
type View = 'classic' | 'random' | 'challenge' | 'basic' | 'advanced';
const el = (id: string) => document.getElementById(id)!;
export function showEditorView(view: View): void {
    const editing = view === 'basic' || view === 'advanced';
    const advanced = view === 'advanced';
    el('editor-options').hidden = !editing;
    el('legacy-workspace').hidden = advanced;
    el('network-editor').hidden = !advanced;
    (el('network-open') as HTMLInputElement).checked = advanced;
    el('editor-mode-description').textContent = advanced
        ? 'Configura cada acceso y carril, sus señales y los movimientos permitidos.'
        : 'Elige un tipo de cruce, coloca los vehículos y configura las señales.';
    el('editor-mode-note').hidden = !advanced;
    el('copy-basic').hidden = !advanced;
    el('editor-status').textContent = '';
    delete el('editor-status').dataset.error;
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => {
        const active = button.dataset.mode === (editing ? 'editor' : view);
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
}
