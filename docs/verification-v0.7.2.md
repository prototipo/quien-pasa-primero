# Verificación de v0.7.2

- `npm run typecheck`, `npm run build`, `npm run test:engine`, `npm run test:coverage`, `python tests/unit/schema.py` y `python tests/e2e/browser.py`: correctos. La ejecución de cobertura incluye las dos nuevas pruebas.
- 59 casos clásicos y 22.000 ejecuciones aleatorias: huellas de v0.4 idénticas para escenarios, soluciones, rutas históricas y transiciones. Se conserva la representación antigua de las rutas en el motor original; el dibujo de la plantilla de giro utiliza `displayRoute` y la animación utiliza ese mismo SVG.
- 4.000 ejercicios con el generador de v0.7.0: misma topología y solución completa que antes de corregir las curvas; se conserva la huella histórica del grafo y se añade una huella separada para la geometría corregida. Los puntos de los movimientos se excluyen solamente de la nueva comparación semántica, no de la nueva huella geométrica.
- 4.000 ejercicios del generador ampliado de v0.7.1: mismas entradas y soluciones completas (3.862 resueltos, 138 no evaluables). Huella calculada sobre la compilación original de v0.7.1 antes de compararla con v0.7.2. Se mantienen los 18 casos de red, las pruebas de permutaciones, las 63 comprobaciones fijas y las 6.828 trayectorias de animación.
- 128 conexiones de giro derecho en las 48 configuraciones de anchuras y 8 giros rotados de la plantilla de carriles exclusivos: monotonicidad, extremos, alineación y marcadores comprobados. Revisión visual en Chromium de ambas clases de escena.
- Chromium en escritorio y móvil: regresión de la interfaz, 59 clásicos, 18 casos de red, navegación excluyente entre editores, selección, animaciones y archivos JSON: correcto.
- JSON Schema: 279 escenarios clásicos/aleatorios y 218 de red conformes.
- Cobertura de los módulos compilados ejercitados con Node.js: 99,11 % líneas, 95,65 % ramas, 93,81 % funciones. No abarca toda la interfaz.
- Service worker: prueba del ciclo de vida con caché simulada correcta. La prueba HTTP real no se completó localmente debido a `ERR_BLOCKED_BY_ADMINISTRATOR` al acceder a 127.0.0.1. Continúa activa en GitHub Actions con Ubuntu 24.04. Despliegue remoto pendiente.

No se han modificado las reglas jurídicas; se ha corregido geometría que puede afectar a conflictos fuera de las muestras comprobadas. La igualdad de resultados en las muestras y las pruebas computacionales no sustituyen una revisión profesional de la normativa. Los dos editores mantienen diferentes formatos JSON; no se ha implementado una conversión entre ellos.
