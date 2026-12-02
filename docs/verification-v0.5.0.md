# Verificación de v0.5.0

Ejecutada localmente con Node.js 22.16.0, TypeScript 5.8.3 y Playwright 1.57.0.

| Comprobación | Resultado |
| --- | --- |
| Compilación TypeScript y `tsc --noEmit` | Superada, con la excepción temporal del controlador DOM documentada. |
| 59 casos clásicos con respuestas esperadas de v0.4 | 59/59. |
| 22 categorías, 1.000 escenarios generados por categoría con semilla fija | 22.000/22.000; pueden existir repeticiones. |
| Oráculo de permutaciones, rotaciones, conflictos, transiciones y casos no admitidos | Superado. |
| Huellas SHA-256 de escenarios, resultados completos, rutas y transiciones frente al motor original v0.4 | Coinciden para los 59 clásicos y las 22.000 ejecuciones (misma muestra, no sumar como 44.000 escenarios distintos). |
| JSON Schema 2020-12 | 279/279 exportaciones (59 clásicos + 220 ejecuciones de muestreo). |
| Chromium: 59 casos, animación, editor, importación/exportación, temporizador, desafío y viewport móvil | Superada usando el HTML autónomo. |
| Recursos de distribución y ciclo del service worker | Superada con Cache API simulada. |
| Navegación HTTP local a subruta, almacenamiento persistente, PWA sin conexión | Bloqueada por política del navegador de este entorno (`ERR_BLOCKED_BY_ADMINISTRATOR`); prueba incluida en CI, no se declara superada. |
| Primer despliegue real en GitHub Pages | Pendiente. |

La huella de referencia se generó directamente con el motor JavaScript original de v0.4 antes de contrastarla con el nuevo motor. Es una prueba de equivalencia de software, no un oráculo jurídico. Las reglas y sus limitaciones se conservan; no se ha realizado una nueva validación profesional de la normativa. El entorno no permitió descargar paquetes de npm; la compilación local utilizó TypeScript preinstalado. La instalación de dependencias en un entorno limpio y el flujo remoto quedan por confirmar.

El archivo `tests/regression/v0.4-baseline.json` debe conservarse como referencia histórica. Si una futura versión cambia intencionadamente los escenarios o sus resultados, separar la prueba de compatibilidad de las nuevas expectativas y documentar el motivo antes de actualizar la referencia.
