import type { Scenario } from '../domain/types';
import { esc } from './helpers';
export function caseGroup(s: Scenario): string {
 if(s.extension) return 'Tramos especiales y situaciones sucesivas';
 if(s.round) return 'Glorietas';
 if(s.cars.some(c=>c.kind && c.kind!=='car')) return 'Participantes especiales';
 if(s.agent && s.agent!=='none' || s.controls.some(c=>c.light!=='none')) return 'Semáforos y agentes';
 if(s.controls.some(c=>c.sign!=='none')) return 'Señalización vertical';
 if(s.lanes===2 || s.skew || s.blockedExits?.length || s.controls.some(c=>c.unpaved)) return 'Geometría y entorno';
 return 'Prioridad y giros';
}
export function groupedOptions<T>(items: T[], group: (item:T,index:number)=>string, label:(item:T,index:number)=>string, selected:number=-1):string {
 const groups = new Map<string,string[]>();
 items.forEach((item,i)=>{const key=group(item,i);if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(`<option value="${i}" ${selected===i?'selected':''}>${esc(label(item,i))}</option>`);});
 return Array.from(groups,([key,opts])=>`<optgroup label="${esc(key)}">${opts.join('')}</optgroup>`).join('');
}
