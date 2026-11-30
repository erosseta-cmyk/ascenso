// Ajuste 30-11 (decisión 30-11, punto 1): esta prueba usa pautas de la época v78 para estudiar otra cosa; con {confirm:true} el arnés
// las deja confirmadas, igual que la confirmación en bloque del editor. La decisión misma (antiguas = por confirmar) se prueba en t_etapa1c.js.
// Ajuste 29-11 (Etapa 1b): la nota «N ejercicio no es para un día fijo» se reemplazó por la sección «Ejercicios de esta semana» que pediste
// (Mi día con «Ejercicios de hoy», «de esta semana» y «Frecuencia por confirmar»). Se verifica la sección en su lugar; el conteo de hoy no cambia.
// Indicación de hoy: Mi día, modo simple y Entreno coinciden (perfiles ficticios de recorrido.js).
const {serve,open,ok}=require('./lib');const {CASOS}=require('./recorrido');const J=o=>JSON.parse(JSON.stringify(o));
// Ajuste 30-11 (Etapa 2): la caminata del kinesiólogo ya no se reconoce por su nombre («camin»); sustituye a la del plan solo si él lo define.
// En c7 se deja la relación como la pondría el kinesiólogo: «Caminar 10 minutos» sustituye la caminata del plan; rodilla y hip thrust complementan la fuerza.
const REL7=(s,m)=>{const r=m[0].rx;r[0].rel={t:'comp',a:['fuerza']};r[1].rel={t:'comp',a:['fuerza']};r[2].rel={t:'sust',a:['caminata']}};
const abrir=async(id,{w=390,big=0,simple=0,mut,T,norel}={})=>{const cs=CASOS[id],{state,mine}=cs.mk(cs.T);state.ui={big:!!big,simple:!!simple,simpleAsked:true};if(id==='c7'&&!norel&&mine&&mine[0]&&mine[0].rx&&mine[0].rx.length===3)REL7(state,mine);if(mut)mut(state,mine);return open(9051,{confirm:true,email:'f.'+id+'@ejemplo.cl',state:J(state),mine:mine?J(mine):undefined,width:w,clock:(T||cs.T)+'T10:00:00-03:00'})};
const ir=async(p,k)=>{await p.evaluate(k=>{view.sOut=false;tab=k;render();scrollTo(0,0)},k);await p.waitForTimeout(350);return p.evaluate(()=>document.querySelector('#main').innerText)};
const samu=async p=>{const t=await ir(p,'entreno');return/Cuándo detenerte/.test(t)&&/Llamar al 131/.test(t)};
(async()=>{const srv=await serve(9051);let x,t;
// 1. Pauta guardada en v78 (sin «freq»): «1 vez al día» y «todos los días» se leen como diarios; «3 veces por semana»
//    queda semanal sin días fijos, con su dosis original y «esta semana: x de 3» (Etapa 1, D3 y D5). (c1a)
x=await abrir('c1a');t=await ir(x.p,'dia');
ok('Pauta de v78: cuentan los diarios («0 de 2 ejercicios de hoy hechos») y el semanal va aparte, en «Ejercicios de esta semana»',/0 de 2 ejercicios de hoy hechos/.test(t)&&/Ejercicios de esta semana/.test(t),t.slice(0,300));
ok('Semanal: se conserva la dosis original «3×8-12, 3 veces por semana» y se muestra «esta semana: 0 de 3»',/3×8-12, 3 veces por semana/.test(t)&&/esta semana: 0 de 3/.test(t));
ok('Semanal: no hay contador «0 de 3 ejercicios de hoy»',!/0 de 3 ejercicios/.test(t));
ok('Semanal: el ejercicio se puede marcar',await x.p.evaluate(()=>{const b=[...document.querySelectorAll('.rxchk')].find(b=>/Hip thrust/.test(b.getAttribute('aria-label')));if(!b)return false;b.click();return true})&&await x.p.waitForTimeout(300).then(()=>x.p.evaluate(()=>rxIsDone('fz_hip_thrust'))));
t=await ir(x.p,'dia');ok('Semanal: marcarlo suma a la semana y no cambia el contador de hoy',/0 de 2 ejercicios de hoy hechos/.test(t)&&/esta semana: 1 de 3/.test(t));
t=await ir(x.p,'entreno');ok('Pauta de v78: Entreno coincide («0 de 2 que te tocan hoy», 1 con otra frecuencia) y muestra «Todos los días» en los diarios',/Hoy marcaste 0 de 2 que te tocan hoy\. 1 con otra frecuencia/.test(t)&&/📅 3 veces por semana, sin días fijos/.test(t)&&/📅 Todos los días/.test(t),t.match(/Hoy[^\n]{0,90}/));
ok('«Cuándo detenerte» y «Llamar al 131» siguen visibles',await samu(x.p));await x.b.close();
x=await abrir('c1a',{simple:1});t=await ir(x.p,'dia');ok('Pauta de v78, modo simple: mismo contador y la etiqueta semanal',/0 de 2 ejercicios de hoy hechos/.test(t)&&/esta semana: 0 de 3/.test(t));await x.b.close();
// 1b. Todos los ejercicios semanales confirmados por el kinesiólogo: la pauta sigue visible y no hay pendientes de hoy
const semanales=(s,m)=>{m[0].rx.forEach(it=>{it.freq={k:'week',n:3}})};
x=await abrir('c1a',{mut:semanales});t=await ir(x.p,'dia');
ok('Todos semanales: Mi día muestra que existe una pauta, sin contador de hoy',/Tu pauta: 3 ejercicios/.test(t)&&/Hoy ninguno es para un día fijo/.test(t),t.slice(0,300));
t=await ir(x.p,'entreno');ok('Todos semanales: Entreno no cuenta pendientes de hoy',/Hoy no tienes ejercicios de día fijo\. 3 con otra frecuencia/.test(t),t.match(/Hoy[^\n]{0,90}/));await x.b.close();
x=await abrir('c1a',{simple:1,mut:semanales});t=await ir(x.p,'dia');ok('Todos semanales, modo simple: «Tu pauta: 3 ejercicios» y la etiqueta por ejercicio',/Tu pauta: 3 ejercicios/.test(t)&&(t.match(/sin días fijos · esta semana/gi)||[]).length>=3);await x.b.close();
// 2. Diario explícito, días seleccionados y mezcla (c7, martes)
x=await abrir('c7');t=await ir(x.p,'dia');
ok('Mezcla: cuenta solo lo diario (2) y pone el semanal en «Ejercicios de esta semana»',/0 de 2 ejercicios de hoy hechos/.test(t)&&/Ejercicios de esta semana/.test(t),t.slice(0,400));
t=await ir(x.p,'entreno');ok('Mezcla: Entreno coincide («0 de 2 que te tocan hoy», 1 con otra frecuencia)',/Hoy marcaste 0 de 2 que te tocan hoy\. 1 con otra frecuencia/.test(t));await x.b.close();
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
x=await abrir('c7',{mut:semanal});t=await ir(x.p,'dia');ok('Caminata del kinesiólogo «3 veces por semana» (sustituye, confirmada): no se da por indicada hoy; se muestra el plan y la caminata queda semanal sin días fijos',!/Hoy tu kinesiólogo te indicó caminar/.test(t)&&/Caminar 10 minutos[\s\S]{0,80}[Ss]in días fijos · esta semana/.test(t),t.slice(0,700));await x.b.close();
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
// 8. Editor del kinesiólogo (Etapa 1, D4): la frecuencia es obligatoria; lo legible de una dosis antigua se propone y lo ambiguo se pide
x=await abrir('c1b');const e=await x.p.evaluate(()=>{SH.rxDraft=[{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana'},{ex:'mmii_ext_rodilla',dose:'2×10'},{ex:'',name:'Caminar',dose:'todos los días',days:[1,3]}];SH.rxDraft.forEach(rxFqPrep);
 const r={a:JSON.stringify(SH.rxDraft[0].freq),as:!!SH.rxDraft[0]._sug,b:SH.rxDraft[1].freq,br:SH.rxDraft[1]._rev,c:SH.rxDraft[2].freq,cr:SH.rxDraft[2]._rev};
 A.rxDay({dataset:{i:'1',d:'1'}});r.d=JSON.stringify(SH.rxDraft[1].freq);A.rxDay({dataset:{i:'1',d:'1'}});r.e=JSON.stringify(SH.rxDraft[1].freq);
 A.rxDaysAll({dataset:{v:'daily'}});r.f=SH.rxDraft.map(x=>x.freq.k).join();return r});
ok('Editor: «3 veces por semana» se propone como semanal (leída de la dosis, por confirmar al guardar)',e.a==='{"k":"week","n":3,"max":0}'&&e.as,e);
ok('Editor: «2×10» y la contradicción quedan sin frecuencia y explican por qué',e.b===null&&/no indica la frecuencia/.test(e.br)&&e.c===null&&/no coincide con los días guardados/.test(e.cr),e);
ok('Editor: tocar un día crea «días específicos»; quitarlo deja la lista vacía (no se puede guardar así)',e.d==='{"k":"days","d":[1],"n":1}'&&e.e==='{"k":"days","d":[],"n":1}',e);
ok('Editor: la frecuencia para toda la pauta se aplica a todos',e.f==='daily,daily,daily',e);await x.b.close();
x=await abrir('c1b');const lib=await x.p.evaluate(()=>{const n=()=>(rxOptions('').match(/<option /g)||[]).length;SH.rxArea=null;const all=n();SH.rxArea=RXA[0][0];const f=n();SH.rxArea=null;return{all,f,area:RXA[0][0]}});
ok('Editor: el filtro por zona de la biblioteca sigue funcionando (choque de nombres rxSet corregido)',lib.f>0&&lib.f<lib.all,lib);await x.b.close();
ok('sin errores de página',!x.errs.length,x.errs);await x.b.close();
srv.close();process.exit(require('./lib').fails?1:0)})();
