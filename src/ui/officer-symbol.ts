import type { Agent } from '../domain/types';
export function officerSymbol(agent: Agent): string {
    if (agent==='none') return '';
            const angle = agent === 'ns' ? 90 : 0;
            let officer = `<g class="officer-symbol" transform="rotate(${angle}) scale(1.12)" stroke-linecap="round" stroke-linejoin="round"><path d="${agent === 'all' ? 'M8 -3 L17 -12 L17 -30 M-8 -3 L-12 11' : 'M-8 -3 H-30 M8 -3 H30'}" stroke="#223845" stroke-width="10"/><path d="${agent === 'all' ? 'M8 -3 L17 -12 L17 -30 M-8 -3 L-12 11' : 'M-8 -3 H-30 M8 -3 H30'}" stroke="#e9e56a" stroke-width="6"/><path d="M-5 8 L-7 22 M5 8 L7 22" stroke="#b1c2cb" stroke-width="7"/><path d="M-5 8 L-7 22 M5 8 L7 22" stroke="#213e52" stroke-width="4.5"/><path d="M-9 -6 L-7 9 H7 L9 -6 Z" fill="#28475f" stroke="#f3f5e9" stroke-width="1"/><path d="M-6 -4 H6 V4 H-6Z" fill="#e6e75c"/><circle cy="-13" r="6" fill="#edc39a" stroke="#263c54" stroke-width="1"/><path d="M-7 -16 Q0 -23 7 -16 V-13 H-7Z" fill="#263c54" stroke="#f1f3eb" stroke-width="1"/><path d="M-7 -13 H7" stroke="#202b35" stroke-width="2"/></g><text y="${agent === 'ns' ? 45 : 40}" class="signal-label" text-anchor="middle">${agent === 'all' ? 'BRAZO ALTO · ALTO' : 'AGENTE'}</text>`;
            if (agent === 'all')
                officer = '<circle r="35" fill="none" stroke="#ffe0a2" stroke-width="2" stroke-dasharray="4 5"/>' + officer;
    return officer;
}
