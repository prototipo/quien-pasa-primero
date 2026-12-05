# Motor temporal experimental

El estado contiene reloj entero, una cola FIFO por acceso, movimientos reservados y movimientos terminados. Se añaden las llegadas del instante, se liberan las reservas terminadas, se actualiza la fase y se proyecta la cabecera de cada cola al solucionador común. No se cambian sus reglas. Los movimientos con precedencias pendientes no se inician; ante un resultado indeterminado no se inicia ningún movimiento nuevo en ese instante. Se usa una reserva conservadora de toda la trayectoria central, con umbral geométrico de 40 unidades y exclusión por entrada y salida compartidas. El movimiento se reserva también durante el recorrido hasta la salida representada. No es una prueba de seguridad física.

La duración es el techo de la longitud del recorrido dividida por la velocidad nominal del dibujo. El avance por estados discretos interpola la posición por longitud recorrida, no modela aceleraciones. Una señal STOP requiere esperar al menos un tick en cabeza. La fase alterna deja de admitir nuevas entradas tras el verde configurado y no cambia al otro sentido hasta que no haya reservas activas; incluye al menos un estado de todo rojo. No representa fases de amarillo ni tiempos reales de seguridad. Las señales fijas solo admiten una fase coherente o ausencia de semáforos. El reloj se detiene a los 300 segundos simulados si quedan vehículos. Un ciclo de precedencia o conflicto no resuelto puede bloquear la simulación. Las colas se muestran esquemáticamente (hasta tres coches visibles), pero se conservan todas las llegadas.

No se almacena el experimento en JSON, no se cambian las estadísticas ni los ejercicios estáticos. La ventana parte de una copia de un escenario compatible o indica que carga un ejemplo. No se modelan otros participantes, geometrías, capacidades de salida, circulación longitudinal previa o cambio de carril. No es apto para conducción real.

## Versionado

0.8.x: ampliar y verificar el motor temporal; 0.9.x: señalización y aprendizaje; 0.10.x, 0.11.x, 0.12.x y sucesivas: revisiones y funcionalidades pendientes según necesidad. 1.0.0 se reserva para la versión definitiva aprobada después de revisión técnica y normativa.
