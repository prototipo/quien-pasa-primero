# Verificación de v0.7.15

- Compilación y TypeScript estricto: correctos.
- 17 escenas visuales en Chromium, con medidas del extremo de ambos trazos y del límite de las franjas; nueve referencias originales de glorietas y tramos especiales conservadas literalmente.
- 128 giros a la derecha y 8 giros clásicos rotados: correctos. 180 movimientos circulares, 128 movimientos especiales y 18 escenas clásicas convertidas: correctos.
- Prueba del editor en escritorio y móvil: correcta.
- 1.597 escenarios JSON conformes.
- Prueba de regulación (3.000 escenarios) y símbolos de vehículos: correctas.
- La suite completa del motor superó la regresión histórica de 22.000 escenarios y las pruebas iniciales, pero alcanzó el límite local de ejecución después de turn-graphics. No se afirma que la suite completa se haya ejecutado correctamente en esta entrega. Las pruebas restantes, cobertura y HTTP sin conexión se mantienen en CI.
- No se han modificado los algoritmos de prioridad, los modelos de conflictos ni los controles del editor.
