# Participantes en el motor temporal (0.8.6)

La llegada tiene un nuevo campo opcional `kind`, con el mismo identificador que el modelo estático. Sin él se interpreta como turismo. El formato temporal v6 admite tipos explícitos, conserva la configuración y el reloj, y reconstruye el estado mediante las transiciones. Los formatos v1–v5 mantienen su interpretación anterior. El formato estático no cambia.

| Tipo | Cruce | Glorieta | Tramo especial |
| --- | --- | --- | --- |
| Turismo, motocicleta, camión | Sí | Sí | Sí |
| Ambulancia ordinaria | Sí | Sí | No |
| Bicicleta en calzada | Sí | No | No |
| Peatón y ciclista en paso señalizado | Sin semáforos | No | No |
| Tranvía | Recto, un carril, sin señales ni semáforos | No | No |
| Ambulancia urgente | Sin señales ni semáforos | No | No |
| Grupo de ciclistas ya en el cruce, peatón sin paso | No | No | No |

Las dos últimas situaciones no se pueden reinterpretar como una llegada normal: requieren condiciones adicionales sobre el estado de ocupación o sobre el giro de otro participante. Siguen disponibles en ejercicios estáticos compatibles.

Los pasos transversales tienen una cola por acceso, distinta de las colas de calzada. Se admite un solo tipo de paso por acceso. Las cabeceras se evalúan conjuntamente mediante `solveTemporalHeads`, que reutiliza las reglas del modelo de red; la ampliación a doce cabeceras es exclusiva del motor temporal. En caso de prioridad indeterminada no se asigna un orden arbitrario. La simulación no permite que una ambulancia urgente ignore señales. Los recorridos transversales con semáforos necesitan fases propias que aún no existen.

En cruces mixtos se reserva la trayectoria completa de cada participante, incluyendo la aproximación corta y la salida, con un margen de 40 unidades de dibujo, aumentado a 64 si intervienen camiones, tranvías o ambulancias. Si hay un paso transversal, se aumenta el desplazamiento inicial y final de los vehículos en esa vía, de manera que la reserva cubre el paso. Se emplean símbolos distintos para representar los tipos. En glorietas se amplía el margen de reserva y la distancia de despeje posterior para participantes grandes. Los vehículos llegan directamente a la cola. Las reservas siguen siendo conservadoras y no son una garantía física de ausencia de colisiones.

Las velocidades nominales de peatones y bicicletas son, respectivamente, 1/4 y 1/2 de la velocidad base en los cruces. Son proporciones del dibujo, no medidas de velocidad real. No se simulan frenadas, aceleraciones, aproximación, dimensiones físicas ni holguras reales. La velocidad de los demás participantes sigue siendo la nominal común. La interfaz solo dibuja los primeros participantes que caben en la cola visible; el resumen conserva todos.

## Comprobaciones locales

- 24 simulaciones mixtas con semilla fija: 23 terminan, 17 tienen simultaneidad. Casos dirigidos de prioridad, colas, doce cabeceras, configuraciones no admitidas y recuperación JSON.
- Ejemplo de 16 participantes: 16 terminan en 122 s simulados, máximo de dos en movimiento. El ejemplo de la interfaz tiene nueve participantes y termina en 106 s.
- Comparación directa con v0.8.5: 9 configuraciones previas, 522 estados idénticos.
- 63 estados JSON v6 válidos; 189 estados temporales históricos y 1.597 ejercicios estáticos válidos según los esquemas publicados.
- Regresión histórica: 59 clásicos y 22.000 escenarios; pruebas estáticas de usuarios, símbolos, 17 referencias visuales y 8 comparaciones de representación entre modos. Regresión temporal v0.8.1: 6 casos dirigidos y 200 simulaciones aleatorias; prueba de compilación y ciclo de vida simulado del service worker.
- Prueba de navegador de participantes mixtos en escritorio y móvil (importación automática, recuperación, símbolos, selectores y restricciones).

No se ha vuelto a ejecutar la suite completa, la medición de cobertura ni la prueba HTTP sin conexión. Las comprobaciones nuevas se añaden a los comandos de CI existentes.
