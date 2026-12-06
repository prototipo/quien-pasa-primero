# Retenciones y ocupación de salidas (v0.8.8)

El artículo 59.1 del [Reglamento General de Circulación](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514#a59) impide entrar en una intersección si es previsible que el vehículo quede detenido obstruyendo la circulación transversal, incluso cuando tenga prioridad. El modelo temporal incorpora una restricción de espacio para representar este caso; no es una simulación física ni una interpretación exhaustiva del artículo.

## Modelo

En cruces rectos y glorietas se puede activar «Retenciones y espacio en las salidas». Cada salida tiene un único hueco abstracto, compartido por todos sus carriles. El hueco se reserva desde el inicio de la maniobra hasta su final y durante una permanencia adicional configurable (0–60 segundos). Los pasos transversales no consumen estos huecos. En los tramos especiales la opción no está disponible.

Se pueden programar hasta 16 intervalos de retención por experimento, cada uno en una salida existente, con inicio y fin enteros entre 0 y 300 segundos. Los intervalos son semiabiertos [inicio, fin); pueden solaparse. Antes de autorizar una maniobra, se verifica que su salida no esté reservada u ocupada y que ningún intervalo programado se solape con el tiempo de maniobra más permanencia. Esto usa la información de la configuración, no la predicción de un conductor real. La restricción es conservadora: puede obligar a esperar antes de que comience una retención futura. No se cancelan reservas en marcha. Los motivos de espera distinguen una retención de una reserva u ocupación por otro participante.

Las reglas de preferencia, los STOP y las fases semafóricas no cambian. Las cabeceras retenidas permanecen en la evaluación de prioridades; no se supone que otro vehículo pueda pasar arbitrariamente porque el primero no tiene espacio. En cruces, una liberación futura relevante impide declarar prematuramente un bloqueo permanente; en glorietas se conserva el horizonte de 300 s. El modo constante y el progresivo son compatibles con esta opción. Si no se activa, el modelo histórico no cambia.

En pantalla, la retención activa se señala en rojo y la ocupación o reserva en ocre. El resumen distingue los cuatro estados: libre, retenida, reservada y ocupada. Los vehículos que ya terminaron no se dibujan como tráfico en movimiento aguas abajo. El hueco abstracto es una simplificación: no se modela una carretera posterior, una cola de longitud variable, la elección de otro carril, el bloqueo imprevisto durante la maniobra ni el comportamiento de un vehículo atrapado en el cruce.

## Ejemplo

En `content/examples/temporal-downstream.json` el norte y el sur tienen verde fijo. La salida sur está retenida entre 0 y 20 s y cada vehículo reserva el hueco durante 8 s después de terminar. B pasa de 0 a 5 s; A, C y D pasan respectivamente de 20 a 25, 33 a 38 y 46 a 51 s. No hay necesidad de cambiar los semáforos.

## Persistencia

El formato temporal v8 requiere `config.downstream = {holdSeconds, blocks:[{dir,from,until}]}` y admite opcionalmente `kinematics`. Se reconstruyen las reservas y retenciones a partir de la configuración y del reloj. Los formatos v1–v7 no admiten el campo nuevo y conservan sus resultados. El esquema JSON comprueba la estructura y los rangos; el motor comprueba también que las salidas existan y que los intervalos sean válidos.
