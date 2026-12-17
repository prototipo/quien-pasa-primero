# ¿Quién pasa primero? — v0.8.22

Simulador educativo de prioridades de circulación en España, íntegramente en el navegador, sin cuentas, servidor de aplicación ni recopilación de datos. [Aplicación publicada](https://prototipo.github.io/quien-pasa-primero/).

**Proyecto educativo independiente.** No está avalado, homologado ni certificado por la DGT ni por ninguna otra entidad oficial. No sustituye la formación vial ni el Reglamento General de Circulación. No debe utilizarse mientras se conduce ni para tomar decisiones en tráfico real. Sus soluciones simplificadas pueden contener errores.

## Versión 0.8.22

Modo opcional de colas en estrechamientos: hasta dieciséis participantes, protección del retroceso inicial, ocupación inicial en pendientes y paso individual. Los pasos a nivel con salida retenida admiten una liberación programada. Formato temporal v18; véase [tramos especiales, ejemplos y límites](docs/temporal-v0.8.22.md).

## Versión 0.8.21

Modo adaptativo opcional en glorietas de dos carriles: preferencia de recorrido, cambios según huecos disponibles y vueltas adicionales si no puede tomarse la salida. Se conservan las reservas geométricas por sectores y los modos anteriores. Formato temporal v17; véase [modelo, límites y ejemplos](docs/temporal-v0.8.21.md).

## Versión 0.8.20

Las fases transversales exclusivas permiten simular llegadas de peatones y ciclistas con semáforos en programas personalizados, sin admitir vehículos hasta el despeje. Un grupo de ciclistas puede comenzar dentro de un cruce sin señales y despejarlo como unidad. Formato temporal v16; los modelos anteriores conservan su dinámica. Véase [participantes especiales, límites y ejemplos](docs/temporal-v0.8.20.md).

## Versión 0.8.19

La información contextual y la ayuda de los editores estático y temporal se agrupan debajo del espacio de trabajo, antes del aviso general. Los errores que requieren corregir una acción permanecen junto a sus controles. Se mantienen los enunciados de los ejercicios y los indicadores de simulación. Véase [organización y pruebas de interfaz](docs/interface-v0.8.19.md). Sin cambios en el motor ni en los formatos JSON.

## Versión 0.8.18

Modo opcional de seguimiento y frenado reactivo en las aproximaciones: actualización de velocidad por segundo con continuidad cinemática y margen de frenado, incorporación a huecos dentro de la cola de destino y conservación de la reserva lateral. El formato temporal v15 permite combinar el nuevo modelo con las funciones anteriores. Véanse [modelo, límites y ejemplos](docs/temporal-v0.8.18.md).

## Versión 0.8.17

Capacidad configurable de las salidas (uno a cuatro huecos por brazo), formación y disipación de colas, indicación de participantes fuera del dibujo y estadísticas de ocupación. El diagnóstico separa ciclos de espera, prioridades indeterminadas, entradas sin verde y liberaciones programadas. El formato temporal v14 conserva la capacidad y permite reconstruir las estadísticas; los archivos anteriores mantienen su modelo. Véanse [modelo, límites y ejemplos](docs/temporal-v0.8.17.md).

## Versión 0.8.16

Integración de ocupación inicial, cambios de carril, fases semafóricas y retenciones de salida. Los nuevos cruces con ocupación inicial reservan la trayectoria pendiente en vez de bloquear también el tramo recorrido antes de t = 0. El formato temporal v13 distingue esta corrección de los archivos v12 de cruce, que conservan sus tiempos de reproducción hasta reiniciar el escenario. Se puede recuperar en estático un despeje o estrechamiento inicial compatible, manteniendo el borrador temporal. Véanse [modelo y pruebas](docs/temporal-v0.8.16.md), [cruce combinado](content/examples/temporal-integrated-cross.json) y [glorieta con salida retenida](content/examples/temporal-integrated-round.json).

## Versión 0.8.15

Posición inicial dentro de un cruce, en un sector del itinerario de una glorieta o dentro de un estrechamiento. En encuentros opuestos de prioridad determinable se simulan el retroceso, la espera, el despeje y la reanudación; si la prioridad es indeterminada, ambos permanecen detenidos. El formato temporal v12 conserva las posiciones iniciales y reconstruye el estado. Véanse [modelo y límites](docs/temporal-v0.8.15.md) y los ejemplos [cruce](content/examples/temporal-initial-cross.json), [glorieta](content/examples/temporal-initial-round.json) y [retroceso](content/examples/temporal-reverse.json).

## Versión 0.8.14

Modo opcional de reservas por sectores en glorietas de dos carriles: los vehículos autorizan el siguiente tramo cuando su trayectoria está libre, esperan dentro del anillo si no pueden cambiar de carril y registran los cambios interior/exterior. Se conserva el modelo de recorrido completo para escenarios anteriores. Requiere aceleración y frenado; el formato temporal v11 guarda el modo y reconstruye las reservas. Véanse [modelo y límites](docs/temporal-v0.8.14.md) y [ejemplo](content/examples/temporal-round-sector.json).

## Versión 0.8.13

Cambios de carril solicitados en la aproximación a cruces de dos carriles: búsqueda de hueco detrás de la cola de destino, reserva de los dos carriles durante dos segundos y continuación por el carril de destino con su propia regulación. Requiere el modelo progresivo. El formato temporal v10 guarda la solicitud `changeTo`; los escenarios anteriores conservan su semántica. Véanse [modelo y límites](docs/temporal-v0.8.13.md) y [ejemplo](content/examples/temporal-kinematics-lane-change.json).

## Versión 0.8.12

El editor integra la simulación temporal en la propia página: vistas Estático y Temporal, catálogo común de ejemplos y acciones comunes de archivo. El borrador temporal y el instante simulado se conservan al cambiar de vista. La vía y las señales se editan con los controles existentes; se aplican los cambios compatibles sin perder llegadas ni fases. Los escenarios no representables no se sustituyen por otros. Véase [editor integrado](docs/interface-v0.8.12.md).

## Versión 0.8.11 (histórica)

Segunda revisión de interfaz: opciones contextuales por apartado, señales por acceso o carril, conservación de trayectorias compatibles en cambios de geometría, filtro independiente de número de participantes y enunciados clásicos sin pistas directas. Selección reversible y presentación común de participantes. Motores y JSON sin cambios; integración temporal pendiente. Véase [revisión de interfaz](docs/interface-v0.8.11.md).

## Versión 0.8.10 (histórica)

Reorganización de los cuatro modos y de la simulación temporal. Barra de navegación y respuestas compactas; casos clásicos agrupados y buscables; selector único de escenarios del editor; ejemplos temporales agrupados; desafío sin solución anticipada, con progreso y revisión final; estadísticas locales por modo, tema y caso. Se conservan los motores, los 59 casos de cada catálogo y los formatos JSON. La edición detallada por carril sigue siendo una vista del mismo borrador. El diálogo temporal permanece independiente. Véase [revisión de interfaz](docs/interface-v0.8.10.md).

## Versión 0.8.9 (histórica)

Programa semafórico cíclico configurable para cruces: hasta ocho fases, selección individual de carriles de un mismo eje, verde y despeje por fase. Se mantiene el rojo hasta que finalicen todas las maniobras activas y transcurra el despeje configurado. Compatible con cinemática y retenciones; JSON temporal v9. El número de versión de los HTML se obtiene de `package.json` durante la compilación. Véanse [programa semafórico](docs/temporal-v0.8.9.md) y [ejemplo](content/examples/temporal-custom.json).

## Versión 0.8.8 (histórica)

Ocupación opcional de salidas en cruces y glorietas: retenciones programadas, reserva de un hueco abstracto por salida y permanencia tras terminar la maniobra. Un vehículo puede tener luz verde y aun así esperar por falta de espacio. Se conservan las prioridades y el comportamiento sin la opción activada. Formato temporal v8, compatible con los anteriores. Véase [modelo de retenciones](docs/temporal-v0.8.8.md) y [ejemplo](content/examples/temporal-downstream.json).

## Versión 0.8.7 (histórica)

Modo temporal opcional de aceleración y frenado: perfiles triangulares o trapezoidales de velocidad, aproximación por etapas a la cabecera de la cola, velocidad actual de cada participante y reserva durante toda la maniobra. Los participantes se detienen en el punto de espera y al final del recorrido visible; no hay seguimiento continuo de tráfico real ni frenadas de emergencia. Las magnitudes son unidades del dibujo. El modo constante y los JSON v1–v6 conservan su comportamiento. El formato v7 añade `kinematics`. Véase [modelo cinemático](docs/temporal-v0.8.7.md) y [ejemplo de 16 participantes](content/examples/temporal-kinematics-16.json).

## Versión 0.8.6 (histórica)

La simulación temporal admite coches, motocicletas, camiones y ambulancias ordinarias en cruces y glorietas; bicicletas, peatones en paso señalizado, ciclistas en paso ciclista, tranvías y ambulancias urgentes en cruces compatibles; y coches, motocicletas y camiones en tramos especiales. Los pasos transversales tienen colas independientes. Se mantiene la resolución de prioridades del modelo estático, sin introducir excepciones de emergencia ni fases peatonales. El formato temporal v6 añade `kind`; los formatos v1–v5 se conservan. Véase [participantes temporales](docs/temporal-v0.8.6.md) y [ejemplo de 16 participantes](content/examples/temporal-users-16.json).

## Versión 0.8.5 (histórica)

Un único editor visible: los JSON estáticos antiguos y los enlaces `#cruce=` compatibles se convierten directamente al modelo de red. Las plantillas se conservan como infraestructura de compatibilidad; la interfaz antigua ya no se ofrece.

Simulación temporal de obras (incluido paso alterno), estrechamientos en pendiente, incorporaciones, cambios de carril y pasos a nivel, con apertura de barrera programable. Se conservan las prioridades del modelo estático, con colas por trayectoria y reservas conservadoras. Nuevo formato temporal v5; formatos v1–v4 compatibles. Véase [tramos especiales](docs/temporal-v0.8.5.md).

## Versión 0.8.4 (histórica)

En las glorietas de dos carriles se puede elegir un recorrido por el interior cuando comprende al menos tres sectores. Se entra por el exterior, se cambia al interior y se vuelve al exterior antes de abandonar la glorieta. La reserva anticipada de trayectorias se mantiene; no se simula la búsqueda dinámica de huecos dentro del anillo. Nuevo ejemplo de dos carriles y formato JSON temporal v4; los formatos v1–v3 se mantienen. Véase [recorridos interiores y cambios de carril](docs/temporal-v0.8.4.md).

## Versión 0.8.3 (histórica)

Simulación de glorietas de tres a seis accesos, con recorridos completos por el carril exterior (también en las de dos carriles). Cada llegada indica la salida deseada. Se reservan los recorridos pendientes y se liberan los tramos ya recorridos. El importador reconoce ejercicios estáticos y simulaciones temporales desde ambos selectores. El formato temporal v3 añade la salida; los formatos v1 y v2 se conservan. Véase [modelo temporal de glorietas](docs/temporal-v0.8.3.md).

## Versión 0.8.2 (histórica)

La simulación temporal admite cruces rectos de tres o cuatro accesos, con uno o dos carriles por sentido y anchuras distintas por acceso. Las colas se mantienen por carril; cada llegada tiene un acceso, un carril y una maniobra permitida. Las fases independientes recorren solo los accesos existentes. Se ofrece un ejemplo asimétrico; el formato JSON v2 conserva la geometría y los carriles, y los archivos v1 siguen siendo compatibles. Véase [modelo temporal y pruebas](docs/temporal-v0.8.2.md).

## Versión 0.8.1 (histórica)

La simulación temporal permite guardar y recuperar el experimento en JSON, consultar motivos y tiempos de espera y utilizar cuatro fases semafóricas independientes. Los movimientos independientes pueden continuar aunque otros queden sin prioridad determinada. Se detectan las esperas persistentes sin asignar una prioridad arbitraria. Véase [modelo temporal actualizado](docs/temporal-v0.8.1.md).

## Versión 0.8.0 (histórica)

Primera simulación temporal experimental, en el menú de acciones del editor. Véase [modelo temporal](docs/temporal-v0.8.0.md).

## Versión 0.7.17 (histórica)

El motor de resolución histórico deja de formar parte de la aplicación publicada. Los modos Clásico, Aleatorio, Desafío y el editor de plantillas proyectan sus escenarios al modelo de carriles y llaman al mismo `solveExercise` que el editor normal. El filtrado de ejercicios aleatorios y las transiciones usan también ese motor, sin comparar respuestas antiguas durante el juego. La compilación incluye únicamente los módulos alcanzables desde `browser.ts` y falla si encuentra los módulos exclusivos del motor histórico.

Se conservan los formatos de plantillas, sus controles, la navegación, las estadísticas y el dibujo de v0.7.16. El código histórico de resolución permanece en el repositorio como referencia de pruebas. Los borradores antiguos no representables no se califican; la importación de tales archivos muestra un error sin sustituir el borrador. En aquella versión todavía no existía el motor temporal. Véase [arquitectura y verificación](docs/verification-v0.7.17.md).

## Versión 0.7.16

Los cruces compatibles de todos los modos utilizan el mismo dibujo del editor, incluidas las flechas de carril y las trayectorias. La proyección gráfica se realiza independientemente de la comparación de soluciones; los borradores antiguos no representables conservan su dibujo de compatibilidad. Se preservan las nueve referencias gráficas de glorietas y tramos especiales. Véase [verificación de v0.7.16](docs/verification-v0.7.16.md).

## Versión 0.7.15

Corrección localizada en los cruces: las puntas de las flechas se dibujan independientemente de los trazos, que terminan antes del vértice. Las barreras emplean franjas geométricamente contenidas, sin referencias de recorte SVG. Se conservan las trayectorias completas de animación y los dibujos de glorietas y tramos especiales. Se amplían las pruebas visuales a 17 escenas, con comprobación geométrica de las flechas y barreras. Véase [verificación de v0.7.15](docs/verification-v0.7.15.md).

## Versión 0.7.14 (histórico)

Se recupera el dibujo de las barreras y las marcas de dirección de los cruces de v0.7.12. En obras de tramos especiales, las vallas se colocan transversalmente en los bordes de la zona estrecha; sus franjas son polígonos contenidos en el rectángulo blanco. Se restauran las flechas blancas de circulación de los tramos especiales, en los extremos libres de los carriles. Las puntas de las trayectorias de glorietas y tramos especiales se dibujan explícitamente con el cuerpo recortado antes del vértice, sin modificar la trayectoria completa de animación ni la resolución. Se añaden 11 comparaciones rasterizadas de escenas de referencia al conjunto de pruebas de navegador. Véase [verificación de v0.7.14](docs/verification-v0.7.14.md).

## Versión 0.7.13 (histórico)

Vallas de obras con un único componente SVG de 26 × 10 unidades y franjas recortadas. Los tramos de obras muestran cuatro vallas en los bordes de la zona estrecha. Las flechas de carril tienen longitud uniforme; las trayectorias circulares se suavizan y continúan por el carril de destino. Las puntas de los recorridos con destino común se separan longitudinalmente y se alternan los trazos de colores en los segmentos compartidos. Las animaciones mantienen el recorrido completo.

Los ejercicios clásicos de glorietas y tramos especiales que se convierten sin pérdida de decisiones utilizan el mismo dibujo de red, conservando la selección y animación clásicas. No se animan los encuentros que necesitan marcha atrás. Se conservan el motor de prioridad y los formatos JSON. Véase [verificación de v0.7.13](docs/verification-v0.7.13.md).

## Versión 0.7.12 (histórico)

El editor normal muestra el dibujo y un único apartado contextual (Vía, Señales, Participantes o Entorno). Se puede seleccionar un carril de entrada, su señal o un participante directamente en el dibujo; se conservan los selectores y el acceso por teclado. «Probar situación» separa la resolución de la creación. Las operaciones de importación, exportación, aleatorización y compatibilidad están en el menú de acciones del escenario. Las opciones avanzadas siguen siendo del mismo borrador.

En los tramos especiales, Vía muestra el tipo de tramo (estrechamiento, obras, incorporación, paso a nivel, cambio de carril o estrechamiento en pendiente), sus situaciones disponibles y la orientación. Se ocultan los accesos y el número de carriles, así como los apartados que no ofrecen controles para esa geometría. Las 16 condiciones existentes mantienen sus identificadores y formato JSON.

Las señales de red se alinean con los ejes de entrada; cuando hay semáforo y señal se separan longitudinalmente. El editor normal ya no pide la duración nominal del verde: las fases avanzan manualmente y los segundos de los JSON anteriores se conservan por compatibilidad. La cuenta atrás orientativa de las plantillas antiguas no modifica las prioridades.

«Mostrar respuesta» completa la selección con uno de los órdenes válidos, deja sin seleccionar los participantes detenidos y marca la falta de orden completo cuando corresponde. No suma aciertos ni intentos a las estadísticas; en Desafío permite continuar sin conceder un acierto. Se mantiene la explicación y la animación cuando el modelo la admite.

No se han modificado los algoritmos de prioridad ni retirado el motor antiguo. Véase [verificación de v0.7.12](docs/verification-v0.7.12.md).

## Versión 0.7.11 (histórico)

El editor normal distingue geometría, señalización, participantes, estado de la vía y visualización. «Mostrar opciones avanzadas» amplía los controles sin crear otro borrador. En cruces multicarril, la vista sencilla muestra los valores comunes por acceso o «Distintos por carril»; seleccionar expresamente una señal o luz en esa vista la aplica a todos los carriles de entrada del acceso. Las opciones específicas por carril se conservan al ocultarlas y se resumen las opciones avanzadas activas. La geometría oblicua, los recorridos circulares multisector, las fases y la ocupación inicial, las superficies sin pavimentar, los cierres por carril y el grafo técnico están en la vista avanzada.

Casillas de tamaño fijo y selectores sin estiramiento vertical; franjas diagonales de barreras de obras recortadas mediante clipPath SVG, tanto en tramos como en cierres de carril. Se mantienen los logotipos y las glorietas de v0.7.10. No hay cambios en las reglas de prioridad.

Se mantiene el motor anterior: el generador histórico, las transiciones, el dibujo y editor de compatibilidad y las comparaciones de conversión siguen dependiendo de él. Retirarlo de producción requiere migrar esas dependencias y verificar el comportamiento de los modos de juego. Véase [auditoría de retirada](docs/legacy-retirement.md) y [verificación de v0.7.11](docs/verification-v0.7.11.md).

## Versión 0.7.10 (histórico)

Identidad visual: logotipo SVG con fondo verde lima, flecha y tres marcas por brazo horizontal; favicon independiente de colores invertidos, sin marcas laterales. El icono de instalación mantiene el logotipo principal. La edición autónoma incluye el favicon y la web lo precarga mediante el service worker.

Glorietas de tres a seis accesos en la red: una calzada de dos sentidos por acceso, carriles paralelos contiguos y bordes de unión redondeados. Las trayectorias de entrada y salida se han ajustado a sus carriles. Las glorietas de plantillas anteriores comparten el mismo dibujo de carretera, con sus dimensiones y trayectorias históricas. Se mantienen uno o dos carriles circulares y un carril por sentido en cada acceso; no se admiten accesos multicarril. Se añade un recorrido acotado por varios sectores en el carril exterior y la geometría oblicua histórica (cizallamiento de 0,30, no ángulos arbitrarios).

El editor normal trabaja sobre un único borrador de red: el interruptor de opciones avanzadas muestra controles adicionales sin cambiar la situación. Desde 0.8.5 los JSON antiguos compatibles se convierten automáticamente al editor de red; los archivos no representables no sustituyen el borrador. Ya no hay un acceso al editor de plantillas.

Se convierten los 59 casos clásicos y los 1.359 escenarios de la auditoría histórica, incluidos los 45 pendientes. La resolución durante el juego todavía compara ambas decisiones y conserva la alternativa original si la conversión no es admisible. No se ha eliminado el motor original ni se ha probado equivalencia universal. No hay simulación temporal continua ni rutas circulares arbitrarias. Véase [verificación de v0.7.10](docs/verification-v0.7.10.md).

## Versión 0.7.9 (histórico)

El editor avanzado admite dos estados sucesivos: fases verde/rojo alternas y un vehículo que ya ha iniciado legalmente el cruce antes de que llegue otro. El avance es manual, tras una respuesta válida y la confirmación de despeje. La duración es nominal, sin cálculo de intervalos de seguridad. Las secuencias se limitan a cruces de cuatro accesos y un carril, sin otras restricciones, con turismos o motocicletas. El caso de ocupación inicial se limita a dos trayectorias rectas perpendiculares sin señales. Cambiar la geometría, los participantes o las señales restablece el modo estático; los escenarios anteriores se conservan.

La conversión admite ahora también cruces de dos carriles, carriles exclusivos de giro y maniobras locales de entrada y cambio de carril en glorietas. En los modos de juego se utiliza el resultado de red solo cuando coincide con las decisiones originales; se conservan el dibujo, las transiciones y la alternativa original. No se ha eliminado la doble resolución ni los dos borradores del editor. De los 1.359 escenarios de referencia se convierten 1.314 (56 de los 59 clásicos); quedan 38 cruces oblicuos y 7 glorietas de recorrido multisector. La auditoría individual está en [migration-pending-v0.7.9.json](docs/migration-pending-v0.7.9.json). Véase [verificación](docs/verification-v0.7.9.md).

## Versión 0.7.8 (histórico)

Cuarta etapa de la unificación: los tramos especiales admiten pasos a nivel (abiertos, cerrados, barrera en movimiento y salida ocupada en cualquiera de los sentidos) y cambios locales al carril izquierdo o derecho. Los cruces avanzados admiten salidas ocupadas y semáforo rojo con flecha verde complementaria a la derecha. Hay diez ejemplos nuevos (57 de red), un generador independiente y controles de edición, dibujos y exportación JSON para las nuevas condiciones.

La flecha complementaria se evalúa únicamente en cruces ordinarios con turismos, camiones, motocicletas o ambulancias ordinarias. Ante un conflicto, se contempla la incorporación al mismo carril de otro movimiento autorizado por verde; otras combinaciones se declaran no evaluables. La salida ocupada presupone que entrar obstruiría la circulación transversal. El paso a nivel abierto presupone ausencia de tren próximo y de otras señales de detención. Los cambios de carril presuponen marca discontinua y un encuentro local con un vehículo que ocupa el carril de destino. No se simulan huecos, velocidades, distancias, trenes ni fases temporales reales.

Se conservan los dos motores, los 59 casos originales y los formatos JSON anteriores. Quedan pendientes la migración de fases, llegadas, geometrías y combinaciones restantes, además de la sustitución definitiva del motor original. Véase [verificación de v0.7.8](docs/verification-v0.7.8.md).

## Versión 0.7.7 (histórico)

Tercera etapa de la unificación: se añade la geometría «Estrechamiento o incorporación» a las opciones avanzadas del editor. La red contiene dos trayectorias dirigidas que comparten un tramo estrecho o una salida en una incorporación; se configuran el supuesto normativo, la orientación y los tipos de vehículos. Diez ejercicios nuevos (47 de red en total) y generador aleatorio reproducible. Se pueden copiar desde el editor básico las siete variantes antiguas de estrechamientos e incorporaciones en sus cuatro orientaciones si sus soluciones coinciden. Se mantiene la importación de los formatos anteriores.

Se representan encuentros locales de hasta dos turismos, camiones o motocicletas. No se simulan velocidades, distancias reales, huecos de incorporación, colas ni marchas atrás. En el supuesto de duda sobre la entrada al estrechamiento y obligación de retroceder se aplica el orden por tipo; cuando faltan datos adicionales (por ejemplo, dos vehículos del mismo tipo), no se atribuye una prioridad. No se anima ese encuentro porque falta modelar la marcha atrás. Las obras se limitan a la regulación explícita por sentido. La gran pendiente se presupone del 8 % sin apartadero previo accesible. Las restantes señales y combinaciones con otros participantes permanecen fuera de este modelo. Los ejercicios clásicos originales conservan el motor anterior. Véase [verificación de v0.7.7](docs/verification-v0.7.7.md).

## Versión 0.7.6 (histórico)

Segunda etapa de la unificación: órdenes estáticas de agentes en cruces ortogonales, amarillo intermitente, superficie sin pavimentar por acceso y cierre físico de carriles por obras. Ocho ejemplos nuevos (37 de red en total) y generador aleatorio independiente. La barrera física impide el paso aunque el semáforo esté verde; no se presupone que una orden de agente retire la barrera. Los agentes también pueden ordenar detenerse a los vehículos prioritarios. El amarillo intermitente no elimina las obligaciones de STOP. Las configuraciones con información insuficiente se rechazan o declaran no evaluables. Se mantienen los dos formatos JSON, con campos opcionales compatibles con los archivos anteriores.

El traslado de estrechamientos con circulación alterna, personal de obras, incorporaciones, flechas semafóricas complementarias y pasos a nivel al modelo generalizado queda pendiente. Esas situaciones siguen disponibles en el editor básico. No se modifican las reglas ni la geometría del motor original. Véase [verificación de v0.7.6](docs/verification-v0.7.6.md) y [limitaciones](docs/limitations.md).

## Versión 0.7.5 (histórico)

Primera etapa de la unificación del motor. El editor avanzado incorpora un selector de tipo de participante para coches, motocicletas, camiones, bicicletas, ambulancias ordinarias y urgentes, tranvías, grupos de ciclistas y usuarios de pasos transversales. Hay once nuevos ejemplos (29 en total) y un generador independiente de cruces mixtos. El campo opcional `kind` conserva la compatibilidad con los JSON anteriores; si falta, el participante es un coche. Los pasos transversales tienen conexiones propias `crossing-N`, asociadas a un acceso, y marcas cuando corresponde. La representación de los grupos de ciclistas presupone que el primer integrante ya ha entrado legalmente en el cruce.

La integración no equivale todavía a un motor único. Los pasos transversales, tranvías, grupos y ambulancias urgentes se limitan a cruces ortogonales; los tranvías solo siguen de frente en un cruce de un carril por sentido. No se resuelven pasos transversales con semáforos, servicios urgentes ante señales propias, ni grupos con señalización activa o vertical. Un conflicto con información insuficiente se declara no evaluable. Las glorietas avanzadas admiten coches, motos, camiones, ambulancias ordinarias y bicicletas; se mantienen límites conservadores para giros con bicicletas. No se simulan las dimensiones ni la ocupación real de vehículos largos. Los motores anteriores y las opciones básicas siguen disponibles. La copia del escenario básico conserva el tipo y solo se admite si coinciden las soluciones y las restricciones de ambos motores.

Véanse `docs/verification-v0.7.5.md` y `docs/limitations.md`. Se mantienen la comprobación estricta de tipos, el aviso educativo, Ubuntu 24.04 y la prueba PWA en GitHub Actions. La comprobación HTTP en el entorno local no pudo comenzar debido a `ERR_BLOCKED_BY_ADMINISTRATOR`.

## Versión 0.7.4 (histórico)

El menú principal tiene una sola entrada **Editor**. Por defecto muestra la configuración básica, con las situaciones predefinidas, participantes vulnerables, agentes y casos especiales. La casilla **Configuración avanzada de carriles** permite definir cada acceso, carril y movimiento. Los dos borradores se conservan en memoria por separado durante la sesión. Al abrir por primera vez las opciones avanzadas se copia el cruce básico si es un cruce ordinario de un carril por sentido, solo con coches, sin características especiales y con resultados equivalentes en los dos motores. Si no se puede copiar, se abre un ejemplo sin cambiar el borrador básico. La copia posterior es explícita y pide confirmación; no elimina el original. La importación JSON es común y abre automáticamente la configuración adecuada para cada uno de los dos formatos existentes. La configuración avanzada permite cruces ortogonales de tres o cuatro accesos con uno o dos carriles por sentido, configurables independientemente por acceso, y glorietas convencionales de uno o dos carriles circulares con tres a seis accesos equidistantes de un carril. Se pueden elegir las señales, semáforos y movimientos admitidos por cada carril del cruce, hasta seis coches y sus movimientos locales. El grafo se muestra opcionalmente sobre la calzada. Los 18 ejercicios de red se seleccionan desde el propio editor; incluye generación aleatoria reproducible desde el motor, importación y exportación JSON. Cambiar la geometría reinicia los participantes y controles. Los JSON de v0.7.0 siguen siendo válidos; el campo opcional `lanesByArm` contiene los recuentos en el orden de `arms`.

Las flechas de los vehículos tienen contorno claro y punta de tamaño fijo. Los giros de varios carriles enlazan tangencialmente con las vías de entrada y salida; se corrigen las curvas derechas del modelo de redes y las curvas del dibujo y animación de la plantilla de giro. Las reglas de precedencia no cambian.

Los coches pueden seleccionarse directamente sobre el dibujo o con los botones, también mediante teclado. Tras validar una respuesta completa, **Animar respuesta** reproduce los movimientos locales en el orden elegido; el coche desaparece al concluir su maniobra. No es una simulación dinámica de ocupación ni calcula tiempos o distancias de seguridad.

Se conservan los 59 ejercicios clásicos, las 22 categorías de generación aleatoria, los escenarios compartidos anteriores y las estadísticas de los modos originales (`cruces-v1`). Las redes nuevas no se incluyen en las estadísticas de esos modos. Se mantienen los dibujos de coches, peatones y agentes. Las bicicletas tienen ruedas estrechas y pedales; las motocicletas tienen neumáticos anchos, depósito, retrovisores y casco integral. Las ambulancias tienen carrocería blanca, bandas amarillas, símbolo sanitario y luces azules representadas como activas solo en los casos urgentes. Las letras quedan fuera de las figuras.

La resolución de redes usa distancias entre segmentos, conexión compartida y las reglas de preferencia del cruce ordinario (arts. 56–58 y 74 del RGC). Las glorietas se limitan a entrada por el exterior, continuación por el carril correspondiente, salida desde el exterior y cambio local desde el interior al exterior; en este último se respeta la prioridad del vehículo que ocupa el carril. No se permite salir directamente desde el interior ni se simulan glorietas turbo, señalización especial, recorridos completos, colas o fases dinámicas. Si dos carriles convergen en uno y el modelo no puede determinar precedencia, lo indica expresamente. Se conserva el aviso educativo y la revisión profesional pendiente.

No se añaden dependencias de ejecución; TypeScript estricto y CI en Ubuntu 24.04 se mantienen. React, Vite, Vitest y Ajv siguen pendientes.

## Desarrollo

Requiere Node.js 22 o superior. Desde la raíz:

```powershell
npm install
npm run typecheck
npm test
npm run test:coverage
```

La compilación produce `dist/` (sitio estático) y `.build/standalone.html` (versión autónoma). Los archivos generados no se incluyen en Git. Para probar el sitio, puede ejecutarse `python -m http.server 8000 --directory dist` y abrir `http://localhost:8000`. También puede abrirse el HTML autónomo directamente.

Pruebas de navegador (requieren Python y Chromium):

```powershell
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
npm run test:e2e
```

La prueba de navegador usa Chromium de Playwright o un Chromium del sistema; puede indicarse `CHROMIUM_PATH`. Se comprueba tanto la versión autónoma como la web compilada servida en una subruta, las estadísticas anteriores y la recarga sin conexión con el service worker. En GitHub Actions se instalan las dependencias del navegador. La prueba HTTP espera la activación del service worker antes de la primera recarga, comprueba el controlador de la subruta y conserva la prueba real sin red. Si falla, imprime estados de registro, cachés y mensajes del navegador. La causa exacta del timeout de v0.7.2 no se ha podido reproducir localmente.

## Migración y GitHub Pages

En `Settings → Pages → Build and deployment → Source`, elegir **GitHub Actions** en lugar de la publicación directa desde la rama. El flujo `.github/workflows/pages.yml` ejecuta la comprobación de tipos, la compilación, las pruebas del motor y del navegador antes de publicar `dist/` desde `main`. No publica pull requests. Si alguna prueba falla, no se ejecuta el despliegue. La corrección a Ubuntu 24.04 se conserva en ambos trabajos del flujo: Playwright 1.57.0 no pudo instalar Chromium con Ubuntu 26.04. El usuario confirmó la ejecución remota correcta tras esa corrección en v0.5.0. El usuario confirmó la ejecución remota correcta de v0.6.0; el despliegue remoto de esta versión queda por verificar.

Si ya se migró a v0.5.0 o v0.5.1, basta con extraer esta distribución en la raíz y conservar `.git`; no se retira ningún archivo. No hace falta modificar Settings → Pages nuevamente. En instalaciones anteriores a v0.5.0, seguir primero las instrucciones de migración de esa versión. La URL pública no cambia.

## Documentación

- [Arquitectura](docs/architecture.md)
- [Referencias normativas](docs/regulations.md) y [limitaciones del modelo](docs/limitations.md)
- [Plan de desarrollo](docs/roadmap.md)
- [Historial](CHANGELOG.md) y [documentación histórica de v0.4](docs/history-v0.4.md)
- [Modelo de redes](docs/network-model.md)
- [Resultados de verificación](docs/verification-v0.7.15.md)

### Simulación temporal experimental (0.8.16)

En Editor, selecciona Temporal para simular una situación compatible o elige uno de los ejemplos temporales del catálogo común. La simulación se muestra dentro del editor y conserva su configuración y reloj al volver a la vista estática. Configura los tipos de participantes, instantes de llegada, accesos, carriles y maniobras; puedes avanzar un segundo o reproducir los estados. Las fases alternas y personalizadas utilizan segundos simulados, no tiempos de seguridad reales. En el modo personalizado se pueden configurar hasta ocho fases, cada una con su selección de carriles, verde y despeje. El reloj comienza en 0 al avanzar por primera vez. Las colas se mantienen en orden de llegada (en empates del mismo carril, orden de la tabla), salvo las incorporaciones por cambio de carril, que conservan la posición longitudinal relativa y se insertan detrás de los vehículos ya presentes en el carril de destino. En el modelo de recorrido completo se reserva el movimiento hasta terminar el recorrido de salida. En el modelo opcional por sectores se reserva solo el tramo en curso y se comprueba la disponibilidad del siguiente; no se autoriza otro movimiento incompatible.

Límites: cruces rectos de tres o cuatro accesos, uno o dos carriles por sentido, y glorietas de tres a seis accesos (circulación exterior e interior, con opción de reservas por sectores en dos carriles, sin semáforos, con ocupación inicial opcional), tramos especiales compatibles y tipos de participantes según la geometría, 1–16 llegadas entre 0 y 120 s; hasta 300 s de simulación. El modo progresivo simula aproximación por etapas y frenado planificado. Se admiten cambios solicitados de carril antes de cruces compatibles, desde una posición detenida, detrás de la cola de destino. En la opción por sectores los cambios de carril esperan un hueco dentro de la glorieta; el itinerario y los sectores de cambio siguen definidos de antemano. La posición inicial de un vehículo se configura en un apartado contextual, con aceleración y frenado. La marcha atrás se limita al encuentro de dos vehículos opuestos dentro de un estrechamiento. No se simulan frenado reactivo, inserción entre vehículos, una vuelta adicional automática ni colas físicas de salida. Se admite un hueco abstracto por salida y retenciones programadas en cruces y glorietas. El experimento se puede importar y exportar en JSON, con reconstrucción del reloj. Los archivos JSON estáticos no cambian. Las prioridades indeterminadas no se resuelven arbitrariamente. Véanse `docs/temporal-v0.8.16.md`, `docs/temporal-v0.8.15.md`, `docs/temporal-v0.8.9.md`, `docs/temporal-v0.8.8.md`, `docs/temporal-v0.8.7.md` y la documentación histórica de participantes.

El versionado seguirá con 0.10.0, 0.11.0 y las versiones necesarias tras 0.9.0. La versión 1.0.0 se reserva para la entrega definitiva tras revisión técnica, visual, de accesibilidad y normativa.
