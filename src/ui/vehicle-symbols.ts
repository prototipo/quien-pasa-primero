import type { Kind } from '../domain/types';

// The body coordinate system points towards +y, as for the original cars.
// Two-wheel symbols are authored facing -y and rotated to match that convention.
function bicycle(col: string): string {
    return `<g stroke-linecap="round" stroke-linejoin="round">
        <rect class="bicycle-tire" x="-2.7" y="-25" width="5.4" height="18" rx="2.7" fill="#182e37" stroke="#e9f1ee" stroke-width="1.2"/>
        <rect class="bicycle-tire" x="-2.7" y="9" width="5.4" height="18" rx="2.7" fill="#182e37" stroke="#e9f1ee" stroke-width="1.2"/>
        <path d="M0 -19 V20 M-10 -13 H10" stroke="#edf1e8" stroke-width="2.3" fill="none"/>
        <path d="M-5 3 L-11 10 M5 3 L11 10" stroke="#263b45" stroke-width="5"/>
        <path d="M-10 10 h5 M10 10 h-5" stroke="#f3f1de" stroke-width="2"/>
        <path d="M-4 -5 L-10 -13 M4 -5 L10 -13" stroke="#edc39a" stroke-width="3.5"/>
        <rect x="-6" y="-7" width="12" height="16" rx="4" fill="${col}" stroke="white" stroke-width="1.3"/>
        <ellipse cx="0" cy="-10" rx="5.5" ry="6.5" fill="#f2f1e7" stroke="#203941" stroke-width="1.3"/>
        <path d="M-2 -15 V-7 M2 -15 V-7" stroke="#687b80" stroke-width="1.3"/>
    </g>`;
}
function motorcycle(col: string): string {
    return `<g class="motorcycle-symbol" transform="rotate(180)" stroke-linecap="round" stroke-linejoin="round">
        <rect class="motorcycle-tire" x="-5.8" y="-29" width="11.6" height="19" rx="5" fill="#19282f" stroke="#c7d4d7" stroke-width="1.3"/>
        <rect class="motorcycle-tire" x="-7" y="12" width="14" height="17" rx="5" fill="#19282f" stroke="#c7d4d7" stroke-width="1.3"/>
        <path d="M-5 -20 L-12 -10 L-10 8 L-7 23 H7 L10 8 L12 -10 L5 -20Z" fill="#253740" stroke="#f4f4ed" stroke-width="1.3"/>
        <path class="motorcycle-tank" d="M-6 -16 Q-11 -7 -8 3 L0 8 L8 3 Q11 -7 6 -16Z" fill="${col}" stroke="#152831" stroke-width="1.4"/>
        <rect x="-5" y="7" width="10" height="13" rx="3" fill="#1d2b33"/>
        <path d="M-7 12 L-12 15 M7 12 L12 15" stroke="#b6c8cc" stroke-width="4"/>
        <path d="M-10 -7 L-14 -14 M10 -7 L14 -14" stroke="#dae2e3" stroke-width="2"/>
        <ellipse cx="-15" cy="-15" rx="3.5" ry="2.5" fill="#263a43" stroke="#f4f4ed"/>
        <ellipse cx="15" cy="-15" rx="3.5" ry="2.5" fill="#263a43" stroke="#f4f4ed"/>
        <path d="M-5 1 L-12 -8 M5 1 L12 -8" stroke="#253b4a" stroke-width="5"/>
        <rect x="-8" y="-1" width="16" height="15" rx="5" fill="${col}" stroke="#e6edf0" stroke-width="1.2"/>
        <ellipse class="full-face-helmet" cy="-5" rx="7.5" ry="8.5" fill="#283743" stroke="#e5edf1" stroke-width="1.5"/>
        <path d="M-5 -10 Q0 -15 5 -10" stroke="#91c1dc" stroke-width="3" fill="none"/>
        <path d="M-4 -20 H4" stroke="#fff4bc" stroke-width="4"/>
        <path d="M-4 23 H4" stroke="#ff625c" stroke-width="3"/>
    </g>`;
}
function ambulance(urgent: boolean): string {
    return `<g class="ambulance-symbol" data-service="${urgent ? 'urgent' : 'ordinary'}">
        <rect x="-14" y="-32" width="30" height="65" rx="5" fill="#1f2c2d" opacity=".4" transform="translate(2 2)"/>
        <path d="M-15 -24 V-13 M15 -24 V-13 M-15 13 V24 M15 13 V24" stroke="#1c2930" stroke-width="5" stroke-linecap="round"/>
        <path d="M-13 -32 H13 Q16 -32 16 -28 V22 Q16 32 8 33 H-8 Q-16 32 -16 22 V-28 Q-16 -32 -13 -32Z" fill="#f9f9ee" stroke="#24383a" stroke-width="1.6"/>
        <rect x="-13" y="-29" width="26" height="39" rx="2" fill="#f4f6ed" stroke="#9caeae" stroke-width="1"/>
        <path d="M-13 -28 V9 M13 -28 V9" stroke="#e2d832" stroke-width="4"/>
        <path d="M-12 -26 H12 M-12 -21 H12" stroke="#e2d832" stroke-width="3"/>
        <path d="M-10 -32 L-4 -26 M0 -32 L6 -26 M10 -32 L14 -28" stroke="#b94a36" stroke-width="2.5"/>
        <g class="medical-symbol" transform="translate(0 -10)" stroke="#18588c" stroke-width="4" stroke-linecap="butt"><path d="M0 -9 V9 M-7.8 -4.5 L7.8 4.5 M-7.8 4.5 L7.8 -4.5"/></g>
        <text transform="translate(0 5)" text-anchor="middle" font-size="6" font-weight="800" fill="#184b73">112</text>
        <rect class="ambulance-beacon" x="-13" y="10" width="26" height="6" rx="2" fill="${urgent ? '#169fff' : '#667b88'}" stroke="#203d50" stroke-width="1"/>
        ${urgent ? '<path class="emergency-rays" d="M-20 8 L-24 5 M-20 13 H-26 M20 8 L24 5 M20 13 H26" stroke="#6bdcff" stroke-width="3" stroke-linecap="round"/><path d="M-10 12 H-2 M2 12 H10" stroke="#d7f6ff" stroke-width="2"/>' : ''}
        <path d="M-11 18 H11 L9 26 H-9Z" fill="#283d48"/>
        <path d="M-10 30 H-5 M5 30 H10" stroke="#fff5bd" stroke-width="3"/>
        <path d="M-10 -30 H-5 M5 -30 H10" stroke="#e04b43" stroke-width="2"/>
    </g>`;
}
/** Only appearance: these symbols never determine the kind or priority. */
export function specialVehicleSymbol(kind: Kind, col: string): string | undefined {
    if (kind === 'moto') return motorcycle(col);
    if (kind === 'ambulance' || kind === 'urgent') return ambulance(kind === 'urgent');
    if (kind === 'bike' || kind === 'cycle' || kind === 'group') {
        return `<g class="bicycle-symbol" transform="rotate(180)">${bicycle(col)}${kind === 'group' ? `<g class="bicycle-follower" transform="translate(0 44) scale(.55)">${bicycle(col)}</g>` : ''}</g>`;
    }
    return undefined;
}

export function pedestrianSymbol(col:string):string {return `<g class="pedestrian-symbol" transform="rotate(180) scale(1.12)" stroke-linecap="round" stroke-linejoin="round"><path d="M0 5 L-7 18 M0 5 L8 17 M-5 -3 L-12 5 M5 -3 L12 -8" stroke="#152e38" stroke-width="7"/><path d="M0 5 L-7 18 M0 5 L8 17" stroke="#e9edf0" stroke-width="4"/><path d="M-5 -3 L-12 5 M5 -3 L12 -8" stroke="#edc39a" stroke-width="4"/><rect x="-7" y="-7" width="14" height="15" rx="4" fill="${col}" stroke="white" stroke-width="1.5"/><circle cy="-13" r="6" fill="#edc39a" stroke="#243b38" stroke-width="1.5"/><path d="M-6 -14 Q0 -22 6 -14" fill="#34413c"/></g>`;}
