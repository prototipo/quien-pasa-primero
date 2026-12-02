# Arquitectura de v0.5.0

`src/index.ts` es la API del motor; no depende del navegador. La compilación genera módulos CommonJS que pueden utilizarse desde Node. El compilador de distribución enlaza únicamente las importaciones locales estáticas emitidas por TypeScript y genera un único JS para el navegador. El HTML autónomo incorpora ese mismo JS y los estilos, sin manifest ni registro de service worker. No se distribuye `node_modules`.

| Directorio | Responsabilidad |
| --- | --- |
| `src/domain` | Tipos serializados, constantes y validación de escenarios. |
| `src/geometry` | Trayectorias, dibujo geométrico y detección de conflictos. |
| `src/rules` | Interpretación de prioridad, prohibiciones y referencias. |
| `src/engine` | Resolución de precedencias y transiciones acotadas entre fases. |
| `src/scenarios` | Constructores, ejercicios clásicos y generación aleatoria. |
| `src/ui` | Controlador DOM heredado, representación SVG, etiquetas y explicaciones. |
| `src/storage` | Estadísticas locales, conservando el formato de v0.4. |
| `content/schemas` | Contrato JSON de los escenarios exportados. |
| `public` | Icono, manifest y código fuente del service worker. |
| `tests` | Pruebas originales de regresión, huella de referencia y pruebas del navegador. |

## Dependencias

La interfaz utiliza la API del motor. El motor combina la validación del dominio, conflictos geométricos y reglas, y devuelve un resultado que distingue una configuración rechazada de una precedencia resuelta, circular o no determinada por el modelo. Las transiciones usan los resultados de la fase actual. Las plantillas de escenarios avanzados siguen siendo acotadas. El modelo todavía no representa redes de carriles generales ni una simulación continua de tráfico.

El controlador DOM existente se conserva con `@ts-nocheck` para limitar cambios de comportamiento. El resto de módulos se compila con `strict` y `noImplicitAny: false` durante la transición. Los tipos de participantes, señales, controles, escenarios, precedencias, bloqueos y resultados son explícitos. El esquema JSON es documentación estructurada, no sustituye la validación de dominio ni se ejecuta con Ajv todavía.

## Decisiones

La descarga de paquetes npm no estaba disponible durante esta entrega. Se ha utilizado el compilador TypeScript instalado localmente, sin adoptar bibliotecas de interfaz que no pudieran probarse. React, Vite, Vitest y Ajv se incorporarán en una migración posterior, si siguen siendo convenientes. No se ha asignado una licencia nueva al código sin una elección expresa. Se mantiene la interfaz y el contrato JSON existentes.

El service worker usa una clave de caché derivada de la compilación; se elimina la caché antigua de este proyecto al activar la nueva. Se comprueba la integridad de los recursos y el ciclo de vida mediante una Cache API simulada; la prueba con un navegador real forma parte de CI.
