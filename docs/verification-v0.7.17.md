# Verificación de v0.7.17

## Arquitectura

Todos los modos resuelven mediante `solveExercise`. Las plantillas se adaptan mediante `projectScenario`; el generador recibe el evaluador de red y la transición se calcula con `nextNetworkPhase`. No hay comparación de soluciones históricas en producción. `src/index.ts` conserva la API de referencia para las pruebas Node. `src/play-api.ts` expone en el navegador la API compatible con la resolución nueva. La compilación de producción incluye 44 módulos alcanzables y excluye explícitamente `engine/solve.js`, `engine/transitions.js`, `scenarios/random.js`, `ui/editor-conversion.js` e `index.js`.

La prueba `tests/unit/production-engine.cjs` compara las firmas de decisión completas (estados, participantes autorizados y detenidos, precedencias, conflictos no resueltos, STOP y órdenes válidos). Compara también los escenarios generados con semilla 1717, 500 por cada uno de los 22 niveles, las transiciones serializadas y el siguiente resultado. Resultado: 59 clásicos + 11.000 escenarios, 1.313 transiciones; sin discrepancias. Verifica la ausencia de módulos históricos en el bundle y el rechazo explícito de una combinación antigua no representable.

## Comprobaciones locales

- Compilación y TypeScript estricto correctos.
- Regresión histórica: 59 clásicos y 22.000 escenarios con semilla, incluyendo entradas, resultados, rutas y transiciones.
- Auditoría: 1.359/1.359 conversiones históricas y 2.200/2.200 con semilla independiente.
- JSON Schema: 279 plantillas y 1.318 ejercicios de red.
- 17 referencias visuales y 8 comparaciones rasterizadas entre los modos de juego y el editor, sin cambios respecto a las referencias de v0.7.16.
- Chromium: prueba general escritorio/móvil, editor sencillo/avanzado, editor contextual y respuesta automática correctos.
- Prueba del ciclo del service worker con Cache API simulada correcta. La prueba HTTP real `tests/e2e/offline.py` se ha intentado, pero Chromium impide navegar a localhost (`ERR_BLOCKED_BY_ADMINISTRATOR`), antes de registrar el service worker. Se conserva en CI.
- No se ha repetido la medición de cobertura local; permanece en CI.

## Alcance

Se conserva la interfaz de plantillas antiguas, el formato de importación compatible y las rutinas compartidas de reglas y geometría. No se ha sustituido el agrupamiento geométrico de animación clásica. El solucionador de referencia se mantiene en el código fuente y se compila para las pruebas, pero no se empaqueta ni ejecuta en el navegador. Los borradores no proyectables no se califican, y su importación no sustituye el borrador actual. Las comparaciones no constituyen una prueba de equivalencia universal ni una revisión normativa profesional. No se han añadido capacidades temporales.
