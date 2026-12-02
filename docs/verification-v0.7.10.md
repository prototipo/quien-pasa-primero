# Verificación de v0.7.10

- Compilación de 42 módulos TypeScript y comprobación estricta de tipos: correctas.
- Suite de motor y regresión previa: correcta, incluidos los 59 clásicos, la referencia exacta v0.4 (22.000 escenarios, rutas y transiciones), los 4.000 escenarios de red v0.7.0 y los 4.000 de red v0.7.1. El hash de topología y resultados v0.7.0 se comparó con la compilación v0.7.9 y coincidió; se conservan los hashes geométricos anteriores y se guardan por separado los de la nueva geometría. La suite contiene también generadores y comprobaciones de versiones posteriores.
- Auditoría de 1.359 escenarios: 1.359 convertibles; 59/59 clásicos. Verificados los 45 casos de `migration-pending-v0.7.9.json`. Segunda semilla independiente (117159), 100 casos en cada uno de 22 niveles: 2.200/2.200 conversiones con las mismas firmas de decisión.
- `tests/unit/compact-rounds.cjs`: 36 pares de carriles paralelos en glorietas de 3 a 6 accesos y 1 o 2 carriles circulares; 36 recorridos multisector con 101 poses finitas cada uno; pruebas de iconos, validación e importación geométrica.
- JSON Schema: 279 escenarios clásicos/aleatorios y 1.318 de red, incluidos los 59 clásicos convertidos.
- Chromium en escritorio y móvil: suite completa de interfaz superada; incluye el cambio de vista sin descartar el borrador de red, importación de plantillas antiguas, confirmación de transferencia, animaciones, símbolos y los dos formatos JSON. Capturas de la cabecera y una glorieta de cinco accesos obtenidas de la versión compilada.
- El ciclo del service worker con Cache API simulada se supera. La prueba HTTP real local se bloquea por `ERR_BLOCKED_BY_ADMINISTRATOR`; continúa activa en GitHub Actions. No se ha medido cobertura nueva local ni confirmado el despliegue remoto.

Los resultados prueban equivalencia en los conjuntos comparados, no en todas las configuraciones posibles. El motor original sigue presente para la comparación durante el juego y las plantillas antiguas. Queda pendiente la revisión profesional de la normativa, la retirada del motor original y la simulación temporal continua.
