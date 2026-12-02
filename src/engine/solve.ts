import { ordinaryNetwork, compatibleConflict } from '../network/legacy';
import { validate } from '../domain/validate';
import { extensionBlocked } from '../rules/advanced';
import { agent, crossing, destination } from '../domain/constants';
import { effective, pair } from '../rules/priority';
import { conflict } from '../geometry/conflicts';
import type { Scenario, Participant, Result, Blocked, Precedence, Unresolved } from "../domain/types";
export function solve(s: Scenario): Result {
    const error = validate(s);
    if (error)
        return { error };
    const blocked: Blocked[] = [], allowed: Participant[] = [], edges: Precedence[] = [], unknown: Unresolved[] = [], stops: string[] = [];
    for (const c of s.cars) {
        const ctrl = s.controls[c.dir], reason = s.extension && extensionBlocked(c, s);
        if (reason)
            blocked.push({ id: c.id, why: reason });
        else if (!crossing(c) && s.blockedExits?.includes(destination(c.dir, c.turn)))
            blocked.push({ id: c.id, why: 'Salida ocupada: no debe entrar si puede obstruir el cruce (art. 59.1).' });
        else if (effective(ctrl, c, s) === 'blocked')
            blocked.push({ id: c.id, why: agent(s) !== 'none' ? 'El agente ordena detenerse (prevalece sobre las otras señales).' : ctrl.light === 'red' || ctrl.light === 'redRight' ? 'Luz roja: el movimiento no está autorizado.' : 'Amarillo fijo: debe detenerse (puede hacerlo con seguridad en este ejercicio).' });
        else {
            allowed.push(c);
            if (!crossing(c) && agent(s) === 'none' && ctrl.sign === 'stop' && !['green', 'arrow'].includes(effective(ctrl, c, s)))
                stops.push(c.id);
        }
    }
    const scene = ordinaryNetwork(s);
    const movements = new Map(scene?.network.movements.map(m => [m.id, m]));
    const byCar = new Map(scene?.participants.map(p => [p.id, movements.get(p.movementId)!]));
    for (let i = 0; i < allowed.length; i++)
        for (let j = i + 1; j < allowed.length; j++) {
            let a = allowed[i], b = allowed[j];
            if (scene ? compatibleConflict(byCar.get(a.id)!, byCar.get(b.id)!) : conflict(a, b, s)) {
                const r = pair(a, b, s);
                if ("from" in r)
                    edges.push(r);
                else
                    unknown.push(r);
            }
        }
    const orders: string[][] = [];
    function visit(prefix: string[], remaining: string[]) { if (!remaining.length) {
        orders.push(prefix);
        return;
    } for (const x of remaining) {
        if (edges.every(e => e.to !== x || prefix.includes(e.from)))
            visit([...prefix, x], remaining.filter(v => v !== x));
    } }
    visit([], allowed.map(c => c.id));
    const status = unknown.length ? 'uncertain' : orders.length ? 'solved' : 'cycle';
    return { status, allowed: allowed.map(c => c.id), blocked, edges, unknown, stops, orders: status === 'solved' ? orders : [] };
}
export function check(result: Result, order: string[], choice: string) { if (result.error !== undefined)
    return false; if (choice === 'uncertain')
    return ['cycle', 'uncertain'].includes(result.status); return result.status === 'solved' && result.orders.some(o => o.length === order.length && o.every((x, i) => x === order[i])); }
