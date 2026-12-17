# Seguimiento, frenado e incorporaciones (v0.8.18)

## Seguimiento reactivo en aproximaciones

El selector de movimiento añade «Seguimiento y frenado reactivo», además de los dos modos anteriores. El nuevo modo calcula un tramo de aceleración constante para el próximo segundo, con posición y velocidad continuas respecto al tramo anterior. Si es necesario detenerse antes, frena hasta llegar a cero y permanece inmóvil la fracción de segundo restante. No se reinicia artificialmente la velocidad al cambiar el objetivo.

Las llegadas se sitúan en reposo a una distancia mínima de tres separaciones respecto a la cabecera de la cola, o más atrás si la cola existente lo exige. En cada actualización, el objetivo está limitado por la posición actual del vehículo anterior, la separación geométrica, el punto de detención y, si existe, la reserva lateral. No se presupone que el vehículo precedente continúe avanzando.

Sea \(v\) la velocidad actual, \(w\) la velocidad al final del segundo, \(b\) el límite de frenado y \(d\) la distancia libre hasta dicho objetivo. Salvo si el vehículo se detiene antes de finalizar el segundo, se elige la máxima velocidad \(w\) compatible con

\[
\frac{v+w}{2}+\frac{w^2}{2b}\le d,
\qquad
\max(0,v-b)\le w\le\min(v+a,v_{\max}).
\]

La primera expresión contiene el desplazamiento del próximo segundo y la distancia necesaria para detenerse a continuación. Si la distancia disponible obliga a parar en menos de un segundo, se usa un tramo de frenado de duración menor, dentro de los límites configurados. La separación se mantiene de manera conservadora incluso si la posición del vehículo precedente no cambia durante ese segundo.

Los valores siguen expresados en unidades del dibujo, no en metros o velocidades de tráfico real. La interfaz mantiene los campos de velocidad, aceleración y frenado y añade la indicación de quién acelera o frena durante el siguiente segundo.

## Incorporación dentro de una cola

Una solicitud de cambio de carril se sigue ejecutando durante dos segundos y requiere que su cabecera esté inmóvil en un punto visible de ambos carriles. El modo reactivo admite un hueco delante, detrás o entre vehículos de la cola de destino. Un vehículo situado delante debe mantener la separación mínima; uno situado detrás debe tener, además, su distancia de frenado disponible. La reserva lateral se introduce como un obstáculo en ambos carriles desde el comienzo del cambio. Se recalculan los tramos longitudinales sin cambiar las posiciones ni las velocidades de ese instante. Al terminar el cambio, el vehículo se inserta en orden espacial.

El motor no fuerza una incorporación ni resuelve un ciclo mediante una prioridad inventada. Una solicitud que no puede realizarse con márgenes suficientes sigue esperando. Los vehículos admitidos en el cruce, las reservas por sectores de una glorieta, el despeje semafórico y la maniobra de retroceso conservan sus perfiles de recorrido anteriores. El seguimiento reactivo se aplica a las aproximaciones, no a los recorridos ya autorizados.

## Ejemplos y formato

- [Seguimiento en retención](../content/examples/temporal-reactive-following.json): cola de diez vehículos con dos huecos de salida y retención programada. Conserva todos los participantes, incluidos los que todavía no caben en el tramo dibujado.
- [Incorporación entre vehículos](../content/examples/temporal-reactive-merge.json): A inicia a t = 5 s la incorporación entre B y C. C circula a 20 u/s en ese instante; a t = 6 s frena, y a t = 7 s la cola queda ordenada B, A, C. Las tres maniobras finalizan a t = 44 s.

El formato temporal v15 exige `kinematics.following: "reactive"` y puede combinarse con capacidad de salida, fases, posiciones iniciales, cambios de carril y glorietas. El reloj y la configuración bastan para reconstruir las posiciones, velocidades y reservas; los archivos anteriores conservan la dinámica correspondiente a su versión. Las restricciones estructurales del esquema que comparten distintas versiones se expresan una sola vez mediante definiciones reutilizables.

## Verificación y límites

Se han recuperado exactamente 95 estados de 18 ejemplos de la v0.8.17. Las pruebas nuevas comprueban 1 200 perfiles de seguimiento y 111 simulaciones (15 749 estados), de las que 99 finalizan, 11 se detienen por falta de avance y una alcanza el horizonte. Se comprueban los límites de aceleración y frenado, la continuidad de posición y velocidad, los márgenes dentro del segundo, el orden espacial de las colas, las reservas laterales y las condiciones de admisión.

Se conserva el horizonte de 300 segundos. No se modelan decisiones autónomas de ruta, diferentes estilos individuales de conducción, aceleración lateral, visibilidad, interacción reactiva durante la maniobra de cruce ni una propagación física de colas entre distintas intersecciones. Este modelo abstracto no sirve para calcular distancias de seguridad reales.

También se han validado 231 instantáneas de v15 contra el esquema JSON, además de todas las baterías anteriores. TypeScript, compilación, 38 suites de motor y 25 pruebas en navegador (escritorio, móvil y funcionamiento sin conexión) han pasado localmente. La publicación remota se comprueba por separado.
