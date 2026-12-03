import type { Result } from '../domain/types';
export function check(result: Result, order: string[], choice: string) { if (result.error !== undefined)
    return false; if (choice === 'uncertain')
    return ['cycle', 'uncertain'].includes(result.status); return result.status === 'solved' && result.orders.some(o => o.length === order.length && o.every((x, i) => x === order[i])); }
