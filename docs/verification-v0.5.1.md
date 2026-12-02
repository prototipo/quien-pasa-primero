# Verificación de v0.5.1

Entorno local: Node.js 22.16.0, TypeScript 5.8.3, Playwright 1.57.0, Chromium 144 y jsonschema 4.26.0.

| Comprobación | Resultado |
| --- | --- |
| `tsc --noEmit` con `strict` y `noImplicitAny` activos, sin `@ts-nocheck` | Superada. |
| 59 casos clásicos con expectativas independientes | 59/59. |
| 22 categorías, 1.000 escenarios generados por categoría | 22.000/22.000, semilla reproducible; pueden repetirse. |
| Equivalencia de entradas, resultados, rutas y transiciones con las huellas de v0.4 | Exacta para la misma muestra de 59 + 22.000. |
| Agrupación de animaciones | 3.625 órdenes válidos examinados en los 59 clásicos y 2.200 ejecuciones adicionales con semilla fija; preservación del orden y separación de conflictos y STOP. |
| JSON Schema | 279/279 exportaciones. |
| Chromium, interfaz de escritorio y móvil | Superada: 59 casos, fases, animaciones, editor, importación/exportación, importación repetida y rechazo de JSON malformado. |
| Recursos compilados y ciclo del service worker | Superada con Cache API simulada. |
| HTTP local, subruta y PWA sin conexión | Bloqueada por política de Chromium (`ERR_BLOCKED_BY_ADMINISTRATOR`), no se declara superada localmente. Permanece en CI. |
| CI remoto | La corrección de v0.5.0 con Ubuntu 24.04 fue confirmada por el usuario; v0.5.1 pendiente de ejecutar. |

## Cobertura

`npm run test:coverage`, tras `npm run build`, ejecuta cuatro archivos de pruebas con el ejecutor nativo de Node y filtra el informe a `.build/**/*.js`. Resultado: 99,09 % de líneas, 94,09 % de ramas y 91,98 % de funciones en los módulos JS compilados que aparecen en el informe. No mide la cobertura de la interfaz completa ni la validez jurídica de las reglas; los módulos no cargados por Node no figuran en este informe. No se han impuesto umbrales de cobertura arbitrarios. Se conservan todas las comprobaciones anteriores.

No se ha cambiado la interpretación normativa ni se ha realizado una revisión jurídica nueva. El aviso educativo se conserva. La descarga de npm no fue posible (`EAI_AGAIN`), por lo que las dependencias nuevas propuestas no se instalaron. El compilador preinstalado coincide con la versión fijada en el repositorio.
