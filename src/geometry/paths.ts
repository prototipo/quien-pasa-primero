import { destination, lane } from '../domain/constants';
import type { Participant, Turn } from "../domain/types";
export const rotate = ([x, y]: number[], d: number) => { for (let i = 0; i < d; i++)
    [x, y] = [-y, x]; return [x, y]; };
export const fmt = (p: number[]) => p.map(x => Math.round(x * 100) / 100).join(' ');
export function geometry(d: number, t: Turn) {
    const base = t === 'straight' ? [[-22, -65], [-22, -22], [-22, 22], [-22, 65]] : t === 'right' ? [[-22, -65], [-22, -39], [-39, -22], [-65, -22]] : [[-22, -65], [-22, -9], [9, 22], [65, 22]];
    const pts = base.map(p => rotate(p, d));
    const start = rotate([-22, -155], d), end = rotate([22, -180], destination(d, t));
    const samples = Array.from({ length: 61 }, (_, i) => { let u = i / 60, v = 1 - u; return [0, 1].map(k => v * v * v * pts[0][k] + 3 * v * v * u * pts[1][k] + 3 * v * u * u * pts[2][k] + u * u * u * pts[3][k]); });
    return { start, end, samples, path: `M ${fmt(start)} L ${fmt(pts[0])} C ${fmt(pts[1])} ${fmt(pts[2])} ${fmt(pts[3])} L ${fmt(end)}` };
}
export function straightLane(c: Participant) { const x = lane(c) === 1 ? -49 : -17; const start = rotate([x, -172], c.dir), end = rotate([x, 180], c.dir); return { start, end, angle: 90 * c.dir, path: `M ${fmt(start)} L ${fmt(end)}` }; }
