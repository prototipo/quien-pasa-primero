import type { Result } from '../domain/types';
export function decisionSignature(r: Result):string {
    if(r.error!==undefined)return JSON.stringify(['error']);
    return JSON.stringify([r.status,[...r.allowed].sort(),r.blocked.map(x=>x.id).sort(),r.edges.map(x=>`${x.from}>${x.to}`).sort(),r.unknown.map(x=>[x.a,x.b].sort().join(':')).sort(),[...r.stops].sort(),r.orders.map(o=>o.join(',')).sort()]);
}
