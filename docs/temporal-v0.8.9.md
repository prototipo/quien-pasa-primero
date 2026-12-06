# Programa semafórico personalizado (v0.8.9)

En la simulación temporal de cruces rectos se añade el modo «Fases personalizadas». Se admiten entre una y ocho fases en orden cíclico. Cada fase contiene uno o varios carriles de entrada de un mismo eje (norte-sur o este-oeste), seleccionables individualmente, una duración entera de verde (3–60 s) y una duración entera de despeje (1–30 s). Los carriles no seleccionados tienen rojo. No es obligatorio que todos los carriles reciban verde en el ciclo; una cola sin servicio puede quedar bloqueada.

## Semántica

La fase inicial comienza en t=0. Si empieza en t=s y su verde dura g segundos, admite nuevas maniobras únicamente durante [s,s+g), siempre sujetas a prioridades, reservas, colas, cinemática y espacio de salida. A partir de s+g todos los semáforos pasan a rojo. Las maniobras ya autorizadas no se interrumpen. El siguiente verde empieza c segundos después de max(s+g, último fin de maniobra activa), donde c es el despeje de la fase que termina. Las fases vuelven al principio tras la última. La detección de espera persistente en este modo utiliza la suma de las duraciones de verde y despeje de todas las fases, más dos ticks; se mantiene la comprobación de liberaciones futuras de salida. Los tres modos históricos no cambian.

Los tiempos y distancias son unidades del simulador educativo, no parámetros de diseño vial. No se modelan el amarillo, fases de peatones, verdes de ejes perpendiculares simultáneos, señales diferentes para cada giro de un mismo carril, control adaptativo ni coordinación entre intersecciones. Tampoco se simulan programas personalizados en glorietas y tramos especiales. En un mismo eje, la luz verde no elimina los conflictos ni asigna prioridades entre movimientos que el modelo no puede resolver. El rojo se aplica desde que acaba el verde; el intervalo adicional de despeje empieza cuando todas las reservas de maniobra han terminado.

## Persistencia

El formato `qpp-temporal` v9 exige `config.signalMode = "custom"` y `config.phases = [{green:[{dir,lane}], greenSeconds, clearanceSeconds}, ...]`. Puede incluir `kinematics` y `downstream`. La escena base y el reloj se conservan; los estados se reconstruyen determinísticamente. Se rechazan carriles inexistentes, duplicados, ejes mezclados y duraciones fuera de rango. Los formatos v1–v8 se mantienen sin cambios. El esquema JSON comprueba la estructura; el motor verifica la coherencia con la geometría.

## Ejemplo

`content/examples/temporal-custom.json`: verde norte-sur 6 s, despeje 2 s; verde este-oeste 10 s, despeje 3 s. A y B recorren el cruce entre 0 y 5 s; C entre 5 y 8 s. El verde acaba a los 6 s y el despeje cuenta desde los 8 s, así que D empieza a los 10 s y termina a los 15 s.

## Versión de compilación

La plantilla HTML contiene un único marcador de versión. `scripts/build.cjs` lo sustituye por `package.json.version` y rechaza una plantilla sin marcador o con varios. Se verifica el HTML publicado y el independiente. No es necesario editar manualmente el pie de página al actualizar la versión.
