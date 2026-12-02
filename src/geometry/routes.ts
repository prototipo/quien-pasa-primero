import { extensionRoute } from './advanced';
import { crossing, isRound, kind, mod, twoLanes } from '../domain/constants';
import { fmt, geometry, rotate, straightLane } from './paths';
import { roundCase } from '../scenarios/factories';
import type { Participant, Scenario, Route } from "../domain/types";
export function route(c: Participant, s: Scenario): Route {
    if (s.extension) {
        const r = extensionRoute(c, s);
        if (r)
            return r;
    }
    if (twoLanes(s))
        return straightLane(c);
    if (isRound(s) && s.roundMode === 'multi') {
        const d = s.cars[0].dir, r = s.round === 2 ? 90 : 78, q = (p: number[]) => fmt(rotate(p, d));
        if (c.id === s.cars[1].id) {
            const start = rotate([r, 0], d), end = rotate([180, 22], d);
            return { start, end, angle: 180 + 90 * d, path: `M ${fmt(start)} A ${r} ${r} 0 0 0 ${q([0, -r])} A ${r} ${r} 0 0 0 ${q([-r, 0])} A ${r} ${r} 0 0 0 ${q([0, r])} A ${r} ${r} 0 0 0 ${q([Math.sqrt(r * r - 22 * 22), 22])} Q ${q([r, 22])} ${fmt(end)}` };
        }
        const entry = c.id === s.cars[0].id ? d : mod(d + 2), g = roundCase(s.round, entry);
        return route(g.cars[0], g);
    }
    if (kind(c) === 'group') {
        const g = geometry(c.dir, 'straight');
        return { ...g, start: rotate([-22, -45], c.dir), path: `M ${fmt(rotate([-22, -45], c.dir))} L ${fmt(g.end)}`, angle: 90 * c.dir };
    }
    if (crossing(c)) {
        const start = rotate([-80, -110], c.dir), end = rotate([80, -110], c.dir);
        return { start, end, path: `M ${fmt(start)} L ${fmt(end)}`, angle: c.dir * 90 - 90 };
    }
    if (isRound(s)) {
        const d = s.cars[0].dir, r = s.round === 2 ? 90 : 78;
        if (s.roundMode === 'change') {
            const a = c.id === s.cars[0].id, base = a ? [62, 0] : [85, 30], start = rotate(base, d), q = ([x, y]: number[]) => fmt(rotate([x, y], d));
            const path = a ? `M ${fmt(start)} C ${q([62, -22])} ${q([78, -40])} ${q([64, -64])} A 90 90 0 0 0 ${q([0, -90])} A 90 90 0 0 0 ${q([-87, -22])} L ${q([-180, -22])}` : `M ${fmt(start)} A 90 90 0 0 0 ${q([0, -90])} A 90 90 0 0 0 ${q([-87, -22])} L ${q([-180, -22])}`;
            return { start, end: rotate([-180, -22], d), angle: 180 + 90 * d + (a ? 0 : -20), path };
        }
        const exit = [-Math.sqrt(r * r - 22 * 22), -22], merge = [-28, -Math.sqrt(r * r - 28 * 28)];
        const pts = c.id === s.cars[0].id ? { start: [-22, -178], path: [[-22, -125], merge, exit, [-180, -22]], entry: true } : { start: [r, 0], path: [[0, -r], exit, [-180, -22]], entry: false };
        const q = pts.path.map(x => fmt(rotate(x, d))), start = rotate(pts.start, d);
        return { start, end: rotate([-180, -22], d), angle: pts.entry ? d * 90 : d * 90 + 180, path: pts.entry ? `M ${fmt(start)} L ${q[0]} Q ${q[0]} ${q[1]} A ${r} ${r} 0 0 0 ${q[2]} Q ${q[2]} ${q[3]}` : `M ${fmt(start)} A ${r} ${r} 0 0 0 ${q[0]} A ${r} ${r} 0 0 0 ${q[1]} Q ${q[1]} ${q[2]}` };
    }
    return { ...geometry(c.dir, c.turn), angle: 90 * c.dir };
}
