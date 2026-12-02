/* Motor educativo: sin dependencias ni acceso a DOM. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Cruces=api;})(globalThis,function(){
'use strict';
const DIR=['N','E','S','O'], DIRNAME=['Norte','Este','Sur','Oeste'];
const TURNS={straight:'De frente',right:'Derecha',left:'Izquierda'};
const SIGNS={none:'Sin señal',stop:'STOP',yield:'Ceda el paso',priority:'Calzada con prioridad'};
const LIGHTS={none:'Sin semáforo',off:'Apagado',green:'Verde',red:'Rojo',amber:'Amarillo fijo',flash:'Amarillo intermitente',redRight:'Rojo + flecha verde derecha'};
const COLORS=['#246bd7','#dc524b','#e6a51a','#8957c6','#087f79'];
const KINDS={car:'Coche',bike:'Bicicleta',ambulance:'Ambulancia (sin servicio urgente)',urgent:'Ambulancia (urgencia, luz y sirena)',ped:'Peatón',cycle:'Ciclista en paso ciclista',pedTurn:'Peatón sin paso señalizado',moto:'Motocicleta',tram:'Tranvía',group:'Grupo de ciclistas (primero ya en el cruce)'};
const kind=c=>c.kind||'car';const crossing=c=>['ped','cycle','pedTurn'].includes(kind(c));
const activeLight=c=>!['none','off'].includes(c.light);
const twoLanes=s=>s.lanes===2;
const lane=c=>c.lane||0;
const isRound=s=>[1,2].includes(s.round);
const agent=s=>s.agent||'none';
const mod=n=>(n+4)%4;
const destination=(d,t)=>mod(d+({straight:2,right:3,left:1}[t]));
const rotate=([x,y],d)=>{for(let i=0;i<d;i++)[x,y]=[-y,x];return [x,y];};
const fmt=p=>p.map(x=>Math.round(x*100)/100).join(' ');
function geometry(d,t){
  const base=t==='straight'?[[-22,-65],[-22,-22],[-22,22],[-22,65]]:t==='right'?[[-22,-65],[-22,-39],[-39,-22],[-65,-22]]:[[-22,-65],[-22,-9],[9,22],[65,22]];
  const pts=base.map(p=>rotate(p,d));const start=rotate([-22,-155],d),end=rotate([22,-180],destination(d,t));
  const samples=Array.from({length:61},(_,i)=>{let u=i/60,v=1-u;return [0,1].map(k=>v*v*v*pts[0][k]+3*v*v*u*pts[1][k]+3*v*u*u*pts[2][k]+u*u*u*pts[3][k]);});
  return {start,end,samples,path:`M ${fmt(start)} L ${fmt(pts[0])} C ${fmt(pts[1])} ${fmt(pts[2])} ${fmt(pts[3])} L ${fmt(end)}`};
}
// Two-lane geometry is deliberately restricted to straight movements and marked lanes.
function straightLane(c){const x=lane(c)===1?-49:-17;const start=rotate([x,-172],c.dir),end=rotate([x,180],c.dir);return {start,end,angle:90*c.dir,path:`M ${fmt(start)} L ${fmt(end)}`};}
function conflict(a,b,s={}){if(twoLanes(s))return a.dir%2!==b.dir%2; if(isRound(s)&&s.roundMode==='multi')return a.id===s.cars[1].id||b.id===s.cars[1].id;if(crossing(a)||crossing(b)){const x=crossing(a)?a:b,y=x===a?b:a;return !crossing(y)&&(y.dir===x.dir||destination(y.dir,y.turn)===x.dir);}if(isRound(s))return true;if(destination(a.dir,a.turn)===destination(b.dir,b.turn))return true;const x=geometry(a.dir,a.turn).samples,y=geometry(b.dir,b.turn).samples;return x.some(p=>y.some(q=>(p[0]-q[0])**2+(p[1]-q[1])**2<24**2));}
const control=(sign='none',light='none')=>({sign,light});
function make({title='Cruce personalizado',description='',missing=null,cars=[],signs={},lights={},unpaved=[],agent='none',skew=false,round=0,roundMode='entry'}={}){return {title,description,missing,agent,skew,round,roundMode,cars:cars.map((c,i)=>({id:String.fromCharCode(65+i),dir:c[0],turn:c[1]||'straight',kind:c[2]||'car'})),controls:DIR.map((_,i)=>({...control(signs[i]||'none',lights[i]||'none'),unpaved:unpaved.includes(i)}))};}
function roundCase(lanes=1,d=0,mode='entry'){if(lanes===2&&mode==='change')return make({title:'Cambio de carril en una glorieta',description:'A circula por el carril interior y quiere pasar al exterior. B circula por el exterior y se aproxima a la zona de cambio; A debe respetar su prioridad.',round:2,roundMode:'change',cars:[[d,'right'],[mod(d+1),'straight']]});return make({title:`Glorieta de ${lanes===1?'un carril':'dos carriles'}`,description:'El vehículo A va a entrar; B ya circula por el carril exterior y continúa por él hasta la siguiente salida. Ambos coinciden en la entrada de A.',round:lanes,cars:[[d,'right'],[mod(d+1),'straight']],signs:{[d]:'yield'}});}
function route(c,s){if(twoLanes(s))return straightLane(c);if(isRound(s)&&s.roundMode==='multi'){
 const d=s.cars[0].dir,r=s.round===2?90:78,q=p=>fmt(rotate(p,d));
 if(c.id===s.cars[1].id){const start=rotate([r,0],d),end=rotate([180,22],d);return {start,end,angle:180+90*d,path:`M ${fmt(start)} A ${r} ${r} 0 0 0 ${q([0,-r])} A ${r} ${r} 0 0 0 ${q([-r,0])} A ${r} ${r} 0 0 0 ${q([0,r])} A ${r} ${r} 0 0 0 ${q([Math.sqrt(r*r-22*22),22])} Q ${q([r,22])} ${fmt(end)}`};}
 const entry=c.id===s.cars[0].id?d:mod(d+2),g=roundCase(s.round,entry);return route(g.cars[0],g);
 }if(kind(c)==='group'){const g=geometry(c.dir,'straight');return {...g,start:rotate([-22,-45],c.dir),path:`M ${fmt(rotate([-22,-45],c.dir))} L ${fmt(g.end)}`,angle:90*c.dir};}if(crossing(c)){const start=rotate([-80,-110],c.dir),end=rotate([80,-110],c.dir);return {start,end,path:`M ${fmt(start)} L ${fmt(end)}`,angle:c.dir*90-90};}if(isRound(s)){const d=s.cars[0].dir,r=s.round===2?90:78;if(s.roundMode==='change'){const a=c.id===s.cars[0].id,base=a?[62,0]:[85,30],start=rotate(base,d),q=([x,y])=>fmt(rotate([x,y],d));const path=a?`M ${fmt(start)} C ${q([62,-22])} ${q([78,-40])} ${q([64,-64])} A 90 90 0 0 0 ${q([0,-90])} A 90 90 0 0 0 ${q([-87,-22])} L ${q([-180,-22])}`:`M ${fmt(start)} A 90 90 0 0 0 ${q([0,-90])} A 90 90 0 0 0 ${q([-87,-22])} L ${q([-180,-22])}`;return {start,end:rotate([-180,-22],d),angle:180+90*d+(a?0:-20),path};}const exit=[-Math.sqrt(r*r-22*22),-22],merge=[-28,-Math.sqrt(r*r-28*28)];const pts=c.id===s.cars[0].id?{start:[-22,-178],path:[[-22,-125],merge,exit,[-180,-22]],entry:true}:{start:[r,0],path:[[0,-r],exit,[-180,-22]],entry:false};const q=pts.path.map(x=>fmt(rotate(x,d))),start=rotate(pts.start,d);return {start,end:rotate([-180,-22],d),angle:pts.entry?d*90:d*90+180,path:pts.entry?`M ${fmt(start)} L ${q[0]} Q ${q[0]} ${q[1]} A ${r} ${r} 0 0 0 ${q[2]} Q ${q[2]} ${q[3]}`:`M ${fmt(start)} A ${r} ${r} 0 0 0 ${q[0]} A ${r} ${r} 0 0 0 ${q[1]} Q ${q[1]} ${q[2]}`};}return {...geometry(c.dir,c.turn),angle:90*c.dir};}

function validate(s){if(!s||!Array.isArray(s.cars)||!Array.isArray(s.controls)||s.controls.length!==4||s.cars.length<(s.phasePlan?1:2)||s.cars.length>5||!(s.missing===null||Number.isInteger(s.missing)&&s.missing>=0&&s.missing<4))return 'El cruce necesita entre dos y cinco participantes y accesos válidos.';
 if(!['none','ns','ew','all'].includes(agent(s))||![undefined,0,1,2].includes(s.round)||![undefined,true,false].includes(s.skew))return 'Configuración de cruce no reconocida.';
 if(s.controls.some(c=>!c||!Object.hasOwn(SIGNS,c.sign)||!Object.hasOwn(LIGHTS,c.light)||![undefined,true,false].includes(c.unpaved)))return 'Señalización no reconocida.';
 if(s.cars.some(c=>!c||!Object.hasOwn(KINDS,kind(c))||!(/^[A-E]$/).test(c.id)||!Number.isInteger(c.dir)||c.dir<0||c.dir>3||!Object.hasOwn(TURNS,c.turn)||c.dir===s.missing||!crossing(c)&&destination(c.dir,c.turn)===s.missing))return 'Hay un participante o trayectoria que no existe en este cruce.';
 const vehicles=s.cars.filter(c=>!crossing(c)),walkers=s.cars.filter(crossing);
 if(![undefined,1,2].includes(s.lanes)||![undefined,true,false].includes(s.phasePlan)||s.blockedExits!==undefined&&(!Array.isArray(s.blockedExits)||s.blockedExits.some(d=>!Number.isInteger(d)||d<0||d>3||d===s.missing)))return 'Configuración de carriles, fases o retenciones no válida.';
 if(s.cars.some(c=>![undefined,0,1].includes(c.lane)||!twoLanes(s)&&lane(c)!==0))return 'Carril no válido.';
 if(twoLanes(s)&&(isRound(s)||s.skew||s.missing!==null||s.phasePlan||s.blockedExits?.length||agent(s)!=='none'||s.cars.some(c=>kind(c)!=='car'||c.turn!=='straight')||s.controls.some(c=>c.unpaved||!['none','off','green','red'].includes(c.light))))return 'Dos carriles: solo cruce de cuatro accesos, coches de frente, señales verticales o fases verde/rojo.';
 if(s.phasePlan&&(s.missing!==null||isRound(s)||walkers.length||s.cars.some(c=>!['car','moto'].includes(kind(c)))||agent(s)!=='none'||s.blockedExits?.length||s.controls.some(c=>!['green','red'].includes(c.light))||s.controls.some((c,d)=>c.light!==s.controls[mod(d+2)].light||c.light===s.controls[mod(d+1)].light)))return 'Las fases sucesivas requieren verde y rojo por ejes, sin otros condicionantes.';
 if(s.blockedExits?.length&&(isRound(s)||walkers.length||s.cars.some(c=>!['car','moto'].includes(kind(c)))||agent(s)!=='none'))return 'Retenciones: solo coches y motocicletas en cruces ordinarios, sin agentes ni pasos transversales.';
 const specials=vehicles.filter(c=>['tram','group'].includes(kind(c)));
 if(specials.length&&(specials.length!==1||specials[0].turn!=='straight'||walkers.length||isRound(s)||s.skew||agent(s)!=='none'||s.controls.some(c=>activeLight(c)||c.sign!=='none'||c.unpaved)||vehicles.some(c=>!['car','moto','tram','group'].includes(kind(c)))))return 'Tranvía o grupo: un solo participante especial, de frente, sin señalización ni otros usuarios especiales.';
 if(walkers.some(c=>kind(c)==='pedTurn')&&(!vehicles.some(c=>c.turn!=='straight'&&destination(c.dir,c.turn)===walkers[0].dir)||vehicles.some(c=>c.dir===walkers[0].dir||c.turn==='straight'&&destination(c.dir,c.turn)===walkers[0].dir)))return 'Peatón sin paso: solo un cruce de la vía a la que giran los vehículos; sin otros movimientos que lo intercepten.';

 if(new Set(vehicles.map(c=>`${c.dir}:${lane(c)}`)).size!==vehicles.length||new Set(s.cars.map(c=>c.id)).size!==s.cars.length||walkers.length>1)return 'Solo se admite un vehículo por carril de acceso y un usuario en un paso transversal.';
 if(isRound(s)&&s.roundMode==='multi'){const [a,b,c]=s.cars;if(s.cars.length!==3||s.missing!==null||s.skew||s.phasePlan||s.blockedExits?.length||agent(s)!=='none'||s.cars.some(c=>kind(c)!=='car')||b.dir!==mod(a.dir+1)||c.dir!==mod(a.dir+2)||a.turn!=='right'||b.turn!=='straight'||c.turn!=='right'||s.controls.some((ctrl,d)=>activeLight(ctrl)||ctrl.unpaved||([a.dir,c.dir].includes(d)?!['none','stop','yield'].includes(ctrl.sign):ctrl.sign!=='none')))return 'Glorieta de tres coches: dos entradas opuestas y un vehículo en el exterior que pasa por ambas.';return null;}
 if(isRound(s)){if(![undefined,'entry','change'].includes(s.roundMode)||s.roundMode==='change'&&(s.round!==2||s.controls.some(c=>c.sign!=='none'))||s.missing!==null||s.skew||s.cars.length!==2||s.cars.some(c=>kind(c)!=='car')||s.cars[1].dir!==mod(s.cars[0].dir+1)||s.cars[0].turn!=='right'||s.cars[1].turn!=='straight'||agent(s)!=='none'||s.controls.some(c=>activeLight(c)||c.unpaved)||!['none','yield','stop'].includes(s.controls[s.cars[0].dir].sign)||s.controls.some((c,i)=>i!==s.cars[0].dir&&c.sign!=='none'))return 'Glorieta: se admite el caso de entrada y vehículo en carril exterior, sin semáforos ni agente.';return null;}
 const dirs=[0,1,2,3].filter(d=>d!==s.missing),greens=dirs.filter(i=>s.controls[i].light==='green');
 if(greens.some(i=>greens.some(j=>mod(i-j)%2===1)))return 'Hay luces verdes circulares en accesos perpendiculares. Esta fase no está contemplada.';
 const active=dirs.filter(i=>activeLight(s.controls[i]));
 if(dirs.some(d=>dirs.includes(mod(d+2))&&!!s.controls[d].unpaved!==!!s.controls[mod(d+2)].unpaved))return 'En este modelo, los dos accesos de una misma vía deben tener la misma superficie.';
 if(active.length&&active.length!==dirs.length)return 'Si hay semáforos activos, define todos los accesos.';
 if(walkers.length&&(active.length||agent(s)!=='none'||vehicles.some(c=>kind(c)==='urgent')))return 'Los pasos transversales se modelan sin semáforos, agente ni servicio urgente.';
 if(walkers.length&&vehicles.some(c=>kind(c)==='bike')&&kind(walkers[0])==='cycle')return 'No se modelan conflictos entre dos ciclistas en un paso ciclista.';
 if(vehicles.some(c=>kind(c)==='urgent')&&(vehicles.filter(c=>kind(c)==='urgent').length>1||active.length||s.controls.some(c=>c.sign!=='none'||c.unpaved)))return 'Servicio urgente: un solo vehículo prioritario, sin semáforos ni señales verticales ni vías sin pavimentar; puede haber agente.';
 if(dirs.some(d=>s.controls[d].light==='redRight'&&dirs.some(j=>j!==d&&!['red','green'].includes(s.controls[j].light))))return 'La flecha complementaria se modela con el resto de semáforos en rojo o verde circular.';
 return null;
}
function effective(c,car,s){if(crossing(car))return 'normal';if(agent(s)!=='none')return agent(s)==='all'||car.dir%2!==(agent(s)==='ns'?0:1)?'blocked':'agent';if(c.light==='redRight')return car.turn==='right'?'arrow':'blocked';if(['red','amber'].includes(c.light))return 'blocked';if(c.light==='green')return 'green';if(c.light==='flash')return 'flash';return 'normal';}
function pair(a,b,s){const ca=s.controls[a.dir],cb=s.controls[b.dir],ea=effective(ca,a,s),eb=effective(cb,b,s),opposite=mod(a.dir-b.dir)===2;
 const before=(x,y,why,ref)=>({from:x.id,to:y.id,why,ref});
 const ambiguous=why=>({a:a.id,b:b.id,why});
 if(isRound(s)&&s.roundMode==='multi'){const x=s.cars[1],y=a.id===x.id?b:a;return before(x,y,'El coche que ya circula por la glorieta debe pasar por esta entrada sin verse obligado a frenar.','Art. 57.1.c');}
 if(kind(a)==='tram'||kind(b)==='tram'){const x=kind(a)==='tram'?a:b;return before(x,x===a?b:a,'En una intersección sin señalización, el vehículo sobre raíles tiene prioridad.','Art. 57.1.b');}
 if(kind(a)==='group'||kind(b)==='group'){const x=kind(a)==='group'?a:b;return before(x,x===a?b:a,'El primer ciclista ya ha iniciado el cruce: hay que respetar el paso del grupo.','Art. 64.2.c');}
 if(isRound(s)&&s.roundMode==='change')return before(s.cars[1],s.cars[0],'El cambio de carril debe respetar la prioridad del vehículo que ya circula por el carril exterior.','Art. 74.2');
 if(isRound(s))return before(s.cars[1],s.cars[0],'El vehículo que circula por la glorieta tiene prioridad frente al que pretende entrar.','Art. 57.1.c');
 if(crossing(a)||crossing(b)){const x=crossing(a)?a:b,y=x===a?b:a;return kind(x)==='pedTurn'?before(x,y,'Al girar hacia otra vía hay que dejar pasar a los peatones que la cruzan aunque no exista paso señalizado.','Art. 65.1.b'):before(x,y,kind(x)==='ped'?'Paso de peatones señalizado: debe dejar pasar al peatón.':'Paso para ciclistas señalizado: debe dejar pasar al ciclista.',kind(x)==='ped'?'Art. 65.1.a':'Art. 64.2.a');}
 if(kind(a)==='urgent'||kind(b)==='urgent'){const x=kind(a)==='urgent'?a:b,y=x===a?b:a;return before(x,y,'Servicio urgente con luz y sirena; los demás facilitan el paso, una vez comprobada la seguridad.','Arts. 67–69');}
 if((kind(a)==='bike')!==(kind(b)==='bike')){const bike=kind(a)==='bike'?a:b,motor=bike===a?b:a;if(motor.turn!=='straight'){if(agent(s)==='none'&&[ca,cb].every(c=>!activeLight(c)&&c.sign==='none'&&!c.unpaved))return before(bike,motor,'El vehículo a motor gira para entrar en otra vía y tiene un ciclista próximo cuya trayectoria interfiere.','Art. 64.2.b');return ambiguous('Giro con ciclista próximo y señalización o superficie especial: esta combinación queda fuera del modelo.');}}
 if(ea==='arrow'||eb==='arrow'){const x=ea==='arrow'?a:b,y=x===a?b:a;if(ea==='arrow'&&eb==='arrow'||destination(x.dir,x.turn)!==destination(y.dir,y.turn))return ambiguous('Flecha complementaria con conflicto distinto de una incorporación al mismo carril: fuera del modelo.');return before(y,x,'La flecha verde complementaria permite girar con precaución y obliga a dejar pasar a quien circula por el carril de incorporación.','Anexo I, 4.2.g');}
 if(ea==='agent'&&eb==='agent'){if(opposite){if(a.turn==='left'&&b.turn!=='left')return before(b,a,'El giro a la izquierda debe respetar al sentido contrario.','Art. 74.1');if(b.turn==='left'&&a.turn!=='left')return before(a,b,'El giro a la izquierda debe respetar al sentido contrario.','Art. 74.1');}return ambiguous('El agente permite ambos movimientos, pero el modelo no determina su precedencia.');}

 if(ea==='green'&&eb==='flash')return before(a,b,'Luz verde frente a amarillo intermitente.','Anexo I, 4.2');
 if(eb==='green'&&ea==='flash')return before(b,a,'Luz verde frente a amarillo intermitente.','Anexo I, 4.2');
 const yieldSign=c=>['stop','yield'].includes(c.sign);
 if(ea!=='green'&&eb!=='green'){
   if(!opposite){
     if(yieldSign(ca)&&!yieldSign(cb))return before(b,a,`${SIGNS[ca.sign]} en el acceso de ${a.id}: debe ceder a la vía preferente.`,'Art. 56');
     if(yieldSign(cb)&&!yieldSign(ca))return before(a,b,`${SIGNS[cb.sign]} en el acceso de ${b.id}: debe ceder a la vía preferente.`,'Art. 56');
     if(ca.sign==='priority'&&cb.sign==='none')return before(a,b,'Calzada con prioridad señalizada.','Art. 56.4');
     if(cb.sign==='priority'&&ca.sign==='none')return before(b,a,'Calzada con prioridad señalizada.','Art. 56.4');
     if(ca.sign==='priority'||cb.sign==='priority'||(yieldSign(ca)&&yieldSign(cb)))return ambiguous('La señalización de ambos accesos no identifica inequívocamente una vía preferente en el modelo.');
     if(ea==='flash'||eb==='flash')return ambiguous('Con amarillo intermitente sin prioridad señalizada, el modelo no decide este conflicto.');
   }else if(yieldSign(ca)!==yieldSign(cb)||((ca.sign==='priority')!==(cb.sign==='priority')&&!yieldSign(ca)&&!yieldSign(cb)))return ambiguous('Accesos opuestos con señalización diferente: falta información sobre la vía preferente.');
 }
 if(!opposite&&ea==='normal'&&eb==='normal'&&ca.sign==='none'&&cb.sign==='none'&&!!ca.unpaved!==!!cb.unpaved)return ca.unpaved?before(b,a,'La vía pavimentada tiene prioridad frente a la no pavimentada.','Art. 57.1.a'):before(a,b,'La vía pavimentada tiene prioridad frente a la no pavimentada.','Art. 57.1.a');
 if(opposite){if(a.turn==='left'&&b.turn!=='left')return before(b,a,`${a.id} gira a la izquierda y debe permitir el paso al vehículo de sentido contrario.`,'Art. 74.1');if(b.turn==='left'&&a.turn!=='left')return before(a,b,`${b.id} gira a la izquierda y debe permitir el paso al vehículo de sentido contrario.`,'Art. 74.1');return ambiguous('Las trayectorias se interfieren y no se ha establecido una precedencia inequívoca.');}
 if(ea==='green'||eb==='green')return ambiguous('La fase semafórica no permite determinar este conflicto.');
 return b.dir===mod(a.dir-1)?before(b,a,`${b.id} se aproxima por la derecha de ${a.id}.`,'Art. 57.1'):before(a,b,`${a.id} se aproxima por la derecha de ${b.id}.`,'Art. 57.1');
}
function solve(s){const error=validate(s);if(error)return {error};const blocked=[],allowed=[],edges=[],unknown=[],stops=[];
 for(const c of s.cars){const ctrl=s.controls[c.dir];if(!crossing(c)&&s.blockedExits?.includes(destination(c.dir,c.turn)))blocked.push({id:c.id,why:'Salida ocupada: no debe entrar si puede obstruir el cruce (art. 59.1).'});else if(effective(ctrl,c,s)==='blocked')blocked.push({id:c.id,why:agent(s)!=='none'?'El agente ordena detenerse (prevalece sobre las otras señales).':ctrl.light==='red'||ctrl.light==='redRight'?'Luz roja: el movimiento no está autorizado.':'Amarillo fijo: debe detenerse (puede hacerlo con seguridad en este ejercicio).'});else{allowed.push(c);if(!crossing(c)&&agent(s)==='none'&&ctrl.sign==='stop'&&!['green','arrow'].includes(effective(ctrl,c,s)))stops.push(c.id);}}
 for(let i=0;i<allowed.length;i++)for(let j=i+1;j<allowed.length;j++){let a=allowed[i],b=allowed[j];if(conflict(a,b,s)){const r=pair(a,b,s);if(r.from)edges.push(r);else unknown.push(r);}}
 const orders=[];function visit(prefix,remaining){if(!remaining.length){orders.push(prefix);return;}for(const x of remaining){if(edges.every(e=>e.to!==x||prefix.includes(e.from)))visit([...prefix,x],remaining.filter(v=>v!==x));}}
 visit([],allowed.map(c=>c.id));const status=unknown.length?'uncertain':orders.length?'solved':'cycle';return {status,allowed:allowed.map(c=>c.id),blocked,edges,unknown,stops,orders:status==='solved'?orders:[]};}
function check(result,order,choice){if(result.error)return false;if(choice==='uncertain')return ['cycle','uncertain'].includes(result.status);return result.status==='solved'&&result.orders.some(o=>o.length===order.length&&o.every((x,i)=>x===order[i]));}
function multiRound(lanes=1,d=0){return make({title:'Dos entradas a una glorieta',description:'B ya circula por el exterior y se aproxima a ambas entradas. A y C quieren entrar desde accesos opuestos y tomar su primera salida. Considera el paso completo de B antes de la incorporación.',round:lanes,roundMode:'multi',cars:[[d,'right'],[mod(d+1),'straight'],[mod(d+2),'right']],signs:{[d]:'yield',[mod(d+2)]:'yield'}});}
function laneCase(d=0,other=true){const s=make({title:'Dos carriles de frente',description:'Cruce con dos carriles por sentido. Todos siguen de frente sin cambiar de carril; las flechas de carril solo permiten continuar recto.',cars:other?[[d],[d],[mod(d+1)]]:[[d],[d]],signs:other?{[mod(d+1)]:'yield',[mod(d+3)]:'yield'}:{}});s.lanes=2;s.cars[1].lane=1;return s;}
function phaseCase(d=0){const s=make({title:'Semáforos en dos fases',description:'Resuelve la fase actual. Después de que hayan salido todos los participantes autorizados, podrás cambiar a la siguiente fase, sin solapar verdes.',cars:[[d],[mod(d+1)],[mod(d+2)]],lights:Object.fromEntries(DIR.map((_,i)=>[i,i%2===d%2?'green':'red']))});s.phasePlan=true;return s;}
function nextPhase(s){const r=solve(s);if(!s.phasePlan||r.status!=='solved'||!r.blocked.length)return null;const t=structuredClone(s);t.cars=t.cars.filter(c=>r.blocked.some(b=>b.id===c.id));t.controls.forEach(c=>c.light=c.light==='green'?'red':'green');t.description='Los participantes autorizados de la fase anterior ya han salido. Tras el intervalo de seguridad, se muestra la fase siguiente.';return t;}
function jamCase(d=0){const s=make({title:'Verde con salida bloqueada',description:'La salida de A está ocupada por una retención. Si entra, quedará detenido dentro del cruce. La salida de B está libre.',cars:[[d],[mod(d+2)]],lights:Object.fromEntries(DIR.map((_,i)=>[i,i%2===d%2?'green':'red']))});s.blockedExits=[mod(d+2)];return s;}
function specialCase(k,d=0){return make({title:k==='tram'?'Tranvía en cruce sin señales':k==='group'?'Grupo de ciclistas que ya ha iniciado el cruce':'Peatón cruzando sin paso señalizado',description:k==='tram'?'B circula sobre raíles en un cruce sin señalización.':k==='group'?'El primer ciclista de B ya ha iniciado el cruce. Se representa el grupo como una unidad.':'A gira a la izquierda hacia una vía por la que B está cruzando, aunque no hay paso de peatones.',cars:k==='pedTurn'?[[d,'left'],[mod(d+1),'straight','pedTurn']]:[[d],[mod(d+1),'straight',k]]});}
const classics=[
 make({title:'El vehículo de la derecha',description:'Dos coches llegan a un cruce sin señales.',cars:[[0],[3]]}),
 make({title:'Un STOP en la vía secundaria',description:'La vía este-oeste es preferente.',cars:[[3],[1],[2]],signs:{0:'stop',2:'stop'}}),
 make({title:'Ceda el paso',description:'Un coche quiere incorporarse a la vía preferente.',cars:[[0,'left'],[1]],signs:{0:'yield',2:'yield'}}),
 make({title:'Giro a la izquierda',description:'Los coches circulan en sentidos opuestos.',cars:[[0,'left'],[2]]}),
 make({title:'Dos trayectorias compatibles',description:'Los coches siguen de frente en sentidos opuestos.',cars:[[0],[2]]}),
 make({title:'Cruce en T sin señalizar',description:'La forma de la intersección no establece por sí sola la prioridad.',missing:0,cars:[[2,'left'],[3]]}),
 make({title:'Semáforo en rojo',description:'Resuelve únicamente la fase semafórica que ves.',cars:[[0],[1],[2]],lights:{0:'green',2:'green',1:'red',3:'red'}}),
 make({title:'Verde y STOP',description:'El semáforo verde prevalece sobre la señal de STOP.',cars:[[0],[1]],signs:{0:'stop',2:'stop'},lights:{0:'green',2:'green',1:'red',3:'red'}}),
 make({title:'Amarillo intermitente y STOP',description:'El amarillo intermitente no elimina la detención obligatoria.',cars:[[0],[3]],signs:{0:'stop',2:'stop'},lights:{0:'flash',2:'flash',1:'green',3:'green'}}),
 make({title:'Cuatro coches a la vez',description:'Todos llegan simultáneamente y quieren seguir recto.',cars:[[0],[1],[2],[3]]}),
 make({title:'STOP y ceda en sentidos opuestos',description:'Ambos acceden desde la vía secundaria. No hay un rango superior por tener un ceda en vez de un STOP.',cars:[[0,'left'],[2],[3]],signs:{0:'stop',2:'yield'}}),
 make({title:'Amarillo fijo',description:'Todos los vehículos pueden detenerse con seguridad.',cars:[[0],[1]],lights:{0:'amber',2:'amber',1:'red',3:'red'}}),
 make({title:'Semáforos apagados',description:'Se aplica la señalización vertical.',cars:[[0],[3]],signs:{1:'yield',3:'yield'},lights:{0:'off',1:'off',2:'off',3:'off'}}),
 make({title:'Dos giros a la derecha',description:'Comprueba si los recorridos se interfieren.',cars:[[0,'right'],[3,'right']]}),
 roundCase(1),roundCase(2),
 make({title:'Asfalto frente a camino de tierra',description:'Sin señalización, la vía norte-sur no está pavimentada.',cars:[[0],[1]],unpaved:[0,2]}),
 make({title:'Peatón en paso señalizado',description:'B está cruzando el paso de peatones de la salida sur.',cars:[[0],[2,'straight','ped']]}),
 make({title:'Ciclista en paso señalizado',description:'B cruza por un paso para ciclistas en la salida este.',cars:[[0,'left'],[1,'straight','cycle']]}),
 make({title:'Bicicleta en la calzada',description:'La bicicleta circula como un vehículo por la vía, sin señalización.',cars:[[0],[3,'straight','bike']]}),
 make({title:'Ambulancia en servicio urgente',description:'B lleva luz y sirena; los demás han advertido su llegada y pueden facilitarle el paso sin peligro.',cars:[[3],[0,'straight','urgent']]}),
 make({title:'Ambulancia sin servicio urgente',description:'B no está prestando un servicio urgente ni utiliza señales de urgencia.',cars:[[3],[0,'straight','ambulance']]}),
 make({title:'El agente prevalece sobre el semáforo',description:'El agente tiene los brazos extendidos en el eje norte-sur; detiene a quienes se aproximan desde este y oeste.',agent:'ns',cars:[[0],[1]],lights:{0:'red',2:'red',1:'green',3:'green'}}),
 make({title:'Agente con brazo levantado',description:'Todos se aproximan y pueden detenerse con seguridad.',agent:'all',cars:[[0],[1],[2]]}),
 make({title:'Flecha verde complementaria',description:'A puede girar a la derecha con el semáforo circular en rojo; B circula por el carril al que A se incorpora.',cars:[[0,'right'],[1]],lights:{0:'redRight',2:'red',1:'green',3:'red'}}),
 make({title:'Flecha verde para otra dirección',description:'La flecha autoriza únicamente el giro a la derecha, pero A quiere seguir recto.',cars:[[0],[1]],lights:{0:'redRight',2:'red',1:'green',3:'red'}}),
 make({title:'Cruce oblicuo sin señales',description:'La inclinación de las vías no modifica la regla de prioridad por la derecha.',cars:[[0],[3]],skew:true}),
 roundCase(2,0,'change'),
 make({title:'Giro con ciclista próximo',description:'A gira a la izquierda; B circula en bicicleta por la vía transversal y ambas trayectorias interfieren. No hay señalización.',cars:[[0,'left'],[1,'straight','bike']]}),
 laneCase(0,false),laneCase(),multiRound(),multiRound(2,1),phaseCase(),jamCase(),specialCase('tram'),specialCase('group'),specialCase('pedTurn'),make({title:'Motocicleta en cruce sin señales',description:'La motocicleta tiene las mismas normas de prioridad que los demás vehículos.',cars:[[0],[3,'straight','moto']]}),make({title:'Calzada con prioridad',description:'La calzada norte-sur tiene prioridad señalizada.',cars:[[0],[1]],signs:{0:'priority',2:'priority'}})
];
function random(level='mixed',rng=Math.random){const pick=a=>a[Math.floor(rng()*a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};for(let attempt=0;attempt<100;attempt++){
 const type=level==='mixed'?pick(['basic','signs','lights','complex','round','users','surface','agent','arrow','lanes','roundMulti','phases','jam','special']):level;
 if(type==='lanes'){
   const slots=shuffle([0,1,2,3].flatMap(d=>[0,1].map(l=>[d,l]))).slice(0,2+Math.floor(rng()*4)),axis=pick([0,1]),style=pick(['signs','lights','none']);
   const signs={},lights={};for(const d of [0,1,2,3]){if(style==='signs')signs[d]=d%2===axis?pick(['yield','stop']):'none';if(style==='lights')lights[d]=d%2===axis?'red':'green';}
   const s=make({title:'Cruce aleatorio de dos carriles',description:'Todos los coches siguen de frente sin cambiar de carril. Las flechas de carril solo permiten continuar recto.',cars:slots.map(([d])=>[d]),signs,lights});s.lanes=2;s.cars.forEach((c,i)=>c.lane=slots[i][1]);const r=solve(s);if(!r.error&&r.status!=='uncertain')return s;continue;
 }
 if(type==='roundMulti'){const s=multiRound(pick([1,2]),pick([0,1,2,3]));for(const c of [s.cars[0],s.cars[2]])s.controls[c.dir].sign=pick(['none','yield','stop']);return s;}
 if(type==='phases'){
   const s=phaseCase(pick([0,1,2,3])),dirs=shuffle([0,1,2,3]).slice(0,2+Math.floor(rng()*3));s.cars=dirs.map((dir,i)=>({id:String.fromCharCode(65+i),dir,turn:pick(Object.keys(TURNS)),kind:pick(['car','car','moto'])}));const r=solve(s);if(!r.error&&r.status==='solved'&&r.allowed.length&&r.blocked.length&&solve(nextPhase(s)).status==='solved')return s;continue;
 }
 if(type==='jam'){
   const s=jamCase(pick([0,1,2,3])),dirs=shuffle([0,1,2,3]).slice(0,2+Math.floor(rng()*3));s.cars=dirs.map((dir,i)=>({id:String.fromCharCode(65+i),dir,turn:pick(Object.keys(TURNS)),kind:pick(['car','car','moto'])}));s.blockedExits=shuffle([0,1,2,3]).slice(0,1+Math.floor(rng()*2));if(rng()<.5)s.controls.forEach(c=>c.light='none');s.description='Las salidas marcadas están ocupadas. Entrar hacia ellas implicaría bloquear la intersección.';const r=solve(s);if(!r.error&&r.status==='solved'&&r.blocked.some(b=>b.why.includes('59.1')))return s;continue;
 }
 if(type==='special'){
   const k=pick(['tram','group','pedTurn']),d=pick([0,1,2,3]),s=specialCase(k,d);if(k==='pedTurn'){s.cars[0].turn=pick(['right','left']);s.cars[1].dir=destination(d,s.cars[0].turn);s.description='A gira hacia una vía por la que B está cruzando, aunque no hay paso de peatones.';}else{const dir=pick([mod(d+1),mod(d+2),mod(d+3)]);s.cars[1].dir=dir;s.cars[0].turn=pick(Object.keys(TURNS));s.cars[0].kind=pick(['car','moto']);}const r=solve(s);if(!r.error&&r.status==='solved'&&r.edges.length)return s;continue;
 }
 if(type==='round'){const lanes=pick([1,2]),s=roundCase(lanes,pick([0,1,2,3]),lanes===2&&rng()<.4?'change':'entry');if(s.roundMode==='entry')s.controls[s.cars[0].dir].sign=pick(['yield','stop','none']);s.title='Cruce aleatorio · '+s.title;return s;}
 const missing=type!=='basic'&&rng()<.28?Math.floor(rng()*4):null,dirs=[0,1,2,3].filter(d=>d!==missing),count=type==='basic'?2:2+Math.floor(rng()*(dirs.length-1));const cars=shuffle(dirs).slice(0,count).map(d=>[d,pick(Object.keys(TURNS).filter(t=>destination(d,t)!==missing))]);const signs={},lights={};let axis=Math.floor(rng()*2),extra={};
 if(type==='surface'){extra.unpaved=rng()<.75?dirs.filter(d=>d%2===axis):[];extra.skew=rng()<.5&&missing===null;}
 if(type==='users'){const k=pick(['ped','cycle','bike','ambulance','urgent']);if(['ped','cycle'].includes(k)){const car=pick(cars),d=rng()<.5?car[0]:destination(car[0],car[1]);cars.push([d,'straight',k]);}else pick(cars)[2]=k;}
 if(type==='agent'){extra.agent=pick(['ns','ew','all']);if(rng()<.65)for(const d of dirs)lights[d]=d%2===axis?'red':'green';}
 if(type==='arrow'){const d=pick(dirs.filter(d=>destination(d,'right')!==missing));for(const j of dirs)lights[j]=j===d?'redRight':j%2!==d%2?'green':'red';if(!cars.some(c=>c[0]===d)){cars[0]=[d,'right'];}else if(rng()<.7)cars.find(c=>c[0]===d)[1]='right';}
 
 if(type==='signs'||type==='complex'&&rng()<.72){for(const d of dirs)signs[d]=d%2===axis?pick(['stop','yield']):'none';}
 if(type==='lights'||type==='complex'&&rng()<.5){for(const d of dirs)lights[d]=d%2===axis?pick(['red','flash']):'green';if(type==='lights'&&rng()<.3)for(const d of dirs)lights[d]=d%2===axis?'red':'amber';}
 const s=make({title:'Cruce aleatorio',description:type==='users'?'Observa los participantes. Si hay una ambulancia urgente, usa luz y sirena y los demás pueden facilitar el paso con seguridad.':type==='agent'?'El agente regula el paso según la orden representada.':'Determina qué participantes pueden pasar en la situación representada.',missing,cars,signs,lights,...extra});const r=solve(s);if(!r.error&&r.status!=='uncertain'&&(type==='complex'||r.status==='solved')&&(type!=='basic'||r.edges.length)&&(!['users','surface','arrow'].includes(type)||r.edges.length||r.blocked.length))return s;}
 return structuredClone(level==='lanes'?laneCase():level==='roundMulti'?multiRound():level==='phases'?phaseCase():level==='jam'?jamCase():level==='special'?specialCase('tram'):classics[0]);}
return {DIR,DIRNAME,TURNS,SIGNS,LIGHTS,COLORS,KINDS,kind,crossing,isRound,twoLanes,lane,roundCase,multiRound,laneCase,phaseCase,jamCase,nextPhase,specialCase,route,destination,geometry,conflict,make,validate,solve,check,classics,random};});
