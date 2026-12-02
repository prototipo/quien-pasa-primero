# Verificación de v0.6.0

Entorno local: Node 22.16.0, TypeScript 5.8.3, Python con Playwright y Chromium del sistema. Se conserva Ubuntu 24.04 en CI.

- Compilación TypeScript estricta: 29 módulos, sin errores.
- `npm run test:engine`: 59 casos clásicos, 22.000 ejecuciones aleatorias y oráculo de permutaciones: OK. Las huellas de escenarios, resultados, rutas y transiciones coinciden exactamente con v0.4.
- `tests/unit/network.cjs`: 2.250 conversiones de escenarios (clásicos y una muestra adicional de 4.400 ejecuciones, no necesariamente distintas), 6.713 comparaciones de pares con el criterio anterior y simetría de conflictos geométricos. También se comprueban cardinalidades de redes, controles independientes, entradas inválidas y distancias de segmentos.
- Planificación de animaciones: 3.625 órdenes válidos comprobados.
- Esquema de JSON de juego: 279 escenarios conformes.
- `npm run test:coverage`: 5 archivos de pruebas, 5 superados. Cobertura de los módulos compilados ejercitados por Node: 99,24 % líneas, 94,74 % ramas, 93,56 % funciones. No es cobertura total de la interfaz.
- `python tests/e2e/browser.py`: OK; interfaz de escritorio y móvil, 59 clásicos, editor, importación/exportación, arrastre, animación y nuevo inspector.
- Service worker simulado: OK. `python tests/e2e/offline.py`: bloqueado por política local de Chromium (`ERR_BLOCKED_BY_ADMINISTRATOR` al acceder a 127.0.0.1); no se completó el ensayo HTTP/PWA. Se conserva íntegro en CI y el despliegue remoto está pendiente.

No se han modificado las normas jurídicas ni se ha llevado a cabo una nueva validación profesional. Las pruebas anteriores verifican la equivalencia del modelo implementado y no certifican la interpretación del Reglamento.
