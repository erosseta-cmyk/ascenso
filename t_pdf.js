// Informe PDF: perfil ficticio que reproduce el caso reportado (13 sesiones: 8 caminatas y 5 de fuerza, todas completas, sin pauta individual).
// Uso: SITE=<carpeta> OUT=<pdf> MODE=antes|despues node t_pdf.js
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const MODE=process.env.MODE||'despues',OUT=process.env.OUT||'/tmp/informe.pdf';
const CLOCK='2026-11-29T12:00:00-03:00';
(async()=>{const srv=await serve(8981);
const D=s=>s; // fechas fijas
const W=['2026-11-16','2026-11-17','2026-11-19','2026-11-21','2026-11-23','2026-11-25','2026-11-27','2026-11-29'],Fz=['2026-11-18','2026-11-20','2026-11-22','2026-11-24','2026-11-26'];
const pw=[0,1,0,2,1,0,1,0],pf=[2,3,2,2,1],bw=[3,3,4,3,4,3,3,4],bf=[5,6,5,6,5];
const ses=[...W.map((d,i)=>({id:'w'+i,at:Date.parse(d+'T18:00:00-03:00'),date:d,type:'caminata',stage:2,result:'completa',borg:bw[i],pain:pw[i],note:''})),
 ...Fz.map((d,i)=>({id:'f'+i,at:Date.parse(d+'T18:00:00-03:00'),date:d,type:'fuerza',stage:2,result:'completa',borg:bf[i],pain:pf[i],ex:['a','b','c','d'],exN:4,note:''}))].sort((a,b)=>b.date.localeCompare(a.date));
const base=(id,o)=>Object.assign({id,email:'ficticio'+id+'@ejemplo.cl',name:'Paciente Ficticio T',since:'2026-11-10T12:00:00Z',stage:2,parq:Array(10).fill(false),hold:null,rx:[],sessions:[],done:{},dayFb:{},rxFb:{},rxDone:{},loads:{},clear:[],reported:[]},o);
const T=base(1,{sessions:ses});
// Casos borde (no van al PDF): sesión sin respuesta de dolor, cero antiguo de origen incierto, semana sin registros
const E=base(2,{name:'Ficticio Bordes',sessions:[{id:'e1',date:'2026-11-27',type:'caminata',result:'completa',borg:3,pain:0},{id:'e2',date:'2026-11-26',type:'caminata',result:'parcial'},{id:'e3',date:'2026-10-05',type:'fuerza',result:'completa',borg:0,pain:0}]});
let {b,p,errs}=await open(8981,{email:'kine@x.cl',state:J(F.B),pro:[T,E],clock:CLOCK});
await p.evaluate(()=>{window.print=()=>{};view.evo=null;S.seenStage=99;tab='pacientes';render()});await p.waitForTimeout(400);
await p.evaluate(()=>{A.ptPrint({dataset:{id:'1'}})});await p.waitForTimeout(300);
const txt=await p.evaluate(()=>document.getElementById('printArea').innerText);
fs.writeFileSync(OUT.replace(/\.pdf$/,'.txt'),txt);
await p.emulateMedia({media:'print'});await p.pdf({path:OUT,format:'Letter',printBackground:true,margin:{top:'14mm',bottom:'14mm',left:'14mm',right:'14mm'}});
if(MODE==='despues'){
 const pg1=txt.split(/Anexo/)[0];
 ok('título: Resumen de seguimiento domiciliario',/^\s*Resumen de seguimiento domiciliario/.test(txt),txt.slice(0,80));
 ok('no usa «Informe kinésico de evolución» en la descarga automática',!/Informe kinésico de evolución/.test(txt));
 ok('no dice «0 días»',!/\b0 días\b/.test(txt),txt.match(/.{40}0 días.{20}/));
 ok('página 1: 13 sesiones registradas',/13 sesiones registradas/.test(pg1),pg1.slice(0,900));
 ok('página 1: 8 caminatas y 5 de fuerza',/8 caminatas y 5 de fuerza/.test(pg1));
 ok('página 1: todas completas',/13 completas/.test(pg1)||/todas completas/.test(pg1));
 ok('página 1: adherencia a la pauta individual no evaluable',/Adherencia a la pauta individual:? ?no evaluable/i.test(pg1.replace(/\n/g,' ')),pg1.match(/Adherencia.{0,80}/s));
 ok('explica qué falta para el cumplimiento del programa',/cuántas sesiones estaban indicadas/.test(txt));
 const rows=await p.evaluate(()=>{const h=[...document.querySelectorAll('#printArea h2')].find(x=>/Anexo/.test(x.textContent));let t=h.nextElementSibling;while(t&&t.tagName!=='TABLE')t=t.nextElementSibling;return[...t.querySelectorAll('tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent).join(' | '))});
 ok('anexo: 13 filas',rows.length===13,rows.length);
 ok('anexo: 8 caminatas y 5 de fuerza',rows.filter(r=>/Caminata/.test(r)).length===8&&rows.filter(r=>/Fuerza/.test(r)).length===5,rows);
 ok('anexo: todas completas',rows.every(r=>/Completa/.test(r)));
 ok('dolor: fuente, período y respuestas',/Dolor[\s\S]{0,200}registro de sesiones[\s\S]{0,120}16-11-2026 al 29-11-2026[\s\S]{0,120}13 de 13 sesiones con respuesta/.test(txt),txt.match(/Dolor promedio[\s\S]{0,260}/));
 ok('esfuerzo: fuente, período y respuestas',/Esfuerzo[\s\S]{0,200}registro de sesiones[\s\S]{0,120}16-11-2026 al 29-11-2026[\s\S]{0,120}13 de 13 sesiones con respuesta/.test(txt),txt.match(/Esfuerzo percibido[\s\S]{0,260}/));
 ok('dolor: informa los 0/10 registrados',/4 con 0\/10/.test(txt),txt.match(/.{0,60}0\/10.{0,60}/g));
 ok('tabla semanal: semana sin registros',/Semana sin registros/.test(txt));
 ok('observaciones y firma en el mismo bloque',await p.evaluate(()=>{const k=document.querySelector('#printArea .kobs');return!!(k&&k.querySelector('.klines')&&k.querySelector('.ksign')&&getComputedStyle(k).breakInside==='avoid')}));
 ok('contacto de RECUPERA al pie, después del anexo',await p.evaluate(()=>{const a=document.querySelector('#printArea'),c=a.querySelector('.kclin'),x=[...a.querySelectorAll('h2')].find(h=>/Anexo/.test(h.textContent));return!!(c&&x&&(x.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)&&!c.nextElementSibling?.matches('h2'))}));
 ok('firma después del anexo',await p.evaluate(()=>{const a=document.querySelector('#printArea'),s=a.querySelector('.ksign'),x=[...a.querySelectorAll('h2')].find(h=>/Anexo/.test(h.textContent));return!!(s&&x&&(x.compareDocumentPosition(s)&Node.DOCUMENT_POSITION_FOLLOWING))}));
 // bordes
 await p.emulateMedia({media:'screen'});
 await p.evaluate(()=>{A.ptPrint({dataset:{id:'2'}})});await p.waitForTimeout(200);
 const t2=await p.evaluate(()=>document.getElementById('printArea').innerText);fs.writeFileSync(OUT.replace(/\.pdf$/,'_bordes.txt'),t2);
 ok('bordes: sesión sin respuesta se cuenta aparte',/1 de 2 sesiones con respuesta/.test(t2)&&/1 sin respuesta/.test(t2),t2.match(/Dolor promedio[\s\S]{0,260}/));
 ok('bordes: anexo marca «Sin respuesta»',/Sin respuesta/.test(t2.split(/Anexo/)[1]||''));
 ok('bordes: cero antiguo queda como incierto en la tabla semanal',/0\/10 de origen incierto|origen incierto/.test(t2),t2.match(/Semana[\s\S]{0,900}/));
 ok('bordes: «sin respuesta» distinto de «semana sin registros»',/Sin respuesta/.test(t2)&&/Semana sin registros/.test(t2));
 // con pauta individual sigue mostrando porcentaje
 const r3=await p.evaluate(()=>{const p=JSON.parse(JSON.stringify(SH.pro[0]));p.rx=[{ex:Object.keys(EX)[0],dose:'3x10',days:[1,3,5]}];p.rxDone={};for(const d of ['2026-11-23','2026-11-25','2026-11-27'])p.rxDone[d]={[rxKey(p.rx[0])]:1};const h=ptKineReport(p);const x=document.createElement('div');x.innerHTML=h;return x.textContent});
 ok('con pauta individual muestra porcentaje',/Adherencia a la pauta individual\s*\d+%/.test(r3),r3.match(/Adherencia a la pauta.{0,80}/));
}
ok('sin errores',!errs.length,errs);await b.close();srv.close();process.exit(require('./lib').fails?1:0)})();
