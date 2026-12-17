import { roadworkBarrier } from './roadwork-symbol';
import { cleanPath, pathLength, pathSlice, displayMovement, distanceAtPoint, arrowHead } from './route-graphics';
import { roundRoads } from './round-roads';
import { buildExercise, entryCount, crossWidth, roundOuterRadius, type NetworkExercise } from '../network/configurable';
import { officerSymbol } from "./officer-symbol";
import { specialVehicleSymbol, pedestrianSymbol } from "./vehicle-symbols";
import { DIRNAME, KINDS, kind, crossing } from '../domain/constants';
import type { Sign, Light, Kind } from '../domain/types';
import type { Point, RoadLane, Movement, RoadNetwork } from '../network/types';
const colors = ['#246bd7', '#dc524b', '#e6a51a', '#8957c6', '#087f79', '#b45586'];
const line = (pts: Point[]) => pts.map(p => p.map(x => x.toFixed(2)).join(',')).join(' ');
function signal(x: number, y: number, sign: Sign, light: Light, dx: number, dy: number, entryIndex: number) {
    const signBody = sign === 'stop' ? '<path d="M-7 -12 H7 L12 -7 V7 L7 12 H-7 L-12 7 V-7Z" fill="#b82c32" stroke="white"/><text y="3" font-size="6" text-anchor="middle" fill="white" font-weight="bold">STOP</text>' : sign === 'yield' ? '<path d="M-12 -9 H12 L0 11Z" fill="white" stroke="#c12d32" stroke-width="3"/>' : sign === 'priority' ? '<path d="M0 -12 L12 0 L0 12 L-12 0Z" fill="#efc42c" stroke="white" stroke-width="2"/>' : '';
    const both=sign!=='none'&&light!=='none', scale=both?.64:.84;
    const lights = light === 'none' ? '' : `<rect x="-6" y="-14" width="12" height="28" rx="3" fill="#24343a" stroke="white"/>${['red', 'amber', 'green'].map((l, i) => `<circle cy="${(i - 1) * 8}" r="3.5" fill="${(light === l || light==='redRight'&&l==='red' || light === 'flash' && l === 'amber') ? ['#ff4949', '#ffd458', '#5ae475'][i] : '#68746d'}"/>`).join('')}`;
    return `<g data-network-signal="${entryIndex}" transform="translate(${x} ${y})">${signBody?`<g class="lane-sign" transform="scale(${scale})">${signBody}</g>`:''}${lights?`<g class="lane-light" transform="translate(${both?-dx*20:0} ${both?-dy*20:0}) scale(${scale})">${lights}${light==='redRight'?'<g transform="translate(13 10)"><circle r="7" fill="#24343a" stroke="white"/><path d="M-4 0H4M0 -3L4 0L0 3" fill="none" stroke="#5ae475" stroke-width="2"/></g>':''}${light==='flash'?'<text y="23" font-size="8" fill="white" text-anchor="middle" stroke="#485459" paint-order="stroke">INT.</text>':''}</g>`:''}</g>`;
}
/** The drawn starting pose and animation share exactly the same polyline. */
export function vehiclePath(l: RoadLane, m: Movement, exit?: RoadLane): Point[] {
    const p = l.points, end = p.at(-1)!, prev = p[p.length-2];
    const dx=end[0]-prev[0], dy=end[1]-prev[1], d=Math.hypot(dx,dy);
    const start: Point = [end[0]-dx/d*Math.min(43,d),end[1]-dy/d*Math.min(43,d)];
    const path = [...(l.road==='ring' ? pathSlice(p,Math.max(0,pathLength(p)-43),pathLength(p)) : [start,end]), ...displayMovement(l,m,exit).slice(1)];
    // Continue along the actual destination lane (including circular sectors).
    if (exit && (m.id.startsWith('move-')||m.id.startsWith('corridor-')||m.id.startsWith('round-'))) {
        const length=pathLength(exit.points);
        path.push(...pathSlice(exit.points,0,Math.min(exit.road==='ring'?24:42,length)).slice(1));
    }
    return cleanPath(path);
}
export function participantPath(l:RoadLane,m:Movement,exit:RoadLane|undefined,k:Kind,clearing=false):Point[] {
    const path=vehiclePath(l,m,exit);
    if(clearing) return [...m.points.slice(Math.floor(m.points.length/2)),...path.slice(-1)];
    // The first cyclist of a group has already entered; the follower is behind.
    if(k==='group') return [...m.points.slice(4),...path.slice(-1)];
    if(k==='pedTurn') return [[m.points[0][0]*.9+m.points[1][0]*.1,m.points[0][1]*.9+m.points[1][1]*.1],...m.points.slice(1)];
    return path;
}
export function poseAt(path: Point[], progress: number) {
    const lengths = path.slice(1).map((b,i)=>Math.hypot(b[0]-path[i][0],b[1]-path[i][1]));
    let target=Math.max(0,Math.min(1,progress))*lengths.reduce((a,b)=>a+b,0);
    let i=0; while(i<lengths.length-1 && target>lengths[i]) target-=lengths[i++];
    const a=path[i], b=path[i+1], t=target/lengths[i], x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
    return {x,y,angle:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI-90};
}
export function drawing(s: NetworkExercise, overlay: boolean, order: string[], legacy=false, legacyDrop=false, backgroundOnly=false, networkOverride?:RoadNetwork) {
    const network = networkOverride??buildExercise(s).network, moves = new Map(network.movements.map(m => [m.id, m])), lanes = new Map(network.lanes.map(l => [l.id, l]));
    const prefix=legacy?'legacy':'network';
    let out = `<svg viewBox="-255 -235 510 470" role="group" aria-label="Red de carriles y trayectorias"><defs><marker id="${prefix}-arrow" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#f5f4e3"/></marker></defs><rect x="-255" y="-235" width="510" height="470" fill="#b8cdb2"/>`;
    let signalLayer='';
    const draw = (pts: Point[], stroke: string, width: number, extra = '') => `<polyline points="${line(pts)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
    if (s.layout === 'corridor') {
        const {condition,orientation}=s.corridor!;
        out+=`<g transform="rotate(${90*orientation})" class="corridor-road">`;
        if(condition.startsWith('rail')) {
            out+='<rect x="-47" y="-1935" width="94" height="3870" fill="#485459"/><path d="M0 -1935V-65 M0 65V1935" stroke="#e7e8d9" stroke-dasharray="10 7"/><rect x="-2055" y="-30" width="4110" height="60" fill="#857d70"/>';
            for(let x=-2050;x<2055;x+=15)out+=`<path d="M${x} -25V25" stroke="#504b43" stroke-width="5"/>`;
            out+='<path d="M-2055 -17H2055 M-2055 17H2055" stroke="#d5d9db" stroke-width="4"/><path d="M-45 -65H-1 M1 65H45" stroke="white" stroke-width="3"/>';
            for(const z of [-1,1]){const angle=condition==='railClosed'?0:condition==='railMoving'?35:75;out+=`<g class="rail-barrier" transform="translate(${z*48} ${z*55}) rotate(${z===1?180:0})"><circle r="5" fill="#42464a"/><g transform="rotate(${-angle})"><path d="M0 0H46" stroke="white" stroke-width="7"/><path d="M5 0H42" stroke="#d44438" stroke-width="7" stroke-dasharray="7 6"/></g></g>`;}
            if(condition.startsWith('railJam')){const z=condition==='railJam0'?1:-1;out+=`<rect class="network-jam" x="${z===1?-43:1}" y="${z===1?67:-160}" width="42" height="93" fill="#b45b49" opacity=".8" stroke="white" stroke-dasharray="5 3"/>`;}
        } else if(condition.startsWith('change')) {
            out+='<rect x="-47" y="-1935" width="94" height="3870" fill="#485459" stroke="#e7e8d9" stroke-width="2"/><path d="M0 -1935V1935" stroke="#e7e8d9" stroke-dasharray="10 7"/>';
        } else if(condition==='merge') {
            out+='<path d="M-91 -2135H55V2135H-46V100L-91 0Z" fill="#485459"/><path d="M55 -2135V2135 M-46 100V2135 M-91 -2135V0L-46 100" fill="none" stroke="#e7e8d9" stroke-width="2"/><path d="M0 -2135V2135 M-46 -2135V100" stroke="#e7e8d9" stroke-dasharray="11 8" fill="none"/>';
        } else {
            out+='<path d="M-47 -1935H47V-115L18 -70V70L47 115V1935H-47V115L-18 70V-70L-47 -115Z" fill="#485459" stroke="#e7e8d9" stroke-width="2"/><path d="M0 -1935V-115 M0 115V1935" stroke="#e7e8d9" stroke-dasharray="10 7"/>';
            if(condition.startsWith('work')){
                // Barriers mark the work zone at the two road edges, not the permitted lane.
                for(const x of [-32,32])for(const y of [-73,73])out+=roadworkBarrier(`${legacy?'legacy-':''}work-${x}-${y}`,x,y,0);
            }
        }
        out+='</g>';
        const label=condition.startsWith('rail')?'PASO A NIVEL':condition.startsWith('change')?'CAMBIO DE CARRIL':condition==='merge'?'INCORPORACIÓN':condition.startsWith('work')?'OBRAS':condition.startsWith('slope')?'PENDIENTE 8 %':'ESTRECHAMIENTO';
        out+=`<text x="-240" y="-215" font-size="11" fill="#243b35" font-weight="bold">${label}</text>`;
        for(const m of network.movements){const l=lanes.get(m.fromLane)!,role=Number(m.id.at(-1)),label=condition.startsWith('change')?(role===0?'Cambia de carril':'Carril de destino'):condition==='merge'?(role===0?'Aceleración':'Vía principal'):`Sentido ${role+1}`;const p=l.points[0],a=orientation*Math.PI/2,offset=condition.startsWith('change')?(p[0] * Math.cos(a)+p[1]*Math.sin(a)<0?-65:65):condition==='merge'?(role===0?-37:37):(role===0?-60:60);const x=p[0]+offset*Math.cos(a),y=p[1]+offset*Math.sin(a);out+=`<text x="${x}" y="${y-8}" text-anchor="middle" font-size="10" fill="white" stroke="#485459" stroke-width="3" paint-order="stroke">${label}</text>`;}
    } else if (s.layout === 'cross') {
        if(s.skew)out+='<g transform="matrix(1 0 .30 1 0 0)">';
        const w = crossWidth(s.laneCount);
        out += `<rect x="${-w}" y="${-w}" width="${2 * w}" height="${2 * w}" fill="#485459"/>`;
        for (const d of s.arms) {
            const aw = crossWidth(entryCount(s,d));
            out += `<g transform="rotate(${90 * d})"><rect x="${-aw}" y="-1835" width="${2 * aw}" height="${1835 - w + 1}" fill="${s.unpavedArms?.includes(d)?'#947955':'#485459'}"/><path d="M0 -1835V${-w} M${-aw} -1835V${-w} M${aw} -1835V${-w}" stroke="#e7e8d9" stroke-width="1.5" fill="none"/>${entryCount(s,d) === 2 ? `<path d="M-33 -1835V${-w} M33 -1835V${-w}" stroke="#e7e8d9" stroke-dasharray="9 7" fill="none"/>` : ''}</g>`;
        }
        for(const d of s.blockedExits??[]){const aw=crossWidth(entryCount(s,d));out+=`<g class="network-jam" transform="rotate(${90*d})"><rect x="3" y="${-w-85}" width="${aw-6}" height="75" fill="#b45b49" opacity=".8" stroke="white" stroke-dasharray="5 3"/><text x="${aw/2}" y="${-w-45}" fill="white" font-size="9" text-anchor="middle">RETENCIÓN</text></g>`;}
        for (const d of s.arms) {
            const a = d * Math.PI / 2 - Math.PI / 2;
            out += `<text x="${Math.cos(a) * 212}" y="${Math.sin(a) * 212 + 4}" font-size="11" fill="white" text-anchor="middle" paint-order="stroke" stroke="#485459" stroke-width="3">${DIRNAME[d]}</text>`;
        }
        if(s.skew)out+='</g>';
    }
    else {
        const outside = roundOuterRadius(s.laneCount), inside=s.laneCount===2?59:75;
        out+=roundRoads(s.arms,outside,inside,32,'#485459','#e7e8d9','#b8cdb2',true);
        if(s.laneCount===2) out+='<circle r="92" fill="none" stroke="#e7e8d9" stroke-width="1.5" stroke-dasharray="8 6"/>';
    }
    for (const v of s.vehicles.filter(crossing)) {
        const m=moves.get(v.movementId)!,d=Number(m.id.split('-')[1]),w=crossWidth(entryCount(s,d)),y=-crossWidth(s.laneCount)-28;
        const mark=kind(v)==='ped'?Array.from({length:Math.floor(2*w/11)},(_,i)=>`<rect x="${-w+i*11}" y="${y-8}" width="6" height="16" fill="#fff"/>`).join(''):kind(v)==='cycle'?`<path d="M${-w} ${y-8}H${w} M${-w} ${y+8}H${w}" stroke="white" stroke-width="3" stroke-dasharray="6 5"/>`:'';
        out+=`${s.skew?'<g transform="matrix(1 0 .30 1 0 0)">':''}<g transform="rotate(${90*d})" data-crossing="${v.id}">${mark}</g>${s.skew?'</g>':''}`;
    }
    for (const v of s.vehicles.filter(v=>kind(v)==='tram')) {
        const m=moves.get(v.movementId)!,l=lanes.get(m.fromLane)!,exit=lanes.get(m.toLane)!;
        const a=l.points[0], b=exit.points.at(-1)!,dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);
        for(const z of [-6,6])out+=draw([[a[0]-z*dy/n,a[1]+z*dx/n],[b[0]-z*dy/n,b[1]+z*dx/n]],'#cbd0d1',1.8);
    }
    for (const l of network.lanes) {
        if(l.road.startsWith('crossing-'))continue;
        const p = l.points, length=pathLength(p);
        const occupied=s.vehicles.some(v=>{const m=moves.get(v.movementId)!;return m.fromLane===l.id||m.toLane===l.id;});
        if(s.layout==='cross') {
            const mid=Math.floor((p.length-1)/2),a=p[mid],b=p[mid+1];
            const t:Point=[a[0]*.5+b[0]*.5,a[1]*.5+b[1]*.5],u:Point=[a[0]*.38+b[0]*.62,a[1]*.38+b[1]*.62];
            const mark=[t,u];
            out+=draw(pathSlice(mark,0,Math.max(0,pathLength(mark)-5)),'#f5f4e3',1.8,'class="lane-direction"');
            out+=arrowHead(mark,'#f5f4e3',7,4,'class="lane-direction-head"',false);
        } else if(s.layout==='corridor'||!occupied&&length>=20){
            const mid=s.layout==='corridor'?(l.id.startsWith('corridor-in-')?14:length-14):length/2;
            const mark=pathSlice(p,Math.max(0,mid-8),Math.min(length,mid+8));
            out+=draw(pathSlice(mark,0,pathLength(mark)-5),'#f5f4e3',1.8,'class="lane-direction"');
            out+=arrowHead(mark,'#f5f4e3',7,4,'class="lane-direction-head"',false);
        }
        if (overlay)
            out += draw(p, '#71dcb1', 2, 'stroke-dasharray="5 5"');
        if (l.id.startsWith('in-')) {
            const end = p.at(-1)!;
            const prev = p[0];
            const dx = end[0] - prev[0], dy = end[1] - prev[1], norm = Math.hypot(dx, dy);
            const entry=s.entries.find(e=>l.id===`in-${e.dir}-${e.lane}`);
            if(entry?.temporaryClosed) {
                const angle=Math.atan2(dy,dx)*180/Math.PI-90;
                if(s.layout==='cross')out+=roadworkBarrier(`cross-${entry.dir}-${entry.lane}`,end[0],end[1],angle).replace('class="roadwork-barrier"','class="network-closure"');
                else out+=`<g class="network-closure" transform="translate(${end[0]} ${end[1]}) rotate(${angle})"><rect x="-13" y="-5" width="26" height="10" fill="white"/><defs><clipPath id="closure-clip-${entry.dir}-${entry.lane}"><rect x="-13" y="-5" width="26" height="10"/></clipPath></defs><path class="barrier-stripes" clip-path="url(#closure-clip-${entry.dir}-${entry.lane})" d="M-12 4L-5 -4 M-3 4L4 -4 M6 4L13 -4" stroke="#c33b32" stroke-width="5"/><rect x="-13" y="-5" width="26" height="10" fill="none" stroke="#4a3030"/></g>`;
            }
            const index=s.entries.findIndex(e=>l.id===`in-${e.dir}-${e.lane}`);
            if(index>=0){
                // A generous transparent target along the lane, beneath vehicles.
                if(!(legacy&&s.layout==='cross'))out+=`<path class="network-entry-target" data-network-entry="${index}" d="M${prev.join(' ')} L${end.join(' ')}" stroke="transparent" stroke-width="25" fill="none" tabindex="0" role="button" aria-label="Editar acceso ${s.entries[index].dir+1}, carril ${s.entries[index].lane+1}"/>`;
                // Single symbols are centered at the lane end. When both are present,
                // the light is slightly upstream, and the sign is at the line.
                const distance=l.control.sign!=='none'&&l.control.light!=='none'?2:9;
                const symbol=signal(end[0] - dx / norm * distance, end[1] - dy / norm * distance, l.control.sign, l.control.light, dx/norm,dy/norm,index);
                signalLayer += legacy&&s.layout==='cross'?symbol.replace('data-network-signal=','data-legacy-signal='):symbol;
            }
        }
    }
    if (overlay) {
        for (const m of network.movements)
            out += draw(m.points, '#9be9cb', 1.6, 'opacity=".7"');
        for (const n of network.nodes)
            out += `<circle cx="${n.point[0]}" cy="${n.point[1]}" r="3" fill="white" stroke="#20584b"/>`;
    }
    if(backgroundOnly)return out+signalLayer+officerSymbol(s.agent??'none')+'</svg>';
    let cars = '', routeOutlines='', routeArrows='', routeHeads='';
    for (const v of s.vehicles) {
        const m = moves.get(v.movementId)!, l = lanes.get(m.fromLane)!;
        let path=participantPath(l,m,lanes.get(m.toLane),kind(v),s.sequence?.type==='clearing'&&s.sequence.vehicle===v.id);
        // Historical roundabout exercises also show the first exit after the local encounter.
        if(legacy&&s.layout==='round'&&m.toLane.startsWith('ring-')){
            const ring=lanes.get(m.toLane)!,next=s.arms[(Number(m.toLane.split('-')[1])+s.arms.length-1)%s.arms.length];
            const departure=moves.get(`round-${next}-exit`)!;
            const exit=lanes.get(departure.toLane)!;
            path=cleanPath([...pathSlice(path,0,pathLength(path)-Math.min(24,pathLength(ring.points))),...ring.points,...displayMovement(ring,departure,exit).slice(1),...pathSlice(exit.points,0,Math.min(42,pathLength(exit.points))).slice(1)]);
        }
        const pose=poseAt(path,0), start:Point=[pose.x,pose.y];
        const c = colors[v.id.charCodeAt(0) - 65];
        const marker = `${prefix}-route-${v.id}`;
        out += `<defs><marker id="${marker}" markerUnits="userSpaceOnUse" markerWidth="15" markerHeight="13" refX="13" refY="6.5" orient="auto"><path d="M1 1L13 6.5L1 12Z" fill="${c}" stroke="#faf8eb" stroke-width="1.1" stroke-linejoin="round"/></marker></defs>`;
        const peers=s.vehicles.filter(w=>moves.get(w.movementId)?.toLane===m.toLane).map(w=>w.id).sort();
        const shared=peers.length>1&&(s.layout==='corridor'||s.layout==='round');
        const opposing=s.layout==='corridor'&&s.vehicles.length===2&&!s.corridor!.condition.startsWith('rail')&&!s.corridor!.condition.startsWith('change')&&s.corridor!.condition!=='merge';
        // Stagger tips on a shared exit without shifting either trajectory off its lane.
        const step=s.layout==='round'?Math.min(14,24/Math.max(1,peers.length-1)):18;
        const visible=shared?pathSlice(path,0,pathLength(path)-(peers.length-1-peers.indexOf(v.id))*step):path;
        // Only the arrowhead reaches the tip, in all layouts.
        const bodyPath=pathSlice(visible,0,Math.max(0,pathLength(visible)-9));
        const outline=draw(bodyPath, '#faf8eb', 5.2, 'opacity=".84" pointer-events="none"'+(s.layout==='cross'?` data-cross-route-outline="${v.id}"`:''));
        const dash=shared?`7 ${7*(peers.length-1)}`:opposing?'7 7':'7 4',phase=shared?(peers.indexOf(v.id)*7-pathLength(path)):opposing?-distanceAtPoint(path,[0,0]):0;
        const arrow=draw(bodyPath, c, 3.1, `data-network-route="${v.id}" stroke-dasharray="${dash}" stroke-dashoffset="${phase}"  pointer-events="none"`);
        routeHeads+=arrowHead(visible,c,12,5.5,`data-route-head="${v.id}"`,true);
        routeOutlines+=outline;routeArrows+=arrow;
        if(legacy)routeOutlines+=draw(path,'none',0,`id="route-${v.id}" pointer-events="none"${s.layout==='cross'?` data-stop-distance="${distanceAtPoint(path,l.points.at(-1)!)}"`:''}`);
        const angle = pose.angle;
        const k=kind(v), custom= k==='ped'||k==='pedTurn'?pedestrianSymbol(c):specialVehicleSymbol(k,c)??(k==='tram'?`<g class="tram-symbol"><rect x="-11" y="-32" width="22" height="64" rx="5" fill="${c}" stroke="white"/><path d="M-8 -21 H8 M-8 0 H8 M-8 21 H8" stroke="#263b3c" stroke-width="5"/></g>`:k==='truck'?`<g class="truck-symbol"><rect x="-12" y="-30" width="24" height="60" rx="4" fill="${c}" stroke="white"/><rect x="-10" y="-27" width="20" height="37" fill="#e6e9e1"/><rect x="-10" y="16" width="20" height="10" fill="#243f45"/></g>`:undefined);
        const body=custom??`<rect ${legacy&&s.layout==='cross'?'class="carbody" ':''}x="-10" y="-20" width="20" height="40" rx="5" fill="${c}" stroke="#24383a" stroke-width="1.5"/><path d="M-7 -11H7L6 -4H-6Z M-6 7H6L7 12H-7Z" fill="#263a43"/><path d="M-7 17h4 m6 0h4" stroke="#fff4cb" stroke-width="2.5"/>`;
        cars += `<g ${legacy?`id="svg-${v.id}" data-car="${v.id}"`:`data-network-car="${v.id}"`} class="svgcar" tabindex="0" role="button" aria-label="Seleccionar ${KINDS[k]} ${v.id}" aria-pressed="${order.includes(v.id)}" transform="translate(${start[0]} ${start[1]})"><g ${legacy?`id="body-${v.id}"`:"data-network-body"} transform="rotate(${angle})">${body}</g><g class="participant-id" transform="${custom?(['ambulance','urgent'].includes(k)?'translate(46 -40)':'translate(36 -35)'):''}"><circle r="9" fill="${c}" stroke="white"/><text y="4" text-anchor="middle" fill="${v.id === 'C' ? '#222' : 'white'}" font-size="11" font-weight="bold">${v.id}</text></g>${order.includes(v.id) ? `<circle cx="15" cy="-15" r="8" fill="white"/><text x="15" y="-12" text-anchor="middle" font-size="10" font-weight="bold">${order.indexOf(v.id) + 1}</text>` : ''}</g>`;
    }
    let drops='';
    if(legacyDrop&&s.layout==='cross')for(const d of s.arms){
        if(s.vehicles.some(v=>!crossing(v)&&moves.get(v.movementId)?.fromLane===`in-${d}-0`))continue;
        drops+=`<g transform="rotate(${90*d})"><rect data-road-drop="${d}" x="-49" y="-185" width="47" height="80" rx="8" fill="white" fill-opacity=".12" stroke="white" stroke-dasharray="5 5"/><text x="-25" y="-143" text-anchor="middle" fill="white" font-size="11" pointer-events="none">Mover aquí</text></g>`;
    }
    return out + routeOutlines + routeArrows + routeHeads + signalLayer + officerSymbol(s.agent??'none') + drops + cars + '</svg>';
}
