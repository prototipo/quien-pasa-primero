# Simulación temporal de varios carriles, v0.8.2

## Alcance

Cruces rectos de tres o cuatro accesos. Cada acceso puede tener uno o dos carriles por sentido. La geometría, los controles y las maniobras permitidas proceden del modelo común; se mantienen hasta 16 llegadas de turismos, instantes enteros entre 0 y 120 s, velocidad nominal de 20 a 80 unidades gráficas/s y horizonte de 300 s. No se modifican los escenarios estáticos ni su límite de seis participantes.

## Estado y resolución

Una llegada tiene un identificador, un acceso, un carril de origen (0 exterior, 1 interior cuando existe), una maniobra y un instante. El carril de destino es el que determina el modelo común. Se usa una cola FIFO por carril real; los índices de estado son `dir + 4*lane`. Los índices correspondientes a accesos o carriles inexistentes permanecen vacíos. El orden de la tabla desempata únicamente llegadas al mismo carril en el mismo instante.

Se proyectan hasta ocho cabeceras a una variante interna del solucionador común. No se crean nuevas reglas de prioridad. En el caso temporal basta un test de existencia de ordenación topológica; no se enumeran todas las permutaciones ni se usa esa ordenación como prioridad. Cada admisión respeta señales, aristas entrantes, pares indeterminados y reservas de trayectoria. Se conserva el margen conservador de 40 unidades gráficas de v0.8.1. Este margen puede impedir simultaneidad de carriles contiguos aunque sus movimientos no se corten. El orden de examen de cabeceras es una decisión determinista de planificación de reservas compatibles, no una norma legal.

Si dos carriles de un mismo acceso confluyen en una única salida y el modelo no determina su precedencia, pueden quedar ambos detenidos incluso en verde. No se atribuye preferencia por el número de carril. El ejemplo de cruce asimétrico contiene seis llegadas y termina en el modo de fases independientes. Las fases independientes recorren solo los accesos existentes; las alternas conservan los dos ejes y el despeje anterior. Las fases personalizadas por carril quedan pendientes. En modo fijo se exige coherencia semafórica por eje (o ausencia de semáforos).

## Interfaz y archivos

El experimento se abre desde Acciones del escenario y es una copia independiente. Se ofrecen un ejemplo sencillo y otro asimétrico. La tabla muestra el selector de carril solo cuando hay varios carriles; la selección de acceso o carril limita las maniobras al conjunto permitido. Si la anterior deja de estar admitida, se selecciona la primera opción disponible y se muestra en el selector. Los vehículos en cola se colocan a lo largo de los ejes reales de los carriles; se dibujan como máximo tres por cola. El resumen conserva todos. Los vehículos aparecen directamente en la cola, no se simula la aproximación.

El formato temporal v2 añade el carril de llegada y conserva los recuentos por acceso. Se aceptan los archivos v1 (carril 0 implícito, cuatro accesos). Los experimentos con geometría original y sin campo de carril explícito se pueden seguir exportando en v1. Se guarda la configuración y el reloj, no las reservas derivadas. Se reconstruye el estado mediante repetición; se rechazan geometrías, carriles y maniobras no admitidos.

## Verificación local

- Cuatro casos específicos nuevos: ocho cabeceras, cruce asimétrico, cruce en T sin acceso norte, convergencia indeterminada a una salida única.
- 100 configuraciones aleatorias reproducibles (semilla 8202), cada una con señalización fija sin semáforos, dos fases alternas y fases independientes: 300 ejecuciones. Terminan respectivamente 56, 65 y 77; las 102 restantes se detienen por espera persistente. Ninguna llega al horizonte de 300 s. En 160 ejecuciones hubo movimientos simultáneos. Se comprueba FIFO por carril, conservación de vehículos, reserva de movimientos, respeto de rojo, fases existentes y repetición JSON del estado final.
- 19 instantáneas de v0.8.1 obtenidas compilando su ZIP original y ejecutando su motor; recuperación exacta, incluido bloqueo. Se conservan las pruebas temporales anteriores (100 configuraciones con dos fases y 100 con cuatro).
- 105 exportaciones temporales conformes al esquema JSON; pruebas de Chromium en escritorio y móvil; 17 comparaciones visuales de ejercicios estáticos y ocho comparaciones entre modos idénticas.

Las pruebas comprueban propiedades del modelo discreto, no ausencia física de colisiones ni cumplimiento general del Reglamento. Todavía no se admiten cruces oblicuos, glorietas, tramos especiales, usuarios distintos del turismo, cierres, agentes, superficies especiales ni salidas ocupadas en simulación temporal. Las aceleraciones, cambios de carril, colas de salida y retenciones dinámicas quedan pendientes. Los tiempos y velocidades son simulados. La revisión normativa profesional sigue pendiente.

La ejecución local acotada de `test:engine` completó la regresión histórica (59 clásicos y 22.000 casos), la comprobación de compilación y el agrupamiento de 3.625 órdenes de animación antes de alcanzar el límite. Por separado, `editor-conversion.cjs` verificó 1.359 escenarios (940 copias admitidas y 419 rechazos conservadores de ese adaptador de referencia). La suite completa, `configurable.cjs`, la cobertura y la prueba HTTP sin conexión no se han completado localmente; se conservan en CI.
