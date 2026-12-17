# Participantes especiales y fases transversales (v0.8.20)

## Programa semafórico

Una fase personalizada puede autorizar carriles de un mismo eje o pasos transversales. En el segundo caso, todos los carriles de vehículos están en rojo. Cada paso seleccionado admite su cola de peatones o ciclistas en paso señalizado; no se mezclan ambos tipos en un mismo acceso. Es posible configurar pasos aunque todavía no se hayan añadido llegadas para ellos. Los indicadores del dibujo y el texto de la fase muestran la autorización de cada paso del escenario.

Una fase transversal guarda `green: []` y `walk: [dir, ...]`, con accesos existentes distintos. Las fases de vehículos mantienen el campo `green` anterior y no tienen `walk`. Se conservan entre una y ocho fases, la duración de verde de 3 a 60 segundos y la de despeje de 1 a 30 segundos. No se admite una fase vacía ni un verde simultáneo transversal y de vehículos. Durante el despeje no se autoriza ninguna nueva maniobra. Quienes ya han comenzado pueden terminar su recorrido; el despeje programado se cuenta desde la liberación de todas las reservas. Si hay ocupación inicial de vehículos, ningún paso transversal se admite mientras permanezcan dentro. Entre pasos distintos se conservan las comprobaciones geométricas de conflicto existentes.

El diagnóstico distingue entre espera por rojo y ausencia de verde para un paso durante todo el programa. Las salidas retenidas afectan a las rutas de vehículos; los participantes de un paso transversal no ocupan huecos de salida. Se admiten el movimiento constante, progresivo y reactivo. El modelo no busca trayectorias laterales de peatones, no simula fases simultáneas con giros de vehículos y conserva la restricción anterior sobre cambios de carril con pasos transversales.

Ejemplo: [Pasos con semáforos propios](../content/examples/temporal-walk-phases.json). A despeja el cruce antes de que B o C puedan cruzar. B y E utilizan el mismo paso del norte; C utiliza el del este. Los recorridos transversales pueden prolongar el despeje.

## Grupo de ciclistas inicialmente dentro

El grupo representa una unidad abstracta que ya ha iniciado un recorrido recto. El instante inicial se fija en t = 0, con `kind: "group"` e `initial: 0` y un perfil de aceleración y frenado. El símbolo utiliza dos bicicletas para identificar el grupo, no para indicar su tamaño real. Se reserva conservadoramente todo el encuentro hasta que ha salido el conjunto; su trayectoria final se prolonga para representar el despeje de la parte posterior. El grupo no puede aparecer más tarde como una llegada normal.

Se admite un único grupo en un cruce de tres o cuatro accesos y un carril por sentido, sin señales ni retenciones, con coches y motocicletas como otros participantes. No se admiten otros ocupantes iniciales ni cambios de carril. El tipo estático equivalente puede convertirse al temporal conservando la ocupación inicial y recuperarse si toda la configuración es representable en el editor estático. La reserva temporal puede ser más conservadora que las precedencias de una situación estática, ya que el grupo ha de terminar entero.

Ejemplo: [Grupo de ciclistas inicialmente dentro](../content/examples/temporal-initial-group.json). A termina a los 9 s simulados y B y C pueden comenzar en ese instante. No se calcula la formación, disgregación o longitud real de un grupo.

## Formato y comprobaciones

El formato temporal v16 identifica los programas con fases transversales o grupos iniciales. Permite conservar el reloj y reconstruir las reservas determinísticamente. Las versiones 1–15 mantienen su semántica. Los cambios se limitan al motor temporal y su interfaz; no se modifica el solucionador estático ni sus esquemas.

Se conservan las restricciones del modelo de tranvías, servicios urgentes y peatones sin paso señalizado; estas situaciones no se amplían por analogía con las nuevas fases. No se representan velocidades, distancias, reacciones ni tiempos de seguridad reales.

La batería específica incluye 29 simulaciones y 2 270 transiciones: 28 finalizan y la restante se detiene intencionadamente porque el paso nunca obtiene verde. Las 116 huellas de estados de los 20 ejemplos temporales de v0.8.19 coinciden exactamente con las del motor anterior. Se han validado 89 instantáneas de v16 y los esquemas históricos. Pasan TypeScript, la compilación, 39 suites de motor y 27 baterías de navegador, incluidas las comprobaciones en escritorio, móvil y sin conexión. Tras ajustar los indicadores y el aviso general se repitieron la compilación y las pruebas específicas de participantes, estabilidad de la interfaz y funcionamiento sin conexión.
