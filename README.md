# ¿Quién pasa primero?

Simulador educativo de prioridades de paso en España. Versión 0.3. Funciona íntegramente en el navegador, sin servidor, dependencias externas ni recopilación de datos.

**Aviso:** proyecto educativo independiente, no avalado, homologado ni certificado por la DGT ni por ninguna otra entidad oficial. No sustituye la formación vial ni la normativa. No utilizar mientras se conduce ni como asistencia a la decisión en cruces reales. Las soluciones son aproximaciones a escenarios simplificados y pueden contener errores. Pendiente de revisión profesional.

## Uso y publicación

Abre `index.html` en un navegador moderno o ejecuta `python -m http.server 8000` desde este directorio y visita `http://localhost:8000`. Los modos son casos clásicos, aleatorio, desafío de cinco preguntas y editor. Selecciona los participantes en un orden válido y deja sin seleccionar los que no pueden pasar en la fase representada. Si el motor no determina un orden completo, elige la opción correspondiente. La explicación distingue las dependencias circulares de las combinaciones no cubiertas por el modelo. La animación muestra una secuencia válida, no pretende simular velocidades reales.

El editor admite señales, semáforos, superficies y tipos de vehículo por acceso, un paso transversal y órdenes de agentes. En ordenador, arrastra el botón «Mover» hasta el encabezado de un acceso vacío; en cualquier dispositivo puedes configurar los participantes con los controles. Las glorietas tienen un editor específico. También se pueden arrastrar vehículos directamente entre accesos vacíos en cruces ordinarios ortogonales de un carril, cargar ejercicios de partida, elegir ocupación por carril y marcar salidas bloqueadas. Es posible compartir o exportar/importar el cruce como JSON; se mantienen los escenarios de la versión 0.1. Los enlaces compartidos requieren que el destinatario tenga acceso a la misma aplicación alojada.

Para GitHub Pages no se necesita compilación: sube todos los archivos a la raíz del repositorio y activa Pages para `main` y `/(root)`. Se incluyen manifest y service worker para alojamiento HTTPS y caché sin conexión. La instalación PWA no ha sido verificada en dispositivos físicos. `python build-standalone.py` genera `../quien-pasa-primero.html`, una versión autónoma sin manifest ni service worker. Las estadísticas se conservan en localStorage cuando está disponible.

## Cambios de la versión 0.3

- 40 clásicos (se conservan los 29 de la v0.2), 15 categorías de generación aleatoria, incluidas las fases sucesivas, las retenciones y las intersecciones de dos carriles por sentido.
- Cruces de dos carriles por sentido con hasta cinco coches, carriles señalizados para continuar recto y selección independiente de ocupación de carriles. Las señales se aplican por acceso; no se modelan giros ni cambios de carril en este tipo de cruce.
- Glorietas de uno o dos carriles con dos entradas opuestas y un coche que circula por el exterior. Se mantienen los casos de entrada y cambio de carril de la v0.2.
- Fases semafóricas sucesivas por ejes: después de resolver la primera, se puede avanzar manualmente a la segunda, retirando los participantes que han pasado. No se simulan temporizadores ni intervalos de seguridad reales. En el desafío solo se evalúa la fase mostrada.
- Retenciones: se impide entrar hacia una salida ocupada cuando se presupone que el vehículo obstruiría el cruce (art. 59.1).
- Tranvías en intersecciones sin señalización, motocicletas, grupos de ciclistas cuyo primer miembro ya ha iniciado el cruce, peatones que cruzan la vía de destino de un giro sin paso señalizado, y caso de calzada con prioridad explícitamente señalizada.
- Arrastre sobre el dibujo entre accesos vacíos en cruces ordinarios ortogonales de un carril; animación paralela para vehículos de frente con trayectorias compatibles, sin STOP. En otros casos se conserva la animación secuencial.
- Conservación del formato JSON anterior, ampliado con `lanes`, `lane`, `blockedExits` y `phasePlan`. Caché PWA `cruces-v3`; se conserva la clave de estadísticas. Aviso educativo y enlace a la normativa en todas las modalidades.

## Cambios de la versión 0.2 (histórico)

- 29 ejercicios clásicos, frente a los 14 de la versión 0.1.
- Diez categorías aleatorias (incluido el modo mixto), con nuevas combinaciones de trayectorias, tipos de vehículos, superficies y señalización.
- Glorietas de uno y dos carriles: prioridad en la entrada y cambio del interior al exterior en una glorieta de dos carriles.
- Peatones y ciclistas en pasos señalizados; bicicletas en la calzada y giros con ciclistas próximos; ambulancias con y sin servicio urgente.
- Agente con brazos extendidos o brazo levantado, señal semafórica verde complementaria de giro a la derecha y vías sin pavimentar.
- Cruce oblicuo, arrastre entre accesos del editor, aviso educativo visible y referencias normativas actualizadas.
- Actualización de la caché PWA a `cruces-v2`. Conserva la clave de estadísticas de la versión anterior.

## Modelo y límites

Se presupone llegada simultánea, baja velocidad, buena visibilidad, ausencia de obstáculos y posibilidad de detenerse con seguridad ante amarillo fijo. Los semáforos representan una fase estática, salvo los ejercicios de fases sucesivas. En ellos, el cambio manual presupone que los autorizados han despejado el cruce y se ha respetado el intervalo de seguridad; no modela tiempos reales. Los coches bloqueados por señal se excluyen del grafo. Las trayectorias esquemáticas se construyen con curvas de Bézier y se detectan conflictos por proximidad de muestras o coincidencia del carril de salida. Los pasos transversales y las glorietas usan relaciones de conflicto específicas. Se construye un grafo de precedencias y se enumeran todas las ordenaciones topológicas. Los resultados sin precedencia completa no se atribuyen automáticamente a una indeterminación jurídica: pueden deberse a límites del modelo.

El cruce ordinario tiene un carril por sentido, un vehículo por acceso, y un participante adicional en un paso transversal. La variante de dos carriles admite un vehículo por carril de acceso y únicamente movimientos rectos sin cambios de carril. Las vías oblicuas son una deformación gráfica del cruce ortogonal y conservan su topología. Las superficies se asignan por eje. Las señales STOP y ceda se interpretan respecto de la vía transversal preferente; configuraciones no cubiertas pueden devolver incertidumbre. No se admiten todas las posibles combinaciones de semáforos o señales. La flecha verde complementaria permite el giro a la derecha con rojo circular; el conflicto de incorporación al mismo carril se resuelve en favor del vehículo que circula por él. Otros conflictos con flechas se declaran fuera del modelo.

En las glorietas se consideran dos vehículos: uno que entra y otro que circula por el exterior, o uno que cambia al exterior respetando a quien ocupa ese carril. El editor permite orientar estos ejercicios y elegir la señal de entrada cuando corresponda. También se admite una configuración de tres coches con dos entradas opuestas y un coche exterior que pasa por las dos; el orden se expresa como pasos completos, no como instantes de llegada. No se generan glorietas arbitrarias, salidas desde el interior o múltiples cambios de carril. Los pasos transversales se modelan sin semáforos ni agentes, con un peatón o ciclista en un paso señalizado o un peatón que cruza la vía hacia la que gira un vehículo sin paso señalizado. En este último caso se excluyen otros movimientos que interfieran con el peatón. El giro con un ciclista próximo se evalúa sin señalización ni diferencias de superficie; las combinaciones especiales se declaran fuera del modelo. Los vehículos urgentes llevan luz y sirena, y se presupone que los demás han advertido su presencia y pueden facilitarles el paso con seguridad. No se evalúa su facultad excepcional de atravesar señales rojas o STOP. Las órdenes de los agentes prevalecen incluso sobre el vehículo prioritario.

Los tranvías y grupos de ciclistas se modelan de frente, sin señalización ni otros participantes especiales. El grupo se representa como una unidad móvil con el primer miembro ya dentro del cruce. Las retenciones son estados estáticos de las salidas; no se simula la evolución de las colas. No se modelan carriles exclusivos de giro, carriles segregados, señales circunstanciales, distancias reales, visibilidad reducida, control temporal de semáforos ni todas las excepciones del Reglamento. El arrastre sobre el dibujo se limita a accesos vacíos de cruces ordinarios ortogonales de un carril. Las pruebas no certifican la exactitud normativa ni autorizan el uso en tráfico real.

## Normativa

[Reglamento General de Circulación, Real Decreto 1428/2003, texto consolidado del BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514), consultado el 2 de diciembre de 2026:

| Materia | Referencia |
| --- | --- |
| Prioridad en intersecciones y ausencia de señalización | Arts. 56–59 |
| Vía pavimentada, raíles y glorietas | Art. 57.1.a, b y c |
| Intersección obstruida por retención | Art. 59.1 |
| Peatones y bicicletas (incluidos grupo y giro sin paso) | Arts. 64.2.a–c y 65.1.a–b |
| Vehículos de urgencia | Arts. 67–69 |
| Giros y cambios de carril | Art. 74 |
| Preeminencia de señales | Art. 133 |
| Órdenes de agentes | Anexo I, apartado 1 |
| Semáforos circulares y flecha complementaria | Anexo I, apartado 4.2 |

La redacción vigente de los artículos 64, 65 y 69 incorpora la modificación del [Real Decreto 518/2026, de 24 de junio](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-13889), en vigor desde el 1 de octubre de 2026. Para las glorietas se ha contrastado también la [guía de la DGT](https://www.dgt.es/comunicacion/noticias/glorietas-como-circular-de-forma-segura).

## Pruebas reproducibles

`node test-engine.cjs` comprueba 40 casos clásicos con respuestas esperadas fijadas explícitamente, 15.000 escenarios generados (1.000 por categoría, con semilla fija; pueden repetirse), un oráculo independiente de enumeración exhaustiva de permutaciones para contrastar órdenes aceptados y rechazados, rotaciones de casos clásicos, simetría de conflictos, casos no admitidos, transiciones de fase y comprobaciones de las referencias normativas de los nuevos casos. Ejecutado correctamente con Node.js 22.

`python test-ui.py` requiere Playwright y Chromium instalado (`CHROMIUM_PATH` opcional). Comprueba los 40 clásicos en la interfaz, el modo desafío, editor de glorietas y de carriles, arrastre entre tarjetas y sobre el dibujo, exportación e importación JSON, transición de fase, animación paralela y ausencia de desbordamiento horizontal en un viewport móvil. Ejecutado correctamente en Chromium en modo headless. No verifica el despliegue en GitHub Pages ni la instalación de PWA en un dispositivo real.

## Archivos

`engine.js`: geometría, validación, reglas, grafo, ejercicios y generador. `app.js`, `index.html`, `style.css`: interfaz, editor, animaciones, estadísticas y gestión de escenarios. `manifest.webmanifest`, `sw.js`, `icon.svg`: soporte básico PWA. `test-engine.cjs`, `test-ui.py`: pruebas. `build-standalone.py`: compilación de la versión autónoma.
