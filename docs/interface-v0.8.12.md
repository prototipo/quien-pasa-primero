# Editor integrado (0.8.12)

Estático y Temporal son vistas de la misma pantalla. El catálogo incluye situaciones estáticas y ejemplos temporales. Las acciones de archivo detectan el formato importado y exportan el borrador de la vista actual. No hay un diálogo temporal independiente.

## Conservación de los borradores

- Al activar temporal desde una situación compatible, se conservan la infraestructura y los participantes, con llegada inicial a t=0. En glorietas se propone la salida anterior a la entrada y se advierte que debe revisarse, pues el ejercicio estático solo define la entrada.
- Si el escenario estático está vacío, el borrador temporal se mantiene vacío hasta añadir participantes. La simulación no se inicia ni se exporta hasta tener una configuración válida.
- Las situaciones incompatibles generan un aviso y no se reemplazan por ejemplos. Los ejemplos temporales se cargan desde el catálogo mediante selección explícita.
- Cambiar de vista o de modo detiene la reproducción y conserva el borrador temporal y su reloj en memoria. Si el escenario estático cambia, la creación de otra simulación requiere confirmación; también se puede recuperar el borrador temporal anterior. Los borradores no se guardan automáticamente al cerrar la página: usa JSON.
- Se mantienen dos representaciones internas porque el ejercicio estático no admite colas, llegadas futuras, recorridos circulares completos o regulación dependiente del tiempo. El botón «Usar situación en estático» permite sustituir explícitamente el borrador estático si las llegadas son en t=0 y el modelo admite los movimientos y la regulación. No elimina la configuración temporal (incluida la cinemática).

## Editar la infraestructura temporal

«Editar vía y señales» reutiliza los controles de geometría, regulación y entorno, sin alterar el borrador estático previo. Aplicar valida la infraestructura junto con todas las llegadas, fases y restricciones temporales existentes. Si la nueva configuración es compatible se reinicia el reloj (solo si cambia la infraestructura); si no, se conserva íntegra la simulación anterior y se informa del motivo. Cancelar restaura la vista temporal y su instante. No se reasignan destinos ni se eliminan llegadas para hacer válida una geometría.

Los controles avanzados y el alcance de los motores siguen siendo los de la versión anterior; los cambios dinámicos de carril quedan pendientes. Los formatos JSON de red v1 y temporal v1–v9 no cambian.
