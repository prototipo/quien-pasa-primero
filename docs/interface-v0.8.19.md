# Información contextual y ayuda (v0.8.19)

Esta versión reorganiza la información del editor sin modificar la resolución, la simulación ni los formatos de archivo.

- Estático: el resumen de configuración especial, el contexto de tramos especiales o secuencias y la ayuda del modelo aparecen en una sección debajo del área de trabajo y antes del aviso general.
- Temporal: la procedencia del escenario y las ayudas sobre el alcance, las llegadas y los recorridos se sitúan en la misma sección. Los mensajes de importación, recuperación o actualización correctas se muestran allí.
- Los errores de las acciones comunes (importación, temporalización y aplicación de infraestructura) permanecen junto a la barra del editor. Los mensajes de validación propios de cada vista, el deshacer de migraciones y los indicadores de simulación conservan su ubicación.
- En los modos de práctica se mantienen el enunciado, los avisos relacionados con los filtros y las explicaciones de las respuestas. La información del editor se oculta al pasar a práctica.
- Se actualiza la ayuda sobre conservación de elementos compatibles al modificar la geometría y sobre los huecos admitidos por el seguimiento reactivo.

La prueba de navegador comprueba en anchuras de escritorio (1366 px) y móvil (390 px) que el resumen de configuración y las ayudas no desplazan el dibujo o los controles, que los mensajes corresponden a la vista activa y que los errores de importación siguen siendo visibles. Los errores que requieren actuar pueden ocupar espacio en la barra; no se ocultan para mantener una altura fija.
