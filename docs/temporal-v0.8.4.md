# Recorridos interiores en glorietas, v0.8.4

## Modelo

Se conserva la geometría estática de las glorietas ordinarias de tres a seis accesos. Cada llegada sigue entrando por el único carril de acceso y saliendo por el exterior. En glorietas de dos carriles se admite `ringLane: "inner"` cuando el recorrido abarca al menos tres sectores. La ausencia del campo conserva exactamente el recorrido exterior de v0.8.3. El recorrido interior transita el primer sector exterior, cambia al interior en el siguiente acceso, continúa por el interior y cambia al exterior antes del último sector. El cambio hacia el interior es una conexión exclusivamente temporal entre extremos del grafo, con interpolación radial cúbica suave y angular en el sentido de circulación. Se reutiliza la conexión de retorno exterior del grafo. No se permite salir directamente desde el interior.

La preferencia del tráfico que circula por la glorieta y la del vehículo que ocupa el carril de destino se respetan mediante una reserva conservadora del recorrido completo pendiente antes de admitir otra entrada (arts. 57.1.c y 74.2 del Reglamento General de Circulación: https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514). El orden de examen entre llegadas exteriores no es una prioridad legal. Se mantiene el margen gráfico de 40 unidades y la liberación a 24 unidades por detrás del centro del vehículo. Como la separación entre ejes circulares es de 32 unidades, pueden impedirse movimientos paralelos que serían admisibles con otro modelo. No se simula la negociación dinámica de huecos, la detención dentro del anillo para efectuar un cambio, la vuelta adicional por no poder cambiar de carril ni vehículos inicialmente dentro de la glorieta. No se pretende medir capacidad real, seguridad física ni tiempos de circulación reales.

## Interfaz y JSON

«Ejemplo glorieta de dos carriles» permite seleccionar el recorrido de cada vehículo. Si se modifica el acceso o la salida y el itinerario interior deja de ser admisible, la selección vuelve al exterior. Los cambios reinician la simulación. El formato temporal v4 añade el campo opcional `ringLane` y exige dos carriles circulares. Los archivos v1–v3 no pueden contenerlo. Los recorridos exclusivamente exteriores se exportan como v3. Los importadores automáticos mantienen su funcionamiento. El archivo `content/examples/temporal-round-inner-16.json` contiene 16 llegadas (ocho con recorrido interior). El estado inicial no contiene reservas derivadas; al importar se reconstruye el reloj y el estado.

## Verificación local

- 50 recorridos interiores admisibles y 36 rechazos por recorrido demasiado corto, todas las combinaciones de entrada y salida de las cuatro geometrías. Comprobaciones de continuidad, radios, sentido angular y salida exterior.
- 13 simulaciones mixtas (12 reproducibles, semilla 8404, más el ejemplo de 16 vehículos): todas completadas; 10 con movimientos simultáneos. Comprobaciones de FIFO, conservación, STOP, reservas disjuntas y repetición JSON. El ejemplo termina en 88 s simulados.
- 172 recorridos exteriores y 25 simulaciones exteriores anteriores; 11 estados de v0.8.3 conservan las decisiones, tiempos y colas.
- 59 casos clásicos, 22.000 escenarios generados, 1.597 exportaciones estáticas y 147 temporales conformes a sus esquemas. 17 referencias visuales estáticas idénticas. Pruebas de importación y simulación de glorietas en Chromium de escritorio y móvil. Compilación TypeScript.
- La suite histórica completa, la cobertura y el funcionamiento HTTP sin conexión no se han vuelto a verificar íntegramente en local; se mantienen en CI.

La versión 1.0.0 se reserva para la entrega definitiva tras todas las versiones intermedias necesarias.
