# Plan de desarrollo

- v0.5.0: separación del motor, tipos del dominio, compilación y publicación tras pruebas. 
- v0.5.1: TypeScript estricto en todo el código, separación de la planificación de animaciones, cobertura de Node.js, CI en Ubuntu 24.04. React, Vite, Vitest y Ajv pendientes de evaluación en un entorno con npm accesible.
- v0.6.0: primera etapa del modelo general de carreteras, carriles y conexiones; validación estructural, geometría y adaptador de cruces ordinarios; equivalencia con v0.4.
- Antes de v0.7.0: ampliar el adaptador y definir reglas para nuevos movimientos y configuraciones de carril con pruebas independientes; no extrapolar la prioridad a redes arbitrarias.
- v0.7.0: editor de redes acotado y glorietas de un carril con 3–6 accesos, señales por carril y maniobras locales. Quedan pendientes las geometrías libres, recorridos completos, varios carriles en glorietas y número de carriles distinto por acceso.
- v0.7.1: número de carriles por acceso, glorietas convencionales de dos carriles (accesos de uno), selección y animación de movimientos locales.
- v0.7.2: separación visual de los dos editores, corrección de flechas y curvas de giro, pruebas de regresión de las soluciones.
- v0.7.3: distinción visual de bicicletas, motocicletas y ambulancias; sincronización y diagnóstico de la prueba PWA.
- v0.7.4: entrada única del editor, configuración básica y avanzada, importación común y copia conservadora entre modelos.
- v0.7.5: primera integración de participantes y pasos transversales en el modelo generalizado, con límites explícitos.
- v0.7.6: agentes, amarillo intermitente, superficies y cierres físicos de carriles por obras.
- v0.7.7: estrechamientos, regulación por personal de obras e incorporaciones en el modelo de redes. Se usa una versión SemVer de tres componentes en lugar de la propuesta 0.7.6.1.
- v0.7.8: pasos a nivel, retenciones, cambios locales de carril y flechas complementarias; validación ampliada.
- v0.7.10: accesos contiguos, identidad visual, cruces oblicuos y recorridos multisector acotados, auditoría histórica completa, vista sencilla y avanzada del mismo borrador de red. Se conserva el motor original como alternativa y editor de compatibilidad.
- v0.7.9: secuencias acotadas, conversión de carriles y glorietas locales, uso condicional de la resolución de red en los modos de juego; auditoría de los casos pendientes.
- v0.7.10: cruces oblicuos, recorridos multisector, modelo único y sincronización de las dos vistas; retirar el motor original solo tras verificar todas las funciones.
- v0.7.17: retirada del solucionador histórico de producción.
- v0.8.0: primera simulación temporal experimental para cruces ordinarios de cuatro accesos y un carril.
- v0.8.1: gestión de esperas, fases independientes y persistencia temporal JSON.
- v0.8.2: colas por carril, cruces asimétricos y en T, compatibilidad JSON.
- v0.8.3 (prevista): glorietas y recorridos completos.
- v0.8.4–0.8.7: recorridos interiores, tramos especiales, participantes mixtos y cinemática progresiva.
- v0.8.8: retenciones programadas y espacio de salida abstracto.
- v0.8.9: programa semafórico configurable y versionado automático.
- v0.8.10–0.8.11: revisión y simplificación de la interfaz.
- v0.8.12: integración de la interfaz estática y temporal, conservación de borradores y edición validada de infraestructura.
- v0.8.13: cambios solicitados de carril en la aproximación a cruces; búsqueda conservadora de huecos.
- v0.8.14: cambios de carril en glorietas de dos carriles con ocupación y reservas por sectores; itinerarios predefinidos y espera por hueco.
- v0.8.15: ocupación inicial en cruces, glorietas y estrechamientos; marcha atrás acotada a encuentros opuestos de dos vehículos.
- v0.8.16 (prevista): circulación sin detenciones innecesarias.
- v0.8.x: ampliar geometrías, participantes, colas, ocupación y transiciones temporales; verificar casos indeterminados.
- v0.9.0: fases por carril, combinación de señales y aprendizaje por errores.
- v0.10.x: revisión normativa y situaciones pendientes.
- v0.11.x: revisión de interfaz, usabilidad y accesibilidad.
- v0.12.x y sucesivas: rendimiento, compatibilidad, pruebas y funcionalidades adicionales según necesidad. Los objetivos intermedios son orientativos, sin límite de versiones.
- v1.0.0: versión definitiva, solo tras revisión y aprobación explícita.

El plan no autoriza aplicar reglas a configuraciones aún no validadas. Las funcionalidades nuevas deben tener pruebas de resultados esperados, contraejemplos y casos aleatorios. La verificación de software no sustituye la revisión normativa por profesionales.
