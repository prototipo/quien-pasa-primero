# Verificación de v0.7.7

Fecha: 2 de diciembre de 2026. Node 22.16.0, TypeScript 5.8.3, Chromium local y Playwright.

- Compilación estricta: correcta.
- 59 casos clásicos originales y 47 casos seleccionables del motor de redes: correctos.
- Referencia v0.4: igualdad exacta de entradas, resultados, rutas y transiciones para los 59 clásicos y 22.000 ejecuciones con semilla fija. También pasan las referencias de 4.000 redes v0.7.0 y 4.000 redes v0.7.1, y las suites de 3.000 participantes mixtos y 3.000 escenarios regulados. Las 36.000 ejecuciones de estas suites pueden contener repeticiones.
- Tramos especiales: 324 combinaciones exhaustivas de 9 condiciones, 4 orientaciones y 3 × 3 tipos de vehículo, con identificadores intercambiados. 3.000 ejecuciones adicionales con semilla fija: 2.886 resueltas y 114 no determinadas. Los resultados se comparan con una tabla de expectativas independiente del código de resolución. Se comprueban también geometría, validez estructural, conflicto entre movimientos, animación geométrica y serialización. Los 114 casos no determinados son encuentros con necesidad de retroceder y vehículos del mismo tipo sin criterios adicionales. Se comprueba que la interfaz no anima estos encuentros.
- Conversión: las 28 variantes orientadas de incorporación/estrechamiento conservan estado, precedencias, bloqueos y órdenes de paso. En una ejecución adicional del conjunto histórico de 1.359 escenarios, `copyBasicScenario` admite 747 (18 tramos especiales), frente a 729 del conversor anterior. La suite del conversor ordinario sigue intacta.
- Esquemas JSON: 279 escenarios básicos y 847 de red, 1.126 en total.
- Chromium: pruebas de navegador de escritorio y móvil; se seleccionan y resuelven los 47 ejemplos, se verifican edición de condición y orientación, exportación/importación y generación de tramos especiales. Revisión visual de tres ejemplos de tramo.
- Ciclo del service worker: prueba simulada correcta. La prueba real HTTP de funcionamiento sin conexión queda pendiente en GitHub Actions: la navegación a 127.0.0.1 falla localmente con `ERR_BLOCKED_BY_ADMINISTRATOR`. No se ha desactivado esa comprobación. No se ha confirmado el despliegue remoto de esta versión.

Las pruebas comprueban el modelo acotado y la ausencia de regresiones respecto a las referencias disponibles. No constituyen una certificación de la interpretación del Reglamento ni una evaluación de seguridad vial en tráfico real.
