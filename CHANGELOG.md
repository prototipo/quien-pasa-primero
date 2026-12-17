# Historial de cambios

## 0.8.22

- Modo temporal de colas en estrechamientos y pendientes: hasta dieciséis llegadas, protección de la zona de retroceso y paso individual después del encuentro inicial; ocupación inicial en pendientes.
- Liberación programada de una salida retenida en pasos a nivel, con diagnóstico de espera y conservación de la circulación en el sentido no retenido.
- Formato temporal v18, tres ejemplos, pruebas de reservas, continuidad, empates, recuperación e interfaz. Se preserva el modelo original de encuentros de dos vehículos.

## 0.8.21

- Circulación adaptativa en glorietas de dos carriles: los cambios de carril se reconsideran en cada sector, con posibilidad de continuar por el mismo carril o dar otra vuelta si la salida no está disponible.
- Historial de decisiones, dos ejemplos adicionales, diagnóstico de reservas alternativas y formato temporal v17; se preservan los modos de recorrido completo y por sectores predefinidos.

## 0.8.20

- Fases exclusivas para pasos señalizados de peatones y ciclistas en programas semafóricos personalizados, con indicadores de autorización por acceso, despeje completo y diagnóstico de ausencia de verde.
- Grupo de ciclistas inicialmente dentro de un cruce de un carril sin señales: se conserva la unidad hasta finalizar el recorrido; importación y proyección estática de configuraciones compatibles.
- Formato temporal v16, dos ejemplos adicionales y pruebas de reservas, fases, validación, recuperación, comparación histórica e interfaz. Se mantienen los límites de los demás participantes especiales.

## 0.8.19

- Información de configuraciones especiales, contexto de los escenarios y mensajes informativos al final del editor, antes del aviso general.
- Ayuda estática y temporal agrupada debajo del espacio de trabajo; errores de importación y aplicación conservados junto a la barra de acciones.
- Texto actualizado sobre migración de geometrías y seguimiento reactivo. Pruebas de estabilidad de la posición del dibujo y los controles en escritorio y móvil. Sin cambios en el motor ni en los formatos JSON.

## 0.8.18

- Seguimiento reactivo opcional durante la aproximación: actualización por segundo, velocidad continua y envolvente de frenado conservadora.
- Incorporación a huecos delante, detrás o entre vehículos con separación y margen de frenado; reserva lateral durante dos segundos y orden espacial al finalizar.
- Indicación de aceleración y frenado en el editor, dos nuevos ejemplos y formato temporal v15. Las maniobras autorizadas conservan el perfil previo.
- Definiciones de esquema reutilizadas entre versiones; reproducción de 95 estados históricos y nueva batería de pruebas cinemáticas, de integración y navegador.

## 0.8.17

- Capacidad de uno a cuatro huecos por salida, compartidos entre carriles; reservas y retenciones coherentes con la ocupación inicial.
- Diagnóstico de ciclos de espera por prioridad, cambios de carril y sectores, diferenciados de prioridades indeterminadas y esperas con liberación programada.
- Indicadores de ocupación, cola fuera del dibujo, máximos de cola y vehículo·segundos en cola.
- Formato temporal v14, compatible con la combinación de fases, cambios de carril, glorietas y ocupación inicial. Se conserva la reproducción de formatos anteriores.
- Dos nuevos ejemplos y pruebas de capacidad, diagnóstico, recuperación, importación y navegador.

## 0.8.16

- Reservas coherentes entre ocupación inicial y admisión de vehículos en cruces: se comprueba la trayectoria pendiente, sin bloquear un tramo anterior al inicio del reloj.
- Formato temporal v13 para cruces con ocupación inicial y regla de reserva actualizada; los archivos v12 mantienen la reproducción original hasta reiniciar.
- Dos ejemplos combinados: cruce con ocupación, cambio de carril, fases y retenciones; glorieta por sectores con ocupación y salida retenida.
- Proyección a estático de situaciones iniciales representables (despeje y estrechamiento), conservando el borrador temporal; rechazo explícito cuando no hay equivalencia. Aviso al alcanzar el horizonte de simulación.
- Auditoría combinada de 272 configuraciones válidas y 43 023 estados, siete configuraciones iniciales inválidas rechazadas en la batería de cruces y 25 instantes de la versión anterior reproducidos exactamente.

## 0.8.15

- Ocupación inicial configurable dentro de cruces y de sectores del recorrido en glorietas; prioridad del tráfico existente y validación de reservas iniciales.
- Encuentros en estrechamientos: vehículo que entró primero y retroceso de dos participantes opuestos cuando el modelo estático determina la prioridad. Si no puede determinarla, no se autoriza el movimiento.
- Posición previa al inicio visible, motivos de espera y registro de retroceso en el editor integrado. Conversión de situaciones estáticas compatibles sin perder la ocupación inicial.
- Formato temporal v12, tres ejemplos, pruebas de reproducción, geometrías, prioridad, esquemas y navegador; compatibilidad con los formatos anteriores.

## 0.8.14

- Modo temporal opcional de reservas parciales por sectores para glorietas de dos carriles.
- Espera dentro de la glorieta ante un sector o cambio de carril ocupado; paso de los vehículos en circulación antes de nuevas entradas; registro de cambios y motivos de espera.
- Reserva del hueco de salida al iniciar el tramo de salida, con retenciones programadas; reproducción determinista en formato temporal v11.
- Ejemplo integrado en el catálogo, controles contextuales y pruebas de conservación, conflictos, rutas, JSON y navegador. Compatibilidad con el recorrido completo y los formatos anteriores.

## 0.8.13

- Cambios solicitados entre carriles de un mismo acceso en cruces compatibles, con aproximación progresiva, espera por hueco y reserva lateral de dos segundos.
- Regulación y trayectoria final del carril de destino; registro de cambios y dibujo lateral por estados.
- Selector de carril existente ampliado, ejemplo en el catálogo común, formato temporal v10 y reconstrucción del estado sin guardar reservas derivadas.
- Nuevas pruebas de separación, llegadas durante el cambio, señales, retenciones, compatibilidad JSON y navegador.
- Sin cambios en los modelos estático, de glorietas y de tramos especiales; la búsqueda dinámica de huecos dentro de glorietas queda pendiente.

## 0.8.12

- Simulación temporal dentro del editor, sin diálogo modal; selector común de escenarios y acciones comunes de archivo.
- Conservación de borradores y estado simulado al cambiar de vista o modo; confirmación para sustituir un borrador temporal.
- Edición de infraestructura con los controles existentes, aplicación validada y cancelación sin cambios; proyección a estático explícita cuando es representable.
- Conversión sin ejemplos de sustitución ni participantes añadidos silenciosamente; avisos de incompatibilidad.
- Motores y formatos JSON sin modificaciones; nuevas pruebas de integración.

## 0.8.11

- Continuidad visual de las vías hasta el borde del panel, sin deformar vehículos ni modificar la geometría de simulación.

- Controles contextuales de geometría, entorno, movimientos y visualización; selección local de señales por acceso o carril.
- Migración conservadora de participantes y señales compatibles, con recuperación de la geometría anterior.
- Filtro aleatorio por número de participantes, revisión de títulos y enunciados clásicos sin modificar escenarios.
- Panel de selección del editor coherente con los modos de práctica; nuevas pruebas unitarias y de navegador.

## 0.8.10

- Cabecera compacta, navegación agrupada, búsqueda de casos, traslado de ejercicios al editor y selección reversible.
- Selector único para crear, generar y cargar escenarios; ejemplos temporales en un selector y controles de archivo agrupados.
- Desafío sin pistas ni revelación antes de responder, conservación al cambiar de modo y revisión de cinco preguntas.
- Estadísticas por modo, tema y caso, conservando el total histórico. Ajustes de presentación móvil y ayudas plegables.
- Motores y formatos JSON sin modificaciones; adaptación de pruebas de interfaz a los nuevos controles.

## 0.8.9

- Programa semafórico cíclico de 1–8 fases para cruces, selección por carril de un mismo eje, verde y despeje independientes y edición del orden.
- Rojo durante las maniobras pendientes y el intervalo de despeje posterior; sin cambios en los modos semafóricos anteriores. Compatibilidad con cinemática y retenciones.
- Formato temporal v9, ejemplo, pruebas de reproducción y validación de configuraciones; lectura de v1–v8.
- Versión de ambos HTML obtenida automáticamente de `package.json`, con comprobaciones de compilación.

## 0.8.8

- Retenciones temporales programadas y ocupación de un hueco abstracto por salida en cruces y glorietas, con permanencia configurable tras terminar la maniobra.
- Comprobación antes de la entrada, motivos de espera, indicadores de ocupación y liberación, y ejemplo con semáforo verde y salida retenida.
- JSON temporal v8, pruebas de reservas, liberación, reproducción, esquemas y navegador; compatibilidad con los formatos anteriores. Corrección del número de versión del pie de página.

## 0.8.7

- Modo temporal optativo con perfiles de aceleración, velocidad máxima y frenado, límites configurables y avance progresivo de las colas.
- Detención antes de la maniobra y al final del recorrido visible; separación conservadora entre los participantes de una misma cola y reserva hasta el final de la maniobra. Las glorietas liberan la parte recorrida según la distancia cinemática real del modelo.
- Velocidades actuales en la interfaz, nuevo ejemplo de 16 participantes, formato temporal v7 y recuperación determinista del reloj. Los formatos v1–v6 y el modo constante no cambian.
- Nuevas pruebas de perfiles, colas, reservas, JSON y navegador. No se introducen unidades físicas, frenadas de emergencia, seguimiento continuo o cambios dinámicos de carril.

## 0.8.6

- Tipos de participantes en las llegadas temporales, selector contextual, símbolos diferenciados y nuevo ejemplo mixto.
- Colas independientes para peatones y ciclistas en pasos señalizados. Hasta doce cabeceras temporales, sin ampliar el límite del editor estático. Prioridades del modelo existente.
- Reservas ampliadas para participantes grandes y velocidades nominales menores para peatones y bicicletas. Sin dimensiones físicas ni dinámica de frenado. Los pasos transversales, tranvías y servicios urgentes se limitan a cruces sin semáforos; tranvías y servicios urgentes también sin señales de prioridad.
- Formato temporal v6 con `kind`, lectura de v1–v5; los archivos sin tipos explícitos conservan su formato anterior. Ejemplos y pruebas de compatibilidad.

## 0.8.5

- Retirada del acceso al editor de plantillas antiguas. Conversión directa de JSON y enlaces antiguos compatibles al editor actual, sin sustituir el borrador cuando la conversión falla.
- Colas temporales por trayectoria en tramos especiales: obras, pendientes, incorporación, cambio de carril y paso a nivel. Obras alternas con despeje, apertura programada de barrera, formato temporal v5 y dos ejemplos de 16 vehículos.
- Se excluyen los encuentros que necesitan ocupación inicial dentro del estrechamiento o marcha atrás; se mantienen en el modo estático. Sin cambios en las reglas ni los dibujos estáticos.
- Pruebas de simulación, recuperación del reloj, compatibilidad de formatos y navegador.

## 0.8.4

- Recorridos interiores optativos en glorietas de dos carriles, de tres o más sectores, con entrada y salida por el exterior.
- Conexión interior temporal con interpolación radial suave, retorno por la conexión exterior del grafo y reserva conservadora de todo el recorrido pendiente.
- Selector contextual de recorrido por vehículo, ejemplo de dos carriles y JSON temporal v4; lectura de formatos anteriores.
- Pruebas geométricas, simulaciones mixtas, compatibilidad de estados históricos y navegador. Sin cambios en el modelo estático ni en sus gráficos.

## 0.8.3

- Glorietas temporales de tres a seis accesos, con uno o dos carriles circulares (uso exclusivo del exterior).
- Selección de la salida, incluidos recorridos multisector y vuelta completa; trayectorias construidas con conexiones del grafo común.
- Colas por acceso, espera STOP, reserva conservadora del recorrido pendiente y liberación de los tramos recorridos. Planificación de entradas por llegada, no una nueva norma de prioridad.
- Formato temporal JSON v3; importación automática de ejercicios y simulaciones desde los dos selectores, con lectura de v1/v2.
- Ejemplo de glorieta, pruebas de rutas, simulación y navegador. Sin cambios en los algoritmos estáticos ni en sus gráficos.

## 0.8.2

- Cruces temporales rectos de tres y cuatro accesos, uno o dos carriles por sentido, incluidos accesos de distinta anchura.
- Colas FIFO por carril, hasta ocho cabeceras evaluadas por el mismo solucionador de precedencias; el límite estático de seis participantes permanece.
- Selección contextual de carril y maniobras permitidas, posiciones gráficas derivadas de la red, ejemplo asimétrico y fases independientes de los accesos existentes.
- Formato temporal JSON v2 para geometrías y llegadas ampliadas, con lectura del formato v1 y repetición exacta de referencias reales de v0.8.1.
- Pruebas específicas de ocho cabeceras, cruces en T, convergencias sin prioridad determinada, escenarios aleatorios y navegador. Sin nuevos criterios normativos.

## 0.8.1

- Evaluación temporal de cabeceras independientes ante conflictos no resueltos; no se modifican las reglas estáticas.
- Detección de esperas persistentes, motivos por vehículo y tiempos de espera; un tick de despeje tras liberar la última reserva durante el rojo general.
- Cuatro fases semafóricas independientes como opción explícita, sin cambiar automáticamente la señalización ni atribuir prioridades arbitrarias.
- Exportación e importación de configuración e instante de simulación (JSON v1); reconstrucción por repetición determinista y rechazo de archivos inválidos sin sustituir el experimento.
- Conservación de la geometría y los límites de la primera implementación temporal.

## 0.8.0

- Primera simulación temporal experimental, separada del ejercicio estático y basada en el solucionador generalizado.
- Cruces rectos de cuatro accesos y un carril por sentido: hasta 16 llegadas de coches, colas FIFO, reservas de movimientos, avance por segundos simulados y fases alternas con despeje.
- La simulación se abre desde Acciones del escenario y no altera el borrador ni las estadísticas.
- Las situaciones sin prioridad determinada permanecen en espera; no se asigna una precedencia arbitraria.
- Pruebas de estados temporales y de interfaz en Chromium. La publicación 1.0.0 se reserva para la versión definitiva; se prevén 0.10.0, 0.11.0 y más versiones menores si son necesarias.

## 0.7.17

- Resolución, selección de ejercicios aleatorios y avance de fases mediante el motor de red en todos los modos; sin recurrir al solucionador histórico.
- Separación de proyección estructural y oráculo de regresión; el bundle del navegador excluye el solucionador histórico y sus adaptadores de pruebas.
- Se conservan las plantillas y su formato JSON; las combinaciones antiguas no representables se rechazan explícitamente, sin recurrir a un segundo motor.
- Sin cambios en los componentes gráficos, las reglas de prioridad ni las opciones del editor normal.
- Prueba de arquitectura y equivalencia con 59 clásicos, 11.000 ejercicios generados y sus transiciones.

## 0.7.16

- Unificación del renderizador de cruces en los modos clásico, aleatorio, desafío y editor de compatibilidad.
- Proyección gráfica independiente de la comparación de decisiones, sin modificar la resolución.
- Pruebas de igualdad de flechas y capturas entre modos; se conservan las referencias de glorietas y tramos especiales.

## 0.7.15

- Corrección de puntas y cuerpos de flechas de cruces clásicos y generalizados; se conserva el recorrido de animación.
- Barreras de cruces con franjas rellenas contenidas geométricamente, sin clipPath.
- 17 referencias visuales y comprobaciones explícitas de límites de trazos y barreras; nueve referencias de glorietas y tramos especiales conservadas sin cambios.
- Sin cambios en la resolución ni en el editor.

## 0.7.14

- Restauración de la representación de vallas y marcas de carril de cruces de v0.7.12; vallas transversales con franjas contenidas en tramos de obras.
- Restauración de flechas blancas en los tramos especiales; puntas explícitas y cuerpos recortados de flechas en glorietas y tramos especiales. No se modifica la trayectoria de animación ni la geometría de conflictos.
- Once comparaciones de capturas de referencia con el navegador de CI, incluidas dos escenas de cruces de v0.7.12. Sin cambios en el motor ni en el editor.

## 0.7.13

- Vallas de obras compartidas entre cierres de carril y tramos especiales, con franjas recortadas y posición adaptada a cada geometría.
- Trayectorias circulares con uniones tangentes, continuación en el carril de destino y marcas direccionales de longitud uniforme. Separación de puntas y alternancia de trazos para recorridos compartidos; las animaciones conservan la trayectoria completa.
- Dibujo común para los ejercicios clásicos de glorietas y tramos especiales convertibles, con los identificadores de interacción y reproducción clásicos. No se reproduce un encuentro que necesita marcha atrás.
- Sin cambios en los algoritmos de prioridad, geometría de conflictos ni esquema de escenarios. Pruebas geométricas y de navegador.

## 0.7.12

- Editor contextual con selección directa sobre el dibujo, cuatro apartados, menú de acciones y separación entre edición y resolución. Se conservan las opciones avanzadas y los escenarios antiguos.
- Tramos especiales: selector de seis familias y 16 situaciones en Vía, orientación y ocultación de controles incompatibles. Sin modificaciones del formato JSON ni del motor de prioridad.
- Señales centradas en el eje del carril de entrada; separación longitudinal de señal y semáforo. Se elimina el control de segundos nominales del editor normal, conservando el dato histórico por compatibilidad.
- Botón «Mostrar respuesta» en todos los modos, con selección de un orden válido o indicación de indeterminación, sin sumar aciertos ni intentos. Pruebas de navegador específicas y regresión de las anteriores.

## 0.7.11

- Editor organizado por elementos; opciones avanzadas transversales. Señales por acceso con valores mixtos explícitos y edición individual por carril en la vista avanzada. Resumen de opciones ocultas activas.
- Casillas y selectores de tamaño normal; recorte SVG de las franjas de las barreras de obras. Prueba específica de interfaz y de conservación del JSON en ambas vistas.
- Se mantiene la compatibilidad con el motor y las plantillas anteriores; auditoría de las dependencias necesarias para su retirada. Sin cambios en las reglas.

## 0.7.10

- Logotipo SVG de cruce y favicon independiente con colores invertidos; icono instalable, versión autónoma y precaché actualizados.
- Calzada bidireccional contigua y uniones redondeadas en todos los accesos de glorietas. Las trayectorias de red usan carriles paralelos. Geometría oblicua y recorrido circular acotado por varios sectores; validación y JSON ampliados.
- Vista sencilla y avanzada de un único borrador de red. Editor de plantillas antiguas separado para compatibilidad; transferencia explícita sin pérdida comprobada de decisiones.
- 1.359/1.359 escenarios históricos convertidos y 59/59 clásicos. Conservada la comparación con el motor original en los modos de juego. Pruebas independientes de geometría, iconos y conversiones; se mantienen las pruebas previas y la PWA.

## 0.7.9

- Secuencias acotadas de dos estados (fases semafóricas y despeje inicial), dos nuevos ejemplos, controles avanzados y validación JSON.
- Conversión de cruces de dos carriles, carriles de giro y maniobras locales en glorietas. Resolución de red en los modos de juego condicionada a la equivalencia con la referencia original.
- 48 conversiones fijas, 2.000 secuencias aleatorias y auditoría de 1.359 escenarios: 1.314 convertibles. Se conservan los motores, borradores y pruebas anteriores. No se calculan intervalos de seguridad ni recorridos multisector.

## 0.7.8

- Pasos a nivel y cambios locales de carril en tramos especiales; salidas ocupadas y flecha verde complementaria en cruces avanzados.
- Diez ejemplos nuevos, generador específico, dibujos, controles, validación y exportación JSON. Conversión conservadora ampliada.
- 284 comprobaciones fijas, 3.000 pruebas aleatorias específicas y 24 conversiones rotadas de pasos a nivel y cambios de carril. Se conserva la suite anterior, la comprobación PWA y Ubuntu 24.04.
- Se mantiene el motor original: faltan fases, llegadas y otras configuraciones. No se amplía la flecha complementaria a conflictos sin información suficiente.

## 0.7.7

- Geometría de tramos especiales en el modelo de redes: incorporación desde carril de aceleración, estrechamiento sin señalización, gran pendiente y órdenes de personal de obras.
- Diez ejemplos nuevos, generador aleatorio, configuración de condiciones y orientación, tipos de vehículos, representación del grafo y exportación JSON.
- Copia conservadora de siete variantes antiguas en cuatro orientaciones. Los casos con marcha atrás necesaria no se animan; se mantiene el motor original y no se extrapolan las reglas a situaciones no representadas.
- 324 combinaciones fijas y 3.000 pruebas aleatorias específicas, además de la suite anterior. Se conserva Ubuntu 24.04 y la prueba PWA.

## 0.7.6

- Órdenes estáticas de agentes en cruces ortogonales, cierres físicos de carril por obras, superficie de los accesos y amarillo intermitente en redes configurables. Símbolo de agente compartido entre las vistas.
- Ocho ejercicios adicionales, generador con regulación, importación y exportación de las nuevas propiedades, pruebas de precedencias y de obligaciones de detención, ampliación de copia conservadora del editor básico.
- Se mantiene el motor original. Estrechamientos, regulación alterna por personal de obras e incorporaciones aún requieren una geometría común específica; permanecen en la configuración básica.

## 0.7.5

- Primera integración de participantes distintos del coche en las redes configurables. Pasos transversales asociados a accesos, símbolos reutilizados y selector de tipo.
- Reglas explícitas para pasos de peatones y ciclistas, giros con ciclista próximo, tranvías, grupos y ambulancias en urgencia. Combinaciones no representadas se rechazan o declaran no evaluables.
- Once ejemplos adicionales, generador mixto y ampliación de copia conservadora del editor básico. Conservación de los JSON anteriores.
- Pruebas específicas de resultados esperados, rotaciones, contraejemplos, permutaciones, animación y navegador. No se retira el motor original.

## 0.7.4

- Una entrada Editor en el menú, configuración básica por defecto y casilla para opciones avanzadas de carriles. Solo se muestra un espacio de trabajo; se conservan ambos borradores durante la sesión.
- Importador JSON común compatible con los dos formatos anteriores. Copia conservadora del cruce básico al avanzado, sin descartar datos ni alterar sus resultados iniciales; no se convierte automáticamente a la inversa.
- Los tipos de cruces ordinarios aparecen primero en la configuración básica. Pruebas de copia, rechazo seguro, navegación, importación cruzada y conservación de borradores. Sin cambios en las reglas ni en la geometría.

## 0.7.3

- Símbolos diferentes para bicicleta y motocicleta; ambulancias reconocibles con señal luminosa activa únicamente en los casos de servicio urgente. Identificadores separados de las figuras, pruebas de estructura y visibilidad.
- Registro del service worker con errores visibles en consola; la prueba HTTP espera activación y control de la página antes de recargar, con diagnóstico de estados y peticiones si falla. Se conserva la prueba real de recarga sin conexión y el bloqueo de despliegue si falla.
- Sin cambios en las reglas, geometría ni soluciones del motor.

## 0.7.2

- Navegación con dos modos excluyentes: editor por plantillas y editor por carriles. Ayuda visible desde el menú principal y conservación de ambos formatos JSON.
- Flechas con punta fija, contorno contrastado y prolongación sobre el carril de salida en los cruces de red. Las figuras de los vehículos se dibujan encima de todas las trayectorias.
- Corrección geométrica de giros a la derecha en redes y de giros en el dibujo de la plantilla de carriles exclusivos; dibujo y animación comparten la trayectoria corregida. Sin cambios en las reglas de prioridad.
- Referencias separadas para topología y solución, y geometría corregida; se conserva la huella histórica de v0.7.0. Pruebas de geometría y navegación adicionales.

## 0.7.1

- Carriles por sentido configurables de forma independiente en cada acceso de los cruces; nuevas conexiones cuando la anchura de origen y destino difiere.
- Glorietas convencionales de dos carriles circulares, con entrada y salida por el exterior, continuación por ambos carriles y cambio local al exterior respetando a quien circula por él (art. 74.2).
- Selección directa y por teclado de los coches del editor de redes; reproducción secuencial de respuestas válidas con orientación sobre la trayectoria.
- Siete nuevos ejercicios de red (18 en total); ampliación de la generación aleatoria y del esquema JSON sin invalidar los archivos de v0.7.0.
- Nueva referencia de regresión de 4.000 ejercicios de red de v0.7.0; pruebas de anchuras, cambios de carril y geometría de animaciones. Se conserva el resto de la regresión.
- No se incluyen colas, recorridos completos, simulación temporal ni glorietas con canalización especial.

## 0.7.0

- Editor adicional de redes con cruces de tres o cuatro accesos, uno o dos carriles por sentido, y glorietas de un carril con tres a seis accesos.
- Señalización por carril, movimientos permitidos, hasta seis coches, grafo superpuesto, generación aleatoria y JSON separado.
- Once ejercicios de red seleccionables; se conservan los 59 escenarios clásicos y las pruebas anteriores.
- Peatones y ciclistas con figuras más visibles y letras fuera del cuerpo; agente estilizado, con gestos visibles sobre las trayectorias.
- Pruebas de resultados esperados, 4.000 escenarios aleatorios adicionales, esquema JSON de redes y pruebas de interfaz.
- El modelo de redes es experimental: no representa trayectorias completas de glorietas, carriles de entrada de anchura arbitraria ni simulación temporal.

## 0.6.0

- Modelo de nodos, carriles dirigidos, movimientos y controles independientes en `src/network`.
- Validación estructural de redes y participantes, distancias entre segmentos, conflictos por carril compartido y geometría.
- Adaptador para cruces ordinarios de tres o cuatro accesos y dos carriles rectos; integración en el motor sin alterar las soluciones de referencia.
- Inspector de carriles y conexiones en la interfaz, sin cambiar el formato de importación o exportación.
- Pruebas de 2.250 conversiones y 6.713 pares de trayectorias; se mantienen las pruebas previas y Ubuntu 24.04.
- Glorietas, pasos transversales, cruces oblicuos y plantillas avanzadas conservan el motor especializado. La resolución normativa de redes libres y el editor generalizado quedan pendientes.

## 0.5.1

- TypeScript estricto en los 25 módulos, incluido el controlador DOM; sin `@ts-nocheck`.
- Acceso tipado a elementos estáticos y dinámicos, separación de la agrupación de animaciones y manejo del campo de importación asíncrona.
- Pruebas de animación sobre 3.625 órdenes válidos, importación repetida y JSON no válido; informe de cobertura mediante Node.js.
- Ubuntu 24.04 fijado en los dos trabajos de GitHub Actions, conservando la corrección aplicada después de v0.5.0.
- Sin cambios en las reglas, los escenarios o las soluciones de referencia.
- La migración a React, Vite, Vitest y Ajv continúa pendiente por falta de acceso a npm. La prueba HTTP de la PWA sigue bloqueada localmente; se mantiene en CI.

## 0.5.0

- Motor reorganizado en módulos TypeScript, API compatible con v0.4.
- Interfaz SVG y almacenamiento separados del motor; controlador DOM conservado durante la transición.
- Compilación estática y HTML autónomo con el mismo código; caché versionada mediante la huella de la compilación.
- Regresión exacta frente a v0.4, esquema JSON documentado, prueba de recursos y service worker simulado, flujo de GitHub Actions que condiciona la publicación a la ejecución de las pruebas.
- Sin cambios en las reglas de circulación ni en los 59 ejercicios clásicos.
- Pendientes: migración de interfaz a React y de herramientas a Vite, Vitest y Ajv; verificación real de la PWA y del primer despliegue remoto.

## 0.4 y anteriores

Véase [historial de la versión 0.4](docs/history-v0.4.md), que incluye los cambios de las versiones 0.2–0.4.
