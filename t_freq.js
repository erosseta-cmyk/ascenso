// Etapa 1 (29-11-2026) · Frecuencia de la pauta: paciente (Mi día, modo simple, Entreno), panel y editor del kinesiólogo,
// adherencia versionada. Perfiles ficticios. Reloj fijo: martes 01-12-2026 10:00.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const T='2026-12-01',Y='2026-11-30',CLK=T+'T10:00:00-03:00';
const PAUTA=[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día'},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8'},{ex:'',name:'Elongar isquiotibiales',dose:'2×10'},
 {ex:'',name:'Respiración diafragmática',dose:'10 respiraciones',freq:{k:'susp'}},{ex:'',name:'Equilibrio en un pie',dose:'3×30 s',freq:{k:'alt'}},{ex:'',name:'Movilidad de tobillo',dose:'10 por lado',freq:{k:'daily',n:3}},
 {ex:'',name:'Puente en cama',dose:'2×10',freq:{k:'days',d:[1,3,5],n:1}},{ex:'',name:'Marcha con obstáculos',dose:'5 min',freq:{k:'custom',t:'cuando tengas rigidez'}}];
const MSG='Sigue las indicaciones que te entregó tu kinesiólogo. Si no recuerdas con qué frecuencia debes realizar este ejercicio, consulta antes de hacerlo.';
const paciente=(rx,mut)=>{const st=J(F.B);st.rxDone={[Y]:{'c:Equilibrio en un pie':Date.parse(Y+'T12:00:00-03:00')}};st.ui={simpleAsked:true};if(mut)mut(st);return{email:'f.frec@ejemplo.cl',state:st,mine:[{id:7,email:'kine.ficticio@ejemplo.cl',since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-20',rx:J(rx),clear:[]}],clock:CLK,confirm:true}};
// Ajuste 30-11 (decisión 30-11, punto 1): el paciente usa {confirm:true}: rodilla («1 vez al día») y hip thrust («3 veces por semana») quedan
// confirmadas como en la confirmación en bloque; «Elongar» (sin frecuencia) sigue por confirmar. Sin confirmar se prueba en t_etapa1c.js.
const txt=async(p,tab)=>{await p.evaluate(t=>{view.evo=null;S.seenStage=99;view.sOut=false;tab=t;render()},tab||'dia');await p.waitForTimeout(250);return p.innerText('#main')};
// Ajuste 29-11 (Etapa 1b): «Movilidad de tobillo» es 3 veces al día; con el registro de varias ejecuciones, una sola marca deja 1 de 3
// (antes contaba como hecho). La secuencia registra las 3 ejecuciones. Y el guardado del editor ahora exige resolver la contradicción
// entre «todos los días» escrito y Lun · Mié elegido: la prueba verifica el bloqueo y lo resuelve corrigiendo la dosis.
(async()=>{const srv=await serve(9061);let x,t;
 // ---------- Paciente: Mi día ----------
 x=await open(9061,paciente(PAUTA));t=await txt(x.p);
 ok('Mi día: cuenta solo lo diario y los días fijos de hoy («0 de 2»: rodilla y tobillo)',/0 de 2 ejercicios de hoy hechos/.test(t),t.slice(0,300));
 ok('Mi día: el de días fijos que no toca hoy (lun-mié-vie, hoy martes) no aparece',!/Puente en cama/.test(t));
 ok('Semanal sin días fijos: dosis original y «esta semana: 0 de 3»',/3×8-12, 3 veces por semana/.test(t)&&/[Ss]in días fijos · esta semana: 0 de 3/.test(t));
 /* Ajuste 30-11: «Frecuencia por confirmar» salía 3 veces seguidas (título, etiqueta, recuadro); queda el título del grupo y el mensaje aprobado. */
 ok('Por confirmar: bajo el título «Frecuencia por confirmar», con el mensaje textual aprobado y sin repetir el rótulo',/Frecuencia por confirmar\n[\s\S]{0,30}Elongar isquiotibiales/.test(t)&&t.includes(MSG)&&(t.match(/Frecuencia por confirmar/g)||[]).length===1,t.slice(0,900));
 ok('Varias veces al día: «3 veces al día»',/Movilidad de tobillo[\s\S]{0,40}3 veces al día/.test(t));
 ok('Día por medio hecho ayer: «lo hiciste ayer: hoy descansa»',/Día por medio · lo hiciste ayer: hoy descansa/.test(t));
 ok('Personalizada: muestra el texto del kinesiólogo',/Según indicación de tu kinesiólogo: cuando tengas rigidez/.test(t));
 ok('Suspendido: visible, sin botón para marcar',/Suspendido por ahora/.test(t)&&await x.p.evaluate(()=>![...document.querySelectorAll('.rxchk')].some(b=>/Respiración/.test(b.getAttribute('aria-label')))));
 ok('«Cuándo detenerte» y «Llamar al 131» siguen en Entreno',await(async()=>{const e=await txt(x.p,'entreno');await txt(x.p,'dia');return/Cuándo detenerte/.test(e)&&/131/.test(e)})());
 const seq=await x.p.evaluate(async()=>{const name=()=>{const b=document.querySelector('[data-act=rxStart]');return b?b.textContent:''};const o=[name()];rxMark('mmii_ext_rodilla',true);for(let q=0;q<3;q++){for(const z in RXTAP)delete RXTAP[z];rxRunAdd('c:Movilidad de tobillo')}render();o.push(name());rxMark('fz_hip_thrust',true);render();o.push(name());return o});
 ok('Invitación: primero lo de hoy; después, como opción («También puedes hacer hoy»), solo lo semanal que falta (nunca lo por confirmar, suspendido, en descanso ni personalizado)',/Empezar: Extensión de rodilla/.test(seq[0])&&/También puedes hacer hoy: Hip thrust/.test(seq[1])&&seq[2]==='',seq);
 t=await txt(x.p);ok('Marcar el semanal suma a la semana y no cambia el contador de hoy',/esta semana: 1 de 3/.test(t)&&/Hiciste todo lo de hoy|2 de 2/.test(t),t.slice(0,250));
 const mk=await x.p.evaluate(()=>{const b=[...document.querySelectorAll('.rxchk')].find(b=>/Elongar/.test(b.getAttribute('aria-label')));if(!b)return'sin botón';b.click();return rxIsDone('c:Elongar isquiotibiales')});
 ok('Por confirmar: se puede documentar si se hizo (no se oculta ni se bloquea)',mk===true,mk);
 ok('Sin errores (Mi día)',!x.errs.length,x.errs);await x.b.close();
 // ---------- Modo simple ----------
 x=await open(9061,paciente(PAUTA,st=>{st.ui={simple:true,big:true,simpleAsked:true}}));t=await txt(x.p);
 ok('Modo simple: mismo contador, mensaje textual y etiquetas',/0 de 2/.test(t)&&t.includes(MSG)&&/esta semana: 0 de 3/.test(t)&&/Frecuencia por confirmar/.test(t),t.slice(0,700));
 ok('Modo simple: «Empezar» lleva a lo de hoy',await x.p.evaluate(()=>{const b=document.querySelector('.simple .btn.pri[data-act=sxGo]');return!!b&&/Empezar/.test(b.textContent)}));await x.b.close();
 // ---------- Entreno ----------
 x=await open(9061,paciente(PAUTA));t=await txt(x.p,'entreno');
 /* Ajuste 30-11: lo por confirmar («Elongar») va aparte, en su recuadro; ya no se cuenta entre «con otra frecuencia» (antes 5). */
 ok('Entreno coincide: «Hoy marcaste 0 de 2 que te tocan hoy», 4 con otra frecuencia y lo por confirmar aparte',/Hoy marcaste 0 de 2 que te tocan hoy\. 4 con otra frecuencia/.test(t)&&/Frecuencia por confirmar/.test(t),t.match(/Hoy marcaste[^\n]{0,80}/));
 ok('Entreno: días fijos que no tocan hoy dicen «hoy no toca»; suspendido no se puede marcar',/Lun · Mié · Vie · hoy no toca/.test(t)&&/Suspendido por ahora\. No lo hagas hasta que tu kinesiólogo te lo indique/.test(t));
 ok('Entreno: mensaje de frecuencia por confirmar',t.includes(MSG));await x.b.close();
 // ---------- Semana completa y todos por confirmar ----------
 x=await open(9061,paciente([{ex:'',name:'Sentadilla',dose:'2×10',freq:{k:'week',n:1}}],st=>{st.rxDone[Y]={'c:Sentadilla':1}}));t=await txt(x.p);
 ok('Meta semanal cumplida: «esta semana: 1 de 1» y no invita a repetir',/esta semana: 1 de 1/.test(t)&&!(await x.p.$('[data-act=rxStart]')),t.slice(0,300));await x.b.close();
 x=await open(9061,paciente([{ex:'',name:'Elongar',dose:'2×10'},{ex:'',name:'Puente',dose:'10'}]));t=await txt(x.p);
 ok('Toda la pauta por confirmar: sigue visible («Tu pauta: 2 ejercicios»), sin pendientes ni invitación',/Tu pauta: 2 ejercicios/.test(t)&&t.includes(MSG)&&!(await x.p.$('[data-act=rxStart]')),t.slice(0,400));await x.b.close();
 x=await open(9061,paciente([{ex:'',name:'Elongar',dose:'2×10'}],st=>{st.ui={simple:true,big:true,simpleAsked:true};st.dayFb={[T]:{pain:8}}}));t=await txt(x.p);
 ok('Seguridad: con dolor 8 y la pauta por confirmar, el modo simple igual muestra el freno por dolor y «Avisarle a mi kinesiólogo»',/Marcaste dolor 8 de 10/.test(t)&&/Avisarle a mi kinesiólogo/.test(t),t.slice(0,600));await x.b.close();
 // ---------- Kinesiólogo: panel y editor ----------
 const pt={id:7,email:'f.frec@ejemplo.cl',name:'Paciente ficticia',since:'2026-10-01',stage:1,parq:Array(10).fill(false),parqKey:'x',clear:[],rxVersions:1,sessions:[],done:{},rxDone:{},rxFb:{},dayFb:{},loads:{},
  rx:[{ex:'',name:'Elongar isquiotibiales',dose:'2×10'},{ex:'',name:'Caminar',dose:'todos los días',days:[1,3]},{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día'}]};
 x=await open(9061,{email:'kine.ficticio@ejemplo.cl',state:J(F.B),pro:[pt],clock:CLK});t=await txt(x.p,'pacientes');
 ok('Panel: aviso general de pautas por confirmar',/1 paciente tiene ejercicios con frecuencia por confirmar/.test(t),t.slice(0,600));
 /* Ajuste 30-11 (decisión 30-11, punto 1): lo leído de la dosis («Extensión de rodilla», «1 vez al día») también queda por confirmar y se distingue. */
 ok('Panel: la ficha nombra los 3 ejercicios a revisar, cada uno con su categoría, y explica qué ve el paciente',/Frecuencia por confirmar en 3 ejercicios: Elongar isquiotibiales \(sin frecuencia\), Caminar \(la dosis escrita no coincide con los días guardados\), Extensión de rodilla sentado \(leída de la dosis: todos los días\)/.test(t)&&/no recibe recordatorio por ese ejercicio y no entra a su adherencia/.test(t)&&/La leída de la dosis ya aparece como propuesta/.test(t),t.match(/Frecuencia por confirmar en[^\n]*/));
 await x.p.evaluate(()=>document.querySelector('[id^=ptRev] [data-act=rxOpen]').click());await x.p.waitForTimeout(250);t=await x.p.innerText('#main');
 ok('Editor: los ambiguos piden elegir; el claro viene leído de la dosis para confirmar',/La dosis escrita no indica la frecuencia/.test(t)&&/La dosis escrita no coincide con los días guardados \(Lun · Mié\)/.test(t)&&/Leída de la dosis escrita: confírmala o cámbiala/.test(t));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(250);
 ok('Editor: no deja guardar sin confirmar la frecuencia',/Falta confirmar la frecuencia de 2 ejercicios/.test(await x.p.evaluate(()=>document.querySelector('#toast').textContent)));
 await x.p.selectOption('select.rxFq[data-i="0"]','week');await x.p.waitForTimeout(150);await x.p.fill('input.rxFqN[data-i="0"][data-f="n"]','3');await x.p.dispatchEvent('input.rxFqN[data-i="0"][data-f="n"]','change');await x.p.waitForTimeout(150);
 await x.p.selectOption('select.rxFq[data-i="1"]','days');await x.p.waitForTimeout(150);
 for(const d of [1,3])await x.p.evaluate(d=>document.querySelector(`[data-act=rxDay][data-i="1"][data-d="${d}"]`).click(),d);
 t=await x.p.innerText('#main');ok('Editor: avisa la contradicción entre «todos los días» escrito y Lun · Mié elegido',/La dosis escrita indica «Todos los días» y elegiste «Lun · Mié»/.test(t)&&/Para guardar, resuélvelo de una de estas formas/.test(t)&&!/Confirmo la frecuencia elegida/.test(t),t.match(/La dosis escrita indica[^\n]*/g));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(250);
 ok('Editor: no deja guardar con la contradicción sin resolver y no cambia la dosis por su cuenta',/Resuelve la diferencia entre la dosis escrita y la frecuencia en: Caminar/.test(await x.p.evaluate(()=>document.querySelector('#toast').textContent))&&await x.p.inputValue('input.rxF[data-i="1"][data-f="dose"]')==='todos los días');
 await x.p.fill('input.rxF[data-i="1"][data-f="dose"]','20 min');await x.p.dispatchEvent('input.rxF[data-i="1"][data-f="dose"]','change');await x.p.waitForTimeout(150);await x.p.evaluate(()=>render());await x.p.waitForTimeout(150);
 t=await x.p.innerText('#main');ok('Editor: vista previa «Así lo verá el paciente»',/Así lo verá el paciente: Elongar isquiotibiales · 2×10 · 3 veces por semana, sin días fijos/.test(t)&&/Así lo verá el paciente: Caminar · 20 min · Lun · Mié/.test(t),t.match(/Así lo verá[^\n]*/g));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(400);
 const sv=await x.p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx.map(r=>({f:r.freq,d:r.days})));
 ok('Guarda la frecuencia confirmada con la fecha desde la que rige (hoy) y, para clientes v78, los días explícitos (los 7 en «Todos los días»)',JSON.stringify(sv)===JSON.stringify([{f:{k:'week',n:3,max:0,since:T}},{f:{k:'days',d:[1,3],n:1,since:T},d:[1,3]},{f:{k:'daily',n:1,since:T},d:[0,1,2,3,4,5,6]}]),sv);
 t=await txt(x.p,'pacientes');ok('Panel: tras confirmar, desaparece el aviso',!/frecuencia por confirmar/i.test(t));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await x.p.waitForTimeout(200);
 await x.p.evaluate(()=>document.querySelector('[data-act=rxDaysAll][data-v="alt"]').click());await x.p.waitForTimeout(200);
 ok('Editor: «Día por medio» se aplica a toda la pauta de una vez',await x.p.evaluate(()=>SH.rxDraft.every(r=>r.freq&&r.freq.k==='alt')));
 await x.p.selectOption('select.rxFq[data-i="0"]','custom');await x.p.waitForTimeout(150);await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(200);
 ok('Editor: la personalizada exige escribir la indicación',/Falta confirmar la frecuencia de 1 ejercicio/.test(await x.p.evaluate(()=>document.querySelector('#toast').textContent)));
 ok('Sin errores (kinesiólogo)',!x.errs.length,x.errs);
 // ---------- Adherencia versionada ----------
 // Ajuste 29-11 (Etapa 1b): antes esta prueba exigía que una pauta sin frecuencia confirmada diera la misma cifra que el método 1.
 // La auditoría de las 23:37 pide lo contrario para el cálculo vigente: lo desconocido no penaliza ni se convierte en un % de incumplimiento.
 // Lo que se conserva intacto es lo histórico: semanas anteriores al 30-11 en el informe siguen con el método 1 (se verifica abajo).
 const r=await x.p.evaluate(()=>{const d=today(),mk=(rx,dn,run)=>({rx,rxDone:dn,rxRun:run});
  const leg=mk([{ex:'a',dose:'2×10'},{ex:'b',dose:'3 veces por semana'},{ex:'c',dose:'1 vez al día',days:[1,3]}],{[d]:{a:1,b:1}});
  const hoy=mk([{ex:'a',dose:'2×10',freq:{k:'week',n:3,since:d}},{ex:'c',dose:'10',freq:{k:'daily',n:2,since:d}}],{[d]:{c:1}},{[d]:{c:[{id:'1',at:1}]}});
  const pv=[{ex:'a',dose:'3×10'},{ex:'b',dose:'2×10',days:[2,4]}],h={},hd={};for(let i=0;i<40;i++){const z=addDays('2026-11-29',-i);if(i%2){hd[z]={a:1}}}
  const D=krData({rx:pv,rxDone:hd}),m1=D.weeks.filter(w=>w.start<RXV2&&w.adh!=null&&w.start>=Object.keys(hd).sort()[0]).map(w=>{const days=7;let dn=0,ex=0;for(const x of pv){dn+=krCnt({rxDone:hd},rxKey(x),w.start,days);ex+=Math.max(1,Math.min(days,Math.round(rxPerWeek(x.dose)*days/7)))}return[w.start,w.adh,Math.min(100,Math.round(dn/ex*100))]});
  return{leg:ptWeek(leg),hoy:ptWeek(hoy),m1}});
 ok('Adherencia: pauta antigua sin frecuencia confirmada → % «por confirmar» (no se penaliza), y los registros reales se informan',r.leg.pct===null&&r.leg.tot===0&&r.leg.real===2&&r.leg.cats.desconocida===1&&r.leg.cats.contradictoria===1&&r.leg.cats.identificada===1,r.leg);
 ok('Adherencia: confirmada HOY → hoy, día en curso, solo suma lo hecho (1 de 1, no «1 de 2»); el semanal espera una semana completa',r.hoy.tot===1&&r.hoy.done===1&&r.hoy.wait===1,r.hoy);
 ok('Adherencia histórica: semanas anteriores al 30-11 en el informe usan exactamente el método 1 (semanas completas; la primera se recorta desde el primer registro, igual que antes)',r.m1.length>=3&&r.m1.every(([,a,b])=>a===b),r.m1);
 await x.b.close();
 // Semana completa después de confirmar (reloj 08-12): semanal 3 + diaria 2×7 = 17; suspendido no cuenta; cambio a mitad de semana; fuera de calendario
 x=await open(9061,{email:'kine.ficticio@ejemplo.cl',state:J(F.B),pro:[],clock:'2026-12-08T10:00:00-03:00'});
 const q=await x.p.evaluate(()=>{const d=today(),c={};for(let i=0;i<7;i++)c[addDays(d,-i)]={c:[{id:'x'+i,at:1},{id:'y'+i,at:2}]};
  const full=ptWeek({rx:[{ex:'a',dose:'2×10',freq:{k:'week',n:3,since:'2026-11-30'}},{ex:'b',dose:'10',freq:{k:'susp',since:'2026-11-30'}},{ex:'c',dose:'10',freq:{k:'daily',n:2,since:'2026-11-30'}}],rxDone:{[d]:{a:1}},rxRun:c});
  const mid=ptWeek({rx:[{ex:'c',dose:'10',freq:{k:'daily',n:3,since:addDays(d,-2)}}],rxRun:c});
  const fuera=ptWeek({rx:[{ex:'e',dose:'10',freq:{k:'days',d:[1],n:1,since:'2026-11-30'}}],rxDone:{[d]:{e:1},[addDays(d,-1)]:{e:1}}});
  return{full,mid,fuera,dow:pdate(d).getDay()}});
 ok('Adherencia: semana completa con «2 veces al día» cuenta ejecuciones (14) + semanal 3 = 17; suspendido fuera; 15 de 17',q.full.tot===17&&q.full.done===15&&q.full.cats.suspendido===1,q.full);
 ok('Adherencia: cambio de pauta a mitad de semana (de 2 a 3 veces al día hace 2 días) → desde el cambio: 2 días cerrados × 3 + lo hecho hoy (2) = 8; hechas 6',q.mid.tot===8&&q.mid.done===6,q.mid);
 ok('Adherencia: el día en curso no cuenta como incumplido (pauta diaria sin nada hecho hoy → 0 esperadas hoy)',(await x.p.evaluate(()=>ptWeek({rx:[{ex:'z',dose:'10',freq:{k:'daily',n:2,since:today()}}]}))).tot===0);
 ok('Adherencia: registro fuera de calendario (días fijos lunes; hecho el lunes y el domingo) → 1 de 1 y 1 fuera de calendario',q.fuera.tot===1&&q.fuera.done===1&&q.fuera.out===1,q);
 await x.b.close();srv.close()})();
