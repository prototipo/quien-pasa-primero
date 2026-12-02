import { fmt, rotate } from './paths';
import { lane } from '../domain/constants';
import type { Participant, Scenario, Route } from "../domain/types";
export function extensionRoute(c: Participant, s: Scenario): Route | null {
    const { type, variant, d, stage } = s.extension!, q = (p: number[]) => fmt(rotate(p, d));
    let pts;
    if (type === 'merge' || type === 'change') {
        const left = type === 'change' && variant === 'left', x = left ? -49 : -17, y = left ? -17 : -49;
        pts = c.id === 'A' ? [[type === 'merge' ? -87 : x, -175], [y, 75], [y, 190]] : [[y, -65], [y, 75], [y, 190]];
        const [start, mid, end] = pts.map(p => rotate(p, d));
        return { start, end, angle: 90 * d, path: `M ${fmt(start)} ${c.id === 'A' ? `C ${q([pts[0][0], -95])} ${q([pts[1][0], -20])} ${fmt(mid)}` : `L ${fmt(mid)}`} L ${fmt(end)}` };
    }
    if (type === 'narrow') {
        const first = variant === ('first' + c.id), r = c.dir, start = rotate([first ? 0 : -22, first ? -22 : -170], r), end = rotate([-22, 180], r), z = (p: number[]) => fmt(rotate(p, r));
        return { start, end, angle: 90 * r, path: `M ${fmt(start)} ${first ? '' : 'Q ' + z([-22, -85]) + ' ' + z([0, -65])} L ${z([0, 65])} Q ${z([0, 95])} ${fmt(end)}` };
    }
    if (type === 'turn') {
        const r = c.dir, x = c.lane ? -49 : -17, z = (p: number[]) => fmt(rotate(p, r)), start = rotate([x, -172], r);
        const end = c.turn === 'left' ? rotate([180, 17], r) : c.turn === 'right' ? rotate([-180, -49], r) : rotate([x, 180], r);
        return { start, end, angle: 90 * r, path: `M ${fmt(start)} L ${z([x, -65])} ${c.turn === 'straight' ? 'L' : c.turn === 'left' ? `C ${z([x, -10])} ${z([35, 17])}` : `Q ${z([x, -49])}`} ${fmt(end)}` };
    }
    if (type === 'arrival' && variant === 'clear' && !stage && c.id === 'A') {
        const start = rotate([-22, -22], d), end = rotate([-22, 180], d);
        return { start, end, angle: 90 * d, path: `M ${fmt(start)} L ${fmt(end)}` };
    }
    return null;
}
