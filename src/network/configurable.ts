import { validateSequence, type Sequence } from './sequence';
import { buildCorridor, validateCorridor, solveCorridor, createCorridor, corridorKinds, corridorLabel, randomCorridor, type Corridor } from './corridor';
import { destination, DIRNAME, TURNS, KINDS, kind, crossing, activeLight } from '../domain/constants';
import type { Agent, Control, Kind, Light, Participant, Resolution, Result, Scenario, Sign, Turn } from '../domain/types';
import { userPriority } from '../rules/network-users';
import { pair } from '../rules/priority';
import { rotate } from '../geometry/paths';
import { movementConflict } from './geometry';
import { validateNetworkScene } from './validate';
import type { Movement, NetworkScene, Point, RoadLane } from './types';
// A deliberately bounded teaching model. No real distances or signal timings.
export type Layout = 'cross' | 'round' | 'corridor';
export interface Entry {
    dir: number;
    lane: number;
    sign: Sign;
    light: Light;
    turns: Turn[];
    /** A physically closed entry, marked by temporary barriers. */
    temporaryClosed?: boolean;
}
export interface Vehicle {
    id: string;
    movementId: string;
    /** Omitted in v1 files created before v0.7.5: ordinary car. */
    kind?: Kind;
}
export interface NetworkExercise {
    schemaVersion: 1;
    sequence?: Sequence;
    /** Historical oblique crossing, same approach topology. */
    skew?: boolean;
    /** Optional extended circular paths in addition to local manoeuvres. */
    extendedRound?: boolean;
    layout: Layout;
    corridor?: Corridor;
    arms: number[];
    laneCount: 1 | 2;
    /** Optional per-arm counts for crossings, in the order of arms. */
    lanesByArm?: (1 | 2)[];
    /** Officer orders apply to a stationary snapshot of an ordinary crossing. */
    agent?: Agent;
    /** Surface of the road, not of individual lanes. */
    unpavedArms?: number[];
    /** Exits occupied so entering would obstruct transverse traffic. */
    blockedExits?: number[];
    entries: Entry[];
    vehicles: Vehicle[];
}
const neutral: Control = { sign: 'none', light: 'none' };
const turns: Turn[] = ['straight', 'right', 'left'];
const ids = ['A', 'B', 'C', 'D', 'E', 'F'];
export const laneId = (d: number, l: number) => `in-${d}-${l}`;
export const movementId = (d: number, l: number, t: Turn) => `move-${d}-${l}-${t}`;
export const crossingMove = (d: number) => `crossing-${d}`;
export const roundMove = (d: number, t: 'enter' | 'continue' | 'exit' | 'outward' | 'inner-continue') => `round-${d}-${t}`;
export const entryCount = (s: NetworkExercise, d: number): 1 | 2 => s.layout === 'round' ? 1 : s.lanesByArm?.[s.arms.indexOf(d)] ?? s.laneCount;
export const crossWidth = (count: 1 | 2) => count === 1 ? 52 : 78;
export const laneOffset = (count: 1 | 2, l: number) => count === 1 ? 22 : l === 0 ? 49 : 17;
export function possibleTurns(arms: number[], count: 1 | 2, d: number, l: number): Turn[] {
    return turns.filter(t => arms.includes(destination(d, t)) && (count === 1 || t === 'straight' || (t === 'right' && l === 0) || (t === 'left' && l === 1)));
}
export function createExercise(layout: Layout = 'cross', arms: number[] = layout === 'cross' ? [0, 1, 2, 3] : [0, 1, 2, 3, 4], laneCount: 1 | 2 = 1, lanesByArm?: (1 | 2)[]): NetworkExercise {
    if (layout === 'corridor') return createCorridor();
    const s: NetworkExercise = { schemaVersion: 1, layout, arms: [...arms], laneCount, entries: [], vehicles: [] };
    if (layout === 'cross' && lanesByArm) s.lanesByArm = [...lanesByArm];
    s.entries = arms.flatMap(dir => Array.from({ length: entryCount(s, dir) }, (_, lane) => ({ dir, lane, sign: layout === 'round' ? 'yield' : 'none', light: 'none', turns: layout === 'round' ? ['right'] : possibleTurns(arms, entryCount(s, dir), dir, lane) } as Entry)));
    return s;
}
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
export function validateExercise(x: unknown): string | null { return validateExerciseInternal(x, false); }
function validateExerciseInternal(x: unknown, temporal: boolean): string | null {
    if (!obj(x) || x.schemaVersion !== 1 || (x.layout !== 'cross' && x.layout !== 'round' && x.layout !== 'corridor') || !Array.isArray(x.arms) || !Array.isArray(x.entries) || !Array.isArray(x.vehicles) || typeof x.laneCount !== 'number' || ![1, 2].includes(x.laneCount))
        return 'Formato de ejercicio de red no admitido.';
    const s = x as unknown as NetworkExercise;
    if(s.skew!==undefined&&(typeof s.skew!=='boolean'||s.layout!=='cross'))return 'Geometría oblicua no válida.';
    if(s.extendedRound!==undefined&&(typeof s.extendedRound!=='boolean'||s.layout!=='round'))return 'Recorrido circular no válido.';
    if(s.layout === 'corridor') return s.sequence===undefined?validateCorridor(s):'Secuencia no admitida en este tramo.';
    if(s.corridor !== undefined) return 'Configuración de tramo fuera de su geometría.';
    if (s.arms.length < 3 || s.arms.length > (s.layout === 'round' ? 6 : 4) || new Set(s.arms).size !== s.arms.length || s.arms.some(d => !Number.isInteger(d) || d < 0 || d >= (s.layout === 'round' ? s.arms.length : 4)) || s.arms.some((d, i) => i > 0 && d <= s.arms[i - 1]))
        return 'Accesos o número de carriles no admitidos.';
    if (s.lanesByArm !== undefined && (s.layout !== 'cross' || !Array.isArray(s.lanesByArm) || s.lanesByArm.length !== s.arms.length || s.lanesByArm.some(n => n !== 1 && n !== 2) || Math.max(...s.lanesByArm) !== s.laneCount))
        return 'Número de carriles por acceso no válido.';
    if (s.entries.length !== s.arms.reduce((n, d) => n + entryCount(s, d), 0))
        return 'Faltan controles de carril.';
    if (s.agent !== undefined && (!['none','ns','ew','all'].includes(s.agent) || s.layout !== 'cross' && s.agent !== 'none'))
        return 'Orden de agente no admitida en esta geometría.';
    if (s.unpavedArms !== undefined && (s.layout !== 'cross' || !Array.isArray(s.unpavedArms) || new Set(s.unpavedArms).size !== s.unpavedArms.length || s.unpavedArms.some(d=>!s.arms.includes(d))))
        return 'Superficie de los accesos no válida.';
    if(s.blockedExits!==undefined && (s.layout!=='cross' || !Array.isArray(s.blockedExits) || new Set(s.blockedExits).size!==s.blockedExits.length || s.blockedExits.some(d=>!s.arms.includes(d)))) return 'Salidas bloqueadas no válidas.';
    const keys = new Set<string>();
    for (const e of s.entries) {
        if (!obj(e) || !s.arms.includes(e.dir) || !Number.isInteger(e.lane) || e.lane < 0 || e.lane >= entryCount(s, e.dir) || !Array.isArray(e.turns) || !['none', 'stop', 'yield', 'priority'].includes(e.sign) || !['none', 'red', 'green', 'amber', 'off', 'flash', 'redRight'].includes(e.light) || (e.temporaryClosed !== undefined && typeof e.temporaryClosed !== 'boolean'))
            return 'Control de carril no admitido.';
        if (s.layout === 'round' && (!['none', 'yield', 'stop'].includes(e.sign) || e.light !== 'none'))
            return 'En esta glorieta no se admiten semáforos ni señales de vía preferente en la entrada.';
        if(e.light==='redRight' && !e.turns.includes('right'))return 'La flecha complementaria necesita un giro derecho permitido.';
        const allowed = s.layout === 'round' ? ['right'] : possibleTurns(s.arms, entryCount(s, e.dir), e.dir, e.lane);
        if (!e.turns.length || new Set(e.turns).size !== e.turns.length || e.turns.some(t => !allowed.includes(t)) || s.layout === 'round' && e.turns.length !== 1)
            return 'Movimiento no admitido en este carril.';
        const key = laneId(e.dir, e.lane);
        if (keys.has(key))
            return 'Carril duplicado.';
        keys.add(key);
    }
    if (s.vehicles.length > (temporal ? 12 : 6) || s.vehicles.some(v => !obj(v) || !(temporal ? 'ABCDEFGHIJKL'.split('') : ids).includes(v.id) || typeof v.movementId !== 'string' || (v.kind !== undefined && (typeof v.kind !== 'string' || !Object.hasOwn(KINDS, v.kind)))) || new Set(s.vehicles.map(v => v.id)).size !== s.vehicles.length)
        return temporal ? 'Se admiten hasta doce cabeceras temporales con identificadores distintos.' : 'Se admiten hasta seis participantes con identificadores distintos.';
    const net = buildExercise(s), moves = new Map(net.network.movements.map(m => [m.id, m]));
    const occupied = new Set<string>();
    for (const v of s.vehicles) {
        const m = moves.get(v.movementId);
        if (!m)
            return 'Un vehículo tiene un movimiento no permitido.';
        if (!movementAdmitted(s, kind(v), m))
            return 'Tipo de participante o trayectoria no admitida en esta configuración.';
        if (occupied.has(m.fromLane))
            return 'Todavía no se admiten colas: un vehículo por carril de origen.';
        occupied.add(m.fromLane);
    }
    return validateSequence(s) ?? validateNetworkScene(net);
}
const p = (x: number, y: number, d: number): Point => { const a = rotate([x, y], d); return [a[0], a[1]]; };
const polar = (r: number, a: number): Point => [r * Math.cos(a), r * Math.sin(a)];
/** Parallel access lanes, with a common centreline and no median. */
export const roundAccessPoint = (angle:number, radial:number, lateral:number):Point => [radial*Math.cos(angle)-lateral*Math.sin(angle),radial*Math.sin(angle)+lateral*Math.cos(angle)];
export const roundAccessOffset=16;
export const roundOuterRadius=(count:1|2)=>count===2?125:109;

function curve(a: Point, b: Point, c: Point, d: Point): Point[] { return Array.from({ length: 33 }, (_, i) => { const t = i / 32, u = 1 - t; return [u ** 3 * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t ** 3 * d[0], u ** 3 * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t ** 3 * d[1]]; }); }
const arc = (r: number, a: number, b: number): Point[] => Array.from({ length: 25 }, (_, i) => polar(r, a + (b - a) * i / 24));
export function buildExercise(s: NetworkExercise): NetworkScene {
    if(s.layout==='corridor') return buildCorridor(s);
    const network: NetworkScene['network'] = { schemaVersion: 1, nodes: [], lanes: [], movements: [] };
    const add = (id: string, road: string, points: Point[], control: Control = neutral) => { const from = id + '-start', to = id + '-end'; network.nodes.push({ id: from, point: points[0] }, { id: to, point: points.at(-1)! }); network.lanes.push({ id, road, from, to, points, control: { ...control } }); };
    const move = (id: string, fromLane: string, toLane: string, turn: Turn, points: Point[]) => network.movements.push({ id, fromLane, toLane, turn, points });
    if (s.layout === 'cross') {
        const width = crossWidth(s.laneCount), offset = (d: number, l: number) => laneOffset(entryCount(s, d), l);
        for (const e of s.entries) {
            const { dir: d, lane: l } = e, x = offset(d, l);
            add(laneId(d, l), `road-${d}`, [p(-x, -190, d), p(-x, -width, d)], { sign: e.sign, light: e.light, ...(s.unpavedArms?.includes(d) ? {unpaved:true} : {}) });
            add(`out-${d}-${l}`, `road-${d}`, [p(x, -width, d), p(x, -190, d)]);
        }
        for (const e of s.entries)
            for (const t of e.turns) {
                const { dir: d, lane: l } = e, dest = destination(d, t), dl = Math.min(l, entryCount(s, dest) - 1), x = offset(d, l), y = offset(dest, dl), a = p(-x, -width, d), b = p(y, -width, dest), q = width * .25;
                // A right turn must stay in the corner between its entry and exit lanes.
                // Bound the cubic handles by the available distances to the tangent intersection.
                const k = 0.5522847498;
                const c1 = t === 'right' ? p(-x, -width + k * (width - y), d) : p(-x, -q, d);
                const c2 = t === 'right' ? p(y, -width + k * (width - x), dest) : p(y, -q, dest);
                move(movementId(d, l, t), laneId(d, l), `out-${dest}-${dl}`, t, curve(a, c1, c2, b));
            }
    }
    else {
        const n = s.arms.length, theta = (d: number) => -Math.PI / 2 + d * 2 * Math.PI / n, r = s.laneCount === 2 ? 108 : 92, inner = 76, reach = r + 30, gap = .20;
        for (const e of s.entries) {
            const d = e.dir, a = theta(d);
            add(`ring-${d}`, 'ring', arc(r, a - gap, a - 2 * Math.PI / n + gap));
            if (s.laneCount === 2) add(`inner-${d}`, 'ring', arc(inner, a - gap, a - 2 * Math.PI / n + gap));
            add(laneId(d, 0), `road-${d}`, [roundAccessPoint(a,195,-roundAccessOffset),roundAccessPoint(a,reach,-roundAccessOffset)], { sign: e.sign, light: e.light });
            add(`out-${d}-0`, `road-${d}`, [roundAccessPoint(a,reach,roundAccessOffset),roundAccessPoint(a,195,roundAccessOffset)]);
        }
        for (const d of s.arms) {
            const a = theta(d), prev = (d + 1) % n, incoming = `ring-${prev}`, outgoing = `ring-${d}`;
            const end = polar(r, a + gap), start = polar(r, a - gap);
            move(roundMove(d, 'continue'), incoming, outgoing, 'straight', arc(r, a + gap, a - gap));
            move(roundMove(d, 'enter'), laneId(d, 0), outgoing, 'right', curve(roundAccessPoint(a,reach,-roundAccessOffset),roundAccessPoint(a,reach-15,-roundAccessOffset),roundAccessPoint(a,r+8,-r*Math.sin(gap)),start));
            move(roundMove(d, 'exit'), incoming, `out-${d}-0`, 'right', curve(end,roundAccessPoint(a,r+8,r*Math.sin(gap)),roundAccessPoint(a,reach-15,roundAccessOffset),roundAccessPoint(a,reach,roundAccessOffset)));
            if(s.extendedRound){
                // Follow the outer lane across all remaining access sectors, then exit.
                const target=a-2*Math.PI+2*Math.PI/n, finish=polar(r,target+gap);
                const ring=Array.from({length:97},(_,i)=>polar(r,a+gap+(target-a)*i/96));
                const departure=curve(finish,roundAccessPoint(target,r+8,r*Math.sin(gap)),roundAccessPoint(target,reach-15,roundAccessOffset),roundAccessPoint(target,reach,roundAccessOffset));
                move(`round-${d}-loop`,incoming,`out-${prev}-0`,'straight',[...ring,...departure.slice(1)]);
            }
            if (s.laneCount === 2) {
                move(roundMove(d, 'inner-continue'), `inner-${prev}`, `inner-${d}`, 'straight', arc(inner, a + gap, a - gap));
                // Local lane change, never a direct exit from the inner lane.
                move(roundMove(d, 'outward'), `inner-${prev}`, outgoing, 'right', Array.from({length:25}, (_,i) => polar(inner + (r-inner)*i/24, a+gap-2*gap*i/24)));
            }
        }
    }
    if (s.layout === 'cross' && s.vehicles.some(crossing)) {
        const width = crossWidth(s.laneCount);
        for (const d of s.arms) {
            const w = crossWidth(entryCount(s,d)), y = -width-28;
            add(`walk-in-${d}`, `crossing-${d}`, [p(-w-36,y,d),p(-w,y,d)]);
            add(`walk-out-${d}`, `crossing-${d}`, [p(w,y,d),p(w+36,y,d)]);
            move(crossingMove(d),`walk-in-${d}`,`walk-out-${d}`,'straight',[p(-w,y,d),p(w,y,d)]);
        }
    }
    if(s.skew){
        const shear=([x,y]:Point):Point=>[x+.30*y,y];
        network.nodes.forEach(n=>n.point=shear(n.point));
        network.lanes.forEach(l=>l.points=l.points.map(shear));
        network.movements.forEach(m=>m.points=m.points.map(shear));
    }
    return { network, participants: s.vehicles.map(v => ({ ...v, kind: kind(v) })) };
}
export function movementAdmitted(s: NetworkExercise, k: Kind, m: Movement): boolean {
    if(s.layout==='corridor')return corridorKinds.includes(k);
    if (crossing({kind:k})) return s.layout === 'cross' && m.id.startsWith('crossing-');
    if (m.id.startsWith('crossing-')) return false;
    if (k === 'tram') return s.layout === 'cross' && s.laneCount === 1 && m.turn === 'straight';
    if (k === 'group') return s.layout === 'cross' && m.turn === 'straight';
    if (k === 'urgent') return s.layout === 'cross';
    return true;
}
export function movementsForKind(s: NetworkExercise, k: Kind): Movement[] {
    const scene = crossing({kind:k}) && s.layout === 'cross' ? {...s,vehicles:[{id:'A',kind:k,movementId:crossingMove(s.arms[0])}]} : s;
    return buildExercise(scene).network.movements.filter(m=>movementAdmitted(s,k,m));
}
export function movementLabel(s: NetworkExercise, m: Movement): string {
    if(s.layout==='corridor')return corridorLabel(s,Number(m.id.at(-1)));
    const parts = m.id.split('-'), d = Number(parts[1]);
    if (m.id.startsWith('crossing-')) return `${DIRNAME[d]} · cruzar transversalmente`;
    if (s.layout === 'round')
        return `Acceso ${d + 1} · ${parts[2] === 'loop' ? 'recorrer varios sectores y salir' : parts[2] === 'enter' ? 'entrar' : parts[2] === 'continue' ? 'seguir por el exterior' : parts[2] === 'inner' ? 'seguir por el interior' : parts[2] === 'outward' ? 'cambiar al exterior (sin salir)' : 'salir por el exterior'}`;
    const target=m.toLane.split('-');
    return `${DIRNAME[d]} · carril ${Number(parts[2]) + 1} · ${TURNS[m.turn]} → ${DIRNAME[Number(target[1])]} ${Number(target[2])+1}`;
}
/** Local maneuver resolution, not a whole journey. Unmodeled conflicts stay unresolved. */
export function solveExercise(s: NetworkExercise): Result { return solveExerciseInternal(s, false); }
/** Same precedence rules, up to twelve queue heads; no enumeration of all orders. */
export function solveTemporalHeads(s: NetworkExercise): Result {
    if(s.layout!=='cross'||s.sequence||s.vehicles.some(v=>['group','pedTurn'].includes(kind(v)))) return {error:'Cabeceras temporales no admitidas.'};
    return solveExerciseInternal(s, true);
}
function solveExerciseInternal(s: NetworkExercise, temporal: boolean): Result {
    const error = validateExerciseInternal(s, temporal);
    if (error)
        return { error };
    if(s.layout==='corridor')return solveCorridor(s);
    const { network } = buildExercise(s), moves = new Map(network.movements.map(m => [m.id, m])), lanes = new Map(network.lanes.map(l => [l.id, l]));
    const officer = s.agent !== undefined && s.agent !== 'none';
    // Transverse users and groups already crossing need individual agent orders.
    if (officer && s.vehicles.some(v=>crossing(v)||kind(v)==='group'))
        return {error:'Con agente y pasos transversales o grupos ya en el cruce faltan órdenes individuales.'};
    if (s.unpavedArms?.length && s.vehicles.some(v=>['bike','tram','group','urgent'].includes(kind(v))))
        return {error:'La combinación de superficie especial y este participante aún no se evalúa.'};
    // Exceptions to signal/stop obligations in emergency service are not simulated.
    if (!officer && s.vehicles.some(v=>kind(v)==='urgent' && (activeLight(lanes.get(moves.get(v.movementId)!.fromLane)!.control) || lanes.get(moves.get(v.movementId)!.fromLane)!.control.sign !== 'none')))
        return {error:'El paso de una ambulancia urgente con señalización propia necesita una comprobación de seguridad que este modelo no representa.'};
    if (s.vehicles.some(v=>kind(v)==='group' && s.entries.some(e=>activeLight(e)||e.sign!=='none')))
        return {error:'El grupo de ciclistas que ya ha iniciado el cruce solo se modela sin señalización.'};
    if (s.vehicles.some(crossing) && s.entries.some(activeLight))
        return {error:'Los pasos transversales con semáforos requieren una fase propia que aún no se representa.'};
    if (s.vehicles.some(v=>kind(v)==='pedTurn' && !s.vehicles.some(w=>!crossing(w) && moves.get(w.movementId)!.turn!=='straight' && moves.get(w.movementId)!.toLane.split('-')[1]===v.movementId.split('-')[1])))
        return {error:'El peatón sin paso señalizado necesita un vehículo que gire hacia la vía que está cruzando.'};
    if(s.entries.some(e=>e.light==='redRight') && s.vehicles.some(v=>!['car','truck','moto','ambulance'].includes(kind(v))))return {error:'Flecha complementaria con usuarios especiales: combinación aún no evaluable.'};
    const r: Resolution = { status: 'solved', allowed: [], blocked: [], edges: [], unknown: [], stops: [], orders: [] };
    if(s.sequence?.type==='clearing') {
        const id=s.sequence.vehicle;
        r.allowed=[id];r.orders=[[id]];
        r.blocked=s.vehicles.filter(v=>v.id!==id).map(v=>({id:v.id,why:'El otro vehículo ya está dentro del cruce. Espera a que lo despeje; llegar primero no concede prioridad (arts. 57 y 59).'}));
        return r;
    }
    const control = (m: Movement) => lanes.get(m.fromLane)!.control;
    for (const v of s.vehicles) {
        const c = control(moves.get(v.movementId)!);
        const m = moves.get(v.movementId)!;
        const entry = s.entries.find(e=>laneId(e.dir,e.lane)===m.fromLane);
        if (!crossing(v) && s.blockedExits?.includes(Number(m.toLane.split('-')[1])))
            r.blocked.push({id:v.id,why:'Salida ocupada: no entrar si se puede obstruir la circulación transversal (art. 59.1).'});
        else if (entry?.temporaryClosed)
            r.blocked.push({id:v.id,why:'Carril cerrado físicamente por balizamiento de obras; no se puede atravesar la barrera (arts. 60.2 y 133).'});
        else if (officer) {
            if (s.agent === 'all' || Number(m.fromLane.split('-')[1]) % 2 !== (s.agent === 'ns' ? 0 : 1))
                r.blocked.push({id:v.id,why:'El agente ordena detenerse, también a los vehículos prioritarios (arts. 68.1 y 133).'});
            else r.allowed.push(v.id);
        }
        else if (c.light === 'red' || c.light === 'amber' || c.light==='redRight' && m.turn!=='right')
            r.blocked.push({ id: v.id, why: c.light === 'red' || c.light==='redRight' ? 'Semáforo rojo (art. 56.3).' : 'Amarillo fijo: se presupone que puede detenerse sin peligro.' });
        else {
            r.allowed.push(v.id);
            if (c.sign === 'stop' && c.light !== 'green' && c.light!=='redRight')
                r.stops.push(v.id);
        }
    }
    const active = s.vehicles.filter(v => r.allowed.includes(v.id));
    for (let i = 0; i < active.length; i++)
        for (let j = i + 1; j < active.length; j++) {
            const a = active[i], b = active[j], ma = moves.get(a.movementId)!, mb = moves.get(b.movementId)!;
            // A lateral move must respect the vehicle occupying the adjacent outer lane
            // at the same sector, even if its local exit polyline diverges.
            const sameSectorOuter = s.layout === 'round' && ((ma.id.endsWith('-outward') && mb.fromLane.startsWith('ring-')) || (mb.id.endsWith('-outward') && ma.fromLane.startsWith('ring-'))) && ma.id.split('-')[1] === mb.id.split('-')[1];
            // Transverse crossings are outside the central conflict area. Use their
            // explicit road association rather than just the central polylines.
            const crosses = crossing(a) || crossing(b);
            if (crosses) {
                if (crossing(a) && crossing(b)) continue;
                const mx=crossing(a)?ma:mb, my=crossing(a)?mb:ma, d=mx.id.split('-')[1];
                if (my.fromLane.split('-')[1]!==d && my.toLane.split('-')[1]!==d) continue;
            } else if (!sameSectorOuter && movementConflict(ma, mb, 20) === 'none') continue;
            // An agent authorises a direction, not an arbitrary ordering of conflicting moves.
            if (officer) {
                const da=Number(ma.fromLane.split('-')[1]), db=Number(mb.fromLane.split('-')[1]);
                const special=[kind(a),kind(b)].some(k=>['urgent','tram','bike'].includes(k));
                if (!special && (da-db+4)%4===2 && (ma.turn==='left') !== (mb.turn==='left')) {
                    const [x,y]=ma.turn==='left'?[b,a]:[a,b];
                    r.edges.push({from:x.id,to:y.id,why:'El agente permite ambos sentidos; el giro a la izquierda debe respetar al sentido contrario.',ref:'Arts. 74.1 y 133'});
                } else r.unknown.push({a:a.id,b:b.id,why:'El agente permite ambos movimientos, pero faltan indicaciones para resolver este conflicto.'});
                continue;
            }
            const arrowA=control(ma).light==='redRight',arrowB=control(mb).light==='redRight';
            if(arrowA||arrowB){
                const other=arrowA?mb:ma;
                if(arrowA!==arrowB && control(other).light==='green' && ma.toLane===mb.toLane){
                    const [x,y]=arrowA?[b,a]:[a,b];
                    r.edges.push({from:x.id,to:y.id,why:'El giro con flecha verde complementaria debe ceder a los vehículos autorizados que circulan por el carril al que se incorpora.',ref:'Anexo I, 4.2.g'});
                }else r.unknown.push({a:a.id,b:b.id,why:'Flechas complementarias con fase conflictiva o incompleta: no se atribuye prioridad.'});
                continue;
            }
            const userEdge=userPriority(a,b,ma,mb,control(ma),control(mb),s.layout);
            if (userEdge) {
                if ('from' in userEdge) r.edges.push(userEdge); else r.unknown.push(userEdge);
                continue;
            }
            if (s.layout === 'round') {
                const ea = ma.fromLane.startsWith('in-'), eb = mb.fromLane.startsWith('in-');
                if (ea !== eb) {
                    const [x, y] = ea ? [b, a] : [a, b];
                    r.edges.push({ from: x.id, to: y.id, why: 'El vehículo que ya circula por la glorieta tiene preferencia en la maniobra de entrada.', ref: 'Art. 57.1.c / 56' });
                }
                else {
                    const changeA = ma.id.endsWith('-outward'), changeB = mb.id.endsWith('-outward');
                    // A car already occupying the target outer lane has priority over the lane change.
                    if (changeA !== changeB && (changeA ? mb.fromLane : ma.fromLane).startsWith('ring-') && (changeA ? ma.toLane.split('-')[1] : mb.toLane.split('-')[1]) === (changeA ? mb.id.split('-')[1] : ma.id.split('-')[1])) {
                        const [x,y] = changeA ? [b,a] : [a,b];
                        r.edges.push({from:x.id,to:y.id,why:'Quien ocupa el carril exterior tiene preferencia frente a quien pretende cambiar a él.',ref:'Art. 74.2'});
                    } else r.unknown.push({ a: a.id, b: b.id, why: 'Conflicto circular no resuelto por este modelo local.' });
                }
            }
            else {
                const da = Number(ma.fromLane.split('-')[1]), db = Number(mb.fromLane.split('-')[1]), ca = control(ma), cb = control(mb);
                if (da === db) {
                    r.unknown.push({ a: a.id, b: b.id, why: 'Movimientos de carriles del mismo acceso que interfieren: no se presupone una prioridad.' });
                    continue;
                }
                // Avoid interpreting inconsistent phases or mixed controlled/uncontrolled approaches.
                if (((ca.light === 'green') !== (cb.light === 'green') && ca.light !== 'flash' && cb.light !== 'flash') || ca.light === 'green' && cb.light === 'green' && (da - db + 4) % 2 === 1) {
                    r.unknown.push({ a: a.id, b: b.id, why: 'Fase semafórica conflictiva o incompleta; no se atribuye prioridad.' });
                    continue;
                }
                const pa: Participant = { id: a.id, dir: da, turn: ma.turn }, pb: Participant = { id: b.id, dir: db, turn: mb.turn };
                const controls = Array.from({ length: 4 }, () => ({ ...neutral }));
                controls[da] = ca;
                controls[db] = cb;
                const scene: Scenario = { title: '', description: '', missing: null, cars: [pa, pb], controls };
                const edge = pair(pa, pb, scene);
                if ('from' in edge)
                    r.edges.push(edge);
                else
                    r.unknown.push(edge);
            }
        }
    function visit(prefix: string[], remaining: string[]) { if (!remaining.length) {
        r.orders.push(prefix);
        return;
    } for (const x of remaining)
        if (r.edges.every(e => e.to !== x || prefix.includes(e.from)))
            visit([...prefix, x], remaining.filter(v => v !== x)); }
    if(temporal){
        // A single topological witness suffices for the temporal status. No
        // priority is derived from this witness; the scheduler uses the edges.
        const prefix:string[]=[], remaining=[...r.allowed];
        while(remaining.length){
            const i=remaining.findIndex(x=>r.edges.every(e=>e.to!==x||prefix.includes(e.from)));
            if(i<0)break;
            prefix.push(remaining.splice(i,1)[0]);
        }
        if(!remaining.length)r.orders.push(prefix);
    }else visit([], r.allowed);
    r.status = r.unknown.length ? 'uncertain' : r.orders.length ? 'solved' : 'cycle';
    if (r.status !== 'solved')
        r.orders = [];
    return r;
}
export function randomExercise(rng: () => number = Math.random, layout: Layout = rng() < .5 ? 'cross' : 'round'): NetworkExercise {
    if(layout==='corridor')return randomCorridor(rng);
    const n = 3 + Math.floor(rng() * (layout === 'round' ? 4 : 2)), missing = Math.floor(rng() * 4), arms = layout === 'round' ? Array.from({ length: n }, (_, i) => i) : [0, 1, 2, 3].filter(d => n === 4 || d !== missing), count = rng() < .5 ? 2 : 1, perArm = layout === 'cross' && rng() < .5 ? arms.map((): 1|2 => rng() < .5 ? 1 : 2) : undefined, s = createExercise(layout, arms, perArm ? Math.max(...perArm) as 1|2 : count, perArm);
    if (layout === 'cross') {
        const phase = rng() < .5, axis = Math.floor(rng() * 2);
        for (const e of s.entries) {
            if (phase)
                e.light = e.dir % 2 === axis ? 'green' : 'red';
            else if (e.dir % 2 === axis)
                e.sign = rng() < .5 ? 'stop' : 'yield';
            const subset = e.turns.filter(() => rng() < .7);
            if (subset.length)
                e.turns = subset;
        }
    }
    else
        for (const e of s.entries)
            e.sign = rng() < .25 ? 'stop' : 'yield';
    const moves = buildExercise(s).network.movements.slice(), sources = new Set<string>();
    const target = 2 + Math.floor(rng() * 4);
    while (moves.length && s.vehicles.length < target) {
        const m = moves.splice(Math.floor(rng() * moves.length), 1)[0];
        if (sources.has(m.fromLane))
            continue;
        sources.add(m.fromLane);
        s.vehicles.push({ id: ids[s.vehicles.length], movementId: m.id });
    }
    return s;
}

/** Opt-in mixed-user generator; historical random stream is deliberately unchanged. */
export function randomUsersExercise(rng: () => number = Math.random): NetworkExercise {
    const s = randomExercise(rng,'cross');
    const choices: Kind[]=['moto','truck','ambulance','bike','ped','cycle','pedTurn','tram','group','urgent'];
    if (!s.vehicles.length) return s;
    const v=s.vehicles[Math.floor(rng()*s.vehicles.length)], k=choices[Math.floor(rng()*choices.length)];
    const candidates=movementsForKind(s,k), net=buildExercise(s).network;
    const used=new Set(s.vehicles.filter(x=>x!==v).map(x=>net.movements.find(m=>m.id===x.movementId)!.fromLane));
    const free=candidates.filter(m=>!used.has(m.fromLane) && (k!=='pedTurn' || s.vehicles.some(w=>w!==v && net.movements.find(x=>x.id===w.movementId)!.turn!=='straight' && net.movements.find(x=>x.id===w.movementId)!.toLane.split('-')[1]===m.id.split('-')[1])));
    if(free.length){v.kind=k;v.movementId=free[Math.floor(rng()*free.length)].id;}
    if(['urgent','group','tram','ped','cycle','pedTurn'].includes(k)) for(const e of s.entries){e.sign='none';e.light='none';}
    return s;
}

/** Opt-in ordinary crossings with regulation and temporary closure. */
export function randomRegulatedExercise(rng:()=>number=Math.random):NetworkExercise {
    const s=randomExercise(rng,'cross');
    switch(Math.floor(rng()*4)) {
        case 0: s.agent=(['ns','ew','all'] as const)[Math.floor(rng()*3)];break;
        case 1: for(const e of s.entries)if(rng()<.35)e.temporaryClosed=true;break;
        case 2: for(const e of s.entries){e.sign='none';e.light='none';}s.unpavedArms=s.arms.filter(()=>rng()<.5);break;
        case 3: for(const e of s.entries)if(rng()<.5)e.light='flash';break;
    }
    return s;
}

/** Opt-in reproducible generator for the new crossing features; previous streams stay fixed. */
export function randomExitExercise(rng:()=>number=Math.random):NetworkExercise {
    const s=randomExercise(rng,'cross');
    if(rng()<.5){
        s.blockedExits=s.arms.filter(()=>rng()<.5);
        if(!s.blockedExits.length)s.blockedExits=[s.arms[Math.floor(rng()*s.arms.length)]];
    }else{
        const candidates=s.entries.filter(e=>e.turns.includes('right'));
        if(candidates.length)candidates[Math.floor(rng()*candidates.length)].light='redRight';
        else s.blockedExits=[s.arms[Math.floor(rng()*s.arms.length)]];
    }
    return s;
}
