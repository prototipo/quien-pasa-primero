import * as E from "../play-api";
import type { Participant, Scenario } from "../domain/types";
export function participant(c: Participant) { return E.KINDS[E.kind(c)]; }
export function description(c: Participant, s: Scenario) { if (s.extension) {
    const { type, variant, stage } = s.extension;
    if (type === 'merge')
        return c.id === 'A' ? 'Carril de aceleración → autovía' : 'Carril de circulación';
    if (type === 'change')
        return c.id === 'A' ? 'Cambio al carril ' + (variant === 'left' ? 'izquierdo' : 'derecho') : 'Ya circula por el carril de destino';
    if (type === 'narrow')
        return E.DIRNAME[c.dir] + ' · ' + (variant === 'first' + c.id ? 'Ya dentro del tramo' : variant === 'slope' ? (c.id === 'A' ? 'Ascendente' : 'Descendente') : 'Acceso al estrechamiento');
    if (type === 'rail')
        return E.DIRNAME[c.dir] + ' · ' + (variant === 'jam' && c.id === 'A' ? 'Salida ocupada' : 'Paso a nivel');
    if (type === 'arrival' && variant === 'clear')
        return c.id === 'A' ? 'Ya dentro del cruce' : stage ? 'Cruce libre' : 'Acaba de llegar';
    if (type === 'turn')
        return E.DIRNAME[c.dir] + ' · ' + (c.id === 'A' ? 'Carril exclusivo · ' + E.TURNS[c.turn] : 'De frente');
} if (E.twoLanes(s)) {
    const ctrl = s.controls[c.dir];
    return [E.DIRNAME[c.dir], E.lane(c) ? 'carril derecho' : 'carril izquierdo', 'De frente', ctrl.sign !== 'none' ? E.SIGNS[ctrl.sign] : '', ctrl.light !== 'none' ? E.LIGHTS[ctrl.light] : ''].filter(Boolean).join(' · ');
} if (E.isRound(s) && s.roundMode === 'multi')
    return c.id === s.cars[1].id ? 'Ya circula · carril exterior' : E.DIRNAME[c.dir] + ' · Entrada y primera salida'; if (E.isRound(s))
    return c.id === s.cars[0].id ? s.roundMode === 'change' ? 'Carril interior → exterior' : 'Entrada a la glorieta' : 'Ya circula · carril exterior'; if (E.crossing(c))
    return E.DIRNAME[c.dir] + ' · ' + (E.kind(c) === 'pedTurn' ? 'sin paso señalizado' : 'paso señalizado'); const ctrl = s.controls[c.dir]; return [E.DIRNAME[c.dir] + ' · ' + E.TURNS[c.turn], ctrl.unpaved ? 'Sin pavimentar' : '', ctrl.sign !== 'none' ? E.SIGNS[ctrl.sign] : '', ctrl.light !== 'none' ? E.LIGHTS[ctrl.light] : ''].filter(Boolean).join(' · '); }
