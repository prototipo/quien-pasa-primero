# Revisión de interfaz v0.8.10

- Casos clásicos: agrupación por características del escenario, búsqueda por nombre, indicadores por caso y copia editable.
- Aleatorio: agrupación del selector, nuevo ejercicio y copia editable. Se mantiene la semántica de los generadores; no hay una escala de dificultad independiente.
- Desafío: sin pistas ni revelación, conservación en memoria al cambiar de modo y revisión de respuestas al final. No se guarda una partida incompleta al recargar la página.
- Editor: selector único con creación vacía, cuatro generadores y todos los ejemplos. Importación, exportación y simulación en el menú de archivo. El selector de detalle por carril y geometría sigue habilitando los controles del mismo borrador.
- Temporal: selector único, acciones de archivo al principio, configuración compacta, controles de reproducción accesibles y tabla de llegadas en fichas en móvil. El formato v9 no cambia.
- Progreso: el almacenamiento local cruces-v1 conserva correct/total y admite modos, casos y temas. No se atribuyen estadísticas antiguas a categorías.

El cambio global de geometría avisa de que se reinicia la configuración y permite recuperar el borrador anterior mientras no se edite otro parámetro. La integración estático/temporal y la conservación automática de los elementos compatibles se tratarán por separado. No se modifican las reglas ni la representación SVG de las vías.
