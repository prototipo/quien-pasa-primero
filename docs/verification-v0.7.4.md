# Verificación de v0.7.4

- Compilación y TypeScript estricto: correctos. Pruebas de motor y cobertura de Node.js: correctas (incluidas las referencias de 59 clásicos y 22.000 ejecuciones de v0.4, 4.000 ejercicios de red v0.7.0 y 4.000 v0.7.1, 18 casos de red, pruebas geométricas y animaciones).
- Copia básica a avanzada: 1.359 escenarios (59 clásicos y 1.300 generados con semilla fija); 366 conversiones admitidas, 993 rechazos conservadores. Se comprueban participantes, señales, órdenes, bloqueos y STOP, y que no se modifica el origen. Los rechazos incluyen situaciones que contienen características no representables o cuya solución no coincide.
- JSON Schema: 279 escenarios clásicos/aleatorios y 218 de red conformes. No se modifican los formatos de archivo.
- Chromium: pruebas de escritorio y móvil correctas, incluyendo entrada única, configuración básica inicial, activación avanzada, copia de un escenario compatible, rechazo de copia de un paso a nivel, conservación de borradores y cambio de configuración mediante el importador común.
- Ciclo de vida simulado del service worker: correcto. La prueba HTTP real vuelve a quedar bloqueada localmente por ERR_BLOCKED_BY_ADMINISTRATOR al acceder a 127.0.0.1. Se conserva sin cambios en GitHub Actions, incluida la corrección de sincronización de v0.7.3. La publicación remota aún debe verificarse.
- No se modifican las reglas jurídicas ni la geometría. Sigue pendiente la revisión profesional de la normativa.
