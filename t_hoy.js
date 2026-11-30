// Indicación de hoy: Mi día, modo simple y Entreno coinciden (perfiles ficticios de recorrido.js).
const {serve,open,ok}=require('./lib');const {CASOS}=require('./recorrido');const J=o=>JSON.parse(JSON.stringify(o));
const abrir=async(id,{w=390,big=0,simple=0,mut,T}={})=>{const cs=CASOS[id],{state,mine}=cs.mk(cs.T);state.ui={big:!!big,simple:!!simple,simpleAsked:true};if(mut)mut(state,mine);return open(9051,{email:'f.'+id+'@ejemplo.cl',state:J(state),mine:mine?J(mine):undefined,width:w,clock:(T||cs.T)+'T10:00:00-03:00'})};
const ir=async(p,k)=>{await p.evaluate(k=>{view.sOut=false;tab=k;render();scrollTo(0,0)},k);await p.waitForTimeout(350);return p.evaluate(()=>document.querySelector('#main').innerText)};
const samu=async p=>{const t=await ir(p,'entreno');return/Cuándo detenerte/.test(t)&&/Llamar al 131/.test(t)};
(async()=>{const srv=await serve(9051);let x,t;
// 1. Pauta guardada en v78 (sin arreglo de días): «1 vez al día» y «todos los días» siguen diarios (como en v78);
//    «3 veces por semana» queda «Sin días asignados» con su dosis original (c1a)
x=await abrir('c1a');t=await ir(x.p,'dia');
ok('v78 sin días: los diarios siguen contando («0 de 2 ejercicios de hoy hechos») y el de 3 veces por semana se avisa aparte',/0 de 2 ejercicios de hoy hechos/.test(t)&&/1 ejercicio no tiene días asignados/.test(t),t.slice(0,300));
ok('Sin días: se conserva la dosis original «3×8-12, 3 veces por semana»',/3×8-12, 3 veces por semana/.test(t));
ok('Sin días: no hay contador «0 de 3»',!/0 de 3/.test(t));
ok('Sin días: el ejercicio se puede marcar',await x.p.evaluate(()=>{const b=[...document.querySelectorAll('.rxchk')].find(b=>/Hip thrust/.test(b.getAttribute('aria-label')));if(!b)return false;b.click();return true})&&await x.p.waitForTimeout(300).then(()=>x.p.evaluate(()=>rxIsDone('fz_hip_thrust'))));
ok('Sin días: marcarlo no cambia el contador de hoy',/0 de 2 ejercicios de hoy hechos/.test(await ir(x.p,'dia')));
t=await ir(x.p,'entreno');ok('v78 sin días: Entreno coincide («0 de 2 que te tocan hoy», 1 sin días) y muestra «Todos los días» en los diarios',/Hoy marcaste 0 de 2 que te tocan hoy\. 1 sin días asignados\./.test(t)&&/📅 Sin días asignados/.test(t)&&/📅 Todos los días/.test(t),t.match(/Hoy[^\n]{0,90}/));
ok('Sin días: «Cuándo detenerte» y «Llamar al 131» siguen visibles',await samu(x.p));await x.b.close();
x=await abrir('c1a',{simple:1});t=await ir(x.p,'dia');ok('v78 sin días, modo simple: mismo contador y la etiqueta en el ejercicio sin días',/0 de 2 ejercicios de hoy hechos/.test(t)&&(t.match(/Sin días asignados/g)||[]).length>=1);await x.b.close();
// 1b. Todos los ejercicios sin días asignados (el profesional los dejó sin días en v79): la pauta sigue visible
const sinDias=(s,m)=>{m[0].rx.forEach(it=>it.days=[])};
x=await abrir('c1a',{mut:sinDias});t=await ir(x.p,'dia');
ok('Todos sin días: Mi día muestra que existe una pauta',/Tu pauta: 3 ejercicios sin días asignados/.test(t),t.slice(0,300));
t=await ir(x.p,'entreno');ok('Todos sin días: Entreno no cuenta pendientes de hoy',/Hoy no tienes ejercicios con días asignados\. 3 sin días asignados/.test(t),t.match(/Hoy[^\n]{0,90}/));await x.b.close();
x=await abrir('c1a',{simple:1,mut:sinDias});t=await ir(x.p,'dia');ok('Todos sin días, modo simple: «Tu pauta: 3 ejercicios sin días asignados» y la etiqueta por ejercicio',/Tu pauta: 3 ejercicios sin días asignados/.test(t)&&(t.match(/Sin días asignados/g)||[]).length>=3);await x.b.close();
// 2. Diario explícito, días seleccionados y mezcla (c7, martes)
x=await abrir('c7');t=await ir(x.p,'dia');
ok('Mezcla: cuenta solo los ejercicios con días (2) y avisa el que no tiene',/0 de 2 ejercicios de hoy hechos/.test(t)&&/1 ejercicio no tiene días asignados/.test(t),t.slice(0,400));
t=await ir(x.p,'entreno');ok('Mezcla: Entreno coincide («0 de 2 que te tocan hoy», 1 sin días)',/Hoy marcaste 0 de 2 que te tocan hoy\. 1 sin días asignados\./.test(t));await x.b.close();
const solo135=(s,m)=>{m[0].rx=[{ex:'mmii_ext_rodilla',dose:'2×10',days:[1,3,5]}]};
x=await abrir('c7',{mut:solo135,T:'2026-12-01'});t=await ir(x.p,'dia');ok('Días seleccionados (lun-mié-vie), martes: «Hoy no te tocan ejercicios»',/Hoy no te tocan ejercicios/.test(t)&&/miércoles/.test(t));await x.b.close();
x=await abrir('c7',{mut:solo135,T:'2026-12-02'});t=await ir(x.p,'dia');ok('Días seleccionados, miércoles: «0 de 1 ejercicios de hoy hechos»',/0 de 1 ejercicios de hoy hechos/.test(t));await x.b.close();
// 3. Caminata del kinesiólogo (10, diaria) y Plan Ascenso (15) el mismo día
for(const simple of [0,1]){x=await abrir('c7',{simple});t=await ir(x.p,'dia');
 ok(`10 vs 15${simple?' (simple)':''}: la acción principal es «Hoy tu kinesiólogo te indicó caminar 10 minutos»`,/Hoy tu kinesiólogo te indicó caminar 10 minutos/.test(t));
 ok(`10 vs 15${simple?' (simple)':''}: el plan queda como «Plan Ascenso» para consulta y no invita a caminar 15`,/Plan Ascenso/.test(t)&&!/Tu plan de hoy indica caminar 15/.test(t)&&!/Ver mi caminata de hoy/.test(t),t.slice(0,600));await x.b.close()}
const legado=(s,m)=>{m[0].rx.forEach(it=>delete it.days)};
x=await abrir('c7',{mut:legado});t=await ir(x.p,'dia');ok('10 vs 15 con la pauta guardada en v78 (sin lista de días, «todos los días»): igual prioridad para el kinesiólogo',/Hoy tu kinesiólogo te indicó caminar 10 minutos/.test(t)&&!/Tu plan de hoy indica caminar 15/.test(t));await x.b.close();
const semanal=(s,m)=>{m[0].rx.forEach(it=>delete it.days);m[0].rx[2].dose='3 veces por semana'};
x=await abrir('c7',{mut:semanal});t=await ir(x.p,'dia');ok('Caminata del kinesiólogo «3 veces por semana» sin días: no se da por indicada hoy; se muestra el plan y la caminata queda «Sin días asignados»',!/Hoy tu kinesiólogo te indicó caminar/.test(t)&&/Sin días asignados/.test(t),t.slice(0,700));await x.b.close();
x=await abrir('c7');await ir(x.p,'dia');await x.p.click('#hoyCaminataKine [data-act=rxHoy]');await x.p.waitForTimeout(400);
ok('10 vs 15: el botón abre la caminata indicada por el kinesiólogo',await x.p.evaluate(()=>{const it=rxAll()[view.rxh];return!!it&&/Caminar 10/.test(rxName(it))}));
t=await ir(x.p,'entreno');ok('10 vs 15: Entreno presenta el plan «para consulta» y el registro del plan como opción secundaria',/Plan Ascenso · para consulta\. Hoy tu kinesiólogo te indicó caminar 10 minutos/.test(t)&&await x.p.evaluate(()=>{const b=document.querySelector('[data-act=openLog]');return b&&!b.classList.contains('pri')&&/Plan Ascenso/.test(b.textContent)}));
await x.p.evaluate(()=>{rxMark('c:Caminar 10 minutos',true);render()});t=await ir(x.p,'dia');ok('10 vs 15: tras marcarla, Mi día confirma la caminata indicada y sigue sin pedir 15 más',/Marcaste la caminata que te indicó tu kinesiólogo/.test(t)&&!/Tu plan de hoy indica caminar 15/.test(t));await x.b.close();
// Plan de fuerza hoy con caminata del kinesiólogo: actividades distintas, cada una con su fuente
x=await abrir('c7',{T:'2026-11-30'});t=await ir(x.p,'dia');ok('Fuerza del plan y caminata del kinesiólogo el mismo día: se muestran las dos fuentes',/Indicado por tu kinesiólogo|INDICADO POR TU KINESIÓLOGO/i.test(t)&&/Fuerza · etapa 1/.test(t));await x.b.close();
// 4. Meta personal 10, 20 y 30 frente al plan de 15
for(const dur of [10,20,30]){x=await abrir('c2',{mut:s=>{s.missions[0].dur=dur;s.missions[0].name=`Caminar ${dur} minutos`}});t=await ir(x.p,'dia');
 ok(`Meta personal ${dur} min: se distingue de la caminata del plan (15) y dice dónde se registra cada una`,/Tu meta personal\. La caminata de tu plan hoy es de 15 minutos y se registra aparte, en Entreno\. Marcar una no cambia la otra\./.test(t),t.slice(0,200));
 const r=await x.p.evaluate(()=>{const xp0=totalXP();A.toggle({dataset:{id:'m1'}});const a={done:!!(S.done[today()]||{}).m1,ses:S.train.sessions.filter(s=>s.date===today()).length,xp:totalXP()-xp0};return a});
 ok(`Meta personal ${dur} min: marcar el hábito no registra la caminata del plan y suma sus propios XP`,r.done&&r.ses===0&&r.xp>0,r);
 const r2=await x.p.evaluate(()=>{A.toggle({dataset:{id:'m1'}});S.train.sessions.unshift({id:'zz',at:Date.now(),date:today(),type:'caminata',stage:1,result:'completa',borg:3,pain:0,ex:[],exN:0,xp:50});save();render();return{done:!!(S.done[today()]||{}).m1,dur:S.missions[0].dur}});
 ok(`Meta personal ${dur} min: registrar la caminata del plan no marca el hábito ni cambia su duración`,!r2.done&&r2.dur===dur,r2);await x.b.close()}
// 5. Pausa real, con y sin cuestionario vencido
for(const id of ['c3a','c3b']){for(const simple of [0,1]){x=await abrir(id,{simple});t=await ir(x.p,'dia');
 const i1=t.search(/En pausa: tu plan de fuerza y caminata/),i2=t.search(/Siguen disponibles: Tomar agua/);
 ok(`Pausa ${id}${simple?' (simple)':''}: primero qué está en pausa, qué hacer y qué hábitos siguen disponibles`,i1>=0&&i2>i1&&/Ahora: toca aquí para ver qué hacer/.test(t)&&i1<(t.search(/RECUPERA/)<0?1e9:t.search(/RECUPERA/)),t.slice(0,500));
 if(id==='c3b')ok(`Pausa ${id}${simple?' (simple)':''}: la pausa conserva su prioridad con el cuestionario vencido`,/Registraste síntomas de alerta/.test(t)&&!/Responde el cuestionario previo/.test(t));
 await x.b.close()}}
// 6. Sesión registrada: primero el resultado y «Corregir el registro de hoy»
x=await abrir('c4');t=await ir(x.p,'entreno');
const o=await x.p.evaluate(()=>{const c=document.querySelector('#hoyFuerzaReg');const tx=c.innerText;return{tx,ok:tx.indexOf('Parcial')<tx.indexOf('Corregir el registro de hoy')&&tx.indexOf('Corregir el registro de hoy')<tx.indexOf('Próxima sesión de fuerza'),nm:/2 de 4 ejercicios/.test(tx)}});
ok('Registrada: Entreno muestra resultado, «2 de 4 ejercicios» y «Corregir» antes de la próxima sesión',o.ok&&o.nm,o.tx.slice(0,300));
const o2=await x.p.evaluate(()=>{const s=S.train.sessions[0];delete s.ex;delete s.exN;render();return document.querySelector('#hoyFuerzaReg').innerText});ok('Registrada: sin datos del registro no inventa «N de M»',!/de 4 ejercicios/.test(o2));
ok('Registrada: «Cuándo detenerte» y «Llamar al 131» siguen visibles',await samu(x.p));await x.b.close();
// 7. Cuenta nueva sin pauta ni plan
x=await abrir('c1b');t=await ir(x.p,'dia');ok('Cuenta nueva: explica qué puede hacer ahora, antes de la invitación a compartir',/Todavía no tienes ejercicios indicados ni un plan/.test(t)&&t.search(/Todavía no tienes/)<t.search(/RECUPERA/));
await x.p.click('.todo >> text=Todavía no tienes');await x.p.waitForTimeout(400);ok('Cuenta nueva: la acción principal lleva a armar el plan',/Activar mi plan|Crear mi plan/.test(await x.p.evaluate(()=>document.querySelector('#main').innerText)));
ok('Cuenta nueva: la invitación a compartir conserva su autorización expresa',/Autorizo de forma expresa/.test(await ir(x.p,'dia')));await x.b.close();
// 8. Editor del kinesiólogo: lo que ve el profesional = lo que ve el paciente; lo elegido se guarda explícito
x=await abrir('c1b');const e=await x.p.evaluate(()=>{const r={};SH.rxDraft=[{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana'},{ex:'mmii_ext_rodilla',dose:'2×10'}];
 r.a=rxDaysTxt(SH.rxDraft[0]);r.a2=rxDaysTxt(SH.rxDraft[1]);
 A.rxDay({dataset:{i:'0',d:'1'}});r.b=JSON.stringify(SH.rxDraft[0].days);A.rxDay({dataset:{i:'0',d:'1'}});r.c=JSON.stringify(SH.rxDraft[0].days);r.ct=rxDaysTxt(SH.rxDraft[0]);
 A.rxDay({dataset:{i:'1',d:'1'}});r.e=JSON.stringify(SH.rxDraft[1].days);
 A.rxDaysAll({dataset:{v:'0,1,2,3,4,5,6'}});r.d=rxDaysTxt(SH.rxDraft[0]);r.dl=SH.rxDraft[0].days.length;return r});
ok('Editor: pauta antigua «3 veces por semana» sin días → «Sin días asignados»; «2×10» sin días → «Todos los días» (como en v78)',e.a==='Sin días asignados'&&e.a2==='Todos los días',e);
ok('Editor: tocar un día lo asigna y quitarlo deja «Sin días asignados» guardado como lista vacía',e.b==='[1]'&&e.c==='[]'&&e.ct==='Sin días asignados',e);
ok('Editor: en un diario antiguo, quitar el lunes deja los otros 6 días',e.e==='[0,2,3,4,5,6]',e);
ok('Editor: «Todos los días» guarda los 7',e.d==='Todos los días'&&e.dl===7,e);await x.b.close();
x=await abrir('c1b');const lib=await x.p.evaluate(()=>{const n=()=>(rxOptions('').match(/<option /g)||[]).length;SH.rxArea=null;const all=n();SH.rxArea=RXA[0][0];const f=n();SH.rxArea=null;return{all,f,area:RXA[0][0]}});
ok('Editor: el filtro por zona de la biblioteca sigue funcionando (choque de nombres rxSet corregido)',lib.f>0&&lib.f<lib.all,lib);await x.b.close();
ok('sin errores de página',!x.errs.length,x.errs);await x.b.close();
srv.close();process.exit(require('./lib').fails?1:0)})();
