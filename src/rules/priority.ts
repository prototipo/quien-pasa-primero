import { SIGNS, activeLight, agent, crossing, destination, isRound, kind, mod } from '../domain/constants';
import { extensionPair } from './advanced';
import type { Control, Participant, Scenario, Precedence, Unresolved } from "../domain/types";
export function effective(c: Control, car: Participant, s: Scenario) { if (crossing(car))
    return 'normal'; if (agent(s) !== 'none')
    return agent(s) === 'all' || car.dir % 2 !== (agent(s) === 'ns' ? 0 : 1) ? 'blocked' : 'agent'; if (c.light === 'redRight')
    return car.turn === 'right' ? 'arrow' : 'blocked'; if (['red', 'amber'].includes(c.light))
    return 'blocked'; if (c.light === 'green')
    return 'green'; if (c.light === 'flash')
    return 'flash'; return 'normal'; }
export function pair(a: Participant, b: Participant, s: Scenario): Precedence | Unresolved {
    if (s.extension)
        return extensionPair(a, b, s);
    const ca = s.controls[a.dir], cb = s.controls[b.dir], ea = effective(ca, a, s), eb = effective(cb, b, s), opposite = mod(a.dir - b.dir) === 2;
    const before = (x: Participant, y: Participant, why: string, ref: string) => ({ from: x.id, to: y.id, why, ref });
    const ambiguous = (why: string) => ({ a: a.id, b: b.id, why });
    if (isRound(s) && s.roundMode === 'multi') {
        const x = s.cars[1], y = a.id === x.id ? b : a;
        return before(x, y, 'El coche que ya circula por la glorieta debe pasar por esta entrada sin verse obligado a frenar.', 'Art. 57.1.c');
    }
    if (kind(a) === 'tram' || kind(b) === 'tram') {
        const x = kind(a) === 'tram' ? a : b;
        return before(x, x === a ? b : a, 'En una intersección sin señalización, el vehículo sobre raíles tiene prioridad.', 'Art. 57.1.b');
    }
    if (kind(a) === 'group' || kind(b) === 'group') {
        const x = kind(a) === 'group' ? a : b;
        return before(x, x === a ? b : a, 'El primer ciclista ya ha iniciado el cruce: hay que respetar el paso del grupo.', 'Art. 64.2.c');
    }
    if (isRound(s) && s.roundMode === 'change')
        return before(s.cars[1], s.cars[0], 'El cambio de carril debe respetar la prioridad del vehículo que ya circula por el carril exterior.', 'Art. 74.2');
    if (isRound(s))
        return before(s.cars[1], s.cars[0], 'El vehículo que circula por la glorieta tiene prioridad frente al que pretende entrar.', 'Art. 57.1.c');
    if (crossing(a) || crossing(b)) {
        const x = crossing(a) ? a : b, y = x === a ? b : a;
        return kind(x) === 'pedTurn' ? before(x, y, 'Al girar hacia otra vía hay que dejar pasar a los peatones que la cruzan aunque no exista paso señalizado.', 'Art. 65.1.b') : before(x, y, kind(x) === 'ped' ? 'Paso de peatones señalizado: debe dejar pasar al peatón.' : 'Paso para ciclistas señalizado: debe dejar pasar al ciclista.', kind(x) === 'ped' ? 'Art. 65.1.a' : 'Art. 64.2.a');
    }
    if (kind(a) === 'urgent' || kind(b) === 'urgent') {
        const x = kind(a) === 'urgent' ? a : b, y = x === a ? b : a;
        return before(x, y, 'Servicio urgente con luz y sirena; los demás facilitan el paso, una vez comprobada la seguridad.', 'Arts. 67–69');
    }
    if ((kind(a) === 'bike') !== (kind(b) === 'bike')) {
        const bike = kind(a) === 'bike' ? a : b, motor = bike === a ? b : a;
        if (motor.turn !== 'straight') {
            if (agent(s) === 'none' && [ca, cb].every(c => !activeLight(c) && c.sign === 'none' && !c.unpaved))
                return before(bike, motor, 'El vehículo a motor gira para entrar en otra vía y tiene un ciclista próximo cuya trayectoria interfiere.', 'Art. 64.2.b');
            return ambiguous('Giro con ciclista próximo y señalización o superficie especial: esta combinación queda fuera del modelo.');
        }
    }
    if (ea === 'arrow' || eb === 'arrow') {
        const x = ea === 'arrow' ? a : b, y = x === a ? b : a;
        if (ea === 'arrow' && eb === 'arrow' || destination(x.dir, x.turn) !== destination(y.dir, y.turn))
            return ambiguous('Flecha complementaria con conflicto distinto de una incorporación al mismo carril: fuera del modelo.');
        return before(y, x, 'La flecha verde complementaria permite girar con precaución y obliga a dejar pasar a quien circula por el carril de incorporación.', 'Anexo I, 4.2.g');
    }
    if (ea === 'agent' && eb === 'agent') {
        if (opposite) {
            if (a.turn === 'left' && b.turn !== 'left')
                return before(b, a, 'El giro a la izquierda debe respetar al sentido contrario.', 'Art. 74.1');
            if (b.turn === 'left' && a.turn !== 'left')
                return before(a, b, 'El giro a la izquierda debe respetar al sentido contrario.', 'Art. 74.1');
        }
        return ambiguous('El agente permite ambos movimientos, pero el modelo no determina su precedencia.');
    }
    if (ea === 'green' && eb === 'flash')
        return before(a, b, 'Luz verde frente a amarillo intermitente.', 'Anexo I, 4.2');
    if (eb === 'green' && ea === 'flash')
        return before(b, a, 'Luz verde frente a amarillo intermitente.', 'Anexo I, 4.2');
    const yieldSign = (c: Control) => ['stop', 'yield'].includes(c.sign);
    if (ea !== 'green' && eb !== 'green') {
        if (!opposite) {
            if (yieldSign(ca) && !yieldSign(cb))
                return before(b, a, `${SIGNS[ca.sign]} en el acceso de ${a.id}: debe ceder a la vía preferente.`, 'Art. 56');
            if (yieldSign(cb) && !yieldSign(ca))
                return before(a, b, `${SIGNS[cb.sign]} en el acceso de ${b.id}: debe ceder a la vía preferente.`, 'Art. 56');
            if (ca.sign === 'priority' && cb.sign === 'none')
                return before(a, b, 'Calzada con prioridad señalizada.', 'Art. 56.4');
            if (cb.sign === 'priority' && ca.sign === 'none')
                return before(b, a, 'Calzada con prioridad señalizada.', 'Art. 56.4');
            if (ca.sign === 'priority' || cb.sign === 'priority' || (yieldSign(ca) && yieldSign(cb)))
                return ambiguous('La señalización de ambos accesos no identifica inequívocamente una vía preferente en el modelo.');
            if (ea === 'flash' || eb === 'flash')
                return ambiguous('Con amarillo intermitente sin prioridad señalizada, el modelo no decide este conflicto.');
        }
        else if (yieldSign(ca) !== yieldSign(cb) || ((ca.sign === 'priority') !== (cb.sign === 'priority') && !yieldSign(ca) && !yieldSign(cb)))
            return ambiguous('Accesos opuestos con señalización diferente: falta información sobre la vía preferente.');
    }
    if (!opposite && ea === 'normal' && eb === 'normal' && ca.sign === 'none' && cb.sign === 'none' && !!ca.unpaved !== !!cb.unpaved)
        return ca.unpaved ? before(b, a, 'La vía pavimentada tiene prioridad frente a la no pavimentada.', 'Art. 57.1.a') : before(a, b, 'La vía pavimentada tiene prioridad frente a la no pavimentada.', 'Art. 57.1.a');
    if (opposite) {
        if (a.turn === 'left' && b.turn !== 'left')
            return before(b, a, `${a.id} gira a la izquierda y debe permitir el paso al vehículo de sentido contrario.`, 'Art. 74.1');
        if (b.turn === 'left' && a.turn !== 'left')
            return before(a, b, `${b.id} gira a la izquierda y debe permitir el paso al vehículo de sentido contrario.`, 'Art. 74.1');
        return ambiguous('Las trayectorias se interfieren y no se ha establecido una precedencia inequívoca.');
    }
    if (ea === 'green' || eb === 'green')
        return ambiguous('La fase semafórica no permite determinar este conflicto.');
    return b.dir === mod(a.dir - 1) ? before(b, a, `${b.id} se aproxima por la derecha de ${a.id}.`, 'Art. 57.1') : before(a, b, `${a.id} se aproxima por la derecha de ${b.id}.`, 'Art. 57.1');
}
