export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export function options(obj: Record<string, unknown>, val: unknown) { return Object.entries(obj).map(([v, label]) => `<option value="${esc(v)}" ${v === String(val) ? 'selected' : ''}>${esc(label)}</option>`).join(''); }
