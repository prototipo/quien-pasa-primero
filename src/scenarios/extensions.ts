import { make } from './factories';
import { DIR, agent, kind, lane, mod } from '../domain/constants';
import type { Scenario } from "../domain/types";
export const EXTENSIONS: Record<string, {
    label: string;
    variants: Record<string, string>;
}> = { merge: { label: 'Incorporación a autovía', variants: { right: 'Incorporación desde la derecha' } }, change: { label: 'Cambio de carril', variants: { right: 'Al carril derecho', left: 'Al carril izquierdo' } }, narrow: { label: 'Estrechamiento', variants: { firstA: 'A ya ha entrado', firstB: 'B ya ha entrado', truck: 'Duda sobre entrada: turismo y camión', workA: 'Personal de obras autoriza A', workB: 'Personal de obras autoriza B', slope: 'Pendiente: A asciende, sin apartadero próximo' } }, rail: { label: 'Paso a nivel', variants: { closed: 'Barrera cerrada', moving: 'Barrera en movimiento', open: 'Abierto y salida libre', jam: 'Abierto, salida de A bloqueada' } }, turn: { label: 'Carriles de giro', variants: { left: 'Giro izquierdo frente a sentido contrario', right: 'Giro derecho y recto en carriles separados' } }, arrival: { label: 'Llegadas sucesivas', variants: { clear: 'A ya está cruzando antes de que llegue B', simultaneous: 'B llega antes de que A entre; ambos presentes' } }, timed: { label: 'Fases configurables', variants: { ns: 'Primera fase norte-sur', ew: 'Primera fase este-oeste' } } };
export function extensionCase(type: string, variant: string, d = 0, seconds = 20, stage = 0): Scenario {
    const config = EXTENSIONS[type];
    if (!config || !Object.hasOwn(config.variants, variant) || !Number.isInteger(d) || d < 0 || d > 3 || !Number.isInteger(seconds) || seconds < 5 || seconds > 120 || ![0, 1].includes(stage) || stage && type !== 'timed' && !(type === 'arrival' && variant === 'clear'))
        throw Error('Escenario avanzado no válido.');
    const ext = { type, variant, d, seconds, stage };
    let s = make({ title: config.label + ' · ' + config.variants[variant], cars: [[d], [mod(d + 2)]] });
    s.extension = ext;
    if (type === 'merge' || type === 'change') {
        s.cars[1].dir = d;
        s.description = type === 'merge' ? 'A entra por el carril de aceleración; B circula por la autovía y ambos coinciden en la incorporación. B debe facilitarla en la medida de lo posible, sin perder su prioridad.' : 'A quiere ocupar el carril en el que B ya circula. La marca discontinua permite la maniobra, pero debe respetar a B.';
    }
    if (type === 'narrow') {
        s.description = variant === 'truck' ? 'No hay señalización ni certeza de quién entró primero. A es un turismo y B un camión; uno debe retroceder.' : variant === 'slope' ? 'Tramo estrecho con pendiente del 8 %, sin señalización. A asciende y no puede alcanzar antes un apartadero.' : variant.startsWith('work') ? 'El personal de obras autoriza únicamente el sentido de ' + variant.at(-1) + '. Los vehículos pueden detenerse sin peligro.' : variant.at(-1) + ' ya ha entrado en el tramo estrecho sin señalización; el otro todavía está fuera.';
        if (variant === 'truck')
            s.cars[1].kind = 'truck';
    }
    if (type === 'rail')
        s.description = variant === 'jam' ? 'Barrera abierta, sin tren próximo; A quedaría inmovilizado sobre las vías por una retención. B dispone de salida libre.' : variant === 'open' ? 'Barrera abierta, sin tren próximo ni otra señal de detención. Ambos han comprobado que pueden despejar las vías.' : 'La barrera está ' + (variant === 'closed' ? 'cerrada' : 'en movimiento') + '. Los dos vehículos deben esperar hasta tener paso libre.';
    if (type === 'turn') {
        s.lanes = 2;
        s.cars[0].turn = variant === 'left' ? 'left' : 'right';
        s.cars[0].lane = variant === 'left' ? 0 : 1;
        s.cars[1].lane = 0;
        if (variant === 'right')
            s.cars[1].dir = d;
        s.description = variant === 'left' ? 'A utiliza el carril exclusivo de giro a la izquierda; B sigue recto en sentido contrario. No hay señalización de prioridad.' : 'A gira desde el carril derecho exclusivo; B continúa recto por el carril izquierdo. No cambian de carril y las trayectorias son compatibles.';
    }
    if (type === 'arrival') {
        s.cars[1].dir = mod(d + 3);
        s.description = variant === 'simultaneous' ? 'A llegó antes, pero aún no había entrado y ambos deben decidir ahora. B se aproxima por su derecha.' : stage ? 'A ha despejado el cruce; B puede avanzar si sigue libre.' : 'A ya ha iniciado legalmente el cruce y no puede detenerse sin bloquearlo. B llega después y debe esperar a que quede libre.';
        if (variant === 'clear' && stage)
            s.cars = s.cars.slice(1);
    }
    if (type === 'timed') {
        const axis = (d + (variant === 'ew' ? 1 : 0) + stage) % 2;
        s = make({ title: 'Fase semafórica ' + (stage + 1) + ' · ' + seconds + ' s nominales', description: 'Duración nominal de verde: ' + seconds + ' s. El avance es manual y presupone que los autorizados han despejado el cruce y se ha respetado el intervalo de seguridad; no calcula tiempos reales.', cars: [[d], [mod(d + 1)]], lights: Object.fromEntries(DIR.map((_, i) => [i, i % 2 === axis ? 'green' : 'red'])) });
        if (stage)
            s.cars = s.cars.filter(c => c.dir % 2 === axis);
        s.extension = ext;
    }
    return s;
}
export function validateExtension(s: Scenario) { try {
    const { type, variant, d, seconds, stage } = s.extension!, t = extensionCase(type, variant, d, seconds, stage);
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    if (!same(s.cars, t.cars) || !same(s.controls, t.controls) || s.missing !== null || !!s.round || !!s.skew || agent(s) !== 'none' || !!s.phasePlan || s.blockedExits?.length || (s.lanes || 1) !== (t.lanes || 1))
        return 'Los escenarios avanzados se configuran mediante su editor específico.';
    return null;
}
catch {
    return 'Escenario avanzado no válido.';
} }
