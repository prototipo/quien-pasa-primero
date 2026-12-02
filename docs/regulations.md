# Referencias normativas

Se conservan las referencias de v0.4. Esta reorganización no es una revisión jurídica nueva.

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

## Redes configurables (v0.7.0)

Se revisaron los artículos 56, 57, 58, 74 y 75 del [texto consolidado del RGC](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514), el 2 de diciembre de 2026. La señalización aplicable al carril se evalúa antes que la preferencia por la derecha; las maniobras de giro se resuelven en las condiciones simplificadas del modelo. La preferencia del vehículo que ya circula por la glorieta se aplica ante interferencia con una incorporación. La selección de un orden es un ejercicio de precedencia, no una autorización de paso; la seguridad real depende de velocidades, distancias, visibilidad y otras circunstancias que no se modelan. Las combinaciones no resueltas se distinguen de un ciclo de precedencias. Los pictogramas de peatones, bicicletas y agentes son ilustrativos y no sustituyen los gestos ni la señalización reglamentaria.

## Glorietas de dos carriles (v0.7.1)

Revisión del [RGC, texto consolidado](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514), arts. 57.1.c (preferencia de la circulación en la glorieta frente a la entrada) y 74.2 (preferencia de quien circula por el carril que se pretende ocupar), y de la [guía de circulación en glorietas de la DGT](https://www.dgt.es/comunicacion/noticias/glorietas-como-circular-de-forma-segura/), consultados el 2 de diciembre de 2026. El modelo se limita a una glorieta convencional, sin canalización específica. Para salir exige haberse situado previamente en el exterior. Se modela el cambio local al exterior y se respeta a quien ya ocupa ese carril; no se presupone que los cambios sean seguros en tráfico real.


## Regulación en redes (v0.7.6)

Consultado el [texto consolidado del RGC](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514) el 2 de diciembre de 2026. Art. 133 y anexo I, apartado 1: preferencia de las órdenes de agentes; art. 68.1: obligatoriedad de las órdenes de agentes también para vehículos prioritarios; art. 57.1.a: prioridad de la vía pavimentada en ausencia de señal reguladora; anexo I, 4.2.d–e: cautela y obligación de respetar otras señales de detención con amarillo intermitente, paso con verde sujeto a excepciones; art. 60.2 y 133: circulación por el lugar señalado durante obras y preeminencia del balizamiento circunstancial. El cierre se representa como una barrera física, no como una orden que puede anularse por un semáforo. Se conserva el modelo estático y la revisión profesional pendiente.

## Tramos especiales (v0.7.7)

- Art. 57.1.d y arts. 72–73: incorporación en conflicto con tráfico que circula por la autovía; el vehículo que se incorpora debe ceder y el otro facilitarlo cuando pueda. No se modelan decisiones dependientes de velocidad o distancia.
- Art. 60.1: estrechamiento sin señalización, prioridad de quien ya entró; en caso de duda y necesidad de retroceder se aplica el art. 62.1. Se limita la clasificación a camión, turismo y motocicleta; si faltan criterios de desempate no se atribuye prioridad.
- Art. 60.5: se obedece al personal de obras. Se representa un único sentido autorizado o ambos detenidos, sin fases temporales.
- Art. 63: tramo estrecho con pendiente del 8 %; se presupone que el ascendente no dispone de un apartadero al que pueda llegar antes.

Fuente: [Reglamento General de Circulación, BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514), consultado el 2 de diciembre de 2026.

## Pasos a nivel y señalización restante (v0.7.8)

Consultado el [RGC consolidado](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514) el 2 de diciembre de 2026: art. 95.1–3 (prudencia, detención con barrera cerrada o móvil y salida libre); art. 74.2 (respeto a la prioridad en el carril de destino); art. 59.1 (no entrar si se puede obstruir el tráfico transversal); anexo I, 4.2.g (flecha verde complementaria, cautela y cesión al tráfico del carril de incorporación), junto con art. 133. Los supuestos se limitan a los datos que la aplicación representa. Los conflictos fuera de la incorporación al mismo carril se mantienen sin resolver. No se ha realizado validación profesional.

## Secuencias (v0.7.9)

Consultado el texto consolidado del RGC (BOE-A-2003-23514), arts. 57 y 59, y anexo I, 4.2, el 2 de diciembre de 2026. Llegar antes no sustituye la prioridad a la derecha. Si un vehículo ya ha iniciado legalmente el cruce, en el supuesto modelado el otro espera para no interferir; no se trata de una regla general de llegada. Las dos fases se muestran como instantáneas con despeje e intervalo de seguridad presupuestos, no como una configuración semafórica real. No se cambian las reglas anteriores.

## Recorridos multisector (v0.7.10)

Se mantiene el art. 57.1.c del [Reglamento General de Circulación](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514): el vehículo que circula por la vía circular tiene preferencia frente a quien pretende acceder en caso de conflicto. El recorrido nuevo permanece en el carril exterior. No se amplía la regla a salidas desde el carril interior ni a cambios de carril no representados. Consulta: 2 de diciembre de 2026.
