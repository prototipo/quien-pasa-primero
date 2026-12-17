# Congestión y bloqueos (v0.8.17)

## Capacidad y formación de colas

El control «Huecos por salida» admite uno a cuatro huecos abstractos por brazo de salida, compartidos por todos sus carriles. La entrada a un recorrido completo o al último tramo de un recorrido por sectores reserva uno de esos huecos. La reserva se conserva hasta que termina la maniobra y transcurre la permanencia configurada. Un intervalo de retención cierra todos los huecos; el motor tampoco autoriza una reserva cuya duración más la permanencia invada dicho intervalo. La posición inicial se valida con la misma capacidad.

Cuando no hay huecos, el participante espera antes de la maniobra correspondiente. Los siguientes vehículos se acumulan en las colas de aproximación existentes; en la glorieta por sectores pueden acumularse también en el anillo. La liberación de un hueco permite volver a evaluar el paso, pero no concede prioridad. Los vehículos que no aparecen en el dibujo debido al tamaño finito del tramo siguen en el modelo, respetando su orden.

La interfaz muestra la ocupación de las salidas, el próximo hueco previsto según las reservas actuales y las retenciones programadas, la cola más larga y el número de participantes fuera del tramo visible. El nuevo modelo acumula el máximo por carril, el máximo total y la suma discreta de vehículos en cola por segundo. Esta última incluye participantes que avanzan por la cola, por lo que no equivale al tiempo de inmovilidad. Todas las magnitudes espaciales son unidades abstractas del dibujo.

## Diagnóstico de espera

Se calcula un grafo de dependencias en cada instante, sin modificar las decisiones del motor. Una arista indica que un participante espera a otro por orden de cola, prioridad, cambio de carril o reserva de trayectoria o sector. Se buscan componentes fuertemente conexas entre participantes sin movimiento pendiente y se muestran como ciclos de espera. Un ciclo describe el estado actual: una llegada, cambio de fase o liberación posterior puede modificarlo. Una prioridad indeterminada no se convierte en una arista arbitraria. Se separan las esperas por retención programada y las entradas sin verde previsto. El horizonte de 300 segundos no constituye una prueba de bloqueo permanente.

En el modelo con capacidad explícita, los intervalos de salida no relacionados con participantes que pueden recibir verde o con recorridos que esperan la salida no prolongan por sí mismos la simulación. Se mantienen los criterios conservadores de espera, despeje y reservas, sin forzar maniobras para romper ciclos.

## Ejemplos y persistencia

- [Cola y salida saturada](../content/examples/temporal-congestion.json): diez llegadas, retención hasta t = 20 s, permanencia de 12 s y dos huecos en la salida. Los diez vehículos pasan en 107 s; con un hueco pasan en 188 s. Con dos huecos se alcanza una cola de diez vehículos, de los que hasta siete quedan fuera del dibujo.
- [Bloqueo de cambios de carril](../content/examples/temporal-lane-deadlock.json): A y B solicitan cambios opuestos sin hueco; C termina su recorrido y A y B permanecen detenidos.

El formato temporal v14 exige el campo `downstream.capacity`. Los archivos v1–v13 sin ese campo mantienen sus reglas de avance y reproducción anteriores. El diagnóstico está disponible también al recuperar esos archivos. Los datos de capacidad, reservas y estadísticas se reconstruyen a partir de la configuración y del reloj; no se confía en un estado derivado externo. Cambiar la capacidad reinicia la simulación.

## Límites

Las colas son locales a un cruce, glorieta o tramo; no existe todavía una red de intersecciones enlazadas en la que la cola de una bloquee físicamente otra. Una reserva de salida representa una plaza abstracta, no una longitud de carretera ni un carril de salida específico. No se simulan cambios espontáneos de ruta, conducción cooperativa, aceleración reactiva ni recuperación mediante prioridades inventadas. La mejora no implica una validación de la normativa vial.

## Comprobaciones

La auditoría de v0.8.16 se ha repetido sin modificar sus 272 configuraciones válidas ni sus 43 023 estados: 240 terminan, 19 se detienen por falta de avance y 13 alcanzan el horizonte. Todos los 19 detenidos presentan ciclos de cambio de carril; tres de los 13 casos que alcanzan el horizonte también presentan ese ciclo en su estado final. Los recuentos describen esta muestra determinista, y no toda situación posible de tráfico. En los demás casos del horizonte aparecen esperas por fase, aproximación o cola, o maniobras aún en curso. Los 25 instantes históricos de v0.8.15 mantienen exactamente su estado.

La nueva batería ejecuta 78 simulaciones y 8 752 estados, con comprobación de conservación de participantes, ocupación, retenciones, estadísticas, ciclos, prioridad indeterminada y recuperación determinista. Se comprueban 220 instantáneas v14 contra el esquema, incluyendo combinaciones con fases, ocupación inicial y los dos modos de glorieta.

Verificación local: TypeScript, compilación, 37 suites de motor, validación de los esquemas JSON y las 24 pruebas de navegador (incluidas las modalidades de escritorio y móvil y la recarga sin conexión). La publicación remota se verifica por separado mediante GitHub Actions.
