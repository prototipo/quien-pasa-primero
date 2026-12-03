import { EXTENSIONS, extensionCase } from './extensions';
import { jamCase, laneCase, make, multiRound, phaseCase, roundCase, specialCase } from './factories';
import { TURNS, agent, destination, kind, lane, mod } from '../domain/constants';
import { classics } from './classics';
import type { Scenario, ScenarioOptions, Turn, Kind, Sign, Light } from "../domain/types";
import type { Result } from '../domain/types';
export function generateScenario(level:string, rng:()=>number, solve:(s:Scenario)=>Result, nextPhase:(s:Scenario)=>Scenario|null): Scenario {
    if (level === 'mixed' && rng() < .35)
        level = Object.keys(EXTENSIONS)[Math.floor(rng() * Object.keys(EXTENSIONS).length)];
    if (Object.hasOwn(EXTENSIONS, level)) {
        const variants = Object.keys(EXTENSIONS[level].variants);
        return extensionCase(level, variants[Math.floor(rng() * variants.length)], Math.floor(rng() * 4), level === 'timed' ? 5 + Math.floor(rng() * 116) : 20);
    }
    const pick = <T>(a: readonly T[]): T => a[Math.floor(rng() * a.length)], shuffle = <T>(a: T[]): T[] => { a = [...a]; for (let i = a.length - 1; i > 0; i--) {
        let j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    } return a; };
    for (let attempt = 0; attempt < 100; attempt++) {
        const type = level === 'mixed' ? pick(['basic', 'signs', 'lights', 'complex', 'round', 'users', 'surface', 'agent', 'arrow', 'lanes', 'roundMulti', 'phases', 'jam', 'special']) : level;
        if (type === 'lanes') {
            const slots = shuffle([0, 1, 2, 3].flatMap(d => [0, 1].map(l => [d, l]))).slice(0, 2 + Math.floor(rng() * 4)), axis = pick([0, 1]), style = pick(['signs', 'lights', 'none']);
            const signs: Record<number, Sign> = {}, lights: Record<number, Light> = {};
            for (const d of [0, 1, 2, 3]) {
                if (style === 'signs')
                    signs[d] = d % 2 === axis ? pick(['yield', 'stop']) : 'none';
                if (style === 'lights')
                    lights[d] = d % 2 === axis ? 'red' : 'green';
            }
            const s = make({ title: 'Cruce aleatorio de dos carriles', description: 'Todos los coches siguen de frente sin cambiar de carril. Las flechas de carril solo permiten continuar recto.', cars: slots.map(([d]) => [d]), signs, lights });
            s.lanes = 2;
            s.cars.forEach((c, i) => c.lane = slots[i][1]);
            const r = solve(s);
            if (r.error === undefined && r.status !== 'uncertain')
                return s;
            continue;
        }
        if (type === 'roundMulti') {
            const s = multiRound(pick([1, 2]), pick([0, 1, 2, 3]));
            for (const c of [s.cars[0], s.cars[2]])
                s.controls[c.dir].sign = pick(['none', 'yield', 'stop']);
            return s;
        }
        if (type === 'phases') {
            const s = phaseCase(pick([0, 1, 2, 3])), dirs = shuffle([0, 1, 2, 3]).slice(0, 2 + Math.floor(rng() * 3));
            s.cars = dirs.map((dir, i) => ({ id: String.fromCharCode(65 + i), dir, turn: pick(Object.keys(TURNS) as Turn[]), kind: pick(['car', 'car', 'moto']) }));
            const r = solve(s);
            if (r.error === undefined && r.status === 'solved' && r.allowed.length && r.blocked.length && ((next)=>next!==null&&solve(next).status==='solved')(nextPhase(s)))
                return s;
            continue;
        }
        if (type === 'jam') {
            const s = jamCase(pick([0, 1, 2, 3])), dirs = shuffle([0, 1, 2, 3]).slice(0, 2 + Math.floor(rng() * 3));
            s.cars = dirs.map((dir, i) => ({ id: String.fromCharCode(65 + i), dir, turn: pick(Object.keys(TURNS) as Turn[]), kind: pick(['car', 'car', 'moto']) }));
            s.blockedExits = shuffle([0, 1, 2, 3]).slice(0, 1 + Math.floor(rng() * 2));
            if (rng() < .5)
                s.controls.forEach(c => c.light = 'none');
            s.description = 'Las salidas marcadas están ocupadas. Entrar hacia ellas implicaría bloquear la intersección.';
            const r = solve(s);
            if (r.error === undefined && r.status === 'solved' && r.blocked.some(b => b.why.includes('59.1')))
                return s;
            continue;
        }
        if (type === 'special') {
            const k = pick<Kind>(['tram', 'group', 'pedTurn']), d = pick([0, 1, 2, 3]), s = specialCase(k, d);
            if (k === 'pedTurn') {
                s.cars[0].turn = pick(['right', 'left']);
                s.cars[1].dir = destination(d, s.cars[0].turn);
                s.description = 'A gira hacia una vía por la que B está cruzando, aunque no hay paso de peatones.';
            }
            else {
                const dir = pick([mod(d + 1), mod(d + 2), mod(d + 3)]);
                s.cars[1].dir = dir;
                s.cars[0].turn = pick(Object.keys(TURNS) as Turn[]);
                s.cars[0].kind = pick(['car', 'moto']);
            }
            const r = solve(s);
            if (r.error === undefined && r.status === 'solved' && r.edges.length)
                return s;
            continue;
        }
        if (type === 'round') {
            const lanes = pick([1, 2]), s = roundCase(lanes, pick([0, 1, 2, 3]), lanes === 2 && rng() < .4 ? 'change' : 'entry');
            if (s.roundMode === 'entry')
                s.controls[s.cars[0].dir].sign = pick(['yield', 'stop', 'none']);
            s.title = 'Cruce aleatorio · ' + s.title;
            return s;
        }
        const missing = type !== 'basic' && rng() < .28 ? Math.floor(rng() * 4) : null, dirs = [0, 1, 2, 3].filter(d => d !== missing), count = type === 'basic' ? 2 : 2 + Math.floor(rng() * (dirs.length - 1));
        const cars: [number, Turn, Kind?][] = shuffle(dirs).slice(0, count).map(d => [d, pick((Object.keys(TURNS) as Turn[]).filter(t => destination(d, t) !== missing))]);
        const signs: Record<number, Sign> = {}, lights: Record<number, Light> = {};
        let axis = Math.floor(rng() * 2), extra: ScenarioOptions = {};
        if (type === 'surface') {
            extra.unpaved = rng() < .75 ? dirs.filter(d => d % 2 === axis) : [];
            extra.skew = rng() < .5 && missing === null;
        }
        if (type === 'users') {
            const k = pick<Kind>(['ped', 'cycle', 'bike', 'ambulance', 'urgent']);
            if (['ped', 'cycle'].includes(k)) {
                const car = pick(cars), d = rng() < .5 ? car[0] : destination(car[0], car[1]);
                cars.push([d, 'straight', k]);
            }
            else
                pick(cars)[2] = k;
        }
        if (type === 'agent') {
            extra.agent = pick(['ns', 'ew', 'all']);
            if (rng() < .65)
                for (const d of dirs)
                    lights[d] = d % 2 === axis ? 'red' : 'green';
        }
        if (type === 'arrow') {
            const d = pick(dirs.filter(d => destination(d, 'right') !== missing));
            for (const j of dirs)
                lights[j] = j === d ? 'redRight' : j % 2 !== d % 2 ? 'green' : 'red';
            if (!cars.some(c => c[0] === d)) {
                cars[0] = [d, 'right'];
            }
            else if (rng() < .7)
                cars.find(c => c[0] === d)![1] = 'right';
        }
        if (type === 'signs' || type === 'complex' && rng() < .72) {
            for (const d of dirs)
                signs[d] = d % 2 === axis ? pick(['stop', 'yield']) : 'none';
        }
        if (type === 'lights' || type === 'complex' && rng() < .5) {
            for (const d of dirs)
                lights[d] = d % 2 === axis ? pick(['red', 'flash']) : 'green';
            if (type === 'lights' && rng() < .3)
                for (const d of dirs)
                    lights[d] = d % 2 === axis ? 'red' : 'amber';
        }
        const s = make({ title: 'Cruce aleatorio', description: type === 'users' ? 'Observa los participantes. Si hay una ambulancia urgente, usa luz y sirena y los demás pueden facilitar el paso con seguridad.' : type === 'agent' ? 'El agente regula el paso según la orden representada.' : 'Determina qué participantes pueden pasar en la situación representada.', missing, cars, signs, lights, ...extra });
        const r = solve(s);
        if (r.error === undefined && r.status !== 'uncertain' && (type === 'complex' || r.status === 'solved') && (type !== 'basic' || r.edges.length) && (!['users', 'surface', 'arrow'].includes(type) || r.edges.length || r.blocked.length))
            return s;
    }
    return structuredClone(level === 'lanes' ? laneCase() : level === 'roundMulti' ? multiRound() : level === 'phases' ? phaseCase() : level === 'jam' ? jamCase() : level === 'special' ? specialCase('tram') : classics[0]);
}
