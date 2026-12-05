# Motor temporal, v0.8.1

Se conserva la geometría y el modelo de reservas de v0.8.0: cruce recto de cuatro accesos, un carril por sentido, hasta 16 turismos, llegadas en segundos enteros de 0 a 120, velocidad nominal de 20 a 80 unidades del dibujo/s. No se simulan distancias ni velocidades reales, aceleración, capacidad de salida ni otros participantes. El reloj tiene un límite de 300 s simulados.

## Esperas y fases

Se proyectan las cabeceras FIFO al solucionador común. Si este devuelve conflictos no determinados o ciclos, se pueden iniciar los movimientos autorizados sin aristas entrantes ni conflictos no resueltos propios, siempre que respeten las reservas activas y la separación conservadora respecto a los participantes de pares indeterminados. No se fuerza el paso de un participante bloqueado por señal, ni se concede preferencia por orden de llegada. Los motivos de espera se muestran por participante, y la espera hasta el inicio de la maniobra se calcula como inicio menos llegada. Para llegadas simultáneas en el mismo carril, el orden de las filas del experimento determina el orden FIFO.

Se añade la opción explícita de cuatro fases independientes (norte, este, sur, oeste). Los modos fijo y alterno se conservan. Tras acabar el verde, el rojo general se mantiene hasta que no haya reservas activas, con al menos un tick adicional si una reserva termina durante el despeje. No se trata de intervalos de seguridad reales. Tras la última llegada y la liberación de todas las reservas, un periodo sin progreso permite detener la ejecución y explicar el bloqueo: dos ticks en señalización fija (incluida la detención STOP), o un ciclo semafórico más dos ticks en los modos cíclicos. El límite de 300 s también puede interrumpir una simulación no bloqueada.

## Archivos

`content/schemas/temporal.schema.json` documenta el formato `qpp-temporal`, versión 1. Se almacena `config` (geometría, controles, lista ordenada de llegadas, velocidad y fases) y `time` (−1 antes de comenzar). No se aceptan estados o reservas proporcionados por el archivo: el estado se reconstruye repitiendo el cálculo desde el inicio. La validación TypeScript también comprueba identificadores únicos, maniobras admitidas, coherencia de las señales y reloj alcanzable. La importación normaliza los campos neutros de geometría al cruce admitido. Se rechazan archivos demasiado grandes, formatos incompatibles y relojes posteriores al final efectivo. El archivo temporal no es un ejercicio estático y se abre desde la ventana de simulación temporal. Una importación inválida conserva el experimento anterior, pausado. Los datos no se envían a ningún servidor.

## Verificación

Las 100 configuraciones aleatorias de v0.8.0 (semilla 1234) se ejecutaron con las dos opciones cíclicas. Con dos fases, 48 terminan y 52 se detienen por esperas persistentes; con cuatro fases, las 100 terminan dentro del horizonte (máximo observado: 225 s). El resultado de dos fases no es directamente equivalente al de v0.8.0 (50 terminadas), ya que se ha reforzado el despeje y ha cambiado la relación temporal entre las fases y las mismas llegadas. Se comprueba el movimiento independiente, la llegada tardía, las reservas sin conflictos según el criterio del modelo, el respeto del rojo, el orden FIFO y la repetición determinista de instantáneas JSON. No se demuestra ausencia de colisiones físicas ni validez general de la señalización; sigue pendiente revisión profesional.

Se mantiene el plan de versiones menores 0.10.x, 0.11.x y sucesivas; 1.0.0 está reservada a la versión definitiva aprobada.
