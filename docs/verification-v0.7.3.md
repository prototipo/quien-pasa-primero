# Verificación de v0.7.3

- TypeScript estricto, compilación y pruebas de motor: correctos. 59 casos clásicos y 22.000 ejecuciones de referencia de v0.4; 4.000 ejercicios de red v0.7.0 y 4.000 v0.7.1 conservan sus resultados. Se mantienen los 18 casos de red, pruebas geométricas y de animación.
- JSON Schema: 279 escenarios clásicos/aleatorios y 218 de red conformes.
- Nuevas pruebas de estructura de símbolos, orientación en cuatro direcciones y distinción entre servicio ordinario y urgente. Chromium: pruebas de escritorio y móvil correctas, incluidas las figuras y la separación de letras. Se corrigió una superposición detectada en la primera prueba de ambulancia.
- Ciclo de vida del service worker con Cache API simulada: correcto. En GitHub Actions v0.7.2 se recibió un timeout al esperar el controlador. La prueba anterior recargaba antes de comprobar la activación; ahora espera activación y control en la primera carga, comprueba el script que controla la página y solo después recarga. Se mantienen las aserciones de persistencia, recarga sin red y funcionalidad offline. Se registran errores de registro y diagnósticos de HTTP y del navegador. La causa exacta del timeout remoto no está confirmada.
- La prueba HTTP local sigue bloqueada por la política del navegador (ERR_BLOCKED_BY_ADMINISTRATOR en 127.0.0.1); la corrección debe verificarse en GitHub Actions. No se ha desactivado ninguna comprobación ni alterado la condición de despliegue.

No se han modificado las reglas jurídicas. Continúa pendiente una revisión profesional de la normativa.
