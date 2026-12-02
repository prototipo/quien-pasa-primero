# Verificación de v0.7.11

- Compilación (42 módulos) y comprobación estricta de tipos: correctas.
- `npm run test:engine`: código de salida 0. Se superan todas las pruebas existentes, incluidas las 59 situaciones clásicas, las 59 de red, los 1.359 escenarios de la auditoría histórica y los 2.200 de la segunda semilla con firmas de decisión equivalentes.
- `python tests/e2e/browser.py`: código de salida 0. Suite de navegador en escritorio y móvil; incluye los modos de juego, importación de ambos formatos, animaciones, transiciones y editor de compatibilidad.
- `python tests/e2e/editor-views.py`: código de salida 0. Casilla de cruce oblicuo de 16 por 16 píxeles y selector del agente de altura normal en vistas de 1280 y 390 píxeles. Recorte SVG de los cierres de carril y las barreras de obras en las cuatro orientaciones. Comparación de JSON antes y después de alternar vistas; señales mixtas por acceso conservadas hasta que se modifica expresamente el valor común. Sin errores JavaScript detectados. Prueba añadida al script `test:e2e`.
- `python tests/unit/schema.py`: código de salida 0. 279 escenarios clásicos/aleatorios y 1.318 de red conformes.
- La prueba simulada de la Cache API, incluida en la suite de motor, se supera. `python tests/e2e/offline.py` no ha podido superar la navegación inicial debido a `ERR_BLOCKED_BY_ADMINISTRATOR` en el servidor local; no se ha desactivado ni modificado. No se ha medido cobertura nueva ni confirmado el despliegue en GitHub.

No se han modificado los algoritmos de prioridad. El motor histórico permanece en producción: las dependencias pendientes se enumeran en `legacy-retirement.md`. Se mantiene el aviso educativo y la revisión profesional de la normativa sigue pendiente.
