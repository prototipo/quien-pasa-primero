import { solve } from './solve';
import { extensionCase } from '../scenarios/extensions';
import type { Scenario } from "../domain/types";
export function nextPhase(s: Scenario): Scenario | null { const r = solve(s); if (s.extension) {
    const { type, variant, d, seconds, stage } = s.extension;
    return !stage && r.status === 'solved' && (type === 'timed' || type === 'arrival' && variant === 'clear') ? extensionCase(type, variant, d, seconds, 1) : null;
} if (!s.phasePlan || r.status !== 'solved' || !r.blocked.length)
    return null; const t = structuredClone(s); t.cars = t.cars.filter(c => r.blocked.some(b => b.id === c.id)); t.controls.forEach(c => c.light = c.light === 'green' ? 'red' : 'green'); t.description = 'Los participantes autorizados de la fase anterior ya han salido. Tras el intervalo de seguridad, se muestra la fase siguiente.'; return t; }
