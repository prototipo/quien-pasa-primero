# Reservas por sectores y cambios de carril en glorietas (0.8.14)

## Configuración

En una glorieta ordinaria de dos carriles, el selector contextual «Circulación en glorieta» permite elegir «Por sectores». Activa la aceleración y el frenado si no estaban configurados. Los recorridos siguen seleccionándose por participante en la misma tabla: exterior o interior y exterior. El segundo requiere al menos tres sectores. El ejemplo «Cambio de carril en glorieta» aparece en el catálogo común, sin un nuevo modo de editor. Cambiar el modelo reinicia el reloj.

## Reserva local

La trayectoria geométrica anterior se divide en tramos: desde el punto de espera de entrada hasta el centro del primer sector, entre centros sucesivos, y desde el centro del último sector hasta la salida. Los tramos consecutivos comparten exactamente un extremo. El recorrido interior entra por el exterior, cambia al interior tras el primer sector y retorna al exterior antes del último. El comienzo de cada tramo se autoriza desde reposo y su perfil termina en reposo.

Mientras se recorre un tramo, se reserva toda su polilínea hasta el final del perfil. Al llegar al centro se libera esa reserva y se conserva la ocupación puntual del vehículo (con el margen de conflicto de 40 unidades, o 64 si alguno es un vehículo grande). El siguiente tramo puede comenzar únicamente si es disjunto de todas las reservas y posiciones ocupadas con ese margen. El estado mantiene la identidad del participante, el número de tramo, el momento de entrada, su perfil y el historial de cambios.

Se examinan primero los participantes que ya circulan. Entre los que están detenidos se examinan las continuaciones y salidas antes que los cambios; los empates se ordenan por instante de entrada e identificador. No se asigna prioridad reglamentaria a ese criterio de desempate. Después se comprueban las cabeceras exteriores según sus llegadas, con detención STOP y la reserva del sector de entrada. Las solicitudes de movimiento de vehículos ya dentro que permanecen detenidos también impiden entradas incompatibles. En particular, el carril de destino debe dejar un hueco geométrico antes de autorizar un cambio, sin forzar a desaparecer a un ocupante. Se conserva el margen de separación anterior (mayor que la separación entre ejes circulares), de modo que no se modela la capacidad real de dos carriles.

El número de participantes en tránsito no supera el número de accesos menos uno. Es una restricción conservadora de admisión, no una garantía de que toda configuración termine. Se detecta falta de progreso una vez finalizadas las llegadas y movimientos, si no hay liberaciones futuras de salidas. Se conserva el límite de 300 segundos. No se simula la selección autónoma de sectores de cambio, vuelta adicional, movimiento continuo entre sectores, capacidad real ni conducción segura.

## Salidas retenidas

En el modo por sectores solo se reserva el hueco de salida al autorizar el último tramo; por tanto se puede esperar dentro de la glorieta si su salida está retenida. Se comprueba que las retenciones programadas no coincidan con el tramo ni con el intervalo de ocupación posterior. Los demás modos mantienen la reserva de salida previa a la entrada.

## Ejemplo y persistencia

En el ejemplo, C espera de t=15 a t=21 inclusive para volver al carril exterior; inicia el cambio en t=22 y termina su recorrido en t=32. El registro de cambios y la lista de esperas incluyen a los participantes dentro de la glorieta.

`qpp-temporal` v11 guarda `roundMode: "sector"`, exige cinemática progresiva y dos carriles circulares. No guarda las reservas ni el estado derivado. El importador los reconstruye al repetir el reloj. Los formatos v1–v10 no admiten el campo nuevo y conservan la semántica anterior. No cambia la representación estática.

## Verificación de la entrega

- Compilación con TypeScript 5.8.3 y 34 suites de motor/regresión (34 aprobadas); cobertura de líneas 93,94 %, ramas 95,49 % y funciones 87,27 %.
- 136 itinerarios comprobados (descomposición y continuidad), 50 simulaciones reproducibles completadas, incluidas 48 generadas con semilla fija, STOP, vehículos grandes, una salida retenida y el ejemplo. Comprobaciones de identidad, FIFO, reserva geométrica, fases de cambio, esperas, conservación y reproducción JSON. También se completaron 200 simulaciones exploratorias adicionales.
- 76 instantáneas nuevas conformes al esquema v11 y comprobaciones de rechazo de versiones anteriores o configuraciones inválidas. Los esquemas históricos pasan sus pruebas.
- 21 suites de navegador aprobadas en Chromium, con pruebas de escritorio y móvil, 17 referencias visuales y recarga del sitio compilado sin conexión mediante service worker. Se ejecutaron en el entorno de desarrollo, no en la Action de GitHub.
