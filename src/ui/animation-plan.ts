import { conflict } from '../geometry/conflicts';
import { isRound, kind } from '../domain/constants';
import type { Resolution, Scenario } from '../domain/types';

/** Group a previously validated order for visual replay, not real traffic clearance. */
export function animationGroups(scenario: Scenario, result: Resolution, order: readonly string[]): string[][] {
    const groups: string[][] = [];
    for (const id of order) {
        const a = scenario.cars.find(c => c.id === id);
        const last = groups.at(-1);
        const compatible = (other: string) => {
            const b = scenario.cars.find(c => c.id === other);
            return !!a && !!b && !scenario.extension && !isRound(scenario) && !scenario.skew
                && ['car', 'moto'].includes(kind(a)) && ['car', 'moto'].includes(kind(b))
                && a.turn === 'straight' && b.turn === 'straight'
                && !result.stops.includes(id) && !result.stops.includes(other)
                && !conflict(a, b, scenario)
                && !result.edges.some(e => [id, other].includes(e.from) && [id, other].includes(e.to));
        };
        if (last && last.every(compatible)) last.push(id);
        else groups.push([id]);
    }
    return groups;
}
