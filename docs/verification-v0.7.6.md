# Verificación de v0.7.6

Se partió del ZIP de v0.7.5. Resultados de la compilación local con Node 22.16.0 y TypeScript 5.8.3:

- TypeScript estricto y compilación: correctos (39 módulos).
- Motor original: 59 casos clásicos y 22.000 ejecuciones sembradas; comparación exacta con las referencias de v0.4.
- Redes: 37 ejemplos (29 anteriores y 8 nuevos); comparación exacta de las referencias de v0.7.0 y v0.7.1, 4.000 ejecuciones cada una. Se mantienen los 63 casos fijos de ampliación, 6.828 trayectorias y las pruebas geométricas. Se repitieron también las 3.000 pruebas de participantes mixtos de v0.7.5, con los mismos recuentos de resultados.
- Nuevas pruebas de regulación: ocho ejercicios con resultado esperado, 15 comprobaciones fijas, tres conversiones explícitas y 3.000 escenarios generados con semilla fija 760123 (2.705 resueltos, 253 inciertos y 42 ciclos). Se contrastaron los bloqueos con una comprobación separada y las ordenaciones con enumeración exhaustiva de permutaciones de participantes admitidos; también se comprobó el ciclo JSON. Las pruebas aleatorias pueden repetir situaciones y no validan por sí solas la interpretación normativa.
- Copia del básico al avanzado: 729 admitidas y 630 rechazadas conservadoramente sobre 1.359 escenarios de referencia. Se conservan las condiciones y soluciones comparadas.
- JSON Schema: 279 escenarios originales y 637 de redes; 916 conformes.
- Chromium: pasó `python tests/e2e/browser.py`, incluyendo los 59 casos originales, los 37 ejemplos de red, las opciones de regulación, el dibujo de agente y barrera, la selección de amarillo intermitente y superficie, y la exportación e importación.
- Service worker: prueba simulada correcta. La prueba HTTP real vuelve a quedar bloqueada por la política del navegador local (`ERR_BLOCKED_BY_ADMINISTRATOR` al acceder a 127.0.0.1). Permanece obligatoria en GitHub Actions, sin cambios de configuración. No se realizó una nueva medición de cobertura local; el flujo CI conserva la medición.

La integración de los estrechamientos con circulación alterna y de las incorporaciones queda pendiente. No se ha certificado el cumplimiento normativo; se mantienen el aviso educativo y la revisión profesional pendiente.
