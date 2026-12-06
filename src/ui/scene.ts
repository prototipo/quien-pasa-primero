import { arrowHead } from './route-graphics';
import { drawing } from './network-scene';
import { projectScenario as copyBasicScenario, crossingForDisplay } from './scenario-projection';
import { roadworkBarrier } from './roadwork-symbol';
import { roundRoads } from './round-roads';
import * as E from "../play-api";
import { esc } from "./helpers";
import { participant } from "./labels";
import { displayRoute } from "./display-route";
import { officerSymbol } from "./officer-symbol";
import { specialVehicleSymbol } from "./vehicle-symbols";
import type { Scenario } from "../domain/types";
export function sceneMarkup(s: Scenario, mode: string) {
    const special=E.isRound(s)||!!s.extension&&['merge','change','narrow','rail'].includes(s.extension.type);
    // All supported crossings use the editor's renderer, including legacy play modes.
    // Preserve the historical fallback for incomplete or invalid template drafts.
    const converted=special?copyBasicScenario(s):crossingForDisplay(s);
    if(converted){
        const drop=mode==='editor'&&!s.extension&&!special&&!E.twoLanes(s)&&!s.phasePlan&&!s.skew;
        return drawing(converted,false,[],true,drop);
    }
    const dirs = [0, 1, 2, 3].filter(d => d !== s.missing);
    const grass = '#b8cdb2', road = '#485459', edge = '#e4e6d9';
    let svg = `<svg viewBox="-255 -230 510 460" role="group" aria-label="Vista aérea de la intersección" xmlns="http://www.w3.org/1660/svg"><defs><pattern id="grass" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".8" fill="#8ba38a" opacity=".4"/></pattern>${s.cars.map(c => `<marker id="arrow${c.id}" markerUnits="userSpaceOnUse" markerWidth="15" markerHeight="13" refX="13" refY="6.5" orient="auto"><path d="M1 1L13 6.5L1 12Z" fill="${E.COLORS[c.id.charCodeAt(0) - 65]}" stroke="#faf8eb" stroke-width="1.1" stroke-linejoin="round"/></marker>`).join('')}</defs><rect x="-1660" y="-1660" width="3320" height="3320" fill="${grass}"/><rect x="-1660" y="-1660" width="3320" height="3320" fill="url(#grass)"/>`;
    if (s.skew)
        svg += '<g transform="matrix(1 0 .30 1 0 0)">';
    let officer = '';
    const ext = s.extension;
    if (ext && ['merge', 'change', 'narrow', 'rail'].includes(ext.type)) {
        const { type, variant, d } = ext;
        svg += `<g transform="rotate(${90 * d})">`;
        if (type === 'merge' || type === 'change') {
            svg += `<rect x="-66" y="-1660" width="${type === 'merge' ? 66 : 132}" height="3320" fill="${road}"/><path d="M0 -1660 V1660" stroke="white" stroke-width="3"/><path d="M-33 -1660 V1660 ${type === 'change' ? 'M33 -1660 V1660' : ''}" stroke="white" stroke-width="2" stroke-dasharray="12 9"/>`;
            if (type === 'merge')
                svg += `<path d="M-105 -1660 H-66 V40 L-105 -90Z" fill="${road}"/><path d="M-66 -1660 V-90" stroke="white" stroke-width="2" stroke-dasharray="9 6"/><path d="M-105 -90 L-66 40" stroke="white" stroke-width="2"/>`;
        }
        if (type === 'narrow') {
            svg += `<path d="M-48 -1660 H48 V-100 L20 -65 V65 L48 100 V1660 H-48 V100 L-20 65 V-65 L-48 -100Z" fill="${road}" stroke="${edge}" stroke-width="3"/><path d="M0 -1660 V-105 M0 105 V1660" stroke="white" stroke-dasharray="10 8" stroke-width="2"/><rect x="-55" y="-65" width="30" height="130" rx="4" fill="#b88c57"/><rect x="25" y="-65" width="30" height="130" rx="4" fill="#b88c57"/>`;
            if (variant.startsWith('work'))
                svg += `${[-32,32].flatMap(x=>[-73,73].map(y=>roadworkBarrier(`legacy-${x}-${y}`,x,y,0))).join('')}<text x="78" y="0" class="signal-label">OBRAS · PASO ${variant.at(-1)}</text>`;
            if (variant === 'slope')
                svg += '<text x="75" y="0" class="signal-label">8 %</text>';
        }
        if (type === 'rail') {
            svg += `<rect x="-45" y="-1660" width="90" height="3320" fill="${road}" stroke="${edge}" stroke-width="3"/><path d="M0 -1660 V-42 M0 42 V1660" stroke="white" stroke-dasharray="12 9" stroke-width="2"/><path d="M-1660 0 H1660" stroke="#827869" stroke-width="42"/>${Array.from({ length: 167 }, (_, i) => `<rect x="${-1660 + i * 20}" y="-19" width="5" height="38" fill="#514a42"/>`).join('')}<path d="M-1660 -12 H1660 M-1660 12 H1660" stroke="#d3d5d6" stroke-width="4"/>`;
            for (const r of [0, 180])
                svg += `<g transform="rotate(${r})"><rect x="-49" y="-48" width="8" height="12" fill="#555"/><path d="M-45 -42 ${variant === 'closed' ? 'H0' : variant === 'moving' ? 'L-15 -75' : 'V-100'}" stroke="white" stroke-width="7"/><path d="M-45 -42 ${variant === 'closed' ? 'H0' : variant === 'moving' ? 'L-15 -75' : 'V-100'}" stroke="#bf302d" stroke-width="7" stroke-dasharray="10 10"/></g>`;
            if (variant === 'jam')
                svg += '<rect x="-40" y="45" width="36" height="90" fill="#d5a248"/><text x="-50" y="100" class="signal-label" text-anchor="end">RETENCIÓN</text>';
        }
        svg += '</g>';
    }
    else if (E.isRound(s)) {
        const outer = s.round === 2 ? 108 : 99, inner = s.round === 2 ? 50 : 58;
        svg+=roundRoads(dirs,outer,inner,45,road,edge,grass);
        if (s.round === 2)
            svg += '<circle r="73" fill="none" stroke="#e9e9d8" stroke-width="2" stroke-dasharray="12 9"/>';
        svg += `<text text-anchor="middle" y="-5" class="direction-label">GLORIETA</text><text text-anchor="middle" y="12" class="signal-label">${s.round} carril(es)</text>`;
        for (const d of (s.roundMode === 'multi' ? [s.cars[0].dir, s.cars[2].dir] : [s.cars[0].dir])) {
            const stop = s.controls[d].sign === 'stop';
            if (s.controls[d].sign !== 'none')
                svg += `<g transform="rotate(${d * 90})"><path d="M-43 -119 H-2" stroke="white" stroke-width="3" ${stop ? '' : 'stroke-dasharray="7 5"'}/></g>`;
            const a = d * Math.PI / 2, x = Math.round(-65 * Math.cos(a) + 135 * Math.sin(a)), y = Math.round(-65 * Math.sin(a) - 135 * Math.cos(a));
            if (s.controls[d].sign !== 'none')
                svg += `<g transform="translate(${x} ${y})">${stop ? '<path d="M-8 -18H8L18 -8V8L8 18H-8L-18 8V-8Z" fill="#be3030" stroke="white" stroke-width="2"/><text y="3" text-anchor="middle" font-size="9" fill="white">STOP</text>' : '<path d="M-19 -14H19L0 19Z" fill="white" stroke="#ce3838" stroke-width="5" stroke-linejoin="round"/>'}</g>`;
        }
    }
    else {
        for (const width of [144, 130]) {
            const color = width === 144 ? edge : road;
            svg += `<rect x="${-width / 2}" y="${-width / 2}" width="${width}" height="${width}" fill="${color}" rx="${width === 144 ? 8 : 0}"/>`;
            for (const d of dirs)
                svg += `<rect transform="rotate(${90 * d})" x="${-width / 2}" y="-1910" width="${width}" height="${1910 - width / 2 + 3}" fill="${color}"/>`;
        }
        for (const d of dirs) {
            const ctrl = s.controls[d];
            if (ctrl.unpaved)
                svg += `<rect transform="rotate(${d * 90})" x="-65" y="-1910" width="130" height="1845" fill="#9e7a54"/><text transform="rotate(${d * 90})" x="8" y="-214" class="signal-label">TIERRA</text>`;
            svg += `<g transform="rotate(${d * 90})"><path d="M0 -1910 V-67" stroke="#e9e9d8" stroke-width="2" stroke-dasharray="13 10"/>${(['stop', 'yield'].includes(ctrl.sign) || !['none', 'off'].includes(ctrl.light)) ? `<path d="M-61 -79 H-3" stroke="white" stroke-width="3" ${ctrl.sign === 'yield' ? 'stroke-dasharray="8 5"' : ''}/>` : ''}<path d="M-21 -199 V-211 M-27 -205 L-21 -211 L-15 -205" stroke="#bec7c6" stroke-width="2" fill="none" opacity=".75" transform="rotate(180 -21 -205)"/></g>`;
            const a = d * Math.PI / 2, rot = (x: number, y: number) => [Math.round(x * Math.cos(a) - y * Math.sin(a)), Math.round(x * Math.sin(a) + y * Math.cos(a))];
            let [x, y] = rot(-95, -104);
            if (ctrl.sign !== 'none') {
                const sym = ctrl.sign === 'stop' ? '<path d="M-10 -23H10L23 -10V10L10 23H-10L-23 10V-10Z" fill="#c73635" stroke="white" stroke-width="2.5"/><text y="4" fill="white" font-size="11" font-weight="900" text-anchor="middle">STOP</text>' : ctrl.sign === 'yield' ? '<path d="M-23 -17H23L0 23Z" fill="#fff" stroke="#d13c35" stroke-width="6" stroke-linejoin="round"/>' : '<path d="M0 -23L23 0L0 23L-23 0Z" fill="#fff" stroke="#485459" stroke-width="1"/><path d="M0 -16L16 0L0 16L-16 0Z" fill="#f2cb44"/>';
                svg += `<g transform="translate(${x} ${y})">${sym}</g>`;
            }
            if (ctrl.light !== 'none') {
                [x, y] = rot(-95, -170);
                svg += `<g transform="translate(${x} ${y})"><rect x="-12" y="-29" width="24" height="58" rx="6" fill="#23312f" stroke="#e7ece5" stroke-width="1.2"/>${(['red', 'amber', 'green'] as const).map((l, i) => `<circle cx="0" cy="${(i - 1) * 17}" r="7" fill="${ctrl.light === l || ctrl.light === 'flash' && l === 'amber' || ctrl.light === 'redRight' && l === 'red' ? { red: '#fa544f', amber: '#ffd64d', green: '#56ec83' }[l] : '#58635d'}" ${ctrl.light === 'flash' && l === 'amber' ? 'stroke="#fff1a7" stroke-width="2"' : ''}/>`).join('')}${ctrl.light === 'redRight' ? `<rect x="15" y="6" width="20" height="20" rx="4" fill="#23312f"/><path d="M19 16 H31 M26 11 L31 16 L26 21" fill="none" stroke="#56ec83" stroke-width="2.5"/><text x="25" y="39" class="signal-label" text-anchor="middle">GIRO D.</text>` : ''}${ctrl.light === 'flash' ? '<text x="0" y="42" class="signal-label" text-anchor="middle">INTERM.</text>' : ''}${ctrl.light === 'off' ? '<text x="0" y="42" class="signal-label" text-anchor="middle">APAGADO</text>' : ''}</g>`;
            }
            [x, y] = rot(85, -207);
            svg += `<text x="${x}" y="${y}" class="direction-label" text-anchor="middle">${E.DIR[d]}</text>`;
        }
        if (E.twoLanes(s) && ext?.type !== 'turn')
            for (const d of dirs)
                svg += `<g transform="rotate(${90 * d})"><path d="M-33 -300 V-67 M33 -300 V-67" stroke="#e9e9d8" stroke-width="2" stroke-dasharray="12 9"/><path d="M-17 -100 v16 m-5 -6 5 6 5 -6 M-49 -100 v16 m-5 -6 5 6 5 -6" stroke="white" stroke-width="2" fill="none"/></g>`;
        if (ext?.type === 'turn')
            for (const d of dirs) {
                svg += `<g transform="rotate(${90 * d})"><path d="M-33 -300 V-67 M33 -300 V-67" stroke="#e9e9d8" stroke-width="2" stroke-dasharray="12 9"/>${d === ext.d && ext.variant === 'left' ? '<path d="M-17 -100 v10 h8 m-5 -5 5 5 -5 5 M-49 -100 v16 m-5 -6 5 6 5 -6" stroke="white" fill="none" stroke-width="2"/>' : d === ext.d && ext.variant === 'right' ? '<path d="M-49 -100 v10 h-8 m5 -5 -5 5 5 5 M-17 -100 v16 m-5 -6 5 6 5 -6" stroke="white" fill="none" stroke-width="2"/>' : ''}</g>`;
            }
        for (const c of s.cars.filter(c => E.kind(c) === 'tram'))
            svg += `<g transform="rotate(${c.dir * 90})"><path d="M-34 -300 V300 M-10 -300 V300" stroke="#c2c7cb" stroke-width="3"/></g>`;
        for (const d of s.blockedExits || [])
            svg += `<g transform="rotate(${90 * d})"><rect x="4" y="-213" width="58" height="115" rx="4" fill="#d5a248" opacity=".8"/>${[-125, -177].map(y => `<rect x="12" y="${y - 20}" width="23" height="40" rx="4" fill="#685b50" stroke="white"/>`).join('')}<text x="33" y="-94" text-anchor="middle" class="signal-label">RETENCIÓN</text></g>`;
        for (const c of s.cars.filter(c => E.crossing(c) && E.kind(c) !== 'pedTurn')) {
            svg += `<g transform="rotate(${c.dir * 90})">${E.kind(c) === 'ped' ? Array.from({ length: 10 }, (_, i) => `<rect x="${-60 + i * 13}" y="-119" width="7" height="18" fill="#fff"/>`).join('') : '<path d="M-65 -120 H65 M-65 -100 H65" stroke="white" stroke-width="4" stroke-dasharray="7 6"/>'}</g>`;
        }
        if (s.agent && s.agent !== 'none') {
            officer = officerSymbol(s.agent);
        }
    }
    for (const c of s.cars) {
        if (!dirs.includes(c.dir) || !Object.hasOwn(E.TURNS, c.turn) || !E.crossing(c) && !dirs.includes(E.destination(c.dir, c.turn)))
            continue;
        const g = displayRoute(c, s), col = E.COLORS[c.id.charCodeAt(0) - 65];
        // Legacy crossing paths end in a straight segment. Preserve the full animation path,
        // but shorten both painted strokes before adding the independent arrowhead.
        const last=g.path.match(/L\s+(-?[\d.]+)\s+(-?[\d.]+)\s*$/);
        const before=last?g.path.slice(0,last.index).trim().match(/(-?[\d.]+)\s+(-?[\d.]+)$/):null;
        if(!E.isRound(s)&&!['merge','change','narrow','rail'].includes(ext?.type??'')&&last&&before){
            const tip:[number,number]=[Number(last[1]),Number(last[2])],prev:[number,number]=[Number(before[1]),Number(before[2])];
            const length=Math.hypot(tip[0]-prev[0],tip[1]-prev[1]);
            const cut=Math.min(9,length*.8),end=[tip[0]-(tip[0]-prev[0])*cut/length,tip[1]-(tip[1]-prev[1])*cut/length];
            const body=g.path.slice(0,last.index)+`L ${end.join(' ')}`;
            svg+=`<path id="route-${c.id}" class="path-arrow" d="${g.path}" fill="none" stroke="none"/><path class="path-arrow" data-cross-route-outline="${c.id}" d="${body}" fill="none" stroke="#faf8eb" stroke-width="5.2" opacity=".84" stroke-linecap="round"/><path class="path-arrow" data-cross-route="${c.id}" d="${body}" fill="none" stroke="${col}" stroke-width="3.1" stroke-dasharray="7 4" stroke-linecap="round"/>`+arrowHead([prev,tip],col,12,5.5,`data-cross-route-head="${c.id}"`,true);
        }else {
            svg += `<path id="route-${c.id}" class="path-arrow" d="${g.path}" fill="none" stroke="#faf8eb" stroke-width="5.2" opacity=".84" stroke-linecap="round"/><path class="path-arrow" d="${g.path}" fill="none" stroke="${col}" stroke-width="3.1" stroke-dasharray="7 4" stroke-linecap="round" marker-end="url(#arrow${c.id})"/>`;
        }
    }
    svg += officer;
    for (const c of s.cars) {
        if (!dirs.includes(c.dir) || !Object.hasOwn(E.TURNS, c.turn) || !E.crossing(c) && !dirs.includes(E.destination(c.dir, c.turn)))
            continue;
        const g = displayRoute(c, s), col = E.COLORS[c.id.charCodeAt(0) - 65];
        svg += `<g class="svgcar" id="svg-${c.id}" data-car="${c.id}" tabindex="0" role="button" aria-label="Seleccionar ${esc(participant(c))} ${c.id}" transform="translate(${g.start.join(' ')})"><g id="body-${c.id}" transform="rotate(${g.angle})">${['ped', 'pedTurn'].includes(E.kind(c)) ? `<g class="pedestrian-symbol" transform="rotate(180) scale(1.12)" stroke-linecap="round" stroke-linejoin="round"><path d="M0 5 L-7 18 M0 5 L8 17 M-5 -3 L-12 5 M5 -3 L12 -8" stroke="#152e38" stroke-width="7"/><path d="M0 5 L-7 18 M0 5 L8 17" stroke="#e9edf0" stroke-width="4"/><path d="M-5 -3 L-12 5 M5 -3 L12 -8" stroke="#edc39a" stroke-width="4"/><rect x="-7" y="-7" width="14" height="15" rx="4" fill="${col}" stroke="white" stroke-width="1.5"/><circle cy="-13" r="6" fill="#edc39a" stroke="#243b38" stroke-width="1.5"/><path d="M-6 -14 Q0 -22 6 -14" fill="#34413c"/></g>` : specialVehicleSymbol(E.kind(c), col) ?? (E.kind(c) === 'truck' ? `<rect x="-12" y="-35" width="24" height="70" rx="4" fill="${col}" stroke="white"/><rect x="-10" y="-30" width="20" height="12" rx="3" fill="#243f45"/><rect x="-10" y="-13" width="20" height="46" rx="2" fill="#e6e9e1" stroke="${col}" stroke-width="2"/>` : E.kind(c) === 'tram' ? `<rect x="-11" y="-40" width="22" height="80" rx="5" fill="${col}" stroke="white"/><path d="M-8 -24 H8 M-8 0 H8 M-8 24 H8" stroke="#263b3c" stroke-width="5"/>` : `<rect x="-13" y="-25" width="26" height="50" rx="7" fill="#1f2c2d" opacity=".4" transform="translate(2 2)"/><rect x="-14" y="-18" width="4" height="10" rx="2" fill="#202b2c"/><rect x="10" y="-18" width="4" height="10" rx="2" fill="#202b2c"/><rect x="-14" y="10" width="4" height="10" rx="2" fill="#202b2c"/><rect x="10" y="10" width="4" height="10" rx="2" fill="#202b2c"/><rect class="carbody" x="-12" y="-24" width="24" height="48" rx="6" fill="${col}" stroke="#273b3a" stroke-width="1"/><path d="M-9 12L9 12L8 4H-8Z M-8 -5H8L9 -14H-9Z" fill="#273a43"/><path d="M-8 22H-4 M4 22H8" stroke="#fff6cf" stroke-width="3"/><path d="M-8 -22H-4 M4 -22H8" stroke="#fa6661" stroke-width="2"/>`)}</g><g class="participant-id" transform="${['ambulance','urgent'].includes(E.kind(c)) ? 'translate(46 -40)' : ['ped','pedTurn','bike','cycle','moto','group'].includes(E.kind(c)) ? 'translate(36 -35)' : ''}"><circle r="9.8" fill="${col}" stroke="white" stroke-width="1.5"/><text y="4" text-anchor="middle" fill="${c.id === 'C' ? '#272f2e' : 'white'}" font-size="12" font-weight="900">${c.id}</text></g></g>`;
    }
    if (mode === 'editor' && !s.extension && !E.isRound(s) && !E.twoLanes(s) && !s.phasePlan && !s.skew) {
        for (const d of dirs.filter(d => !s.cars.some(c => !E.crossing(c) && c.dir === d)))
            svg += `<g transform="rotate(${d * 90})"><rect data-road-drop="${d}" x="-61" y="-208" width="58" height="80" rx="8" fill="#ffffff" fill-opacity=".12" stroke="white" stroke-dasharray="5 5"/><text x="-32" y="-165" text-anchor="middle" fill="white" font-size="11" pointer-events="none">Mover aquí</text></g>`;
    }
    if (s.skew)
        svg += '</g>';
    svg += '</svg>';
    return svg;
}
