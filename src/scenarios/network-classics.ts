import { createExercise, type NetworkExercise } from '../network/configurable';
import type { Resolution } from '../domain/types';
export interface NetworkClassic {
    title: string;
    scenario: NetworkExercise;
    expected: {
        status: Resolution['status'];
        orders: string[][];
    };
}
const four = [0, 1, 2, 3], five = [0, 1, 2, 3, 4];
function example(title: string, scenario: NetworkExercise, moves: string[], orders: string[][], status: Resolution['status'] = 'solved'): NetworkClassic {
    scenario.vehicles = moves.map((movementId, i) => ({ id: String.fromCharCode(65 + i), movementId }));
    return { title, scenario, expected: { status, orders } };
}
export const networkClassics: NetworkClassic[] = [
    example('Cruce sin señalizar: vehículo a la derecha', createExercise(), ['move-0-0-straight', 'move-3-0-straight'], [['B', 'A']]),
    example('STOP en el acceso oeste', (() => { const s = createExercise(); s.entries.find(e => e.dir === 3)!.sign = 'stop'; return s; })(), ['move-0-0-straight', 'move-3-0-straight'], [['A', 'B']]),
    example('Fase verde norte-sur', (() => { const s = createExercise(); for (const e of s.entries)
        e.light = e.dir % 2 === 0 ? 'green' : 'red'; return s; })(), ['move-0-0-straight', 'move-3-0-straight'], [['A']]),
    example('Dos coches de frente, carriles distintos', createExercise('cross', four, 2), ['move-0-0-straight', 'move-0-1-straight'], [['A', 'B'], ['B', 'A']]),
    example('Giros separados desde el mismo acceso', createExercise('cross', four, 2), ['move-0-0-right', 'move-0-1-left'], [['A', 'B'], ['B', 'A']]),
    example('Glorieta de cinco accesos: entrada y circulación', createExercise('round', five), ['round-0-enter', 'round-0-continue'], [['B', 'A']]),
    example('Glorieta: dos entradas sin conflicto local', createExercise('round', five), ['round-0-enter', 'round-2-enter'], [['A', 'B'], ['B', 'A']]),
    example('Giro a la izquierda frente a sentido contrario', createExercise(), ['move-0-0-left', 'move-2-0-straight'], [['B', 'A']]),
    example('Todos los semáforos en rojo', (() => { const s = createExercise(); for (const e of s.entries)
        e.light = 'red'; return s; })(), ['move-0-0-straight', 'move-3-0-straight'], [[]]),
    example('Cuatro coches en conflicto circular', createExercise(), four.map(d => `move-${d}-0-straight`), [], 'cycle'),
    example('Fase semafórica conflictiva: no evaluable', (() => { const s = createExercise(); s.entries.find(e => e.dir === 0)!.light = 'green'; s.entries.find(e => e.dir === 3)!.light = 'green'; return s; })(), ['move-0-0-straight', 'move-3-0-straight'], [], 'uncertain'),
    example('Cruce asimétrico: STOP en la vía de un carril', (()=>{const s=createExercise('cross',four,2,[2,1,2,1]);s.entries.find(e=>e.dir===3)!.sign='stop';return s;})(), ['move-0-0-straight','move-3-0-straight'], [['A','B']]),
    example('Reducción a un carril: conflicto sin prioridad atribuida',createExercise('cross',four,2,[2,1,1,1]),['move-0-0-straight','move-0-1-straight'],[],'uncertain'),
    example('Glorieta de dos carriles: entrada frente al exterior',createExercise('round',five,2),['round-0-enter','round-0-continue'],[['B','A']]),
    example('Glorieta: cambio al exterior y coche en ese carril',createExercise('round',five,2),['round-0-outward','round-0-continue'],[['B','A']]),
    example('Glorieta: cambio al exterior junto a una salida',createExercise('round',five,2),['round-0-outward','round-0-exit'],[['B','A']]),
    example('Glorieta: continuación por carriles separados',createExercise('round',five,2),['round-0-inner-continue','round-0-continue'],[['A','B'],['B','A']]),
    example('Glorieta: entrada y cambio al exterior en el mismo sector',createExercise('round',five,2),['round-0-enter','round-0-outward'],[['B','A']])
];
