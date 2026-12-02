# Arquitectura de v0.6.0

`src/index.ts` es la API del motor; no depende del navegador. La compilación genera módulos CommonJS que pueden utilizarse desde Node. El compilador de distribución enlaza únicamente las importaciones locales estáticas emitidas por TypeScript y genera un único JS para el navegador. El HTML autónomo incorpora ese mismo JS y los estilos, sin manifest ni registro de service worker. No se distribuye `node_modules`.

| Directorio | Responsabilidad |
| --- | --- |
| `src/domain` | Tipos serializados, constantes y validación de escenarios. |
| `src/network` | Grafo dirigido de carriles y conexiones, validación, geometría genérica y adaptador de cruces ordinarios. |
| `src/geometry` | Trayectorias, dibujo geométrico y detección de conflictos. |
| `src/rules` | Interpretación de prioridad, prohibiciones y referencias. |
| `src/engine` | Resolución de precedencias y transiciones acotadas entre fases. |
| `src/scenarios` | Constructores, ejercicios clásicos y generación aleatoria. |
| `src/ui` | Controlador DOM tipado, acceso a elementos, planificación de animaciones, SVG, etiquetas y explicaciones. |
| `src/storage` | Estadísticas locales, conservando el formato de v0.4. |
| `content/schemas` | Contrato JSON de los escenarios exportados. |
| `public` | Icono, manifest y código fuente del service worker. |
| `tests` | Pruebas originales de regresión, huella de referencia y pruebas del navegador. |

## Dependencias

La interfaz utiliza la API del motor. El motor combina la validación del dominio, conflictos geométricos y reglas, y devuelve un resultado que distingue una configuración rechazada de una precedencia resuelta, circular o no determinada por el modelo. Las transiciones usan los resultados de la fase actual. Las plantillas de escenarios avanzados siguen siendo acotadas. El nuevo dominio admite redes de carriles dirigidos con conexiones explícitas; solo el subconjunto descrito en [modelo de redes](network-model.md) se integra en la resolución jurídica. No hay simulación continua de tráfico.

Todos los módulos se compilan con `strict: true` y `noImplicitAny: true`, sin directivas de omisión. `ui/dom.ts` tipa el acceso a elementos HTML fijos y permite consultar elementos dinámicos opcionales. `ui/animation-plan.ts` calcula grupos de movimiento visual para una secuencia válida, con pruebas independientes de la interfaz. La lógica de animación no debe utilizarse para decidir tiempos de paso reales. Se conserva el controlador DOM, con algunas conversiones de tipo explícitas en las fronteras de datos de la interfaz. La comprobación de TypeScript no sustituye la validación en tiempo de ejecución.

## Decisiones

El entorno sigue sin poder descargar paquetes npm. Se utiliza TypeScript 5.8.3 y el ejecutor de pruebas y cobertura de Node.js 22. React, Vite, Vitest y Ajv siguen pendientes de evaluación en un entorno con acceso a las dependencias; no son necesarios para la ejecución de esta distribución. Se mantiene el esquema JSON validado con Python en CI y la validación de dominio del motor. El flujo de CI fija Ubuntu 24.04 por compatibilidad con Playwright. No se asigna una licencia nueva al código sin una elección expresa.

El service worker usa una clave de caché derivada de la compilación; se elimina la caché antigua de este proyecto al activar la nueva. Se comprueba la integridad de los recursos y el ciclo de vida mediante una Cache API simulada; la prueba con un navegador real forma parte de CI.

## Ampliación en v0.7.0

`src/network/configurable.ts` contiene el modelo de ejercicio editable, la transformación a red dirigida, la resolución local y el generador con RNG inyectable. `src/scenarios/network-classics.ts` conserva ejercicios con resultados esperados explícitos. `src/ui/network-scene.ts` dibuja el grafo y `src/ui/network-editor.ts` controla edición, validación de respuestas y archivos JSON. Estos módulos no sustituyen el adaptador y controlador anteriores. El nuevo contrato de intercambio está en `content/schemas/network-exercise.schema.json`; se complementa con `validateExercise` para comprobar las referencias y la ocupación de carriles. Los dos tipos de escenario tienen sus propios puntos de importación. 

## Navegación unificada en v0.7.4

`ui/editor-shell.ts` controla la visibilidad y la selección del único Editor. `browser.ts` coordina ambos controladores y el importador común; los contratos JSON no cambian. `ui/editor-conversion.ts` permite copiar solo cruces ordinarios de un carril por sentido cuando conserva todos los datos relevantes y los dos motores coinciden en estados, precedencias, bloqueos, STOP y órdenes admitidos. Los dos borradores viven en memoria y no se sincronizan automáticamente; no se convierten configuraciones avanzadas a básicas. Los motores y sus reglas se mantienen separados.

## v0.7.10

`ui/network-editor.ts` mantiene el borrador normal del editor. `ui/editor-shell.ts` conmuta la vista sencilla o avanzada sin sustituir el escenario. `browser.ts` abre las plantillas antiguas únicamente mediante su acceso de compatibilidad o la importación de su formato; la transferencia a red se confirma antes de reemplazar el borrador. `ui/round-roads.ts` comparte el dibujo de glorietas entre ambas vistas. Los modos de juego conservan la comparación de decisiones de `solveForPlay`, por lo que el motor original no es todavía solo una fixture de pruebas.
