import { activeLight, crossing, kind } from '../domain/constants';
import type { Control, Precedence, Unresolved } from '../domain/types';
import type { Movement } from '../network/types';
import type { Layout, Vehicle } from '../network/configurable';

// Only explicit facts from the simplified scene are used. A missing signal phase
// or emergency clearance is not inferred from a participant's appearance.
export function userPriority(a: Vehicle, b: Vehicle, ma: Movement, mb: Movement, ca: Control, cb: Control, layout: Layout): Precedence | Unresolved | undefined {
    const ka = kind(a), kb = kind(b);
    const before = (x: Vehicle, y: Vehicle, why: string, ref: string): Precedence => ({from:x.id,to:y.id,why,ref});
    const unknown = (why: string): Unresolved => ({a:a.id,b:b.id,why});
    const plain = [ca, cb].every(c => !activeLight(c) && c.sign === 'none');
    if (crossing(a) || crossing(b)) {
        if (crossing(a) && crossing(b)) return unknown('Dos pasos transversales interfieren; no se presupone prioridad.');
        const x = crossing(a) ? a : b, y = x === a ? b : a, mx = x === a ? ma : mb, my = x === a ? mb : ma;
        if ([ka,kb].includes('urgent') || [ka,kb].includes('group') || [ka,kb].includes('tram') || activeLight(x === a ? cb : ca)) return unknown('Interacción con un paso transversal y servicio urgente, grupo, tranvía o semáforo: faltan datos sobre el paso seguro.');
        if (kind(x) === 'pedTurn') {
            if (my.turn !== 'straight' && my.toLane.split('-')[1] === mx.id.split('-')[1]) return before(x,y,'Al girar hacia la vía que cruza el peatón se debe respetar su paso, aunque no esté señalizado.','Art. 65.1.b');
            return unknown('Peatón sin paso señalizado fuera del supuesto de giro: no se presupone que pueda iniciar el cruce.');
        }
        return before(x,y,kind(x)==='ped'?'Peatón en paso señalizado.':'Ciclista en paso ciclista señalizado.',kind(x)==='ped'?'Art. 65.1.a':'Art. 64.2.a');
    }
    if (ka === 'urgent' || kb === 'urgent') {
        if (ka === kb || [ka,kb].includes('tram') || [ka,kb].includes('group') || layout !== 'cross' || !plain) return unknown('Servicio urgente con otras obligaciones: no se ha establecido que pueda pasar con seguridad.');
        const x=ka==='urgent'?a:b; return before(x,x===a?b:a,'Servicio urgente con señales especiales; los demás facilitan el paso una vez garantizada la seguridad.','Arts. 67–69');
    }
    if (ka === 'tram' || kb === 'tram') {
        if (ka === kb || [ka,kb].includes('group') || !plain || layout !== 'cross') return unknown('Conflicto con tranvía fuera de la intersección sin señalización admitida.');
        const x=ka==='tram'?a:b; return before(x,x===a?b:a,'En una intersección sin señalización, el vehículo sobre raíles tiene prioridad.','Art. 57.1.b');
    }
    if (ka === 'group' || kb === 'group') {
        if (ka === kb || !plain || layout !== 'cross') return unknown('Grupo de ciclistas con condiciones no contempladas.');
        const x=ka==='group'?a:b; return before(x,x===a?b:a,'El primer ciclista ya ha iniciado el cruce; se respeta el paso del grupo.','Art. 64.2.c');
    }
    if ((ka === 'bike') !== (kb === 'bike')) {
        const x=ka==='bike'?a:b, y=x===a?b:a, my=x===a?mb:ma;
        if (my.turn !== 'straight' && layout === 'cross') {
            if (!plain) return unknown('Giro con ciclista próximo y señalización: combinación aún no evaluable.');
            return before(x,y,'Vehículo a motor que gira hacia otra vía con un ciclista próximo cuya trayectoria interfiere.','Art. 64.2.b');
        }
        if (layout === 'round' && my.turn !== 'straight') return unknown('Giro en glorieta con ciclista próximo: se requiere información adicional sobre la trayectoria.');
    }
    return undefined;
}
