// Etapa 1 (29-11-2026) · Frecuencia de la pauta: paciente (Mi día, modo simple, Entreno), panel y editor del kinesiólogo,
// adherencia versionada. Perfiles ficticios. Reloj fijo: martes 01-12-2026 10:00.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const T='2026-12-01',Y='2026-11-30',CLK=T+'T10:00:00-03:00';
const PAUTA=[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día'},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8'},{ex:'',name:'Elongar isquiotibiales',dose:'2×10'},
 {ex:'',name:'Respiración diafragmática',dose:'10 respiraciones',freq:{k:'susp'}},{ex:'',name:'Equilibrio en un pie',dose:'3×30 s',freq:{k:'alt'}},{ex:'',name:'Movilidad de tobillo',dose:'10 por lado',freq:{k:'daily',n:3}},
 {ex:'',name:'Puente en cama',dose:'2×10',freq:{k:'days',d:[1,3,5],n:1}},{ex:'',name:'Marcha con obstáculos',dose:'5 min',freq:{k:'custom',t:'cuando tengas rigidez'}}];
const MSG='Sigue las indicaciones que te entregó tu kinesiólogo. Si no recuerdas con qué frecuencia debes realizar este ejercicio, consulta antes de hacerlo.';
const paciente=(rx,mut)=>{const st=J(F.B);st.rxDone={[Y]:{'c:Equilibrio en un pie':Date.parse(Y+'T12:00:00-03:00')}};st.ui={simpleAsked:true};if(mut)mut(st);return{email:'f.frec@ejemplo.cl',state:st,mine:[{id:7,email:'kine.ficticio@ejemplo.cl',since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-20',rx:J(rx),clear:[]}],clock:CLK}};
const txt=async(p,tab)=>{await p.evaluate(t=>{view.evo=null;S.seenStage=99;view.sOut=false;tab=t;render()},tab||'dia');await p.waitForTimeout(250);return p.innerText('#main')};
(async()=>{const srv=await serve(9061);let x,t;
 // ---------- Paciente: Mi día ----------
 x=await open(9061,paciente(PAUTA));t=await txt(x.p);
 ok('Mi día: cuenta solo lo diario y los días fijos de hoy («0 de 2»: rodilla y tobillo)',/0 de 2 ejercicios de hoy hechos/.test(t),t.slice(0,300));
 ok('Mi día: el de días fijos que no toca hoy (lun-mié-vie, hoy martes) no aparece',!/Puente en cama/.test(t));
 ok('Semanal sin días fijos: dosis original y «esta semana: 0 de 3»',/3×8-12, 3 veces por semana/.test(t)&&/Sin días fijos · esta semana: 0 de 3/.test(t));
 ok('Por confirmar: etiqueta y el mensaje textual aprobado',/Elongar isquiotibiales[\s\S]{0,40}Frecuencia por confirmar/.test(t)&&t.includes(MSG),t.slice(0,900));
 ok('Varias veces al día: «3 veces al día»',/Movilidad de tobillo[\s\S]{0,40}3 veces al día/.test(t));
 ok('Día por medio hecho ayer: «lo hiciste ayer: hoy descansa»',/Día por medio · lo hiciste ayer: hoy descansa/.test(t));
 ok('Personalizada: muestra el texto del kinesiólogo',/Según indicación de tu kinesiólogo: cuando tengas rigidez/.test(t));
 ok('Suspendido: visible, sin botón para marcar',/Suspendido por ahora/.test(t)&&await x.p.evaluate(()=>![...document.querySelectorAll('.rxchk')].some(b=>/Respiración/.test(b.getAttribute('aria-label')))));
 ok('«Cuándo detenerte» y «Llamar al 131» siguen en Entreno',await(async()=>{const e=await txt(x.p,'entreno');await txt(x.p,'dia');return/Cuándo detenerte/.test(e)&&/131/.test(e)})());
 const seq=await x.p.evaluate(async()=>{const name=()=>{const b=document.querySelector('[data-act=rxStart]');return b?b.textContent:''};const o=[name()];for(const k of['mmii_ext_rodilla','c:Movilidad de tobillo']){rxMark(k,true);render()}o.push(name());rxMark('fz_hip_thrust',true);render();o.push(name());return o});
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
 ok('Entreno coincide: «Hoy marcaste 0 de 2 que te tocan hoy» y el resto con su frecuencia',/Hoy marcaste 0 de 2 que te tocan hoy\. 5 con otra frecuencia/.test(t),t.match(/Hoy marcaste[^\n]{0,80}/));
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
 ok('Panel: la ficha nombra los 2 ejercicios a revisar (por confirmar y contradicción) y explica qué ve el paciente',/Frecuencia por confirmar en 2 ejercicios: Elongar isquiotibiales, Caminar \(la dosis escrita no coincide con los días guardados\)/.test(t)&&/no recibe recordatorio por ese ejercicio/.test(t));
 await x.p.evaluate(()=>document.querySelector('[id^=ptRev] [data-act=rxOpen]').click());await x.p.waitForTimeout(250);t=await x.p.innerText('#main');
 ok('Editor: los ambiguos piden elegir; el claro viene leído de la dosis para confirmar',/La dosis escrita no indica la frecuencia/.test(t)&&/La dosis escrita no coincide con los días guardados \(Lun · Mié\)/.test(t)&&/Leída de la dosis escrita: confírmala o cámbiala/.test(t));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(250);
 ok('Editor: no deja guardar sin confirmar la frecuencia',/Falta confirmar la frecuencia de 2 ejercicios/.test(await x.p.evaluate(()=>document.querySelector('#toast').textContent)));
 await x.p.selectOption('select.rxFq[data-i="0"]','week');await x.p.waitForTimeout(150);await x.p.fill('input.rxFqN[data-i="0"][data-f="n"]','3');await x.p.dispatchEvent('input.rxFqN[data-i="0"][data-f="n"]','change');await x.p.waitForTimeout(150);
 await x.p.selectOption('select.rxFq[data-i="1"]','days');await x.p.waitForTimeout(150);
 for(const d of [1,3])await x.p.evaluate(d=>document.querySelector(`[data-act=rxDay][data-i="1"][data-d="${d}"]`).click(),d);
 t=await x.p.innerText('#main');ok('Editor: vista previa «Así lo verá el paciente»',/Así lo verá el paciente: Elongar isquiotibiales · 2×10 · 3 veces por semana, sin días fijos/.test(t)&&/Así lo verá el paciente: Caminar · todos los días · Lun · Mié/.test(t),t.match(/Así lo verá[^\n]*/g));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(400);
 const sv=await x.p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx.map(r=>({f:r.freq,d:r.days})));
 ok('Guarda la frecuencia confirmada y, para clientes v78, los días explícitos (los 7 en «Todos los días»)',JSON.stringify(sv)===JSON.stringify([{f:{k:'week',n:3,max:0}},{f:{k:'days',d:[1,3],n:1},d:[1,3]},{f:{k:'daily',n:1},d:[0,1,2,3,4,5,6]}]),sv);
 t=await txt(x.p,'pacientes');ok('Panel: tras confirmar, desaparece el aviso',!/frecuencia por confirmar/i.test(t));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await x.p.waitForTimeout(200);
 await x.p.evaluate(()=>document.querySelector('[data-act=rxDaysAll][data-v="alt"]').click());await x.p.waitForTimeout(200);
 ok('Editor: «Día por medio» se aplica a toda la pauta de una vez',await x.p.evaluate(()=>SH.rxDraft.every(r=>r.freq&&r.freq.k==='alt')));
 await x.p.selectOption('select.rxFq[data-i="0"]','custom');await x.p.waitForTimeout(150);await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(200);
 ok('Editor: la personalizada exige escribir la indicación',/Falta confirmar la frecuencia de 1 ejercicio/.test(await x.p.evaluate(()=>document.querySelector('#toast').textContent)));
 ok('Sin errores (kinesiólogo)',!x.errs.length,x.errs);
 // ---------- Adherencia versionada (D1) ----------
 const old=fs.readFileSync('/tmp/old76.html','utf8');const g=(s,n)=>{const i=s.indexOf(n);return s.slice(i,s.indexOf('\nfunction ',i+5))};
 const r=await x.p.evaluate(([w0,p0])=>{eval(w0.replace('function ptWeek(','function ptWeekV1(').replace(/rxPerWeek\(/g,'rxPerWeekV1(')+';'+p0.replace('function rxPerWeek(','function rxPerWeekV1(')+';window.ptWeekV1=ptWeekV1');
  const d=today(),mk=(rx,dn)=>({rx,rxDone:dn});const leg=mk([{ex:'a',dose:'2×10'},{ex:'b',dose:'3 veces por semana'},{ex:'c',dose:'1 vez al día',days:[1,3]}],{[d]:{a:1,b:1}});
  const nuevo=mk([{ex:'a',dose:'2×10',freq:{k:'week',n:3}},{ex:'b',dose:'10',freq:{k:'susp'}},{ex:'c',dose:'10',freq:{k:'daily',n:2}}],{[d]:{a:1}});
  return{leg:[ptWeek(leg),ptWeekV1(leg)],nuevo:ptWeek(nuevo)}},[g(old,'function ptWeek('),g(old,'function rxPerWeek(')]);
 ok('Adherencia: pautas anteriores (sin frecuencia confirmada) dan exactamente la misma cifra que antes',JSON.stringify(r.leg[0])===JSON.stringify(r.leg[1]),r.leg);
 ok('Adherencia: con frecuencia confirmada se espera lo indicado (semanal 3 + diaria 7; suspendido no cuenta)',r.nuevo&&r.nuevo.tot===10,r.nuevo);
 await x.b.close();srv.close()})();
