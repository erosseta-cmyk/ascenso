// Resumen de seguimiento (PDF).
// DATA=caso: los 13 registros visibles del anexo de Ascenso.pdf (transcritos por Esteban), emisión 27-11-2026, sin pauta individual.
//   Fuerza: el anexo original muestra «4 de 4 ejercicios», que el generador anterior solo imprimía si el registro tenía exN -> se modela con exN.
//   Caminatas: el anexo no permite saber si había exN -> se modela SIN exN (procedencia desconocida).
// DATA=ficticio: valores propios de prueba (no son del caso). FICT=con|sin: todos los registros con exN o todos sin exN.
// Uso: SITE=<carpeta> OUT=<pdf> MODE=antes|despues DATA=caso|ficticio [FICT=con|sin] node t_pdf.js
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const MODE=process.env.MODE||'despues',OUT=process.env.OUT||'/tmp/informe.pdf',DATA=process.env.DATA||'caso',FICT=process.env.FICT||'con';
const CLOCK=DATA==='caso'?'2026-11-27T12:00:00-03:00':'2026-11-29T12:00:00-03:00';
const CASO=[['26-11-2026','Caminata',0,0],['25-11-2026','Fuerza',1,0],['24-11-2026','Caminata',0,0],['23-11-2026','Fuerza',1,0],['22-11-2026','Caminata',0,0],['21-11-2026','Caminata',0,0],['20-11-2026','Fuerza',0,0],['19-11-2026','Caminata',0,0],['18-11-2026','Fuerza',0,0],['17-11-2026','Caminata',0,0],['16-11-2026','Fuerza',0,0],['15-11-2026','Caminata',0,0],['14-11-2026','Caminata',0,0]];
const iso=d=>d.split('-').reverse().join('-');
let ses;
if(DATA==='caso')ses=CASO.map(([d,t,b,p],i)=>{const o={id:'c'+i,at:Date.parse(iso(d)+'T18:00:00-03:00'),date:iso(d),type:t==='Fuerza'?'fuerza':'caminata',stage:2,result:'completa',borg:b,pain:p,note:''};if(t==='Fuerza'){o.ex=['a','b','c','d'];o.exN=4}return o});
else{const W=['2026-11-16','2026-11-17','2026-11-19','2026-11-21','2026-11-23','2026-11-25','2026-11-27','2026-11-29'],Fz=['2026-11-18','2026-11-20','2026-11-22','2026-11-24','2026-11-26'];
 const pw=[0,1,0,2,1,0,1,0],pf=[2,3,2,2,1],bw=[3,3,4,3,4,3,3,4],bf=[5,6,5,6,5];
 const X=o=>{if(FICT==='sin'){delete o.exN;delete o.ex}return o};
 ses=[...W.map((d,i)=>X({id:'w'+i,date:d,type:'caminata',stage:2,result:'completa',borg:bw[i],pain:pw[i],ex:[],exN:0,note:''})),...Fz.map((d,i)=>X({id:'f'+i,date:d,type:'fuerza',stage:2,result:'completa',borg:bf[i],pain:pf[i],ex:['a','b','c','d'],exN:4,note:''}))].sort((a,b)=>b.date.localeCompare(a.date))}
const base=(id,o)=>Object.assign({id,email:'ficticio'+id+'@ejemplo.cl',name:'Paciente Ficticio T',since:'2026-11-10T12:00:00Z',stage:2,parq:Array(10).fill(false),hold:null,rx:[],sessions:[],done:{},dayFb:{},rxFb:{},rxDone:{},loads:{},clear:[],reported:[]},o);
const T=base(1,{sessions:ses});
const E=base(2,{name:'Ficticio Bordes',sessions:[{id:'e1',date:'2026-11-27',type:'caminata',result:'completa',borg:3,pain:0},{id:'e2',date:'2026-11-26',type:'caminata',result:'parcial'},{id:'e3',date:'2026-10-05',type:'fuerza',result:'completa',borg:0,pain:0}]});
(async()=>{const srv=await serve(8981);
let {b,p,errs}=await open(8981,{email:'kine@x.cl',state:J(F.B),pro:[T,E],clock:CLOCK});
await p.evaluate(()=>{window.print=()=>{};view.evo=null;S.seenStage=99;tab='pacientes';render()});await p.waitForTimeout(400);
if(process.env.COPIA==='paciente')await p.evaluate(()=>{const q=SH.pro[0];printReport('',q.sessions,q.done,[],ptKineReport(q,1))});else await p.evaluate(()=>{A.ptPrint({dataset:{id:'1'}})});await p.waitForTimeout(300);
const txt=await p.evaluate(()=>document.getElementById('printArea').innerText);
fs.writeFileSync(OUT.replace(/\.pdf$/,'.txt'),txt);
await p.emulateMedia({media:'print'});await p.pdf({path:OUT,format:'Letter',printBackground:true,margin:{top:'14mm',bottom:'14mm',left:'14mm',right:'14mm'}});
if(MODE==='despues'){
 const pg1=txt.split(/Anexo/)[0],flat=s=>s.replace(/\s+/g,' ');
 const tile=k=>flat((txt.match(new RegExp(k+'[\\s\\S]{0,420}?(?=Esfuerzo percibido|Plan de fuerza)'))||[''])[0]);
 ok('título: Resumen de seguimiento domiciliario',/^\s*Resumen de seguimiento domiciliario/.test(txt));
 ok('no usa «Informe kinésico de evolución»',!/Informe kinésico de evolución/.test(txt));
 ok('no dice «0 días»',!/\b0 días\b/.test(txt));
 ok('no imprime «con respuesta» (valor visible ≠ respuesta explícita)',!/con respuesta/.test(txt),txt.match(/.{30}con respuesta.{10}/));
 ok('página 1: 13 sesiones registradas · 8 caminatas y 5 de fuerza · todas completas',/13 sesiones registradas: 8 caminatas y 5 de fuerza; todas completas/.test(pg1));
 ok('página 1: «Adherencia a la pauta individual: no evaluable» y tarjeta «No evaluable»',/Adherencia a la pauta individual: no evaluable/i.test(flat(pg1))&&/Adherencia a la pauta individual ?No evaluable/.test(flat(pg1)),flat(pg1).match(/Adherencia a la pauta individual.{0,30}/g));
 ok('explica qué falta para el cumplimiento del programa',/cuántas sesiones estaban indicadas/.test(txt));
 const rows=await p.evaluate(()=>{const h=[...document.querySelectorAll('#printArea h2')].find(x=>/Anexo/.test(x.textContent));let t=h.nextElementSibling;while(t&&t.tagName!=='TABLE')t=t.nextElementSibling;return[...t.querySelectorAll('tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent).join(' | '))});
 ok('anexo: 13 filas, 8 caminatas y 5 de fuerza, todas completas',rows.length===13&&rows.filter(r=>/\| Caminata \|/.test(r)).length===8&&rows.filter(r=>/\| Fuerza \|/.test(r)).length===5&&rows.every(r=>/Completa/.test(r)),rows);
 const sinObs=await p.evaluate(()=>{const a=document.querySelector('#printArea');return!a.querySelector('.kobs,.ksign,.klines')&&!/Observaciones del kinesiólogo|Firma y nombre/.test(a.textContent)});
 ok('descarga del kinesiólogo: sin observaciones ni firma',sinObs);
 const foot=await p.evaluate(()=>(document.querySelector('#printArea .foot')||{}).textContent||'');
 ok('pie: «Resumen automático generado por Ascenso a partir de los registros del paciente»',/^Resumen automático generado por Ascenso a partir de los registros del paciente\./.test(foot),foot);
 ok('contacto de RECUPERA al final',await p.evaluate(()=>{const a=document.querySelector('#printArea .kr');return!!(a.lastElementChild&&a.lastElementChild.classList.contains('kclin'))}));
 if(DATA==='caso'){
  ok('emitido 27-11-2026, detalle 14-11-2026 al 27-11-2026',/Emitido: 27-11-2026/.test(txt)&&/14-11-2026 al 27-11-2026/.test(txt));
  ok('anexo: fuerza con «4 de 4 ejercicios»',rows.filter(r=>/Fuerza \| Completa · 4 de 4 ejercicios/.test(r)).length===5,rows);
  ok('anexo: esfuerzo 1/10 solo en fuerza 23-11 y 25-11',rows.filter(r=>/\| 1\/10/.test(r)).map(r=>r.slice(0,10)).join()==='25-11-2026,23-11-2026',rows.filter(r=>/\| 1\/10/.test(r)));
  const dp=tile('Dolor promedio'),de=tile('Esfuerzo percibido');
  ok('dolor: valor registrado 13 de 13, 13 con 0/10, explícita demostrable 5, 8 ceros inciertos',/0,0\/10/.test(dp)&&/valor registrado en 13 de 13 sesiones · 13 con 0\/10 · respuesta explícita demostrable en 5 de 13 · 8 ceros de origen incierto/.test(dp),dp);
  ok('esfuerzo: 11 con 0/10 y 2 con más de 0/10, explícita demostrable 5, 8 ceros inciertos',/0,2\/10/.test(de)&&/valor registrado en 13 de 13 sesiones · 11 con 0\/10 · 2 con más de 0\/10 · respuesta explícita demostrable en 5 de 13 · 8 ceros de origen incierto/.test(de),de);
  ok('anexo: caminatas con 0/10 marcadas «origen incierto», fuerza sin esa marca',rows.filter(r=>/Caminata/.test(r)).every(r=>(r.match(/origen incierto/g)||[]).length===2)&&rows.filter(r=>/Fuerza/.test(r)).every(r=>!/origen incierto/.test(r)),rows.slice(0,3));
 }else{
  const dp=tile('Dolor promedio');
  if(FICT==='con')ok('ficticio con exN: explícita demostrable en 13 de 13, sin «origen incierto»',/respuesta explícita demostrable en 13 de 13/.test(dp)&&!/origen incierto/.test(txt),dp);
  else ok('ficticio sin exN: los ceros quedan inciertos y los valores mayores que 0 cuentan como explícitos',/4 con 0\/10 · 9 con más de 0\/10 · respuesta explícita demostrable en 9 de 13 · 4 ceros de origen incierto/.test(dp),dp);
  await p.emulateMedia({media:'screen'});await p.evaluate(()=>{A.ptPrint({dataset:{id:'2'}})});await p.waitForTimeout(200);
  const t2=await p.evaluate(()=>document.getElementById('printArea').innerText),f2=flat(t2);fs.writeFileSync(OUT.replace(/\.pdf$/,'_bordes.txt'),t2);
  ok('bordes: valor faltante se cuenta aparte',/valor registrado en 1 de 2 sesiones · 1 sin valor registrado/.test(f2),f2.match(/Dolor promedio.{0,260}/));
  ok('bordes: cero reciente sin evidencia de versión queda incierto',/respuesta explícita demostrable en 0 de 1 · 1 cero de origen incierto/.test(f2),f2.match(/Dolor promedio.{0,260}/));
  ok('bordes: anexo «Sin valor registrado» y tabla «Semana sin registros»',/Sin valor registrado/.test(t2.split(/Anexo/)[1]||'')&&/Semana sin registros/.test(t2));
  const own=await p.evaluate(()=>{const x=document.createElement('div');x.innerHTML=ptKineReport(JSON.parse(JSON.stringify(SH.pro[0])),1);return{obs:!!x.querySelector('.kobs,.ksign,.klines')||/Observaciones|Firma/.test(x.textContent),foot:(x.querySelector('.foot')||{}).textContent||''}});
  ok('copia del paciente: sin observaciones ni firma y mismo pie',!own.obs&&own.foot===foot,own);
  const r3=await p.evaluate(()=>{const p=JSON.parse(JSON.stringify(SH.pro[0]));p.rx=[{ex:Object.keys(EX)[0],dose:'3x10',days:[1,3,5]}];p.rxDone={};for(const d of ['2026-11-23','2026-11-25','2026-11-27'])p.rxDone[d]={[rxKey(p.rx[0])]:1};const x=document.createElement('div');x.innerHTML=ptKineReport(p);return x.textContent});
  ok('con pauta individual muestra porcentaje',/Adherencia a la pauta individual\s*\d+%/.test(r3));
 }
}
ok('sin errores',!errs.length,errs);await b.close();srv.close();process.exit(require('./lib').fails?1:0)})();
