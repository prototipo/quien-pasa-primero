# ¿Quién pasa primero?

Prototipo educativo de prioridad de paso en intersecciones españolas. Versión 0.1. Sin servidor, bibliotecas externas ni recopilación de datos.

## Uso

Abre `index.html` en un navegador moderno o ejecuta `python -m http.server 8000` desde este directorio y visita `http://localhost:8000`. Los modos son casos clásicos, aleatorio, desafío de cinco preguntas y editor. Pulsa los vehículos en un orden válido, dejando fuera los que no pueden pasar en la fase representada. Si el motor no determina un orden completo, selecciona la opción correspondiente. Se puede deshacer una selección pulsando otra vez el coche. El editor permite configurar señales y semáforos por acceso y resolver, compartir o exportar el cruce. Los enlaces compartidos requieren que el destinatario pueda acceder a la misma aplicación alojada.

Para publicar en GitHub Pages, sube los archivos del directorio a un repositorio y activa Pages para la rama y carpeta que los contengan. No se necesita compilación. Se incluyen manifest y service worker para alojamiento HTTPS y caché sin conexión; la instalación PWA depende del navegador y no se ha verificado en dispositivos reales. Para generar una versión autónoma, ejecuta `python build-standalone.py`; se crea `../quien-pasa-primero.html`. Las estadísticas usan localStorage cuando está disponible (su comportamiento en file:// depende del navegador).

## Archivos

- `engine.js`: geometría, validación, reglas, grafo de precedencias, enumeración de órdenes válidos, ejercicios y generador.
- `app.js`, `index.html`, `style.css`: interfaz, editor, animaciones, estadísticas y gestión de escenarios.
- `manifest.webmanifest`, `sw.js`, `icon.svg`: soporte básico PWA.
- `test-engine.cjs`, `test-ui.py`: pruebas reproducibles.

## Modelo y ámbito

Cada acceso tiene una señal vertical y un estado semafórico. Se admite un turismo por acceso, tres o cuatro accesos ortogonales, circulación por la derecha y giro a izquierda/derecha o avance recto. Llegada simultánea a baja velocidad, visibilidad suficiente y ausencia de obstáculos. Amarillo fijo presupone que es posible detenerse sin peligro. Los semáforos están en una fase estática. Se trata de un modelo discreto, no de un simulador de conducción real.

El motor construye trayectorias mediante curvas de Bézier y detecta conflictos por proximidad de muestras de las curvas o por coincidencia del carril de salida. Los coches bloqueados por rojo o amarillo fijo quedan fuera del grafo. En cada pareja con conflicto, se aplican reglas de prioridad de semáforo, señalización, derecha y giro a izquierda, dentro del ámbito descrito. El STOP exige detención y no se interpreta como una prioridad inferior a ceda entre dos vehículos de una misma vía secundaria. El modelo permite que los vehículos con trayectorias compatibles avancen en órdenes diferentes; la animación los representa de forma secuencial, no simultánea. Se enumeran todas las ordenaciones topológicas. Si hay un ciclo o una pareja no resoluble por las reglas implementadas, se informa en lugar de imponer un orden. La opción de respuesta «sin orden completo» incluye tanto ciclos como casos no cubiertos por el modelo; la explicación distingue ambos. No se atribuye al Reglamento una indeterminación jurídica por una limitación del programa.

Para evitar interpretaciones no justificadas, se restringen las fases de semáforos circulares y se rechazan configuraciones incompletas o incompatibles. En particular, no se permiten semáforos verdes en accesos perpendiculares, aunque diseños reales con movimientos segregados pueden permitirlos. La señalización secundaria se interpreta respecto a la vía transversal preferente; configuraciones irregulares pueden devolver incertidumbre. No se contemplan agentes, glorietas, peatones, ciclistas, tranvías, vehículos prioritarios, vías no pavimentadas, flechas semafóricas, cambios de carril, distancias, visibilidad reducida ni otros casos especiales. No utilizar mientras se conduce ni como asistencia a la decisión en cruces reales. Se requiere revisión por un profesional de formación vial antes de su publicación como material docente.

## Normativa consultada

- [Reglamento General de Circulación, Real Decreto 1428/2003, texto consolidado](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514): arts. 56–59 (prioridad), 74.1 (cambios de dirección), 133 (jerarquía) y anexo I, 4.2 (semáforos circulares), con las modificaciones de 2025.
- [DGT, Intersecciones sin prioridad](https://revista.dgt.es/es/educacion-formacion-old/conducir-mejor/2018/0703Intersecciones-sin-prioridad.shtml).

## Pruebas

`node test-engine.cjs` comprueba las soluciones esperadas de los 14 escenarios clásicos, 2.500 instancias aleatorias con semilla fija y simetría rotacional de las trayectorias. `python test-ui.py` (requiere Playwright y Chromium instalado) prueba la interfaz, el desafío, el editor, la animación, y un viewport móvil. Ambas pruebas se ejecutaron correctamente. El test de interfaz carga el HTML autónomo en Chromium; no prueba el alojamiento, la persistencia en archivo local ni la instalación de PWA. Las pruebas verifican coherencia del modelo, no su certificación normativa ni su validez en situaciones reales.
