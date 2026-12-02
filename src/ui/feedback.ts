import { esc } from "./helpers";
import type { Result } from "../domain/types";
export function explain(r: Result) { if (r.error !== undefined)
    return `<p>${esc(r.error)}</p>`; let html = ''; if (r.status === 'solved') {
    html += `<p><b>${r.orders.length === 1 ? 'Orden válido' : 'Órdenes válidos'}:</b> ${r.allowed.length ? r.orders.slice(0, 8).map(o => o.join(' → ')).join(' · ') + (r.orders.length > 8 ? ` · y ${r.orders.length - 8} más` : '') : 'Ningún coche puede pasar en esta fase.'}</p>`;
    if (r.orders.length > 1)
        html += '<p>Hay más de una secuencia admisible. Las trayectorias compatibles pueden mostrarse en paralelo.</p>';
} if (r.status === 'cycle')
    html += '<p>Las obligaciones forman un ciclo de precedencia. No se puede deducir un orden completo; hace falta resolver la situación con precaución y coordinación, sin imponer el paso.</p>'; if (r.status === 'uncertain')
    html += '<p>El modelo no determina un orden completo con esta información. No significa que la normativa real carezca necesariamente de una solución.</p>'; if (r.edges.length)
    html += '<ul>' + r.edges.map(e => `<li><b>${e.from} → ${e.to}:</b> ${esc(e.why)} <span class="ref">(${esc(e.ref)})</span></li>`).join('') + '</ul>'; if (r.unknown.length)
    html += '<ul>' + r.unknown.map(e => `<li>${e.a} / ${e.b}: ${esc(e.why)}</li>`).join('') + '</ul>'; if (r.blocked.length)
    html += '<p>' + r.blocked.map(b => `<b>${b.id}:</b> ${esc(b.why)}`).join('<br>') + '</p>'; if (r.stops.length)
    html += `<p><b>STOP:</b> ${r.stops.join(', ')} debe(n) detenerse completamente antes de avanzar.</p>`; return html; }
