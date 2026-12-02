import { jamCase, laneCase, make, multiRound, phaseCase, roundCase, specialCase } from './factories';
import { agent } from '../domain/constants';
import { EXTENSIONS, extensionCase } from './extensions';
export const classics = [
    make({ title: 'El vehículo de la derecha', description: 'Dos coches llegan a un cruce sin señales.', cars: [[0], [3]] }),
    make({ title: 'Un STOP en la vía secundaria', description: 'La vía este-oeste es preferente.', cars: [[3], [1], [2]], signs: { 0: 'stop', 2: 'stop' } }),
    make({ title: 'Ceda el paso', description: 'Un coche quiere incorporarse a la vía preferente.', cars: [[0, 'left'], [1]], signs: { 0: 'yield', 2: 'yield' } }),
    make({ title: 'Giro a la izquierda', description: 'Los coches circulan en sentidos opuestos.', cars: [[0, 'left'], [2]] }),
    make({ title: 'Dos trayectorias compatibles', description: 'Los coches siguen de frente en sentidos opuestos.', cars: [[0], [2]] }),
    make({ title: 'Cruce en T sin señalizar', description: 'La forma de la intersección no establece por sí sola la prioridad.', missing: 0, cars: [[2, 'left'], [3]] }),
    make({ title: 'Semáforo en rojo', description: 'Resuelve únicamente la fase semafórica que ves.', cars: [[0], [1], [2]], lights: { 0: 'green', 2: 'green', 1: 'red', 3: 'red' } }),
    make({ title: 'Verde y STOP', description: 'El semáforo verde prevalece sobre la señal de STOP.', cars: [[0], [1]], signs: { 0: 'stop', 2: 'stop' }, lights: { 0: 'green', 2: 'green', 1: 'red', 3: 'red' } }),
    make({ title: 'Amarillo intermitente y STOP', description: 'El amarillo intermitente no elimina la detención obligatoria.', cars: [[0], [3]], signs: { 0: 'stop', 2: 'stop' }, lights: { 0: 'flash', 2: 'flash', 1: 'green', 3: 'green' } }),
    make({ title: 'Cuatro coches a la vez', description: 'Todos llegan simultáneamente y quieren seguir recto.', cars: [[0], [1], [2], [3]] }),
    make({ title: 'STOP y ceda en sentidos opuestos', description: 'Ambos acceden desde la vía secundaria. No hay un rango superior por tener un ceda en vez de un STOP.', cars: [[0, 'left'], [2], [3]], signs: { 0: 'stop', 2: 'yield' } }),
    make({ title: 'Amarillo fijo', description: 'Todos los vehículos pueden detenerse con seguridad.', cars: [[0], [1]], lights: { 0: 'amber', 2: 'amber', 1: 'red', 3: 'red' } }),
    make({ title: 'Semáforos apagados', description: 'Se aplica la señalización vertical.', cars: [[0], [3]], signs: { 1: 'yield', 3: 'yield' }, lights: { 0: 'off', 1: 'off', 2: 'off', 3: 'off' } }),
    make({ title: 'Dos giros a la derecha', description: 'Comprueba si los recorridos se interfieren.', cars: [[0, 'right'], [3, 'right']] }),
    roundCase(1), roundCase(2),
    make({ title: 'Asfalto frente a camino de tierra', description: 'Sin señalización, la vía norte-sur no está pavimentada.', cars: [[0], [1]], unpaved: [0, 2] }),
    make({ title: 'Peatón en paso señalizado', description: 'B está cruzando el paso de peatones de la salida sur.', cars: [[0], [2, 'straight', 'ped']] }),
    make({ title: 'Ciclista en paso señalizado', description: 'B cruza por un paso para ciclistas en la salida este.', cars: [[0, 'left'], [1, 'straight', 'cycle']] }),
    make({ title: 'Bicicleta en la calzada', description: 'La bicicleta circula como un vehículo por la vía, sin señalización.', cars: [[0], [3, 'straight', 'bike']] }),
    make({ title: 'Ambulancia en servicio urgente', description: 'B lleva luz y sirena; los demás han advertido su llegada y pueden facilitarle el paso sin peligro.', cars: [[3], [0, 'straight', 'urgent']] }),
    make({ title: 'Ambulancia sin servicio urgente', description: 'B no está prestando un servicio urgente ni utiliza señales de urgencia.', cars: [[3], [0, 'straight', 'ambulance']] }),
    make({ title: 'El agente prevalece sobre el semáforo', description: 'El agente tiene los brazos extendidos en el eje norte-sur; detiene a quienes se aproximan desde este y oeste.', agent: 'ns', cars: [[0], [1]], lights: { 0: 'red', 2: 'red', 1: 'green', 3: 'green' } }),
    make({ title: 'Agente con brazo levantado', description: 'Todos se aproximan y pueden detenerse con seguridad.', agent: 'all', cars: [[0], [1], [2]] }),
    make({ title: 'Flecha verde complementaria', description: 'A puede girar a la derecha con el semáforo circular en rojo; B circula por el carril al que A se incorpora.', cars: [[0, 'right'], [1]], lights: { 0: 'redRight', 2: 'red', 1: 'green', 3: 'red' } }),
    make({ title: 'Flecha verde para otra dirección', description: 'La flecha autoriza únicamente el giro a la derecha, pero A quiere seguir recto.', cars: [[0], [1]], lights: { 0: 'redRight', 2: 'red', 1: 'green', 3: 'red' } }),
    make({ title: 'Cruce oblicuo sin señales', description: 'La inclinación de las vías no modifica la regla de prioridad por la derecha.', cars: [[0], [3]], skew: true }),
    roundCase(2, 0, 'change'),
    make({ title: 'Giro con ciclista próximo', description: 'A gira a la izquierda; B circula en bicicleta por la vía transversal y ambas trayectorias interfieren. No hay señalización.', cars: [[0, 'left'], [1, 'straight', 'bike']] }),
    laneCase(0, false), laneCase(), multiRound(), multiRound(2, 1), phaseCase(), jamCase(), specialCase('tram'), specialCase('group'), specialCase('pedTurn'), make({ title: 'Motocicleta en cruce sin señales', description: 'La motocicleta tiene las mismas normas de prioridad que los demás vehículos.', cars: [[0], [3, 'straight', 'moto']] }), make({ title: 'Calzada con prioridad', description: 'La calzada norte-sur tiene prioridad señalizada.', cars: [[0], [1]], signs: { 0: 'priority', 2: 'priority' } })
];
for (const [type, config] of Object.entries(EXTENSIONS))
    for (const variant of Object.keys(config.variants))
        classics.push(extensionCase(type, variant));
