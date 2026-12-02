import { validateExtension } from '../scenarios/extensions';
import { KINDS, LIGHTS, SIGNS, TURNS, activeLight, agent, crossing, destination, isRound, kind, lane, mod, twoLanes } from './constants';
import type { Scenario } from "./types";
export function validate(input: unknown): string | null {
    const s = input as Scenario;
    if (s?.extension)
        return validateExtension(s);
    if (!s || !Array.isArray(s.cars) || !Array.isArray(s.controls) || s.controls.length !== 4 || s.cars.length < (s.phasePlan ? 1 : 2) || s.cars.length > 5 || !(s.missing === null || Number.isInteger(s.missing) && s.missing !== null && s.missing >= 0 && s.missing < 4))
        return 'El cruce necesita entre dos y cinco participantes y accesos válidos.';
    if (!['none', 'ns', 'ew', 'all'].includes(agent(s)) || ![undefined, 0, 1, 2].includes(s.round) || ![undefined, true, false].includes(s.skew))
        return 'Configuración de cruce no reconocida.';
    if (s.controls.some(c => !c || !Object.hasOwn(SIGNS, c.sign) || !Object.hasOwn(LIGHTS, c.light) || ![undefined, true, false].includes(c.unpaved)))
        return 'Señalización no reconocida.';
    if (s.cars.some(c => !c || (!Object.hasOwn(KINDS, kind(c)) || kind(c) === 'truck') || !(/^[A-E]$/).test(c.id) || !Number.isInteger(c.dir) || c.dir < 0 || c.dir > 3 || !Object.hasOwn(TURNS, c.turn) || c.dir === s.missing || !crossing(c) && destination(c.dir, c.turn) === s.missing))
        return 'Hay un participante o trayectoria que no existe en este cruce.';
    const vehicles = s.cars.filter(c => !crossing(c)), walkers = s.cars.filter(crossing);
    if (![undefined, 1, 2].includes(s.lanes) || ![undefined, true, false].includes(s.phasePlan) || s.blockedExits !== undefined && (!Array.isArray(s.blockedExits) || s.blockedExits.some(d => !Number.isInteger(d) || d < 0 || d > 3 || d === s.missing)))
        return 'Configuración de carriles, fases o retenciones no válida.';
    if (s.cars.some(c => ![undefined, 0, 1].includes(c.lane) || !twoLanes(s) && lane(c) !== 0))
        return 'Carril no válido.';
    if (twoLanes(s) && (isRound(s) || s.skew || s.missing !== null || s.phasePlan || s.blockedExits?.length || agent(s) !== 'none' || s.cars.some(c => kind(c) !== 'car' || c.turn !== 'straight') || s.controls.some(c => c.unpaved || !['none', 'off', 'green', 'red'].includes(c.light))))
        return 'Dos carriles: solo cruce de cuatro accesos, coches de frente, señales verticales o fases verde/rojo.';
    if (s.phasePlan && (s.missing !== null || isRound(s) || walkers.length || s.cars.some(c => !['car', 'moto'].includes(kind(c))) || agent(s) !== 'none' || s.blockedExits?.length || s.controls.some(c => !['green', 'red'].includes(c.light)) || s.controls.some((c, d) => c.light !== s.controls[mod(d + 2)].light || c.light === s.controls[mod(d + 1)].light)))
        return 'Las fases sucesivas requieren verde y rojo por ejes, sin otros condicionantes.';
    if (s.blockedExits?.length && (isRound(s) || walkers.length || s.cars.some(c => !['car', 'moto'].includes(kind(c))) || agent(s) !== 'none'))
        return 'Retenciones: solo coches y motocicletas en cruces ordinarios, sin agentes ni pasos transversales.';
    const specials = vehicles.filter(c => ['tram', 'group'].includes(kind(c)));
    if (specials.length && (specials.length !== 1 || specials[0].turn !== 'straight' || walkers.length || isRound(s) || s.skew || agent(s) !== 'none' || s.controls.some(c => activeLight(c) || c.sign !== 'none' || c.unpaved) || vehicles.some(c => !['car', 'moto', 'tram', 'group'].includes(kind(c)))))
        return 'Tranvía o grupo: un solo participante especial, de frente, sin señalización ni otros usuarios especiales.';
    if (walkers.some(c => kind(c) === 'pedTurn') && (!vehicles.some(c => c.turn !== 'straight' && destination(c.dir, c.turn) === walkers[0].dir) || vehicles.some(c => c.dir === walkers[0].dir || c.turn === 'straight' && destination(c.dir, c.turn) === walkers[0].dir)))
        return 'Peatón sin paso: solo un cruce de la vía a la que giran los vehículos; sin otros movimientos que lo intercepten.';
    if (new Set(vehicles.map(c => `${c.dir}:${lane(c)}`)).size !== vehicles.length || new Set(s.cars.map(c => c.id)).size !== s.cars.length || walkers.length > 1)
        return 'Solo se admite un vehículo por carril de acceso y un usuario en un paso transversal.';
    if (isRound(s) && s.roundMode === 'multi') {
        const [a, b, c] = s.cars;
        if (s.cars.length !== 3 || s.missing !== null || s.skew || s.phasePlan || s.blockedExits?.length || agent(s) !== 'none' || s.cars.some(c => kind(c) !== 'car') || b.dir !== mod(a.dir + 1) || c.dir !== mod(a.dir + 2) || a.turn !== 'right' || b.turn !== 'straight' || c.turn !== 'right' || s.controls.some((ctrl, d) => activeLight(ctrl) || ctrl.unpaved || ([a.dir, c.dir].includes(d) ? !['none', 'stop', 'yield'].includes(ctrl.sign) : ctrl.sign !== 'none')))
            return 'Glorieta de tres coches: dos entradas opuestas y un vehículo en el exterior que pasa por ambas.';
        return null;
    }
    if (isRound(s)) {
        if (![undefined, 'entry', 'change'].includes(s.roundMode) || s.roundMode === 'change' && (s.round !== 2 || s.controls.some(c => c.sign !== 'none')) || s.missing !== null || s.skew || s.cars.length !== 2 || s.cars.some(c => kind(c) !== 'car') || s.cars[1].dir !== mod(s.cars[0].dir + 1) || s.cars[0].turn !== 'right' || s.cars[1].turn !== 'straight' || agent(s) !== 'none' || s.controls.some(c => activeLight(c) || c.unpaved) || !['none', 'yield', 'stop'].includes(s.controls[s.cars[0].dir].sign) || s.controls.some((c, i) => i !== s.cars[0].dir && c.sign !== 'none'))
            return 'Glorieta: se admite el caso de entrada y vehículo en carril exterior, sin semáforos ni agente.';
        return null;
    }
    const dirs = [0, 1, 2, 3].filter(d => d !== s.missing), greens = dirs.filter(i => s.controls[i].light === 'green');
    if (greens.some(i => greens.some(j => mod(i - j) % 2 === 1)))
        return 'Hay luces verdes circulares en accesos perpendiculares. Esta fase no está contemplada.';
    const active = dirs.filter(i => activeLight(s.controls[i]));
    if (dirs.some(d => dirs.includes(mod(d + 2)) && !!s.controls[d].unpaved !== !!s.controls[mod(d + 2)].unpaved))
        return 'En este modelo, los dos accesos de una misma vía deben tener la misma superficie.';
    if (active.length && active.length !== dirs.length)
        return 'Si hay semáforos activos, define todos los accesos.';
    if (walkers.length && (active.length || agent(s) !== 'none' || vehicles.some(c => kind(c) === 'urgent')))
        return 'Los pasos transversales se modelan sin semáforos, agente ni servicio urgente.';
    if (walkers.length && vehicles.some(c => kind(c) === 'bike') && kind(walkers[0]) === 'cycle')
        return 'No se modelan conflictos entre dos ciclistas en un paso ciclista.';
    if (vehicles.some(c => kind(c) === 'urgent') && (vehicles.filter(c => kind(c) === 'urgent').length > 1 || active.length || s.controls.some(c => c.sign !== 'none' || c.unpaved)))
        return 'Servicio urgente: un solo vehículo prioritario, sin semáforos ni señales verticales ni vías sin pavimentar; puede haber agente.';
    if (dirs.some(d => s.controls[d].light === 'redRight' && dirs.some(j => j !== d && !['red', 'green'].includes(s.controls[j].light))))
        return 'La flecha complementaria se modela con el resto de semáforos en rojo o verde circular.';
    return null;
}
