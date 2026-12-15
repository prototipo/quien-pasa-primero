# Cambios de carril en la aproximación (0.8.13)

## Configuración

En el editor temporal se reutiliza el selector Carril de cada llegada. En un acceso de dos carriles, los coches, motos y camiones pueden seleccionar Derecho → Izquierdo o Izquierdo → Derecho. La lista de maniobras corresponde al carril final. Se requiere aceleración y frenado; sin ello se muestra un error de validación. No se admite esta opción en glorietas, tramos especiales ni cruces con pasos transversales, tranvías o servicios urgentes.

## Transición

Cada llegada tiene el carril inicial `lane` (0 por defecto) y, opcionalmente, `changeTo` (el otro carril). La maniobra `turn` debe estar permitida por el carril de destino. La solicitud no cambia durante la simulación. El vehículo de cabecera se detiene antes del punto de espera (48 unidades del dibujo adicionales); las trayectorias posteriores no se modifican. Se comprueba que la posición esté dentro del tramo y que no exista una maniobra activa del mismo acceso. Los vehículos de las dos colas deben estar detenidos; se exige separación longitudinal de al menos 44 unidades en escenarios de turismos y 76 en escenarios mixtos respecto de todos los vehículos de la cola de destino, detrás de ellos. No se busca una inserción entre dos vehículos.

Se registra una reserva `LaneShift` de dos segundos que conserva la posición longitudinal y bloquea los avances y entradas al cruce de los dos carriles del acceso. Las nuevas llegadas al carril de destino se sitúan detrás de la reserva. El vehículo conserva su identificador y permanece en la cola de origen hasta concluir el cambio; entonces se traslada a la cola de destino, en su posición longitudinal relativa. La regulación, el STOP, la reserva de la trayectoria y el espacio de salida se evalúan para el carril final. Los demás accesos siguen funcionando. Los estados de espera y el registro de maniobras muestran el cambio. El dibujo interpola lateralmente la posición en los estados de cada segundo, sin simular una aceleración lateral física.

El modelo es conservador: dos solicitudes opuestas pueden quedar bloqueadas. No se fuerza un hueco, se cambia el destino ni se elimina un participante para desbloquear la simulación. La detección de falta de progreso y el límite temporal siguen siendo los del motor. El cambio no constituye un modelo de conducción real ni una comprobación de la legalidad del cambio en la vía.

## Persistencia y compatibilidad

`qpp-temporal` v10 exige al menos una solicitud `changeTo` y `kinematics`. Puede combinarse con el programa semafórico y la ocupación de salidas. Solo se guardan las entradas y el reloj; las reservas y las colas se reconstruyen al importar. Los formatos v1–v9 no admiten el campo nuevo y conservan sus resultados. El esquema verifica estructura y rangos; el motor comprueba geometría, regulación y maniobras. No se admite proyectar una solicitud de cambio a un ejercicio estático equivalente.

El ejemplo del catálogo y `content/examples/temporal-kinematics-lane-change.json` contienen A, que necesita cambiar al carril izquierdo para girar, B que ya ocupa ese carril, C que llega durante la reserva y D que circula por otro acceso.

## Pendiente

Cambios dentro de glorietas: el modelo anterior reserva recorridos completos y no tiene colas por sector circular. Para que la búsqueda de huecos sea dinámica se necesita una representación de ocupación por sectores y una política de reservas parciales. También quedan pendientes el movimiento longitudinal simultáneo al cambio, la inserción entre vehículos y la selección autónoma de carril sin solicitud previa.
