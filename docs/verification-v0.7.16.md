# Verificación de v0.7.16

- 1.881 estados de cruce (272 transiciones) con flechas idénticas entre los cuatro modos de plantilla y el editor de red.
- Ocho pares de capturas idénticas en Chromium, con navegación real por los modos clásico, aleatorio y desafío y el editor; comparación adicional de las flechas del editor avanzado y de compatibilidad.
- 17 referencias visuales superadas; las nueve de glorietas y tramos especiales se mantienen sin cambios.
- Pruebas generales de navegador y editor contextual en escritorio y móvil: correctas.
- 128 giros a la derecha, 8 giros clásicos rotados, 180 movimientos circulares y 128 de tramo especial: correctos.
- 1.359 conversiones históricas y 2.200 adicionales verificadas por compact-rounds; 1.597 escenarios conformes al esquema JSON.
- Compilación y TypeScript estricto: correctos.
- No se ha completado una nueva ejecución de toda la suite, cobertura ni HTTP sin conexión. Se conservan en CI.
- No se modifica la resolución; los borradores de plantillas que no admitan una proyección al modelo de red conservan el dibujo de compatibilidad.
