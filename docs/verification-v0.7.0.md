# Verificación de v0.7.0

La versión conserva la referencia de regresión v0.4 de los 59 escenarios originales y las 22.000 ejecuciones con semilla fija. Los escenarios nuevos usan una API y un contrato JSON separados.

## Comandos de verificación

```sh
npm run typecheck
npm run build
npm run test:engine
npm run test:coverage
python tests/unit/schema.py
python tests/e2e/browser.py
python tests/e2e/offline.py
```

La cobertura incluye los módulos JavaScript ejercitados por Node, no todo el controlador DOM. Las pruebas aleatorias comprueban la estructura y comparan los órdenes de paso con una enumeración de permutaciones independiente del recorrido del grafo. No comprueban independientemente la interpretación jurídica de cada arista. Los ejercicios nuevos llevan resultados esperados explícitos. Las configuraciones aleatorias pueden repetirse.

Las pruebas de navegador cubren los casos previos y los 11 ejercicios de red, el cambio de geometría, los controles de carril, la selección de vehículos, la visualización del grafo, las operaciones JSON, las figuras nuevas y la adaptación a pantallas móviles. La prueba HTTP del service worker sigue en GitHub Actions. No se afirma una validación normativa profesional.

## Resultados locales

- 59 casos clásicos y 22.000 ejecuciones de referencia: equivalencia exacta con v0.4.
- 11 nuevos ejercicios seleccionables y 7 comprobaciones fijas adicionales: correctos.
- 4.000 ejercicios de red con semilla fija: 2.000 cruces y 2.000 glorietas; 3.944 resueltos, 56 declarados no evaluables, sin fallos de consistencia. No son necesariamente 4.000 configuraciones distintas.
- 2.250 conversiones de redes y 6.713 pares de trayectorias del modelo anterior: correctos.
- 3.625 órdenes de animación comprobados: correctos.
- JSON Schema: 279 escenarios originales y 211 de red conformes.
- Cobertura Node: 98,63 % de líneas, 95,00 % de ramas, 93,18 % de funciones, en los módulos ejecutados por las pruebas.
- Chromium: pruebas anteriores, nuevos ejercicios, editor y separación de etiquetas correctos. La prueba HTTP del service worker no se ha podido completar localmente: `ERR_BLOCKED_BY_ADMINISTRATOR` al acceder a 127.0.0.1. Se conserva en CI y no se considera superada localmente.
