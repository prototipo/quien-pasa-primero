# Modelo de redes de carriles

El módulo `src/network` introduce un contrato independiente de `Scenario`, que sigue siendo el formato de juego y de intercambio. Una red es un conjunto de nodos con posición, carriles dirigidos entre nodos y movimientos entre el extremo de un carril y el inicio de otro. Un carril contiene un identificador de carretera, una polilínea y su propia señalización. Un movimiento tiene origen, destino, maniobra y polilínea. Las conexiones existentes definen los movimientos representables, no un permiso de circulación en una fase concreta.

`validateNetwork` y `validateNetworkScene` reciben valores desconocidos y comprueban versiones, límites de tamaño, identificadores, referencias, coherencia de extremos, coordenadas finitas y controles. No comprueban homologación, legalidad ni coherencia semafórica global. Una red libre válida no implica que exista un solucionador normativo para ella.

`segmentDistance` calcula la distancia euclídea mínima entre segmentos cerrados, incluido el caso de intersección o solapamiento. `movementConflict` distingue carril de entrada compartido, carril de salida compartido, proximidad entre polilíneas o ausencia de conflicto. El umbral es configurable en unidades de dibujo, no en metros. Se trata de una aproximación geométrica, sin tamaños o velocidades reales de participantes ni intervalos de seguridad. `outgoing` devuelve las conexiones de salida de un carril.

## Adaptador de compatibilidad

`ordinaryNetwork(s)` convierte escenarios ordinarios válidos de tres o cuatro accesos y los cruces rectos de dos carriles por sentido. Retorna `null` para glorietas, cruces oblicuos, plantillas avanzadas, pasos transversales o grupos de ciclistas. Los carriles se crean aunque no haya vehículos en ellos. Se crean solo conexiones hacia accesos existentes; el cruce recto de dos carriles mantiene el carril. La señalización de cada acceso se copia por valor en sus carriles de entrada. Los participantes apuntan a una conexión mediante su identificador.

El solucionador usa las conexiones del adaptador para detectar interferencias en este subconjunto, conservando el criterio previo de muestreo y destino común (o ejes perpendiculares en cruces rectos de dos carriles). Las reglas de precedencia, las prohibiciones y las obligaciones de detención son las de la versión anterior y reciben todavía el escenario original. La nueva distancia continua no sustituye este criterio sin una revisión específica. Los escenarios no convertibles conservan la detección anterior.

No se incluyen nuevas reglas de circulación. La inspección de la red en la interfaz no cambia las respuestas, ni habilita aún la edición de redes libres. Los JSON de juego y los enlaces existentes siguen funcionando sin migración. El contrato de redes tiene versión propia (`schemaVersion: 1`) para futuras ampliaciones.

## Extensión de redes configurables (v0.7.1)

`NetworkExercise.lanesByArm` es opcional, un vector de uno o dos carriles por acceso en el mismo orden que `arms`. En cruces, `laneCount` coincide con su máximo si se proporciona. Se conservan los identificadores de los carriles anteriores y se elige un carril de salida existente, conservando el índice cuando es posible. El formato anterior sin vector conserva el comportamiento uniforme. En glorietas `laneCount` representa los carriles circulares, no los accesos, que tienen uno. Los movimientos `round-d-inner-continue` y `round-d-outward` requieren dos carriles. El último conecta segmentos interiores con exteriores sin salir. Se considera la ocupación del carril exterior en el mismo sector para la precedencia del cambio local, además de los conflictos geométricos.

El controlador reproduce respuestas válidas con la polilínea del carril de origen y la conexión, usando interpolación por longitud y orientación tangente. La representación no es un estado temporal del motor. Un cambio de configuración, respuesta o visualización interrumpe la reproducción.

## Corrección de las trayectorias (v0.7.2)

Para el giro derecho del cruce ortogonal, los dos controles de la curva cúbica se sitúan en las tangentes de entrada y salida, a una distancia de 0,5522847498 veces el espacio disponible hasta su intersección. De esta forma la curva permanece dentro del rectángulo delimitado por sus extremos y progresa en ambas coordenadas sin retrocesos. Se mantienen los nodos, conexiones, reglas y formatos de escenarios. La prolongación sobre el carril de destino para dibujo y animación no se incorpora al cálculo de los conflictos locales. Se conserva el modelo histórico de rutas de las plantillas y se corrige su representación visual en `src/ui/display-route.ts`.


## Regulación v0.7.6

El formato `NetworkExercise` incorpora `agent` (opcional: `none`, `ns`, `ew`, `all`), `unpavedArms` (opcional, lista de accesos), `entries[].temporaryClosed` (opcional, barrera física) y el valor `flash` para `entries[].light`. No se requieren cambios a los JSON anteriores. El motor evalúa primero la imposibilidad física de atravesar una barrera, después las órdenes del agente y luego la señalización aplicable. La superficie se traslada al control del carril de entrada. Las reglas de precedencia se aplican después de excluir los participantes bloqueados; se mantienen los resultados inciertos cuando faltan datos. El control de un agente se restringe a cruces ortogonales y el modelo no representa órdenes individuales a pasos transversales ni grupos ya en el cruce.

## Tramos especiales (v0.7.7)

`layout: "corridor"` tiene una configuración explícita `corridor: {condition, orientation}`. Dos movimientos dirigidos `corridor-0` y `corridor-1` conectan sus carriles de entrada y salida. En la incorporación comparten el carril de salida; en el estrechamiento se intersectan en el tramo común. Los roles no dependen de la letra del vehículo ni del orden de almacenamiento. `arms: [0,2]`, `laneCount: 1` y `entries: []` son valores reservados para este subtipo; no se usan como accesos ortogonales ni como señales. Se mantiene `schemaVersion: 1` para que los archivos anteriores sigan siendo legibles; las versiones antiguas no pueden abrir el nuevo subtipo.

## Ampliación v0.7.8

El subtipo `corridor` admite `railOpen`, `railClosed`, `railMoving`, `railJam0`, `railJam1`, `changeLeft` y `changeRight`. En pasos a nivel hay dos trayectorias independientes y en cambios de carril una salida compartida. Los roles 0 y 1 son independientes de los identificadores. En cruces, `blockedExits` es una lista opcional de accesos de salida ocupados y `redRight` es un control de entrada con giro derecho permitido. Se evalúan los bloqueos físicos antes de las órdenes y luces; la flecha no autoriza otros movimientos. Se conserva la versión del esquema y las semillas históricas. Las nuevas opciones son legibles por esta versión, no necesariamente por versiones antiguas.

## v0.7.10

`skew` aplica el cizallamiento fijo a los nodos, carriles y conexiones de un cruce. `extendedRound` añade movimientos `round-d-loop` en el exterior: conectan el sector de origen con la salida situada al final del recorrido multisector. La calzada de cada acceso circular comparte una línea central y dos ejes paralelos separados 32 unidades gráficas, con los sentidos opuestos. La red y la animación comparten los puntos de sus trayectorias. La vista sencilla y la avanzada utilizan el mismo objeto de ejercicio; las plantillas antiguas se mantienen separadas por compatibilidad.
