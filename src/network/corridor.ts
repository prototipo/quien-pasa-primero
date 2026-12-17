import type { Kind, Resolution, Result } from '../domain/types';
import type { NetworkExercise } from './configurable';
import type { NetworkScene, Point } from './types';
import { kind } from '../domain/constants';
import { movementConflict } from './geometry';
import { validateNetworkScene } from './validate';
import { rotate } from '../geometry/paths';

// One local encounter; no speeds, reversing trajectories or alternating queues.
export const corridorConditions = {
    merge: 'Incorporación desde carril de aceleración; ambos vehículos coinciden en el punto de incorporación',
    first0: 'El vehículo del sentido 1 ya está dentro del estrechamiento sin señalizar',
    first1: 'El vehículo del sentido 2 ya está dentro del estrechamiento sin señalizar',
    unknown: 'Sin señalización ni certeza de quién entró primero; uno debe retroceder',
    work0: 'Personal de obras autoriza solo el sentido 1',
    work1: 'Personal de obras autoriza solo el sentido 2',
    workStop: 'Personal de obras ordena esperar a ambos sentidos',
    slope0: 'Pendiente del 8 %: sentido 1 ascendente, sin apartadero accesible antes',
    slope1: 'Pendiente del 8 %: sentido 2 ascendente, sin apartadero accesible antes'
} as const;
export const additionalCorridorConditions = {
    railOpen:'Paso a nivel abierto, sin tren próximo ni otra señal de detención; ambas salidas libres',
    railClosed:'Paso a nivel con barrera cerrada',
    railMoving:'Paso a nivel con barrera en movimiento',
    railJam0:'Paso a nivel abierto; la salida del sentido 1 está ocupada',
    railJam1:'Paso a nivel abierto; la salida del sentido 2 está ocupada',
    changeLeft:'Cambio al carril izquierdo: el vehículo 1 cambia, el otro ocupa el carril de destino',
    changeRight:'Cambio al carril derecho: el vehículo 1 cambia, el otro ocupa el carril de destino'
} as const;
export const allCorridorConditions = {...corridorConditions,...additionalCorridorConditions};
export type CorridorCondition = keyof typeof allCorridorConditions;
export interface Corridor { condition: CorridorCondition; orientation: number }
export const corridorMovement = (role: number) => `corridor-${role}`;
export const corridorKinds: Kind[] = ['car','truck','moto'];
export function createCorridor(condition: CorridorCondition = 'first0', orientation = 0): NetworkExercise {
    return {schemaVersion:1,layout:'corridor',arms:[0,2],laneCount:1,entries:[],vehicles:[],corridor:{condition,orientation}};
}
export function buildCorridor(s: NetworkExercise, fullApproaches=false): NetworkScene {
    const {condition,orientation}=s.corridor!;
    const network: NetworkScene['network']={schemaVersion:1,nodes:[],lanes:[],movements:[]};
    const p=(a:Point):Point=>{const [x,y]=rotate([...a],orientation);return [x,y];};
    const smooth=(a:Point,b:Point):Point[]=>Array.from({length:17},(_,i)=>{const t=i/16,u=t*t*(3-2*t);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*t];});
    const add=(id:string,points:Point[])=>{const from=id+'-start',to=id+'-end';network.nodes.push({id:from,point:points[0]},{id:to,point:points.at(-1)!});network.lanes.push({id,road:'corridor',from,to,points,control:{sign:'none',light:'none'}});};
    for (const role of [0,1]) {
        let incoming:Point[], path:Point[], outgoing:Point[];
        if(condition.startsWith('rail')) {
            const z=role===0?1:-1;
            incoming=[[-22*z,-205*z],[-22*z,-65*z]];
            path=[[-22*z,-65*z],[-22*z,65*z]];
            outgoing=[[-22*z,65*z],[-22*z,205*z]];
        } else if(condition.startsWith('change')) {
            const target=condition==='changeLeft'?22:-22, x=role===0?-target:target;
            incoming=[[x,-205],[x,-115]];
            path=role===0?smooth([x,-115],[target,100]):[[target,-115],[target,100]];
            outgoing=[[target,100],[target,205]];
        } else if(condition==='merge') {
            // Traffic moves south; the acceleration lane is on its right (west on the drawing).
            const x=role===0?-68:-22;
            incoming=[[x,-205],[x,-115]];
            path=role===0?[[x,-115],...smooth([x,-70],[-22,55]),[-22,100]]:[[x,-115],[x,100]];
            outgoing=[[-22,100],[-22,205]];
        } else {
            const z=role===0?1:-1;
            const inside=!fullApproaches&&(condition===`first${role}`||condition==='unknown');
            incoming=inside?[[0,-63*z],[0,-12*z]]:[[-22*z,-205*z],[-22*z,-115*z]];
            path=inside?[[0,-12*z],...smooth([0,70*z],[-22*z,115*z])]:[...smooth([-22*z,-115*z],[0,-70*z]),...smooth([0,70*z],[-22*z,115*z])];
            outgoing=[[-22*z,115*z],[-22*z,205*z]];
        }
        const from=`corridor-in-${role}`,to=condition==='merge'||condition.startsWith('change')?'corridor-out-main':`corridor-out-${role}`;
        add(from,incoming.map(p));if(!network.lanes.some(l=>l.id===to))add(to,outgoing.map(p));
        network.movements.push({id:corridorMovement(role),fromLane:from,toLane:to,turn:'straight',points:path.map(p)});
    }
    return {network,participants:s.vehicles.map(v=>({...v,kind:kind(v)}))};
}
export function validateCorridor(s: NetworkExercise): string|null {
    const c=s.corridor;
    if(!c||typeof c!=='object'||typeof c.condition!=='string'||!Object.hasOwn(allCorridorConditions,c.condition)||!Number.isInteger(c.orientation)||c.orientation<0||c.orientation>3||s.laneCount!==1||JSON.stringify(s.arms)!=='[0,2]'||s.entries.length||s.lanesByArm!==undefined||s.agent!==undefined||s.unpavedArms!==undefined||s.blockedExits!==undefined)return 'Configuración de tramo especial no admitida.';
    if(s.vehicles.length>2||s.vehicles.some(v=>!v||!['A','B','C','D','E','F'].includes(v.id)||!['corridor-0','corridor-1'].includes(v.movementId)||(v.kind!==undefined&&!corridorKinds.includes(v.kind)))||new Set(s.vehicles.map(v=>v.id)).size!==s.vehicles.length||new Set(s.vehicles.map(v=>v.movementId)).size!==s.vehicles.length)return 'Se admite un vehículo por trayectoria, de tipo turismo, camión o motocicleta.';
    return validateNetworkScene(buildCorridor(s));
}
export function corridorLabel(s:NetworkExercise,role:number) { if(s.corridor!.condition.startsWith('change'))return role===0?'Cambia de carril':'Ocupa el carril de destino'; return s.corridor!.condition==='merge'?(role===0?'Carril de aceleración':'Calzada de la autovía'):`Sentido ${role+1}`; }
export function solveCorridor(s:NetworkExercise):Result {
    const c=s.corridor!.condition,r:Resolution={status:'solved',allowed:[],blocked:[],edges:[],unknown:[],stops:[],orders:[]};
    const role=(v:NetworkExercise['vehicles'][number])=>Number(v.movementId.at(-1));
    for(const v of s.vehicles) {
        if(c==='railClosed'||c==='railMoving')r.blocked.push({id:v.id,why:'Detenerse hasta que el paso quede libre (art. 95.2).'});
        else if(c===`railJam${role(v)}`)r.blocked.push({id:v.id,why:'No cruzar si existe riesgo de quedar inmovilizado sobre las vías (art. 95.3).'});
        else if(c==='workStop'||c.startsWith('work')&&c!==`work${role(v)}`)r.blocked.push({id:v.id,why:'El personal de obras indica que este sentido debe esperar (art. 60.5).'});
        else r.allowed.push(v.id);
    }
    const [a,b]=s.vehicles.filter(v=>r.allowed.includes(v.id));
    if(a&&b){
        if(c.startsWith('rail')){r.orders=[[a.id,b.id],[b.id,a.id]];return r;}
        const {network}=buildCorridor(s),m=network.movements;
        if(movementConflict(m[0],m[1],20)==='none')return {error:'El tramo no presenta el conflicto previsto.'};
        let winner:number|undefined,why='',ref='';
        if(c.startsWith('change')){winner=1;why='El desplazamiento lateral debe respetar al vehículo que ocupa el carril de destino.';ref='Art. 74.2';}
        else if(c==='merge'){winner=1;why='El vehículo que se incorpora debe ceder el paso; el tráfico de la vía debe facilitar la incorporación cuando sea posible.';ref='Arts. 57.1.d y 72–73';}
        else if(c.startsWith('first')){winner=Number(c.at(-1));why='En este estrechamiento sin señalizar tiene preferencia quien ya ha entrado.';ref='Art. 60.1';}
        else if(c.startsWith('slope')){winner=Number(c.at(-1));why='El vehículo ascendente tiene preferencia en este tramo estrecho de gran pendiente sin apartadero previo accesible.';ref='Art. 63';}
        else if(c==='unknown'){
            const rank={truck:3,car:2,moto:1};const x=rank[kind(a) as keyof typeof rank],y=rank[kind(b) as keyof typeof rank];
            if(x!==y){winner=role(x>y?a:b);why='No consta quién entró primero y uno debe retroceder; se aplica el orden por tipo de vehículo.';ref='Arts. 60.1 y 62.1';}
        }
        if(winner===undefined){r.status='uncertain';r.unknown.push({a:a.id,b:b.id,why:'Faltan datos sobre distancia de marcha atrás, dimensiones o masa; no se asigna prioridad.'});return r;}
        const first=role(a)===winner?a:b,second=first===a?b:a;
        r.edges.push({from:first.id,to:second.id,why,ref});r.orders=[[first.id,second.id]];
    } else r.orders=[[...r.allowed]];
    return r;
}
export function randomCorridor(rng:()=>number=Math.random):NetworkExercise {
    const conditions=Object.keys(corridorConditions) as CorridorCondition[];
    const s=createCorridor(conditions[Math.floor(rng()*conditions.length)],Math.floor(rng()*4));
    s.vehicles=[0,1].map(role=>({id:role===0?'A':'B',movementId:corridorMovement(role),kind:corridorKinds[Math.floor(rng()*corridorKinds.length)]}));
    if(rng()<.5)s.vehicles.reverse();return s;
}
export function randomAdditionalCorridor(rng:()=>number=Math.random):NetworkExercise {
    const conditions=Object.keys(additionalCorridorConditions) as CorridorCondition[];
    const s=createCorridor(conditions[Math.floor(rng()*conditions.length)],Math.floor(rng()*4));
    s.vehicles=[0,1].map(role=>({id:role===0?'A':'B',movementId:corridorMovement(role),kind:corridorKinds[Math.floor(rng()*corridorKinds.length)]}));
    if(rng()<.5)s.vehicles.reverse();return s;
}
