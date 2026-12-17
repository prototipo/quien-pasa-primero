import { validateExercise, type NetworkExercise } from '../network/configurable';
import { temporalDefault, validateTemporal, arrivalMovement, narrowEncounter, queuedNarrow, type Arrival, type TemporalConfig } from '../network/temporal';
import { kind } from '../domain/constants';
import type { Turn } from '../domain/types';

/** Validate an empty editable draft without adding an actual participant. */
export function validateTemporalDraft(c:TemporalConfig):string|null {
    if(c.arrivals.length) return validateTemporal(c);
    const e=c.scene.entries[0];
    const probe:Arrival=c.scene.layout==='corridor'?{id:'A',dir:0,turn:'straight',at:0}: {id:'A',dir:e.dir,lane:e.lane,turn:e.turns[0],at:0,...(c.scene.layout==='round'?{exit:(e.dir+c.scene.arms.length-1)%c.scene.arms.length}:{})};
    return validateTemporal({...c,arrivals:[probe]});
}
export function fromStatic(source:NetworkExercise):{config:TemporalConfig;note:string} {
    const scene=structuredClone(source);scene.vehicles=[];
    const clearing=source.sequence?.type==='clearing'?source.sequence.vehicle:undefined;if(clearing)delete scene.sequence;
    const arrivals:Arrival[]=source.vehicles.map(v=>{
        const parts=v.movementId.split('-');
        const common={id:v.id,at:0,...(v.kind?{kind:v.kind}:{})};
        if(source.layout==='corridor'){
            const role=Number(v.movementId.at(-1)),condition=source.corridor!.condition;
            return {...common,dir:role*2,turn:'straight',...(condition===`first${role}`||condition==='unknown'?{initial:0}:{})};
        }
        if(source.layout==='round'){
            if(!/^round-\d+-enter$/.test(v.movementId))throw Error('La maniobra local no determina un recorrido completo. Configura la posición inicial y la salida en el editor temporal.');
            const dir=Number(parts[1]);return {...common,dir,turn:'right',exit:(dir+scene.arms.length-1)%scene.arms.length};
        }
        if(!/^move-\d+-\d+-(straight|right|left)$/.test(v.movementId)&&!/^crossing-\d+$/.test(v.movementId))throw Error('Trayectoria no admitida en simulación temporal.');
        return {...common,dir:Number(parts[1]),lane:parts[0]==='crossing'?0:Number(parts[2]),turn:parts[0]==='crossing'?'straight':parts[3] as Turn,...(v.id===clearing||kind(v)==='group'?{initial:0}:{})};
    });
    const config:TemporalConfig={...temporalDefault(),scene,arrivals,...(arrivals.some(a=>a.initial!==undefined)?{kinematics:{acceleration:20,braking:30}}:{})};
    const error=validateTemporalDraft(config);if(error)throw Error(error);
    return {config,note:arrivals.some(a=>a.initial!==undefined)?'Se conserva la ocupación inicial indicada por la situación estática; se activa aceleración y frenado.':source.layout==='round'&&arrivals.length?'Llegadas en t = 0. La vista estática no especifica la salida de la glorieta: se propone la salida anterior a la entrada. Revisa cada recorrido.':'Participantes y señales del escenario actual; llegadas iniciales en t = 0.'};
}
/** Changes to infrastructure never rewrite or drop arrivals, phases or restrictions. */
export function withInfrastructure(c:TemporalConfig, source:NetworkExercise):TemporalConfig {
    const scene=structuredClone(source);scene.vehicles=[];
    if(scene.layout!==c.scene.layout&&c.arrivals.length)throw Error('Cambiar la familia de vía requiere un escenario temporal nuevo: no hay correspondencia inequívoca entre recorridos.');
    if(scene.layout==='round'&&scene.arms.length!==c.scene.arms.length&&c.arrivals.length)throw Error('Cambiar el número de accesos de una glorieta requiere definir de nuevo sus recorridos.');
    const next={...structuredClone(c),scene};const error=validateTemporalDraft(next);if(error)throw Error(error);return next;
}

/** A static snapshot reconstructs a representable starting situation, never the running clock. */
export function staticSnapshot(c:TemporalConfig):NetworkExercise {
    if(queuedNarrow(c))throw Error('La gestión de colas de un estrechamiento requiere la simulación temporal.');
    if(c.arrivals.some(a=>a.at!==0))throw Error('Hay llegadas posteriores a t = 0. No existe una única situación estática equivalente.');
    if(c.arrivals.some(a=>a.changeTo!==undefined))throw Error('Hay cambios de carril programados. No existe una única situación estática equivalente.');
    if(c.signalMode!=='fixed'||c.downstream||c.corridorOpenAt!==undefined)throw Error('La regulación o las retenciones dependen del tiempo. No se pueden representar como un único ejercicio estático equivalente.');
    if(c.scene.layout==='round')throw Error('Los recorridos completos de glorieta no tienen una representación estática equivalente.');
    const scene=structuredClone(c.scene);
    scene.vehicles=c.arrivals.map(a=>({id:a.id,movementId:scene.layout==='corridor'?`corridor-${a.dir/2}`:arrivalMovement(a),...(a.kind?{kind:a.kind}:{})}));
    const initial=c.arrivals.filter(a=>a.initial!==undefined);
    if(initial.length||narrowEncounter(c)){
        const invalid=validateTemporal(c);if(invalid)throw Error(invalid);
        if(scene.layout==='cross'){
            if(initial.length!==1)throw Error('El editor estático no representa varios vehículos inicialmente dentro.');
            if(kind(initial[0])!=='group')scene.sequence={type:'clearing',vehicle:initial[0].id};
        }
        // Corridor conditions already encode the initial encounter. A
        // clearing sequence is reconstructed only if the static validator
        // recognizes it; never project an arbitrary position onto a queue.
    }
    const error=validateExercise(scene);if(error)throw Error(initial.length?'La ocupación inicial no tiene un equivalente estático: '+error:error);return scene;
}
