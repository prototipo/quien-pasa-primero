# Tramos especiales y encuentros con colas (v0.8.22)

Se añade el modo **Colas y encuentros** en estrechamientos con entrada previa, encuentro de orden desconocido y pendientes sin apartadero previo. Requiere aceleración y frenado y admite hasta dieciséis llegadas de turismos, camiones y motocicletas. El modo original conserva su comportamiento.

## Ocupación inicial y retroceso

La variante de entrada previa conserva un único ocupante del sentido indicado. La pendiente puede comenzar vacía o con un único ocupante de cualquiera de los sentidos. En el caso de orden desconocido, el tramo puede comenzar vacío o con dos ocupantes opuestos. El encuentro inicial de dos ocupantes conserva la decisión de marcha atrás del modelo anterior: si no se puede resolver, no se fuerza el retroceso. Las llegadas adicionales se mantienen detenidas en una cola protegida fuera de la zona de marcha atrás hasta que ambos ocupantes han completado sus trayectorias. Se registra el retroceso y se reconstruye el estado exacto al importar el archivo.

## Admisión posterior

Una vez despejado el tramo, se admite un vehículo cada vez. Si ambos sentidos tienen una cabeza preparada, en pendiente se selecciona la ascendente, conforme a la condición preexistente del ejercicio. En los demás casos se usa el instante de llegada configurado para ordenar las dos cabezas preparadas; es una convención de la simulación de colas, no una regla normativa de prioridad. Si ambas llegadas coinciden y no hay condición que determine el turno, el modelo espera y puede detenerse sin introducir una prioridad arbitraria. Se mantiene una zona de espera conservadora al exterior del tramo: las colas que quedan fuera del dibujo siguen contabilizadas y el motor conserva su separación. El intervalo de marcha atrás no se amplía a más de dos participantes inicialmente dentro.

## Paso a nivel

En los escenarios con salida retenida de un sentido se puede indicar el segundo simulado de liberación (0–120, o sin liberación programada). Hasta ese instante no se autoriza el recorrido del sentido retenido. El otro puede avanzar si su trayectoria está libre; al alcanzarse el instante programado se recupera la condición de paso a nivel abierto con ambas salidas libres. El reloj no predice cuándo se abrirá un paso real ni representa el movimiento de trenes.

## Ejemplos

- [Estrechamiento con colas y retroceso](../content/examples/temporal-queued-narrow.json): B retrocede de 0 a 11 s, A termina a los 19 s y B vuelve a avanzar y termina a los 31 s. Las otras cuatro llegadas esperan fuera de la zona protegida y completan sus recorridos antes de los 84 s.
- [Pendiente con ocupación inicial y colas](../content/examples/temporal-queued-slope.json): A ya está dentro en sentido descendente; despeja el tramo antes de admitir a las cabezas de las colas.
- [Paso a nivel con liberación de salida](../content/examples/temporal-rail-release.json): se retiene el sentido 1 hasta los 20 s. B termina antes de ese instante; A puede comenzar a los 20 s.

El formato temporal v18 identifica estas configuraciones. La batería específica comprueba 47 simulaciones, 3 778 transiciones, 45 finales y dos detenciones intencionadas por prioridad indeterminada o empate. Las 168 huellas de estado de los 24 ejemplos temporales de v0.8.21 coinciden exactamente con las de la compilación anterior. Se comprueba que las colas no invaden las reservas de los recorridos ni la posición de refugio, continuidad de la trayectoria, conservación de participantes, capacidades del formato y recuperación determinista.

Los márgenes, posiciones de espera y tiempos son unidades de una simulación educativa. No se modelan el tráfico entre varios tramos enlazados, la marcha atrás de una columna de vehículos, las distancias reales ni la negociación humana del encuentro.
