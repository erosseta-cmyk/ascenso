// Caso 5: pérdida de conexión al guardar la caminata de hoy (perfil ficticio, 01-12-2026, martes).
// Uso: SITE=<carpeta> OUT=<carpeta> W=390|360 BIG=0|1 node recorrido_offline.js
const {serve,open,ok}=require('./lib');const fs=require('fs');
const OUT=process.env.OUT||'/home/claude/recorrido/antes';const W=+(process.env.W||390),BIG=process.env.BIG==='1';fs.mkdirSync(OUT,{recursive:true});
const T='2026-12-01',C='2026-11-21';
const st={v:1,updatedAt:Date.now(),created:C,profile:{name:'Rosa',route:'aventurera',birthY:1951,birthM:4,ageR:'60-74',age60:true,av:{ch:'camina',v:'f'}},onboard:{at:Date.parse(C+'T09:00:00-03:00'),version:'2026-10-05-v1',health:true,healthAt:Date.parse(C+'T09:00:00-03:00')},missions:[{id:'m2',name:'Tomar agua',cat:'Alimentación',xp:10,time:'',dur:0,days:[0,1,2,3,4,5,6],created:C}],done:{},journal:[],train:{parq:Array(10).fill(false),parqAt:C,parqLog:[],cleared:null,clearedBy:null,hold:null,plan:{days:'lun-mie-vie',walk:15,since:C},stage:1,stageAt:0,walkAt:0,sessions:[],deleted:[]},member:{trialStart:null,periods:[],suspended:false,audit:[]},timer:null,ui:{big:BIG,simple:false,simpleAsked:true},seenStage:99};
const tag=`${W}_${BIG?'grande':'normal'}`;
(async()=>{const srv=await serve(8995);const {b,p,errs}=await open(8995,{email:'ficticio.offline@ejemplo.cl',state:st,width:W,clock:T+'T10:00:00-03:00'});
const shot=async n=>{await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(300);await p.screenshot({path:`${OUT}/c5_${n}_${tag}.png`});};
const srvSessions=()=>p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('stub.state.'+localStorage.getItem('stub.email'))||'{}');return((d.data||{}).train||{}).sessions||[]});
await p.evaluate(()=>{localStorage.setItem('stub.off','1');tab='entreno';view.log={};render()});await p.waitForTimeout(400);
await p.evaluate(()=>{const c=(s,v)=>{const e=document.querySelector('[data-act=scale][data-s='+s+'][data-v="'+v+'"]');e&&e.click()};c('borg',3);c('pain',0);const f=document.querySelector('#logForm');(f.querySelector('input[name=res][value=completa]')||f.querySelector('input[name=res]')).checked=true;f.requestSubmit()});
await p.waitForTimeout(2500);
const a=await p.evaluate(()=>({toast:(document.querySelector('#toast')||{}).innerText,sync:(document.querySelector('#syncState')||{}).innerText,main:document.querySelector('#main').innerText.slice(0,400),local:S.train.sessions.filter(x=>x.date===today()).length}));
await shot('1_guardado_sin_conexion');
await p.evaluate(()=>{tab='dia';render()});await p.waitForTimeout(300);const a2=await p.evaluate(()=>document.querySelector('#main').innerText.slice(0,300));await shot('2_midia_sin_conexion');
// cerrar y volver a abrir, todavía sin conexión
await p.reload();await p.waitForTimeout(2000);
const r=await p.evaluate(()=>({sync:(document.querySelector('#syncState')||{}).innerText,main:document.querySelector('#main').innerText.slice(0,300),local:S.train.sessions.filter(x=>x.date===today()).length}));
await shot('3_reabierta_sin_conexion');
const s0=(await srvSessions()).filter(x=>x.date===T).length;
// vuelve la conexión
await p.evaluate(()=>{localStorage.removeItem('stub.off');window.dispatchEvent(new Event('online'))});await p.waitForTimeout(3500);
const c=await p.evaluate(()=>({sync:(document.querySelector('#syncState')||{}).innerText,main:document.querySelector('#main').innerText.slice(0,300),local:S.train.sessions.filter(x=>x.date===today()).length}));
await shot('4_conexion_recuperada');
const s1=(await srvSessions()).filter(x=>x.date===T);
const s1a=s1.length;await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(3000);
const cv=await p.evaluate(()=>({badge:(document.querySelector('.savest')||{}).innerText,sync:(document.querySelector('#syncState')||{}).innerText,local:S.train.sessions.filter(x=>x.date===today()).length}));const s2=(await srvSessions()).filter(x=>x.date===T).length;
await p.reload();await p.waitForTimeout(2500);const s3=(await srvSessions()).filter(x=>x.date===T).length;const cr=await p.evaluate(()=>({sync:(document.querySelector('#syncState')||{}).innerText,local:S.train.sessions.filter(x=>x.date===today()).length}));
// segundo intento de registro (¿se puede duplicar?)
await p.evaluate(()=>{tab='entreno';render()});await p.waitForTimeout(300);const form=await p.evaluate(()=>!!document.querySelector('[data-act=logOpen],#logForm'));
const R={tag,despues_de_guardar:a,midia:a2,reabierta:r,servidor_sin_conexion:s0,tras_reconectar:c,servidor_tras_evento_online:s1a,tras_volver_a_la_app:{...cv,servidor:s2},tras_reabrir_con_conexion:{...cr,servidor:s3},form_para_repetir:form,errs};
fs.writeFileSync(`${OUT}/c5_${tag}.json`,JSON.stringify(R,null,1));console.log(JSON.stringify(R,null,1).slice(0,3000));
console.log((s1a===1?'INFO sí ':'INFO no ')+'sube al recuperar la conexión sin volver a la app (decisión pendiente D3)');ok('al guardar sin conexión, la tarjeta dice que quedó solo en el teléfono',/Guardado solo en este teléfono/.test(a.main));ok('sube al volver a la app',s2===1);ok('la tarjeta cambia a «Guardado en tu cuenta» sin recargar',/Guardado en tu cuenta/.test(cv.badge||''),cv);ok('una sola sesión tras reabrir',s3===1&&cr.local===1);
await b.close();srv.close();process.exit(0)})();
