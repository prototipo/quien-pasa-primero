# Verificación de v0.7.5

Se ha trabajado sobre v0.7.4 sin cambiar las soluciones de los escenarios anteriores.

- TypeScript estricto y compilación: correctos.
- Motor original: 59 casos clásicos y 22.000 ejecuciones sembradas, equivalencia exacta con las referencias de v0.4.
- Redes: 29 ejemplos (18 anteriores y 11 nuevos); 4.000 + 4.000 escenarios de regresión, comparados con las referencias v0.7.0 y v0.7.1. Se mantienen los 63 casos fijos de ampliación, 6.828 trayectorias y las pruebas geométricas de v0.7.2.
- Pruebas nuevas: 44 rotaciones de resultados esperados, 13 contraejemplos y casos de control, 3.000 ejecuciones sembradas del generador mixto (2.529 resueltas, 372 inciertas, 99 ciclos); 9.983 trayectorias con posiciones finitas. Todos los once tipos ejercitados. La enumeración independiente de permutaciones comprueba la resolución para las precedencias calculadas, no certifica que estas sean jurídicamente correctas.
- Copia del básico al avanzado: 485 conversiones admitidas y 874 rechazadas conservadoramente sobre 1.359 escenarios de referencia; se comprueban tipo, movimientos, señales, bloqueos, restricciones, órdenes y conservación del original.
- JSON Schema: 279 escenarios clásicos/aleatorios anteriores y 429 escenarios del nuevo formato de redes, total 708.
- Chromium: prueba de escritorio/móvil superada; 59 casos originales, 29 ejemplos de red, selección de tipo, símbolos, importación y exportación.
- Service worker: prueba simulada correcta. La prueba HTTP real no pudo abrir el servidor local (`ERR_BLOCKED_BY_ADMINISTRATOR`); sigue siendo obligatoria en GitHub Actions.
- La nueva medición de cobertura no se completó dentro del tiempo de ejecución local. El flujo CI incluye las pruebas nuevas en la medición.

Los escenarios aleatorios pueden repetirse. El BOE se ha consultado para los nuevos supuestos; queda pendiente la revisión profesional y la primera ejecución remota de la versión.
