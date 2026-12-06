# Simulación temporal de glorietas, v0.8.3

## Alcance

Glorietas ordinarias de tres a seis accesos, uno o dos carriles circulares. Solo se utiliza el carril exterior. No se admiten cambios de carril, semáforos, vehículos inicialmente dentro del anillo, obras, retenciones ni otros participantes. La simulación se limita a 16 turismos, llegadas enteras entre 0 y 120 s y horizonte de 300 s. Velocidad nominal en unidades gráficas, no km/h.

## Recorridos y reservas

Una llegada de glorieta tiene acceso `dir`, salida `exit`, `turn: "right"` (conexión local de entrada) y tiempo `at`. El recorrido concatena la entrada, los carriles circulares dirigidos, las conexiones de continuación y la salida exterior. Los índices decrecen módulo el número de accesos. Una salida igual a la entrada significa una vuelta completa. No se añade ninguna conexión al grafo estático.

Cada acceso tiene una cola FIFO. Los vehículos admitidos recorren la trayectoria con velocidad nominal uniforme. Se reserva la trayectoria restante desde 24 unidades gráficas por detrás de la posición interpolada. Un nuevo recorrido solo se admite si no se acerca a ninguna reserva activa a menos de 40 unidades; el margen es conservador. Los tramos ya recorridos se liberan, por lo que varios coches pueden circular simultáneamente. Se conserva la preferencia del tráfico que circula por la glorieta (art. 57.1.c del Reglamento General de Circulación: https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514). El orden de examen entre cabeceras aún fuera de la glorieta es el tiempo de llegada y, en empate, el orden de la tabla: es una convención de planificación de huecos, no una prioridad legal. STOP exige al menos un tick en cabecera antes de admitir el vehículo.

La reserva anticipada de todo el recorrido pendiente puede impedir entradas que serían posibles con un modelo más local. No se modelan frenadas, distancias reales, capacidad de salidas, vehículos que se detienen dentro de la glorieta ni negociación de huecos. Las pruebas verifican invariantes discretos, no certifican seguridad física o jurídica. La rama de cruces conserva el algoritmo de v0.8.2.

## Interfaz y archivos

La simulación ofrece «Ejemplo glorieta». En la tabla se eligen accesos y salidas numerados como en el dibujo. El selector de semáforos queda desactivado; no aparece selector de carril. Se puede abrir una glorieta compatible del editor y modificar las salidas. Si contiene vehículos ya dentro o maniobras no admitidas, se carga un ejemplo independiente y se informa. Las colas largas pueden no caber en el dibujo; el resumen conserva todos los vehículos.

El formato `qpp-temporal` v3 contiene geometría, llegadas con salida y reloj. No se serializan reservas derivadas. Se reconstruye el estado mediante repetición; los formatos de cruce v1 y v2 siguen disponibles. Los dos selectores JSON detectan el formato y abren el espacio correspondiente. Los archivos inválidos no sustituyen el borrador ni el experimento.

## Verificación local

- 172 recorridos entrada/salida (3–6 accesos, 1–2 carriles), incluidos retornos al acceso inicial.
- 25 ejecuciones completas (un ejemplo y 24 configuraciones reproducibles con 12 coches, semilla 8303); 23 con movimientos simultáneos y reutilización de tramos liberados. Comprobaciones de FIFO, conservación, reservas disjuntas, STOP y repetición JSON.
- Ejemplo adicional de 16 coches, seis accesos y dos carriles circulares: final en 100 s simulados, máximo dos coches activos.
- 200 simulaciones de la v0.8.1 y 300 de la v0.8.2 con sus resultados previos; 19 instantáneas de v0.8.1 reproducidas exactamente.
- 59 casos clásicos y 22.000 escenarios históricos; 1.597 exportaciones estáticas y 126 temporales conformes a sus esquemas.
- 17 referencias visuales sin cambios; pruebas de simulación e importación automática en Chromium de escritorio y móvil. Compilación TypeScript.
- No se ha ejecutado de nuevo la suite histórica completa, cobertura ni prueba HTTP offline; siguen configuradas en CI.

La versión 1.0.0 se reserva para la entrega definitiva, después de las versiones intermedias necesarias.
