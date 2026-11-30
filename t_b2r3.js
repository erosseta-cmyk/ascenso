// Ajuste 30-11 (decisión 30-11, punto 1): esta prueba usa pautas de la época v78 para estudiar otra cosa; con {confirm:true} el arnés
// las deja confirmadas, igual que la confirmación en bloque del editor. La decisión misma (antiguas = por confirmar) se prueba en t_etapa1c.js.
// B2 ronda 3 · mismo perfil ficticio: cuestionario vencido + pausa por síntomas activa. Pantalla (Mi día, modo simple, Entreno), alarma y 19:00.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const J=o=>JSON.parse(JSON.stringify(o));const fs=require('fs');const OUT=process.env.OUT;if(OUT)fs.mkdirSync(OUT,{recursive:true});
const R=[];const ok2=(n,c,x)=>{R.push({n,ok:!!c});ok(n,c,x)};const ROWS=[];const tab=(a,b,c,d)=>ROWS.push({estado:a,esperado:b,obtenido:c,entorno:d});
const DAY='2026-11-27',AT='2026-11-27T10:29:30-03:00';
function prof(){const st=J(F.B);const t=st.train;t.parq=Array(10).fill(false);t.parqAt='2025-10-01';t.parqTs=String(Date.parse('2025-10-01T10:00:00-03:00'));t.plan.days='lun-mie-vie';t.plan.walk=15;t.senior=false;
 t.sessions=[{id:'s1',date:DAY,type:'caminata',alert:true,pain:1,result:'parcial',borg:4,ex:[],exN:0,xp:25,at:Date.parse(DAY+'T09:00:00-03:00')}];t.hold={at:DAY,kind:'sintomas',sid:'s1'};
 st.missions=[{id:'wk',name:'Caminar 20 minutos',cat:'Cuerpo',xp:20,time:'10:30',dur:20,days:[0,1,2,3,4,5,6],created:'2026-01-01'},{id:'ag',name:'Tomar agua',cat:'Salud',xp:10,time:'10:30',dur:0,days:[0,1,2,3,4,5,6],created:'2026-01-01'}];st.done={};st.rxDone={};st.ui=Object.assign(st.ui||{},{simpleAsked:true,waNo:true,kineAsked:true});return st}
// Etapa 1: dosis sin frecuencia quedan por confirmar; la prueba mide la coincidencia app-servidor de lo pendiente, así que la dosis dice la frecuencia.
const MINE=[{email:'kine@prueba.cl',since:'2026-11-01',rx:[{ex:'a',dose:'10, todos los días'},{name:'Elongar',dose:'3x30 s, 1 vez al día'}],rxAt:'2026-11-20',id:1,clear:[]}];
const prep=()=>{view.evo=null;S.seenStage=99;AL.on=true;AL.fired={};AL.snooze={};alSave();window.__shows=[];const _as=alShow;window.alShow=function(t,sub,id,op){_as(t,sub,id,op);window.__shows.push(id)};
 Object.defineProperty(Notification,'permission',{configurable:true,get:()=>'granted'});Object.defineProperty(navigator.serviceWorker,'ready',{configurable:true,get:()=>Promise.resolve({showNotification:()=>Promise.resolve()})});return true};
const look=()=>{const o={};const tr=trainReady();S.ui.simple=false;tab='dia';render();o.dia=document.querySelector('#main').innerText;S.ui.simple=true;render();o.simple=document.querySelector('#main').innerText;S.ui.simple=false;tab='entreno';render();const m=document.querySelector('#main');o.ent=m.innerText;o.parqForm=!!m.querySelector('#parqForm');o.parqPend=!!m.querySelector('#parqPend');tab='dia';render();
 const wk=S.missions.find(x=>x.id==='wk'),ag=S.missions.find(x=>x.id==='ag');o.tr=tr;o.wkPausa=mPaused(wk,today());o.agPausa=mPaused(ag,today());o.rx=rxPause()?'pausa':'habilitada';const dt=o.dia.match(/(\d+) de (\d+) ejercicios de hoy hechos/);o.rxPend=rxPause()?0:dt?(+dt[2]-+dt[1]):null;return o};
const drain=()=>{for(let i=0;i<8;i++){alStop();alCheck()}alStop();const r=window.__shows.slice().sort().join(',');window.__shows.length=0;return r};
const ord=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b);return i>=0&&j>i};
(async()=>{const port=9101;const srv=await serve(port);
 // 1. Pausa activa + cuestionario vencido
 {const {b,p,errs}=await open(port,{confirm:true,email:'rosa@prueba.cl',state:prof(),mine:J(MINE),clock:AT});await p.evaluate(prep);await p.waitForTimeout(300);
  const o=await p.evaluate(look);
  ok2('1 · estado del plan: pausa (no cuestionario)',o.tr==='hold',o.tr);
  ok2('1 · Mi día: primero la pausa y después el cuestionario pendiente',ord(o.dia,'Registraste síntomas de alerta','responder de nuevo el cuestionario previo')&&!/Responde el cuestionario previo/.test(o.dia),o.dia.slice(0,700));
  ok2('1 · Modo simple: primero la pausa y después el cuestionario pendiente',ord(o.simple,'Registraste síntomas de alerta','responder de nuevo el cuestionario previo'),o.simple.slice(0,900));
  ok2('1 · Entreno: «Tu plan está en pausa» y debajo el aviso del cuestionario; sin el formulario',ord(o.ent,'Tu plan está en pausa','tu cuestionario previo venció')&&o.parqPend&&!o.parqForm,o.ent.slice(0,800));
  ok2('1 · Caminata en pausa; agua habilitada; pauta del kinesiólogo en pausa',o.wkPausa&&!o.agPausa&&o.rx==='pausa',o);
  if(OUT){await p.evaluate(()=>{tab='dia';render();scrollTo(0,0)});await p.screenshot({path:OUT+'/pausa_vencido_midia.png'});await p.evaluate(()=>{tab='entreno';render();scrollTo(0,0)});await p.screenshot({path:OUT+'/pausa_vencido_entreno.png',fullPage:true});await p.evaluate(()=>{tab='dia';render()})}
  await p.clock.fastForward('01:00');const f=await p.evaluate(drain);ok2('1 · Alarma 10:30 con la app abierta: solo «Tomar agua»',f==='ag',f);
  tab('Cuestionario vencido + pausa por síntomas activa','Pausa primero; caminata y pauta en pausa; agua disponible',`Pantallas: pausa y luego cuestionario; alarma 10:30: ${f}; 19:00: pauta en pausa (0)`,'App en navegador de prueba');
  // 2. Responder el cuestionario no levanta la pausa
  const o2=await p.evaluate(()=>{const t=S.train;t.parq=PARQ.map(()=>false);t.parqAt=today();t.parqTs=String(Date.now());t.cleared=null;t.clearedBy=null;save();render();return trainReady()});
  const o2b=await p.evaluate(look);ok2('2 · Responder el cuestionario no levanta la pausa por síntomas',o2==='hold'&&o2b.wkPausa&&o2b.rx==='pausa'&&!o2b.parqPend&&/Solo tu kinesiólogo puede levantar esta pausa/.test(o2b.ent),{o2,o2b:{tr:o2b.tr,wk:o2b.wkPausa,rx:o2b.rx}});
  tab('Se responde el cuestionario con la pausa activa','La pausa sigue','Sigue en pausa; caminata y pauta en pausa','App en navegador de prueba');
  ok2('1-2 · sin errores',!errs.length,errs);await b.close()}
 // 3. Levantar la pausa por la vía autorizada (kinesiólogo), sin y con cuestionario respondido
 for(const [lbl,ans,trExp] of [['sin responder el cuestionario',false,'parq'],['con el cuestionario respondido',true,'ok']]){
  const st=prof();if(ans){st.train.parqAt=DAY;st.train.parqTs=String(Date.parse(DAY+'T09:20:00-03:00'))}
  const {b,p,errs}=await open(port,{confirm:true,email:'rosa@prueba.cl',state:st,mine:J(MINE),clock:AT});await p.evaluate(prep);await p.waitForTimeout(300);
  const t0=await p.evaluate(()=>trainReady());
  await p.evaluate(()=>{SH.mine[0].clear=[{kind:'hold',key:'s1',at:new Date().toISOString(),by:'kine@prueba.cl'}];clrSync()});await p.waitForTimeout(500);
  const o=await p.evaluate(look);await p.clock.fastForward('01:00');const f=await p.evaluate(drain);
  ok2(`3 · Kinesiólogo levanta la pausa (${lbl}): ${t0} → ${o.tr}`,t0==='hold'&&o.tr===trExp,{t0,tr:o.tr});
  ok2(`3 · (${lbl}) vistas y avisos coinciden: caminata y pauta habilitadas; suenan caminata y agua`,!o.wkPausa&&o.rx==='habilitada'&&f==='ag,wk'&&(trExp==='parq'?/Responde el cuestionario previo/.test(o.dia)&&o.parqForm:!o.parqForm),{o:{tr:o.tr,wk:o.wkPausa,rx:o.rx,pf:o.parqForm},f});
  ok2(`3 · (${lbl}) Mi día muestra 2 ejercicios pendientes, igual que el servidor a las 19:00`,o.rxPend===2,o.rxPend);
  tab(`Kinesiólogo levanta la pausa ${lbl}`,'Vistas y avisos vuelven a coincidir',`Estado ${o.tr}; alarma 10:30: ${f}; Mi día: ${o.rxPend} ejercicios pendientes`,'App en navegador de prueba');
  ok2(`3 · (${lbl}) sin errores`,!errs.length,errs);await b.close()}
 // 4. Solo venció el cuestionario: comportamiento vigente
 {const st=prof();st.train.hold=null;st.train.sessions=[];const {b,p,errs}=await open(port,{confirm:true,email:'rosa@prueba.cl',state:st,mine:J(MINE),clock:AT});await p.evaluate(prep);await p.waitForTimeout(300);
  const o=await p.evaluate(look);await p.clock.fastForward('01:00');const f=await p.evaluate(drain);
  ok2('4 · Solo venció el cuestionario: se pide el cuestionario; hábitos y pauta habilitados; suenan caminata y agua (sin cambios)',o.tr==='parq'&&o.parqForm&&!o.wkPausa&&o.rx==='habilitada'&&f==='ag,wk',{tr:o.tr,f});ok2('4 · sin errores',!errs.length,errs);await b.close()}
 const fl=R.filter(x=>!x.ok).length;console.log(`\n${R.length-fl}/${R.length} OK`);fs.writeFileSync('/tmp/t_b2r3_tabla.json',JSON.stringify(ROWS,null,1));srv.close();process.exit(fl?1:0)})();
