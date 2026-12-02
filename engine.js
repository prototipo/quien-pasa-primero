/* Motor educativo: sin dependencias ni acceso a DOM. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Cruces=api;})(globalThis,function(){
'use strict';
const DIR=['N','E','S','O'], DIRNAME=['Norte','Este','Sur','Oeste'];
const TURNS={straight:'De frente',right:'Derecha',left:'Izquierda'};
const SIGNS={none:'Sin señal',stop:'STOP',yield:'Ceda el paso',priority:'Calzada con prioridad'};
const LIGHTS={none:'Sin semáforo',off:'Apagado',green:'Verde',red:'Rojo',amber:'Amarillo fijo',flash:'Amarillo intermitente'};
const COLORS=['#246bd7','#dc524b','#e6a51a','#8957c6'];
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
function conflict(a,b){if(destination(a.dir,a.turn)===destination(b.dir,b.turn))return true;const x=geometry(a.dir,a.turn).samples,y=geometry(b.dir,b.turn).samples;return x.some(p=>y.some(q=>(p[0]-q[0])**2+(p[1]-q[1])**2<24**2));}
const control=(sign='none',light='none')=>({sign,light});
function make({title='Cruce personalizado',description='',missing=null,cars=[],signs={},lights={}}={}){return {title,description,missing,cars:cars.map((c,i)=>({id:String.fromCharCode(65+i),dir:c[0],turn:c[1]||'straight'})),controls:DIR.map((_,i)=>control(signs[i]||'none',lights[i]||'none'))};}
function validate(s){if(!s||!Array.isArray(s.cars)||!Array.isArray(s.controls)||s.controls.length!==4||s.cars.length<2||s.cars.length>4||!(s.missing===null||Number.isInteger(s.missing)&&s.missing>=0&&s.missing<4))return 'El cruce necesita entre dos y cuatro vehículos y accesos válidos.';
 if(s.controls.some(c=>!c||!Object.hasOwn(SIGNS,c.sign)||!Object.hasOwn(LIGHTS,c.light)))return 'Señalización no reconocida.';
 if(new Set(s.cars.map(c=>c.dir)).size!==s.cars.length||new Set(s.cars.map(c=>c.id)).size!==s.cars.length)return 'Solo se admite un vehículo por acceso.';
 for(const c of s.cars){if(!/^[A-D]$/.test(c.id)||!Number.isInteger(c.dir)||c.dir<0||c.dir>3||!Object.hasOwn(TURNS,c.turn)||c.dir===s.missing||destination(c.dir,c.turn)===s.missing)return 'Hay una trayectoria que no existe en este cruce.';}
 const greens=DIR.map((_,i)=>i).filter(i=>i!==s.missing&&s.controls[i].light==='green');
 if(greens.some(i=>greens.some(j=>mod(i-j)%2===1)))return 'Hay luces verdes circulares en accesos perpendiculares. Esta fase no está contemplada.';
 const active=DIR.map((_,i)=>i).filter(i=>i!==s.missing&&['green','red','amber','flash'].includes(s.controls[i].light));
 if(active.length&&DIR.some((_,i)=>i!==s.missing&&!['green','red','amber','flash'].includes(s.controls[i].light)))return 'En esta versión, si hay semáforos activos deben estar definidos en todos los accesos.';
 return null;
}
function effective(c){if(['red','amber'].includes(c.light))return 'blocked';if(c.light==='green')return 'green';if(c.light==='flash')return 'flash';return 'normal';}
function pair(a,b,s){const ca=s.controls[a.dir],cb=s.controls[b.dir],ea=effective(ca),eb=effective(cb),opposite=mod(a.dir-b.dir)===2;
 const before=(x,y,why,ref)=>({from:x.id,to:y.id,why,ref});
 const ambiguous=why=>({a:a.id,b:b.id,why});
 if(ea==='green'&&eb==='flash')return before(a,b,'Luz verde frente a amarillo intermitente.','Anexo I, 4.2');
 if(eb==='green'&&ea==='flash')return before(b,a,'Luz verde frente a amarillo intermitente.','Anexo I, 4.2');
 const yieldSign=c=>['stop','yield'].includes(c.sign);
 if(ea!=='green'&&eb!=='green'){
   if(!opposite){
     if(yieldSign(ca)&&!yieldSign(cb))return before(b,a,`${SIGNS[ca.sign]} en el acceso de ${a.id}: debe ceder a la vía preferente.`,'Art. 56');
     if(yieldSign(cb)&&!yieldSign(ca))return before(a,b,`${SIGNS[cb.sign]} en el acceso de ${b.id}: debe ceder a la vía preferente.`,'Art. 56');
     if(ca.sign==='priority'||cb.sign==='priority'||(yieldSign(ca)&&yieldSign(cb)))return ambiguous('La señalización de ambos accesos no identifica inequívocamente una vía preferente en el modelo.');
     if(ea==='flash'||eb==='flash')return ambiguous('Con amarillo intermitente sin prioridad señalizada, el modelo no decide este conflicto.');
   }else if(yieldSign(ca)!==yieldSign(cb)||((ca.sign==='priority')!==(cb.sign==='priority')&&!yieldSign(ca)&&!yieldSign(cb)))return ambiguous('Accesos opuestos con señalización diferente: falta información sobre la vía preferente.');
 }
 if(opposite){if(a.turn==='left'&&b.turn!=='left')return before(b,a,`${a.id} gira a la izquierda y debe permitir el paso al vehículo de sentido contrario.`,'Art. 74.1');if(b.turn==='left'&&a.turn!=='left')return before(a,b,`${b.id} gira a la izquierda y debe permitir el paso al vehículo de sentido contrario.`,'Art. 74.1');return ambiguous('Las trayectorias se interfieren y no se ha establecido una precedencia inequívoca.');}
 if(ea==='green'||eb==='green')return ambiguous('La fase semafórica no permite determinar este conflicto.');
 return b.dir===mod(a.dir-1)?before(b,a,`${b.id} se aproxima por la derecha de ${a.id}.`,'Art. 57.1'):before(a,b,`${a.id} se aproxima por la derecha de ${b.id}.`,'Art. 57.1');
}
function solve(s){const error=validate(s);if(error)return {error};const blocked=[],allowed=[],edges=[],unknown=[],stops=[];
 for(const c of s.cars){const ctrl=s.controls[c.dir];if(effective(ctrl)==='blocked')blocked.push({id:c.id,why:ctrl.light==='red'?'Luz roja: no puede pasar.':'Amarillo fijo: debe detenerse (puede hacerlo con seguridad en este ejercicio).'});else{allowed.push(c);if(ctrl.sign==='stop'&&ctrl.light!=='green')stops.push(c.id);}}
 for(let i=0;i<allowed.length;i++)for(let j=i+1;j<allowed.length;j++){let a=allowed[i],b=allowed[j];if(conflict(a,b)){const r=pair(a,b,s);if(r.from)edges.push(r);else unknown.push(r);}}
 const orders=[];function visit(prefix,remaining){if(!remaining.length){orders.push(prefix);return;}for(const x of remaining){if(edges.every(e=>e.to!==x||prefix.includes(e.from)))visit([...prefix,x],remaining.filter(v=>v!==x));}}
 visit([],allowed.map(c=>c.id));const status=unknown.length?'uncertain':orders.length?'solved':'cycle';return {status,allowed:allowed.map(c=>c.id),blocked,edges,unknown,stops,orders:status==='solved'?orders:[]};}
function check(result,order,choice){if(result.error)return false;if(choice==='uncertain')return ['cycle','uncertain'].includes(result.status);return result.status==='solved'&&result.orders.some(o=>o.length===order.length&&o.every((x,i)=>x===order[i]));}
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
 make({title:'Dos giros a la derecha',description:'Comprueba si los recorridos se interfieren.',cars:[[0,'right'],[3,'right']]})
];
function random(level='mixed',rng=Math.random){const pick=a=>a[Math.floor(rng()*a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};for(let attempt=0;attempt<100;attempt++){
 const type=level==='mixed'?pick(['basic','signs','lights','complex']):level;const missing=type!=='basic'&&rng()<.28?Math.floor(rng()*4):null,dirs=[0,1,2,3].filter(d=>d!==missing),count=type==='basic'?2:2+Math.floor(rng()*(dirs.length-1));const cars=shuffle(dirs).slice(0,count).map(d=>[d,pick(Object.keys(TURNS).filter(t=>destination(d,t)!==missing))]);const signs={},lights={};let axis=Math.floor(rng()*2);
 if(type==='signs'||type==='complex'&&rng()<.72){for(const d of dirs)signs[d]=d%2===axis?pick(['stop','yield']):'none';}
 if(type==='lights'||type==='complex'&&rng()<.5){for(const d of dirs)lights[d]=d%2===axis?pick(['red','flash']):'green';if(type==='lights'&&rng()<.3)for(const d of dirs)lights[d]=d%2===axis?'red':'amber';}
 const s=make({title:'Cruce aleatorio',description:'Determina qué vehículos pueden pasar en la situación representada.',missing,cars,signs,lights});const r=solve(s);if(!r.error&&r.status!=='uncertain'&&(type==='complex'||r.status==='solved')&&(type!=='basic'||r.edges.length))return s;}
 return structuredClone(classics[0]);}
return {DIR,DIRNAME,TURNS,SIGNS,LIGHTS,COLORS,destination,geometry,conflict,make,validate,solve,check,classics,random};});
