import { SIGNS, LIGHTS, TURNS, KINDS } from '../domain/constants';
import type { Point, RoadNetwork, NetworkScene } from './types';
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const id = (x: unknown): x is string => typeof x === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(x);
const point = (x: unknown): x is Point => Array.isArray(x) && x.length === 2 && x.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e6);
const same = (a: Point, b: Point) => Math.hypot(a[0]-b[0], a[1]-b[1]) <= 1e-7;
const path = (x: unknown): x is Point[] => Array.isArray(x) && x.length >= 2 && x.length <= 256 && x.every(point) && x.every((p,i) => !i || !same(p,x[i-1]));
function unique<T extends {id:string}>(xs:T[]) { return new Set(xs.map(x=>x.id)).size === xs.length; }
/** Structural validation only: does not certify road design, signal coherence or legal priority. */
export function validateNetwork(input: unknown): string | null {
    if (!object(input) || input.schemaVersion !== 1 || !Array.isArray(input.nodes) || !Array.isArray(input.lanes) || !Array.isArray(input.movements) || !input.nodes.length || !input.lanes.length || input.nodes.length > 512 || input.lanes.length > 256 || input.movements.length > 1024) return 'Red o versión no admitida.';
    for (const n of input.nodes) if (!object(n) || !id(n.id) || !point(n.point)) return 'Nodo no válido.';
    for (const l of input.lanes) if (!object(l) || !id(l.id) || !id(l.road) || !id(l.from) || !id(l.to) || l.from === l.to || !path(l.points) || !object(l.control) || typeof l.control.sign !== 'string' || !Object.hasOwn(SIGNS,l.control.sign) || typeof l.control.light !== 'string' || !Object.hasOwn(LIGHTS,l.control.light) || ![undefined,true,false].includes(l.control.unpaved as boolean|undefined)) return 'Carril o señal no válido.';
    for (const m of input.movements) if (!object(m) || !id(m.id) || !id(m.fromLane) || !id(m.toLane) || m.fromLane === m.toLane || typeof m.turn !== 'string' || !Object.hasOwn(TURNS,m.turn) || !path(m.points)) return 'Conexión no válida.';
    const n = input as unknown as RoadNetwork;
    if (!unique(n.nodes) || !unique(n.lanes) || !unique(n.movements)) return 'Identificador duplicado.';
    const nodes = new Map(n.nodes.map(x=>[x.id,x])), lanes = new Map(n.lanes.map(x=>[x.id,x]));
    for (const l of n.lanes) { const a=nodes.get(l.from), b=nodes.get(l.to); if (!a || !b || !same(a.point,l.points[0]) || !same(b.point,l.points[l.points.length-1])) return 'Extremos del carril incoherentes.'; }
    const pairs = new Set<string>();
    for (const m of n.movements) { const a=lanes.get(m.fromLane), b=lanes.get(m.toLane); if (!a || !b || !same(a.points[a.points.length-1],m.points[0]) || !same(b.points[0],m.points[m.points.length-1])) return 'Conexión no enlaza los carriles.'; const key=`${a.id}:${b.id}:${m.turn}`; if(pairs.has(key)) return 'Conexión duplicada.'; pairs.add(key); }
    return null;
}
export function validateNetworkScene(input: unknown): string | null {
    if (!object(input)) return 'Escenario de red no válido.';
    const err = validateNetwork(input.network); if (err) return err;
    if (!Array.isArray(input.participants) || input.participants.length > 256) return 'Participantes no válidos.';
    const scene=input as unknown as NetworkScene, moves=new Set(scene.network.movements.map(m=>m.id));
    for(const p of input.participants) if(!object(p)||!id(p.id)||typeof p.kind!=='string'||!Object.hasOwn(KINDS,p.kind)||!id(p.movementId)||!moves.has(p.movementId)) return 'Participante o conexión no válida.';
    if(!unique(scene.participants)) return 'Participante duplicado.';
    return null;
}
