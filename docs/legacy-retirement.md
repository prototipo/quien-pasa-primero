# Retirada del motor original: auditoría en v0.7.11

La conversión de las 1.359 muestras históricas y los 59 clásicos en v0.7.10 permite avanzar hacia una arquitectura única, pero no equivale a haber eliminado el motor anterior. En v0.7.11 se priorizan las correcciones de interfaz solicitadas. No se elimina ninguna ruta de compatibilidad ni se reduce la cobertura de las pruebas.

## Dependencias de producción pendientes

| Componente | Dependencia | Criterio para retirarla |
|---|---|---|
| `src/ui/controller.ts` | `E.classics`, `E.random`, `E.validate`, `E.nextPhase`, selección, estadísticas y animación de escenarios antiguos. | Adaptar el controlador de juego a escenarios de red conservando dificultad, pistas, puntuación, transiciones y animaciones. |
| `src/ui/editor-conversion.ts` | `solve`, `validate`, `nextPhase` del modelo histórico; `solveForPlay` conserva una alternativa antigua. | Separar conversión estructural de comparación de resultados, trasladar esta última a pruebas, tratar explícitamente las entradas no admitidas. |
| `src/ui/scene.ts`, `src/ui/display-route.ts` | Dibujo y trayectorias históricos. | Renderizado común desde red y pruebas de equivalencia visual y de maniobras. |
| `src/browser.ts` | Editor de plantillas, importación de JSON antiguo, acceso `window.Cruces`. | Importación mediante adaptador validado y revisión de integraciones anteriores. |
| Generadores y catálogo histórico | Escenarios con formato `Scenario`. | Catálogo de red con títulos y metadatos conservados, generadores con distribución de dificultades comparable. |

## Orden propuesto

1. Adaptar el catálogo y controlador de casos clásicos al modelo de red, verificando los 59 casos y sus transiciones.
2. Migrar los generadores y el modo desafío; comprobar escenarios de múltiples semillas y la distribución de situaciones.
3. Migrar el importador y las capacidades restantes de edición y dibujo; no descartar silenciosamente información de JSON antiguos.
4. Retirar el cálculo anterior de la ejecución normal; conservar la implementación y referencias históricas en el entorno de pruebas. Confirmar que no hay imports de producción hacia los módulos exclusivos del motor histórico.

La simulación temporal continua se desarrollará sobre el modelo común después de esa separación. El estado actual no constituye la retirada definitiva del motor original.
