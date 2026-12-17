# Integración de los comportamientos temporales (0.8.16)

## Reservas de los vehículos inicialmente dentro

El validador de la ocupación inicial comprueba las trayectorias pendientes. Sin embargo, para turismos, la admisión posterior de vehículos consultaba la trayectoria completa de un ocupante inicial y podía impedir un movimiento compatible. La reserva de los nuevos escenarios de cruce se comprueba con la misma trayectoria pendiente y el margen correspondiente al tipo de vehículo. Las reservas históricas del resto de participantes no cambian. La comprobación de prioridades, fases semafóricas y retenciones de salida se mantiene.

Ejemplo de regresión: un cruce de dos carriles, A inicialmente dentro y B de un acceso perpendicular. Conservando el margen geométrico del modelo, B puede empezar a t = 5 mientras A termina a t = 7; la versión anterior bloqueaba B hasta t = 7. El cambio no permite movimientos con reservas incompatibles.

## Formato de archivo

Los cruces con ocupación inicial usan v13. No se añaden campos obligatorios al contenido: la versión del archivo determina la regla de reserva. Cuando se importa un cruce v12 se reproduce la regla anterior, incluido el reloj, y el editor muestra una nota explicativa. Exportarlo sin reiniciar conserva v12; al reiniciar o cambiar parámetros se aplica el modelo actualizado. Las glorietas y los estrechamientos con ocupación inicial siguen usando v12. Se mantienen los formatos v1–v11.

Se incluyen 25 huellas SHA-256 de estados de tres simulaciones compiladas directamente desde la versión 0.8.15, para comprobar que la reproducción histórica no depende de la nueva implementación.

## Ejemplos y conversión

- [Cruce combinado](../content/examples/temporal-integrated-cross.json): A despeja el cruce aunque su acceso esté en rojo, B cambia de carril y espera a que se liberen la salida y el semáforo. Los demás movimientos compatibles pueden avanzar.
- [Glorieta combinada](../content/examples/temporal-integrated-round.json): A parte del carril interior, cambia al exterior y espera la liberación de la salida; otro participante puede circular y terminar antes.

La acción «Usar situación en estático» reconstruye un despeje con un ocupante cuando el modelo estático admite exactamente esa situación, o un encuentro de estrechamiento codificado por su condición. No altera el reloj del borrador temporal. Si existen llegadas posteriores, cambios de carril, regulación variable, retenciones o posiciones sin equivalente, se rechaza la proyección.

## Auditoría

La batería de integración ejecuta configuraciones dirigidas y pseudoaleatorias reproducibles, con cruces asimétricos, participantes mixtos, fases por carril, retenciones, cambios de carril y ocupación inicial, además de glorietas con reserva de recorrido completo o por sectores. Comprueba conservación de participantes, separación de colas, reservas de salida, autorización semafórica, cambios de carril, conflictos geométricos, transiciones de fase e importación.

Resultado de la batería: 272 simulaciones y 43 023 instantes comprobados; 240 completadas, 19 detenidas según el detector actual y 13 alcanzaron el horizonte de 300 s. Esos estados no se fuerzan a avanzar. Siete de las 200 configuraciones aleatorias de cruces fueron rechazadas por ocupación inicial incompatible con la retención prevista. El límite temporal ahora se indica explícitamente en la interfaz.

Quedan para la serie 0.8 la clasificación de bloqueos y congestión, el seguimiento y frenado reactivo, participantes especiales y las decisiones dinámicas de cambio de carril y salida.
