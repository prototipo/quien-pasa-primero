import { crossing, destination, isRound, twoLanes } from '../domain/constants';
import { geometry } from './paths';
import type { Scenario, Participant, Extension } from "../domain/types";
function extensionConflict({ type, variant }: Extension): boolean { return !["rail", "timed"].includes(type) && !(type === "turn" && variant === "right"); }
export function conflict(a: Participant, b: Participant, s: Partial<Scenario> = {}) { if (s.extension)
    return extensionConflict(s.extension); if (twoLanes(s))
    return a.dir % 2 !== b.dir % 2; if (isRound(s) && s.roundMode === 'multi')
    return a.id === s.cars![1].id || b.id === s.cars![1].id; if (crossing(a) || crossing(b)) {
    const x = crossing(a) ? a : b, y = x === a ? b : a;
    return !crossing(y) && (y.dir === x.dir || destination(y.dir, y.turn) === x.dir);
} if (isRound(s))
    return true; if (destination(a.dir, a.turn) === destination(b.dir, b.turn))
    return true; const x = geometry(a.dir, a.turn).samples, y = geometry(b.dir, b.turn).samples; return x.some(p => y.some(q => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < 24 ** 2)); }
