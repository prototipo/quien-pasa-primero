# Verificación de v0.7.1

Se han ejecutado TypeScript estricto, compilación, `npm run test:engine`, `npm run test:coverage`, `python tests/unit/schema.py` y `python tests/e2e/browser.py` sobre el código de esta versión. Los ocho archivos de pruebas de Node incluidos en la medición de cobertura finalizaron correctamente. Se conserva Ubuntu 24.04 en CI.

## Resultados

- 59 casos clásicos y 22.000 ejecuciones con semilla fija: equivalencia exacta con la v0.4 (entradas, resultados, rutas y transiciones).
- 4.000 ejercicios de red con el generador de v0.7.0: equivalencia exacta del escenario, grafo y solución mediante la huella SHA-256 calculada sobre el motor original. El generador anterior se conserva en las pruebas, no en la aplicación.
- 18 ejercicios de red seleccionables (7 nuevos), más 7 comprobaciones fijas adicionales: correctos.
- 4.000 ejercicios del generador ampliado: 2.000 cruces y 2.000 glorietas; 3.862 resueltos, 138 declarados no evaluables, sin fallos de consistencia. Comparación de las ordenaciones con enumeración independiente de permutaciones.
- 63 comprobaciones fijas adicionales: 48 configuraciones de anchuras para cruces de tres y cuatro accesos y 15 comprobaciones de prioridad y continuidad en glorietas de dos carriles. Se comprueba también el rechazo de formatos incompatibles y que no existe conexión de salida directa desde el interior.
- 2.000 ejecuciones adicionales para geometría de animaciones (368 cruces de anchuras distintas y 509 glorietas de dos carriles); 6.828 trayectorias con comprobación de extremos y posiciones intermedias finitas.
- Representación SVG de los 18 casos de red, con y sin superposición del grafo: identificadores y coordenadas válidos, estado de selección coherente.
- Se conservan las 2.250 conversiones de redes ordinarias, los 6.713 pares de trayectorias y los 3.625 órdenes de animación comprobados en versiones anteriores.
- JSON Schema: 279 escenarios originales y 218 de red conformes.
- Cobertura Node: 99,08 % de líneas, 95,60 % de ramas, 93,77 % de funciones. El alcance incluye ahora el módulo de dibujo de redes, no la totalidad del controlador DOM; no es una comparación idéntica con las versiones previas.
- Chromium: 59 casos originales, 18 ejercicios de red, escritorio y móvil, selección directa y por teclado, animación y reinicio, importación/exportación de anchuras distintas y glorietas de dos carriles: correctos. Revisión visual de dos escenas.
- Service worker: ciclo de vida comprobado con API de caché simulada. La prueba HTTP real no se ha podido completar localmente por `ERR_BLOCKED_BY_ADMINISTRATOR` en el acceso a 127.0.0.1. Continúa activa en GitHub Actions. El despliegue remoto aún no se ha realizado.

Las ejecuciones aleatorias pueden repetir escenarios. Las pruebas de equivalencia y consistencia no verifican de manera independiente la corrección jurídica de todas las reglas. Pendiente de validación profesional.
