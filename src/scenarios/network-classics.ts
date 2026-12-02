import { createCorridor, type CorridorCondition } from '../network/corridor';
import { createExercise, type NetworkExercise } from '../network/configurable';
import type { Kind, Resolution } from '../domain/types';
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

function userExample(title:string,a:string,b:string,k:Kind,orders:string[][],status:Resolution['status']='solved'):NetworkClassic {
    const c=example(title,createExercise(),[a,b],orders,status);
    c.scenario.vehicles[1].kind=k;return c;
}
networkClassics.push(
    userExample('Motocicleta: prioridad a la derecha','move-0-0-straight','move-3-0-straight','moto',[['B','A']]),
    userExample('Ambulancia ordinaria: prioridad del otro acceso','move-0-0-straight','move-1-0-straight','ambulance',[['A','B']]),
    userExample('Ambulancia urgente: facilitar el paso','move-0-0-straight','move-1-0-straight','urgent',[['B','A']]),
    userExample('Tranvía en cruce sin señales','move-0-0-straight','move-1-0-straight','tram',[['B','A']]),
    userExample('Grupo ciclista: primero ya en el cruce','move-0-0-straight','move-1-0-straight','group',[['B','A']]),
    userExample('Giro a la izquierda con bicicleta próxima','move-0-0-left','move-2-0-straight','bike',[['B','A']]),
    userExample('Peatón en paso señalizado de salida','move-0-0-straight','crossing-2','ped',[['B','A']]),
    userExample('Ciclista en paso señalizado de entrada','move-0-0-straight','crossing-0','cycle',[['B','A']]),
    userExample('Giro con peatón cruzando sin paso señalizado','move-0-0-left','crossing-1','pedTurn',[['B','A']]),
    userExample('Paso de peatones en otro acceso','move-0-0-straight','crossing-1','ped',[['A','B'],['B','A']]),
    userExample('Camión: no adquiere prioridad por tamaño','move-0-0-straight','move-1-0-straight','truck',[['A','B']])
);

// Snapshot exercises: the officer's orders concern stationary approaches.
function regulatedExample(title:string, configure:(s:NetworkExercise)=>void, orders:string[][], moves=['move-0-0-straight','move-3-0-straight']):NetworkClassic {
    const s=createExercise();configure(s);return example(title,s,moves,orders);
}
networkClassics.push(
    regulatedExample('Agente: norte-sur autorizado aunque el semáforo esté rojo',s=>{s.agent='ns';s.entries[0].light='red';s.entries[0].sign='stop';s.entries[3].light='green';},[['A']]),
    regulatedExample('Agente: este-oeste autorizado',s=>{s.agent='ew';s.entries[0].light='green';s.entries[3].light='red';},[['B']]),
    regulatedExample('Agente: brazo levantado, todos detenidos',s=>{s.agent='all';s.entries[0].light='green';},[[]]),
    regulatedExample('Agente: giro a la izquierda y sentido contrario',s=>{s.agent='ns';s.entries[0].light='red';},[['B','A']],['move-0-0-left','move-2-0-straight']),
    regulatedExample('Obras: carril cerrado pese a la luz verde',s=>{s.entries[0].temporaryClosed=true;s.entries[0].light='green';s.entries[3].light='green';},[['B']]),
    regulatedExample('Vía pavimentada frente a acceso sin pavimentar',s=>{s.unpavedArms=[3];},[['A','B']]),
    regulatedExample('Amarillo intermitente con STOP',s=>{s.entries[3].light='flash';s.entries[3].sign='stop';},[['A','B']]),
    regulatedExample('Amarillo intermitente frente a verde',s=>{s.entries[0].light='green';s.entries[3].light='flash';},[['A','B']])
);

function corridorExample(title:string, condition:CorridorCondition, orders:string[][], kinds:Kind[]=['car','car'], status:Resolution['status']='solved'):NetworkClassic {
    const c=example(title,createCorridor(condition),['corridor-0','corridor-1'],orders,status);
    c.scenario.vehicles.forEach((v,i)=>{if(kinds[i]!=='car')v.kind=kinds[i];});return c;
}
networkClassics.push(
    corridorExample('Incorporación: ceder al vehículo de la autovía','merge',[['B','A']]),
    corridorExample('Estrechamiento: A ya ha entrado','first0',[['A','B']]),
    corridorExample('Estrechamiento: B ya ha entrado','first1',[['B','A']]),
    corridorExample('Estrechamiento: turismo y camión, uno debe retroceder','unknown',[['B','A']],['car','truck']),
    corridorExample('Estrechamiento: dos turismos, datos insuficientes','unknown',[],['car','car'],'uncertain'),
    corridorExample('Obras: personal autoriza sentido 1','work0',[['A']]),
    corridorExample('Obras: personal autoriza sentido 2','work1',[['B']]),
    corridorExample('Obras: ambos sentidos detenidos','workStop',[[]]),
    corridorExample('Pendiente: A asciende sin apartadero previo','slope0',[['A','B']]),
    corridorExample('Pendiente: B asciende sin apartadero previo','slope1',[['B','A']]),
    corridorExample('Paso a nivel: abierto y salidas libres','railOpen',[['A','B'],['B','A']]),
    corridorExample('Paso a nivel: barrera cerrada','railClosed',[[]]),
    corridorExample('Paso a nivel: barrera en movimiento','railMoving',[[]]),
    corridorExample('Paso a nivel: retención en sentido 1','railJam0',[['B']]),
    corridorExample('Paso a nivel: retención en sentido 2','railJam1',[['A']]),
    corridorExample('Cambio al carril izquierdo','changeLeft',[['B','A']]),
    corridorExample('Cambio al carril derecho','changeRight',[['B','A']]),
    regulatedExample('Retención: salida ocupada aunque haya verde',s=>{s.blockedExits=[2];s.entries[0].light='green';s.entries[3].light='green';},[['B']]),
    regulatedExample('Flecha complementaria: giro y vehículo con verde',s=>{s.entries[0].light='redRight';s.entries[1].light='green';},[['B','A']],['move-0-0-right','move-1-0-straight']),
    regulatedExample('Flecha complementaria: no autoriza seguir recto',s=>{s.entries[0].light='redRight';s.entries[3].light='green';},[['B']])
);

const signalSequence=example('Dos fases semafóricas sucesivas',createExercise(),['move-0-0-straight','move-1-0-straight','move-2-0-straight'],[['A','C'],['C','A']]);
signalSequence.scenario.entries.forEach(e=>e.light=e.dir%2===0?'green':'red');
signalSequence.scenario.sequence={type:'signals',seconds:20};
const clearingSequence=example('A ya está dentro del cruce cuando llega B',createExercise(),['move-0-0-straight','move-3-0-straight'],[['A']]);
clearingSequence.scenario.sequence={type:'clearing',vehicle:'A'};
networkClassics.push(signalSequence,clearingSequence);
