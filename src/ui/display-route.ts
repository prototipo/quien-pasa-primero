import { route } from '../geometry/routes';
import { fmt, rotate } from '../geometry/paths';
import type { Participant, Scenario, Route } from '../domain/types';
/** Presentation correction for the fixed two-lane turn template.
 * Preserve the legacy rule model and its historical route fixture. The displayed
 * SVG and the animation both use this tangent-continuous path. */
export function displayRoute(c: Participant, s: Scenario): Route {
    const original = route(c,s);
    if (s.extension?.type !== 'turn' || c.turn === 'straight') return original;
    const x = c.lane ? -49 : -17, left = c.turn === 'left';
    const y = left ? 17 : -49, border = left ? 65 : -65;
    const k = 0.5522847498, q = (p: number[]) => fmt(rotate(p,c.dir));
    const p0 = [x,-65], p1 = [x,-65+k*(y+65)], p2 = [border-k*(border-x),y], p3 = [border,y];
    return {...original, path: `M ${fmt(original.start)} L ${q(p0)} C ${q(p1)} ${q(p2)} ${q(p3)} L ${fmt(original.end)}`};
}
