# Verificación de v0.7.14

- Compilación y comprobación estricta de tipos: correctas.
- Suite de motor completa: correcta, incluyendo 1.359 conversiones históricas y 2.200 conversiones con semilla independiente.
- 180 movimientos circulares, 128 movimientos de tramos especiales, 18 casos clásicos convertibles: correctos en pruebas geométricas.
- 1.597 escenarios conformes a los esquemas JSON.
- Chromium en escritorio y móvil: `browser.py` y `editor-views.py` correctas.
- Once escenas comparadas mediante capturas rasterizadas en el mismo navegador: dos cruces con las referencias SVG congeladas de v0.7.12, y nueve escenas de v0.7.14. Se guardan los SVG de referencia en `tests/fixtures/visual-v0714.json` para evitar diferencias de rasterización entre plataformas. `visual-regression.py` se ejecuta en el conjunto E2E de CI. Las capturas son una comprobación de regresión, no una certificación de la corrección estética o normativa de todos los dibujos.
- Comparativa manual de seis escenas de v0.7.12, v0.7.13 y v0.7.14.
- No se ha ejecutado de nuevo la prueba HTTP sin conexión ni la medición de cobertura local. Permanecen en CI. El motor y editor históricos se conservan; no se han modificado las reglas de circulación.
