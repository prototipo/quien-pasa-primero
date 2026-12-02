import type { Participant, Scenario, Precedence, Unresolved } from "../domain/types";
export function extensionPair(a: Participant, b: Participant, s: Scenario): Precedence | Unresolved { const { type, variant } = s.extension!; const before = (id: string, why: string, ref: string) => ({ from: id, to: id === a.id ? b.id : a.id, why, ref }); if (type === 'merge')
    return before('B', 'Quien se incorpora debe ceder el paso al tráfico de la vía (art. 57.1.d) y los demás deben facilitar la maniobra en la medida de lo posible.', 'Arts. 72–73'); if (type === 'change')
    return before('B', 'Debe respetarse la prioridad de quien ocupa el carril de destino.', 'Art. 74.2'); if (type === 'turn')
    return before('B', 'El giro a la izquierda debe respetar al sentido contrario.', 'Art. 74.1'); if (type === 'narrow')
    return variant === 'truck' ? before('B', 'Si hay duda sobre quién entró primero, el camión tiene preferencia frente al turismo en este supuesto de marcha atrás.', 'Arts. 60.1 y 62.1') : variant === 'slope' ? before('A', 'En esta pendiente estrecha tiene preferencia el vehículo ascendente.', 'Art. 63') : before(variant.at(-1)!, 'Tiene preferencia quien ya entró en el estrechamiento sin señalización.', 'Art. 60.1'); if (type === 'arrival')
    return before('B', 'Haber llegado antes no concede prioridad por sí solo; B se aproxima por la derecha.', 'Art. 57.1'); return { a: a.id, b: b.id, why: 'Conflicto no contemplado.' }; }
export function extensionBlocked(c: Participant, s: Scenario): string | null { const { type, variant, stage } = s.extension!; if (type === 'rail' && variant !== 'open' && (variant !== 'jam' || c.id === 'A'))
    return variant === 'jam' ? 'No entrar si existe riesgo de inmovilización sobre las vías (art. 95.3).' : 'Esperar hasta que el paso quede libre (art. 95.2).'; if (type === 'narrow' && variant.startsWith('work') && c.id !== variant.at(-1))
    return 'El personal de obras ordena esperar (art. 60.5).'; if (type === 'arrival' && variant === 'clear' && !stage && c.id === 'B')
    return 'A ya ocupa el cruce. Espera a que quede libre; no es una prioridad por orden de llegada (arts. 3 y 59.1).'; return null; }
