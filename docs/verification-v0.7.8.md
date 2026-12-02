# Verificación de v0.7.8

Pruebas locales sobre los archivos entregados, Node.js 22.16.0 y TypeScript 5.8.3. La suite `npm run test:engine` finalizó con código 0. Se mantienen los resultados históricos y las pruebas de la versión anterior.

| Comprobación | Resultado |
|---|---|
| Clásicos originales y avanzados | 59 y 57, respectivamente |
| Regresión original exacta | 22.000 ejecuciones y 59 clásicos |
| Regresiones de redes | 4.000 de v0.7.0 y 4.000 de v0.7.1 |
| Generadores históricos específicos | 3.000 usuarios, 3.000 regulación y 3.000 corredores |
| Nuevas comprobaciones fijas | 284 |
| Nuevas ejecuciones aleatorias | 1.500 tramos y 1.500 cruces |
| Resultado de los nuevos tramos | 1.500 resueltos |
| Resultado de los nuevos cruces | 1.371 resueltos, 129 inciertos |
| Conversión de variantes de paso a nivel y cambio de carril | 24 rotaciones |
| Conversión de cruces básicos | 940/1.359 (solo función de cruces); 974/1.359 con adaptador completo (747/1.359 en v0.7.7) |
| JSON Schema | 279 originales y 1.257 avanzados |
| Navegador | Chromium escritorio/móvil, 59 clásicos y 57 ejemplos, incluidos los nuevos controles y el traslado de un paso a nivel: correcto |
| Service worker simulado | Correcto |
| Service worker HTTP | No ejecutable: ERR_BLOCKED_BY_ADMINISTRATOR al navegar al servidor local; permanece en CI |

No se ha medido cobertura nueva local. Las pruebas aleatorias usan semillas reproducibles y pueden contener duplicados. La enumeración independiente de permutaciones comprueba completitud respecto a las precedencias calculadas, no la interpretación jurídica. No hay revisión profesional de la normativa. Los dos motores continúan activos hasta completar y verificar la migración.
