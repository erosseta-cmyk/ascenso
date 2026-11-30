// Cierre de la Etapa 1b (decisiones del 30-11): 1) identificada ≠ confirmada, confirmación en bloque; 2) contradicción con dos caminos;
// 3) ejecuciones adicionales; 9) adherencia (rangos, excesos, pausas, cambio de año, correcciones). Perfiles ficticios.
// Reloj: martes 01-12-2026 10:00 salvo que se indique otro.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const J=o=>JSON.parse(JSON.stringify(o));
const T='2026-12-01',CLK=T+'T10:00:00-03:00',EM='f.e1c@ejemplo.cl',KINE='kine.ficticio@ejemplo.cl';
const MSG='Sigue las indicaciones que te entregó tu kinesiólogo. Si no recuerdas con qué frecuencia debes realizar este ejercicio, consulta antes de hacerlo.';
const DONE='Ya completaste las indicaciones de hoy. Recuerda respetar la frecuencia y los descansos indicados por tu kinesiólogo.';
const LEG=[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, todos los días'},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8'},{ex:'',name:'Puente en cama',dose:'2×10',days:[1,3]},{ex:'',name:'Elongar isquiotibiales',dose:'2×10'}];
const mine=rx=>[{id:7,email:KINE,since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-20',rx:J(rx),clear:[]}];
const pac=(rx,mut,clock)=>{const st=J(F.B);st.ui={simpleAsked:true};if(mut)mut(st);return{email:EM,state:st,mine:mine(rx),clock:clock||CLK}};
const txt=async(p,t)=>{await p.evaluate(t=>{view.evo=null;S.seenStage=99;view.sOut=false;tab=t;render()},t||'dia');await p.waitForTimeout(250);return p.innerText('#main')};
const ptBase=(rx,extra)=>Object.assign({id:7,email:EM,name:'Paciente ficticia',since:'2026-10-01',stage:1,parq:Array(10).fill(false),parqKey:'x',clear:[],rxVersions:1,sessions:[],done:{},rxDone:{},rxFb:{},dayFb:{},loads:{},rx:J(rx)},extra||{});
(async()=>{const srv=await serve(9063);let x,t,r;
 // ===== 1 · Pautas antiguas: identificadas, sin obligación =====
 x=await open(9063,pac(LEG));t=await txt(x.p);
 ok('1 · pauta antigua: no hay contador «de hoy» ni «Empezar» (lo identificado no es obligación)',!/ejercicios de hoy hechos/.test(t)&&!(await x.p.$('[data-act=rxStart]')),t.slice(0,400));
 ok('1 · todo va en «Frecuencia por confirmar», una vez, con el mensaje aprobado y la dosis original intacta',/Frecuencia por confirmar/.test(t)&&(t.match(/Frecuencia por confirmar/g)||[]).length===1&&t.includes(MSG)&&LEG.every(it=>t.includes(it.dose)),t.slice(0,900));
 ok('1 · la frecuencia identificada se muestra como información («Según tu pauta: Lun · Mié» para los días guardados; la escrita en la dosis no se repite)',/Puente en cama[\s\S]{0,40}Según tu pauta: Lun · Mié/.test(t)&&!/Según tu pauta: Todos los días/.test(t));
 r=await x.p.evaluate(()=>{const b=[...document.querySelectorAll('.rxchk')].find(b=>/Extensión de rodilla/.test(b.getAttribute('aria-label')));if(!b)return'sin botón';b.click();return rxIsDone('mmii_ext_rodilla')});
 ok('1 · el paciente no pierde sus ejercicios: puede documentar lo que hizo',r===true,r);
 t=await txt(x.p,'entreno');ok('1 · Entreno: la pauta sigue completa y visible, sin «que te tocan hoy»',LEG.every(it=>t.includes(it.dose))&&/Hoy no tienes ejercicios de día fijo/.test(t),t.match(/Hoy[^\n]{0,80}/));await x.b.close();
 x=await open(9063,pac(LEG,st=>{st.ui={simple:true,big:true,simpleAsked:true}}));t=await txt(x.p);
 ok('1 · modo simple: «Tu pauta: 4 ejercicios», sin «Empezar mis ejercicios», con el mensaje aprobado',/Tu pauta: 4 ejercicios/.test(t)&&!/Empezar mis ejercicios/.test(t)&&t.includes(MSG),t.slice(0,600));await x.b.close();
 // pausa clínica con todo pendiente de confirmar
 x=await open(9063,pac(LEG,st=>{st.ui={simple:true,big:true,simpleAsked:true};st.dayFb={[T]:{pain:8}}}));t=await txt(x.p);
 ok('1 · pausa clínica (dolor 8) con toda la pauta por confirmar: el freno por dolor va arriba y no hay invitación a ejercitar',/Marcaste dolor 8 de 10/.test(t)&&/Avisarle a mi kinesiólogo/.test(t)&&!/Empezar mis ejercicios/.test(t)&&t.indexOf('Marcaste dolor')<t.indexOf('Frecuencia por confirmar'),t.slice(0,600));await x.b.close();
 // panel y confirmación en bloque
 x=await open(9063,{email:KINE,state:J(F.B),pro:[ptBase(LEG,{rxDone:{[T]:{mmii_ext_rodilla:1}}})],clock:CLK});t=await txt(x.p,'pacientes');
 ok('1 · panel: sin frecuencias confirmadas dice «Adherencia pendiente de confirmar», no 0 %',/Adherencia pendiente de confirmar/.test(t)&&!/7 días: 0%/.test(t),t.slice(0,800));
 ok('1 · panel: distingue leída de la dosis, días guardados y sin frecuencia',/Extensión de rodilla sentado \(leída de la dosis: todos los días\)/.test(t)&&/Hip thrust con mancuerna o mochila \(leída de la dosis: 3 veces por semana, sin días fijos\)/.test(t)&&/Puente en cama \(leída de la dosis: lun · mié\)/.test(t)&&/Elongar isquiotibiales \(sin frecuencia\)/.test(t),t.match(/Frecuencia por confirmar en[^\n]*/));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await x.p.waitForTimeout(300);t=await x.p.innerText('#main');
 ok('1 · editor: las 3 identificadas ya vienen cargadas como propuesta, marcadas una por una',/3 frecuencias leídas de la dosis antigua ya están cargadas como propuesta/.test(t)&&(await x.p.$$('[data-prop="1"]')).length===3,t.slice(0,400));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(300);
 r=await x.p.evaluate(()=>document.querySelector('#toast').textContent);ok('1 · no deja guardar mientras falte la frecuencia del ejercicio sin frecuencia (se decide, no se supone)',/Falta confirmar la frecuencia de 1 ejercicio: Elongar isquiotibiales/.test(r),r);
 await x.p.selectOption('select.rxFq[data-i="3"]','week');await x.p.waitForTimeout(150);await x.p.fill('input.rxFqN[data-i="3"][data-f="n"]','2');await x.p.dispatchEvent('input.rxFqN[data-i="3"][data-f="n"]','change');await x.p.waitForTimeout(150);
 await x.p.selectOption('select.rxFq[data-i="0"]','daily');await x.p.waitForTimeout(150);await x.p.fill('input.rxFqN[data-i="0"][data-f="n"]','2');await x.p.dispatchEvent('input.rxFqN[data-i="0"][data-f="n"]','change');await x.p.waitForTimeout(150);
 t=await x.p.innerText('#main');ok('1 · ajuste individual: cambiar una propuesta («2 veces al día» en rodilla) avisa la contradicción con «todos los días» escrito',/La dosis escrita indica «Todos los días» y elegiste «2 veces al día, todos los días»/.test(t));
 await x.p.evaluate(()=>document.querySelector('[data-act=rxFqUseDose][data-i="0"]').click());await x.p.waitForTimeout(150);
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(400);
 const saved=await x.p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx);await x.b.close();
 ok('1 · un solo guardado confirma todo: propuestas aceptadas, la ajustada y la nueva, con la fecha desde la que rigen; dosis sin cambios',saved.length===4&&saved.every(o=>o.freq&&o.freq.since===T)&&saved[0].freq.k==='daily'&&saved[0].freq.n===1&&saved[1].freq.k==='week'&&saved[1].freq.n===3&&saved[2].freq.k==='days'&&saved[2].freq.d.join()==='1,3'&&saved[3].freq.k==='week'&&saved[3].freq.n===2&&saved.every((o,i)=>o.dose===LEG[i].dose),saved);
 x=await open(9063,pac(saved));t=await txt(x.p);
 ok('1 · tras confirmar, el paciente ve su contador de hoy (rodilla) y lo semanal en su sección; nada queda por confirmar',/0 de 1 ejercicios de hoy hechos/.test(t)&&/Ejercicios de esta semana/.test(t)&&!/Frecuencia por confirmar/.test(t),t.slice(0,500));await x.b.close();
 // ===== 2 · Contradicción: dos caminos, nada cambia solo =====
 const CON=[{ex:'',name:'Sentadilla',dose:'3×10, 3 veces por semana',freq:{k:'week',n:3},since:'2026-11-01'}];
 for(const path of ['freq','dose']){x=await open(9063,{email:KINE,state:J(F.B),pro:[ptBase([{ex:'',name:'Sentadilla',dose:'3×10, 3 veces por semana',freq:{k:'week',n:3}}])],clock:CLK});await txt(x.p,'pacientes');
  await x.p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await x.p.waitForTimeout(250);await x.p.selectOption('select.rxFq[data-i="0"]','daily');await x.p.waitForTimeout(200);t=await x.p.innerText('#main');
  if(path==='freq'){ok('2 · pasar de «3 veces por semana» a «Todos los días» no arrastra el 3 como «3 veces al día» (queda 1 vez al día)',await x.p.evaluate(()=>SH.rxDraft[0].freq.n)===1);
   ok('2 · contradicción: avisa y ofrece los dos caminos, sin casilla «Confirmo»',/La dosis escrita indica «3 veces por semana, sin días fijos» y elegiste «Todos los días»/.test(t)&&/Usar la frecuencia de la dosis: «3 veces por semana, sin días fijos»/.test(t)&&/Dejar «Todos los días» y cambiar la dosis a: «3×10»/.test(t)&&!/Confirmo la frecuencia elegida/.test(t),t.match(/La dosis escrita[^\n]*/));
   ok('2 · nada cambia sin tocar: la dosis sigue igual en el formulario',await x.p.inputValue('input.rxF[data-i="0"][data-f="dose"]')==='3×10, 3 veces por semana');
   await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(250);
   ok('2 · no se puede publicar la pauta con la contradicción',/Resuelve la diferencia entre la dosis escrita y la frecuencia en: Sentadilla/.test(await x.p.evaluate(()=>document.querySelector('#toast').textContent))&&!JSON.parse(await x.p.evaluate(()=>localStorage.getItem('stub.pro')))[0].rx[0].freq.since);
   await x.p.evaluate(()=>document.querySelector('[data-act=rxFqUseDose]').click())}else await x.p.evaluate(()=>document.querySelector('[data-act=rxFqStrip]').click());
  await x.p.waitForTimeout(200);await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(400);const sv=await x.p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx[0]);
  ok(path==='freq'?'2 · camino 1 (corregir la frecuencia): queda «3 veces por semana» y la dosis original':'2 · camino 2 (corregir la dosis): queda «Todos los días» y la dosis «3×10», solo tras tocarlo',path==='freq'?sv.freq.k==='week'&&sv.freq.n===3&&sv.dose==='3×10, 3 veces por semana':sv.freq.k==='daily'&&sv.dose==='3×10',sv);await x.b.close()}
 // ===== 3 · Ejecuciones adicionales =====
 const V2={ex:'',name:'Vestibular',dose:'3×30 s',freq:{k:'daily',n:2,since:'2026-11-30'},days:[0,1,2,3,4,5,6]};
 x=await open(9063,pac([V2],st=>{st.rxRun={[T]:{'c:Vestibular':[{id:'a',at:Date.parse(CLK)-7200e3},{id:'b',at:Date.parse(CLK)-3600e3}]}};st.rxDone={[T]:{'c:Vestibular':Date.parse(CLK)-7200e3}}}));
 r=await x.p.evaluate(()=>{const xp0=totalXP(),b=document.querySelector('[data-act=rxRun][data-k="c:Vestibular"]');b.click();return{c:rxCount('c:Vestibular'),toast:document.querySelector('#toast').textContent,xp0}});
 ok('3 · 2 de 2: el botón principal no invita a otra y dice el mensaje pedido',r.c===2&&r.toast===DONE,r);
 await x.p.evaluate(()=>{[...document.querySelectorAll('[data-act=rxHoy]')].find(b=>/Vestibular/.test(b.textContent)).click()});await x.p.waitForTimeout(250);
 r=await x.p.evaluate(()=>{for(const z in RXTAP)delete RXTAP[z];const xp0=totalXP();document.querySelector('[data-act=rxRunMore]').click();return{c:rxCount('c:Vestibular'),xp:totalXP()-xp0,x:S.rxRun[today()]['c:Vestibular'][2].x,done:Object.keys(S.done[today()]||{}).length}});
 ok('3 · «Registrar una ejecución adicional que ya hiciste» la documenta (3), marcada como adicional, sin XP ni misiones extra',r.c===3&&r.x===1&&r.xp===0&&r.done===0,r);
 t=await txt(x.p);ok('3 · Mi día: «Completaste las indicaciones de hoy · 1 ejecución adicional a la frecuencia indicada»',/Completaste las indicaciones de hoy · 1 ejecución adicional a la frecuencia indicada/.test(t));await x.b.close();
 x=await open(9063,pac([V2],st=>{st.rxRun={[T]:{'c:Vestibular':[{id:'a',at:1},{id:'b',at:2}]}};st.rxDone={[T]:{'c:Vestibular':1}};st.dayFb={[T]:{pain:8}};st.train=Object.assign(st.train||{},{hold:{kind:'dolor',at:T,sid:'zz'},sessions:[{id:'zz',date:T,pain:8,type:'fuerza'}]})}));
 await txt(x.p);r=await x.p.evaluate(()=>({more:!!document.querySelector('[data-act=rxRunMore]'),pause:!!rxPause()}));
 ok('3 · con pausa clínica activa no se ofrece la ejecución adicional',r.pause&&!r.more,r);await x.b.close();
 x=await open(9063,{email:KINE,state:J(F.B),pro:[ptBase([V2],{rxDone:{[T]:{'c:Vestibular':1}},rxRun:{[T]:{'c:Vestibular':[{id:'a',at:1},{id:'b',at:2},{id:'c',at:3,x:1}]}}})],clock:CLK});t=await txt(x.p,'pacientes');
 ok('3 · panel: se ve la ejecución adicional, informativa, sin alerta',/1 ejecución adicional a la frecuencia indicada \(informativo, no suman\)/.test(t)&&!/⚠️[^\n]*adicional/.test(t),t.match(/Últimos 7 días[^\n]*/));
 r=await x.p.evaluate(()=>ptWeek(SH.pro[0]));ok('3 · la adicional no sube la adherencia sobre lo indicado (hoy: 2 de 2, no 3 de 2)',r.done<=r.tot&&r.exc===1,r);
 r=await x.p.evaluate(()=>{const h=ptAdh(SH.pro[0]);return h.replace(/<[^>]+>/g,' ')});ok('3 · ficha (14 días por ejercicio): «Además registró 1 ejecución adicional a la frecuencia indicada», no es una alerta',/Además registró 1 ejecución adicional a la frecuencia indicada \(lo informa el paciente; no es una alerta\)/.test(r),r.slice(0,400));await x.b.close();
 // ===== 9 · Adherencia =====
 x=await open(9063,{email:KINE,state:J(F.B),pro:[],clock:'2026-12-15T10:00:00-03:00'});
 r=await x.p.evaluate(()=>{const d=today(),w=(rx,run,extra)=>ptWeek(Object.assign({rx,rxRun:run||{}},extra||{})),R=n=>{const o={};for(let i=1;i<=n;i++)o[addDays(d,-i)]={s:[{id:'s'+i,at:1}]};return o};
  const rg=(n)=>w([{ex:'s',dose:'10',freq:{k:'week',n:2,max:3,since:'2026-12-01'}}],R(n));
  const pausa=w([{ex:'v',dose:'10',freq:{k:'daily',n:1,since:'2026-12-01'}}],{},{hold:{kind:'dolor',at:addDays(d,-6),sid:'q'},clear:[]});
  const corr=ptWeek({rx:[{ex:'v',dose:'10',freq:{k:'daily',n:2,since:'2026-12-01'}}],rxRun:{[addDays(d,-1)]:{v:[{id:'a',at:1},{id:'b',at:2}]}},rxRunDel:{[addDays(d,-1)]:['v|b']}});
  const cust=w([{ex:'c',dose:'10',freq:{k:'custom',t:'si hay rigidez'}}],{});
  return{r2:rg(2),r3:rg(3),r4:rg(4),pausa,corr,cust}});
 ok('9 · rango 2 a 3 por semana: hacer 2 cumple (100 %), sin exceso',r.r2.pct===100&&r.r2.exc===0,r.r2);
 ok('9 · rango 2 a 3: hacer 3 está dentro de lo indicado (100 %, sin exceso; 3 no se vuelve obligación)',r.r3.pct===100&&r.r3.exc===0&&r.r3.tot===2,r.r3);
 ok('9 · rango 2 a 3: hacer 4 → 100 % y 1 adicional informado (posible exceso), no 133 %',r.r4.pct===100&&r.r4.exc===1,r.r4);
 ok('9 · pausa clínica toda la ventana: no se espera nada (no es incumplimiento) y el panel lo dice',r.pausa.tot===0&&r.pausa.pz>0,r.pausa);
 ok('9 · corrección de un registro: la ejecución corregida no cuenta (1 de 2 ayer, no 2 de 2)',r.corr.done===1,r.corr);
 ok('9 · personalizada: no entra al % y se informa como personalizada',r.cust.tot===0&&r.cust.cats.personalizada===1,r.cust);
 await x.b.close();
 x=await open(9063,{email:KINE,state:J(F.B),pro:[],clock:'2027-01-03T10:00:00-03:00'});
 r=await x.p.evaluate(()=>{const d=today(),run={};for(let i=1;i<=6;i++)run[addDays(d,-i)]={v:[{id:'r'+i,at:1}]};return{d,w:ptWeek({rx:[{ex:'v',dose:'10',freq:{k:'daily',n:1,since:'2026-12-28'}},{ex:'a',dose:'10',freq:{k:'alt',start:'2026-12-31',since:'2026-12-28'}}],rxRun:run})}});
 ok('9 · cambio de mes y año (ventana 28-12 a 03-01): diaria 6 días cerrados = 6 esperadas y hechas; día por medio desde el 31-12 toca 31-12 y 02-01 = 2 esperadas',r.w.tot===8&&r.w.done===6,r);
 await x.b.close();srv.close()})();
