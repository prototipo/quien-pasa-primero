# Movimiento progresivo (v0.8.7)

El selector «Movimiento» permite mantener el modo constante de las versiones anteriores o usar aceleración y frenado. Al cambiar los parámetros se reinicia la simulación. El botón «Ejemplo de aceleración y frenado» carga un cruce asimétrico con 16 llegadas. Las unidades corresponden al dibujo, no a metros. Velocidad máxima nominal: 20–80 u/s. Aceleración y frenado: 2–40 u/s²; valores iniciales 20 y 30. En cruces se conservan las proporciones nominales 1/2 para bicicletas y 1/4 para peatones.

## Perfil de una etapa

Sea L la distancia a recorrer, V la velocidad máxima, a la aceleración y b la magnitud de frenado. Cada etapa empieza y termina en reposo. Se calcula v = min(V, sqrt(2L/(1/a+1/b))). La aceleración dura v/a, el frenado v/b; la duración a velocidad constante es max(0, (L-v²(1/a+1/b)/2)/v). Se redondea la duración total hacia arriba a un segundo entero y se dilata uniformemente el perfil. Esta dilatación no aumenta la velocidad ni las aceleraciones; la distancia final no cambia. Las posiciones se calculan a partir de la integral de la velocidad, no de la fracción lineal del tiempo.

## Aproximación y reservas

Las llegadas se sitúan al menos 88 unidades detrás de su punto de espera, y más atrás si hay cola. Las etapas de aproximación tienen objetivos fijos, calculados con la posición actual del participante precedente, no con una posición futura. Se mantienen separaciones de 44 unidades en colas de turismos y 76 en escenarios mixtos. Un participante en maniobra conserva un hueco reservado en su cola de origen hasta completar el recorrido. Los participantes que no caben en la zona visible se conservan en el resumen. Una cabecera solo puede iniciar la maniobra al detenerse en su punto de espera; un STOP exige además un segundo de detención. El resto de prioridades y restricciones se mantiene. Las cabeceras aún en aproximación pueden condicionar conservadoramente la resolución de otras cabeceras.

Las maniobras autorizadas también tienen perfiles desde reposo hasta reposo. Las reservas se mantienen hasta la finalización; en glorietas se libera progresivamente la parte recorrida considerando la distancia del perfil y el margen trasero anterior. No se modifican las trayectorias estáticas. El reloj sigue avanzando por segundos; la interfaz muestra la velocidad instantánea en cada tick. No se simula una reacción continua a obstáculos imprevistos ni una distancia de seguridad real. Los participantes se detienen incluso con vía libre, y se detienen antes de desaparecer al final de la trayectoria, como simplificaciones didácticas. Los tiempos de espera mostrados en el modo progresivo se cuentan desde la llegada hasta la autorización, incluidos los desplazamientos de aproximación.

## Persistencia

El formato `qpp-temporal` v7 requiere `config.kinematics` con `acceleration` y `braking`. Los estados derivados no se exportan: se reconstruyen a partir de la configuración y del reloj. Los formatos v1–v6 no incluyen ese campo y reproducen exactamente el modelo constante. No se amplían las geometrías ni las combinaciones de participantes admitidas en v0.8.6. Se conserva el máximo de 16 participantes, llegadas hasta 120 s y horizonte de 300 s. La simulación puede quedar bloqueada o alcanzar el horizonte; no se asigna prioridad arbitraria para hacerla terminar.
