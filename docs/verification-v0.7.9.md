# Verificación de v0.7.9

Node 22.16.0, TypeScript 5.8.3. Se mantiene la suite histórica. Las pruebas de secuencias incluyen 48 conversiones fijas con comparación del estado siguiente, 2.000 secuencias semafóricas con semilla fija (2.211 transiciones admitidas comprobadas) y una auditoría de las decisiones en 1.359 escenarios. Se verifican transiciones inválidas y ausencia de mutación del estado original.

| Comprobación | Resultado |
|---|---|
| Clásicos originales | 59/59 |
| Ejemplos de red | 59/59 |
| Conversión completa de clásicos | 56/59 |
| Auditoría de conversiones | 1.314/1.359 frente a 974/1.359 en 0.7.8 |
| Casos pendientes | 38 oblicuos, 7 glorietas multisector |
| JSON Schema | 279 originales + 1.259 de red |
| Chromium escritorio/móvil | Correcto, incluidos los nuevos selectores y las dos transiciones |
| Service worker simulado | Correcto |
| Service worker HTTP | ERR_BLOCKED_BY_ADMINISTRATOR al navegar al servidor local; comprobación conservada en CI |

La auditoría se reproduce en `tests/unit/sequences.cjs`; la lista individual se guarda en `docs/migration-pending-v0.7.9.json`. Las decisiones del juego siguen siendo idénticas a las de referencia en el conjunto comparado; la resolución de red se emplea solo después de comprobar esa equivalencia. Se conservan ambos motores, dibujos originales de los casos básicos y dos borradores. No se ha medido cobertura nueva local. Las pruebas no certifican el cumplimiento jurídico; sigue pendiente la revisión profesional.
