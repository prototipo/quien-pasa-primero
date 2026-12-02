/** Static elements in index.html. Fail clearly if a required element is missing. */
interface Elements {
    "score": HTMLElement;
    "kicker": HTMLElement;
    "title": HTMLElement;
    "description": HTMLElement;
    "navigation": HTMLElement;
    "scene": HTMLElement;
    "phase-clock": HTMLElement;
    "clock-value": HTMLElement;
    "clock-toggle": HTMLButtonElement;
    "clock-reset": HTMLButtonElement;
    "advance-phase": HTMLButtonElement;
    "replay": HTMLButtonElement;
    "challenge-status": HTMLElement;
    "cars": HTMLElement;
    "order": HTMLElement;
    "uncertain": HTMLInputElement;
    "check": HTMLButtonElement;
    "reveal": HTMLButtonElement;
    "reset": HTMLButtonElement;
    "hint": HTMLButtonElement;
    "feedback": HTMLElement;
    "editor": HTMLElement;
    "share": HTMLButtonElement;
    "shape": HTMLSelectElement;
    "standard-config": HTMLLabelElement;
    "phase": HTMLSelectElement;
    "extension-config": HTMLElement;
    "extension-variant": HTMLSelectElement;
    "extension-dir": HTMLSelectElement;
    "extension-seconds-label": HTMLLabelElement;
    "extension-seconds": HTMLInputElement;
    "round-config": HTMLElement;
    "round-dir": HTMLSelectElement;
    "round-maneuver": HTMLSelectElement;
    "round-sign": HTMLSelectElement;
    "extra-config": HTMLElement;
    "agent": HTMLSelectElement;
    "crossing-kind": HTMLSelectElement;
    "crossing-dir": HTMLSelectElement;
    "preset": HTMLSelectElement;
    "lane-config": HTMLElement;
    "lane-cars": HTMLElement;
    "jam-config": HTMLElement;
    "jam-exits": HTMLElement;
    "approaches": HTMLElement;
    "editor-error": HTMLElement;
    "solve-editor": HTMLButtonElement;
    "export": HTMLButtonElement;
    "clear-score": HTMLButtonElement;
 }
export function element<K extends keyof Elements>(id: K): Elements[K] {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing UI element: ${id}`);
    return node as Elements[K];
}
export function optional<T extends Element>(id: string): T | null {
    return document.getElementById(id) as T | null;
}
