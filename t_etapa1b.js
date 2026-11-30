// Etapa 1b (29-11-2026) · 15 pruebas pedidas en la auditoría de las 23:37. Perfiles ficticios. Reloj: martes 01-12-2026 10:00.
// Lo que se prueba aquí es el cliente (v79) con el servidor simulado del stub; la persistencia en el servidor (PGlite, copias de producción)
// está en sectest/t_compat_sql.js. Nada de esto reemplaza la prueba en un servidor real de ensayo.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const J=o=>JSON.parse(JSON.stringify(o));
const T='2026-12-01',CLK=T+'T10:00:00-03:00',EM='f.etapa1b@ejemplo.cl';
const V={ex:'',name:'Vestibular',dose:'3×30 s',freq:{k:'daily',n:3,since:'2026-11-30'},days:[0,1,2,3,4,5,6]};
const mine=rx=>[{id:7,email:'kine.ficticio@ejemplo.cl',since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-30',rx:J(rx),clear:[]}];
const pac=(rx,mut)=>{const st=J(F.B);st.ui={simpleAsked:true};if(mut)mut(st);return{email:EM,state:st,mine:mine(rx),clock:CLK}};
const txt=async(p,tab)=>{await p.evaluate(t=>{view.evo=null;S.seenStage=99;view.sOut=false;tab=t;render()},tab||'dia');await p.waitForTimeout(250);return p.innerText('#main')};
const tap=async(p,k)=>{await p.evaluate(k=>document.querySelector(`[data-act=rxRun][data-k="${k}"]`).click(),k);await p.waitForTimeout(1700)};
const srvState=p=>p.evaluate(e=>(JSON.parse(localStorage.getItem('stub.state.'+e)||'{}').data)||{},EM);
(async()=>{const srv=await serve(9062);let x,t,r;
 // 1 · tres ejecuciones al día
 x=await open(9062,pac([V,{ex:'mmii_ext_rodilla',dose:'2×10',freq:{k:'daily',n:1}}]));t=await txt(x.p);
 ok('01 · «3 veces al día»: muestra «Realizado hoy: 0 de 3» y cuenta el ejercicio como pendiente',/Vestibular[\s\S]{0,80}Realizado hoy: 0 de 3/.test(t)&&/0 de 2 ejercicios de hoy hechos/.test(t),t.slice(0,400));
 // 2 · registrar 1, 2 y 3
 await tap(x.p,'c:Vestibular');t=await txt(x.p);const t1=/Realizado hoy: 1 de 3/.test(t)&&/0 de 2 ejercicios de hoy hechos/.test(t);
 await tap(x.p,'c:Vestibular');t=await txt(x.p);const t2=/Realizado hoy: 2 de 3/.test(t);
 await tap(x.p,'c:Vestibular');t=await txt(x.p);const t3=/Completaste las indicaciones de hoy/.test(t)&&/1 de 2 ejercicios de hoy hechos/.test(t);
 r=await x.p.evaluate(()=>({L:S.rxRun[today()]['c:Vestibular'],now:Date.now()}));
 ok('02 · 1 de 3 → 2 de 3 → «Completaste las indicaciones de hoy»; el ejercicio cuenta como hecho solo al completar las 3',t1&&t2&&t3,{t1,t2,t3});
 ok('02 · cada ejecución tiene su id y su hora (sin horarios inventados)',r.L.length===3&&new Set(r.L.map(z=>z.id)).size===3&&r.L.every(z=>typeof z.at==='number'&&z.at<=r.now)&&r.L[0].at<r.L[1].at&&r.L[1].at<r.L[2].at,r);
 /* Ajuste 30-11 (decisión 30-11, punto 3): el botón principal, completo, ya no registra otra: recuerda respetar frecuencia y descansos.
    La ejecución adicional se documenta aparte («Registrar una ejecución adicional que ya hiciste»), queda marcada y no suma. */
 await x.p.evaluate(()=>{for(const z in RXTAP)delete RXTAP[z]});const msg=await x.p.evaluate(()=>{document.querySelector('[data-act=rxRun][data-k="c:Vestibular"]').click();return[document.querySelector('#toast').textContent,rxCount('c:Vestibular')]});
 ok('02 · completo: el botón principal no suma otra y muestra «Ya completaste las indicaciones de hoy. Recuerda respetar la frecuencia y los descansos indicados por tu kinesiólogo.»',msg[0]==='Ya completaste las indicaciones de hoy. Recuerda respetar la frecuencia y los descansos indicados por tu kinesiólogo.'&&msg[1]===3,msg);
 await x.p.evaluate(()=>{[...document.querySelectorAll('[data-act=rxHoy]')].find(b=>/Vestibular/.test(b.textContent)).click()});await x.p.waitForTimeout(250);
 const ad=await x.p.evaluate(()=>{for(const z in RXTAP)delete RXTAP[z];const b=document.querySelector('[data-act=rxRunMore][data-k="c:Vestibular"]');if(!b)return'sin enlace';b.click();const L=S.rxRun[today()]['c:Vestibular'];return{n:L.length,x:L[3]&&L[3].x,toast:document.querySelector('#toast').textContent,txt:rxRunTxt(rxAll()[0])}});
 ok('02 · la ejecución adicional se documenta aparte, queda marcada como adicional y el mensaje no invita a repetirla',ad.n===4&&ad.x===1&&/ejecución adicional a la frecuencia indicada/.test(ad.toast)&&/Recuerda respetar la frecuencia y los descansos/.test(ad.toast)&&/1 ejecución adicional a la frecuencia indicada/.test(ad.txt),ad);
 // 3 · corregir
 await x.p.evaluate(()=>document.querySelector('[data-act=rxRunDel][data-k="c:Vestibular"]').click());await x.p.waitForTimeout(200);
 await x.p.evaluate(()=>document.querySelector('[data-act=rxRunDel][data-k="c:Vestibular"]').click());await x.p.waitForTimeout(200);t=await txt(x.p);
 r=await x.p.evaluate(()=>({n:rxCount('c:Vestibular'),del:(S.rxRunDel||{})[today()]||[]}));
 ok('03 · en Mi día, al abrir el ejercicio, «Corregir: quitar la última» deja 2 de 3 y guarda la corrección (lápida) para que otro dispositivo no la reviva',/Realizado hoy: 2 de 3/.test(t)&&r.n===2&&r.del.length===2,r);
 // 4 · solicitudes duplicadas
 r=await x.p.evaluate(()=>{const b=()=>document.querySelector('[data-act=rxRun][data-k="c:Vestibular"]');const a=rxCount('c:Vestibular');for(const z in RXTAP)delete RXTAP[z];b().click();b().click();b().click();return[a,rxCount('c:Vestibular')]});
 ok('04 · tres toques seguidos registran una sola ejecución',r[1]===r[0]+1,r);
 r=await x.p.evaluate(()=>{const L=J0=>JSON.parse(JSON.stringify(J0));const A=L(S),B=L(S);const d=today();B.rxRun[d]['c:Vestibular'].push({id:'otro-disp',at:Date.now()});
  const m1=mergeState(A,B),m2=mergeState(m1,B),m3=mergeState(B,A);const del=L(A);const lastId=del.rxRun[d]['c:Vestibular'].slice(-1)[0].id;del.rxRun[d]['c:Vestibular'].pop();del.rxRunDel[d].push('c:Vestibular|'+lastId);
  const m4=mergeState(del,B);const ids=o=>o.rxRun[d]['c:Vestibular'].map(z=>z.id).sort().join();return{a:A.rxRun[d]['c:Vestibular'].length,m1:m1.rxRun[d]['c:Vestibular'].length,same:ids(m1)===ids(m2)&&ids(m1)===ids(m3),revive:m4.rxRun[d]['c:Vestibular'].some(z=>z.id===lastId)}});
 ok('04 · sincronizar dos dispositivos une por id: la del otro dispositivo se suma una vez, repetir la fusión no duplica y el orden no importa',r.m1===r.a+1&&r.same,r);
 ok('04 · una ejecución corregida en un dispositivo no revive al fusionar con otro que todavía la tenía',r.revive===false,r);
 await x.b.close();
 // 5 · registro sin conexión
 x=await open(9062,pac([V]));await x.p.evaluate(()=>localStorage.setItem('stub.off','1'));await tap(x.p,'c:Vestibular');await tap(x.p,'c:Vestibular');
 const off=(((await srvState(x.p)).rxRun||{})[T]||{})['c:Vestibular'];const loc=await x.p.evaluate(()=>rxCount('c:Vestibular'));
 await x.p.evaluate(()=>{localStorage.removeItem('stub.off');window.dispatchEvent(new Event('online'))});await x.p.waitForTimeout(3500);
 const on=(((await srvState(x.p)).rxRun||{})[T]||{})['c:Vestibular'];
 ok('05 · sin conexión: se registra en el teléfono (2 de 3) y, al volver la conexión, llegan las 2 ejecuciones a la cuenta',!off&&loc===2&&Array.isArray(on)&&on.length===2,{off,loc,on});
 await x.p.reload();await x.p.waitForTimeout(1800);t=await txt(x.p);ok('05 · al reabrir la app, siguen las 2 de 3',/Realizado hoy: 2 de 3/.test(t),t.slice(0,300));await x.b.close();
 // 6 · cambio de frecuencia a mitad de semana (lado paciente): el registro de hoy se conserva y el nuevo «n» manda
 x=await open(9062,pac([V],st=>{st.rxRun={[T]:{'c:Vestibular':[{id:'a',at:Date.parse(CLK)-3600e3},{id:'b',at:Date.parse(CLK)-1800e3}]}};st.rxDone={[T]:{'c:Vestibular':Date.parse(CLK)-3600e3}}}));
 await x.p.evaluate(()=>{SH.mine[0].rx[0].freq={k:'daily',n:2,since:today()};render()});t=await txt(x.p);
 ok('06 · si el kinesiólogo baja de 3 a 2 veces al día, las 2 ya registradas se conservan y hoy queda completo',/Vestibular[\s\S]{0,120}Completaste las indicaciones de hoy/.test(t),t.slice(0,400));await x.b.close();
 // 7 · semanal con rango
 const W={ex:'',name:'Sentadilla',dose:'3×10',freq:{k:'week',n:2,max:3,since:'2026-11-30'}};
 x=await open(9062,pac([W],st=>{st.rxDone={'2026-11-30':{'c:Sentadilla':1}}}));t=await txt(x.p);
 ok('07 · «2 a 3 veces por semana»: va en «Ejercicios de esta semana», con lo hecho en la semana, y no es obligación de hoy',/Ejercicios de esta semana[\s\S]{0,200}Sentadilla/.test(t)&&/esta semana: 1 de 2/.test(t)&&!/0 de 1 ejercicios? de hoy/.test(t),t.slice(0,500));
 r=await x.p.evaluate(()=>[rxFreqTxt({freq:{k:'week',n:2,max:3}}),rxDue(SH.mine[0].rx[0])]);ok('07 · el texto dice el rango y no hay días inventados',/2 a 3 veces por semana/.test(r[0])&&r[1]===false,r);await x.b.close();
 // 8 · día por medio a lo largo de semanas (cruza mes y año)
 x=await open(9062,pac([{ex:'',name:'Equilibrio',dose:'30 s',freq:{k:'alt',start:'2026-12-28'}}]));
 r=await x.p.evaluate(()=>{const it=SH.mine[0].rx[0],o=[];for(let i=-2;i<22;i++){const d=addDays('2026-12-28',i);if(rxDue(it,d))o.push(d)}return o});
 const exp=[];for(let i=0;i<22;i+=2){const d=new Date(Date.UTC(2026,11,28+i));exp.push(d.toISOString().slice(0,10))}
 ok('08 · día por medio con inicio 28-12: toca 28-12, 30-12, 01-01, 03-01… (cruza mes y año) y nunca antes del inicio',JSON.stringify(r)===JSON.stringify(exp),{r,exp});
 r=await x.p.evaluate(()=>{const it={freq:{k:'every',e:3,start:'2027-02-26'}};return['2027-02-26','2027-02-27','2027-03-01','2027-03-04','2028-02-29'].map(d=>rxDue(it,d))});
 ok('08 · cada 3 días con inicio 26-02-2027: 26-02 sí, 27-02 no, 01-03 sí (febrero de 28 días), 04-03 sí',JSON.stringify(r.slice(0,4))===JSON.stringify([true,false,true,true]),r);await x.b.close();
 // 9 · intervalos horarios
 x=await open(9062,pac([{ex:'',name:'Tobillo',dose:'10',freq:{k:'daily',n:3,h:8}},{ex:'',name:'Cuello',dose:'10',freq:{k:'daily',n:3}}]));t=await txt(x.p);
 r=await x.p.evaluate(()=>[rxRead('10 cada 8 horas'),rxRead('10, 3 veces al día'),rxFreqOk({k:'daily',n:2,h:8})]);
 ok('09 · «cada 8 horas» ≠ «3 veces al día»: se muestran distinto y se guardan distinto',/Cada 8 horas \(hasta 3 veces al día\)/.test(t)&&/Cuello[\s\S]{0,60}3 veces al día/.test(t)&&r[0].h===8&&!r[1].h,{r,t:t.slice(0,400)});
 ok('09 · un intervalo que no calza con las veces al día (2 veces cada 8 horas) se rechaza',r[2]&&!r[2].h,r[2]);
 {const z=t.match(/.{0,60}\d{1,2}:\d{2}.{0,30}/g)||[];console.log('     (horas en pantalla)',JSON.stringify(z));
 ok('09 · no se inventan horas para el ejercicio: ninguna hora junto a Tobillo o Cuello',!/(Tobillo|Cuello)[^▾]{0,120}\d{1,2}:\d{2}/.test(t),z)}await x.b.close();
 // 10 · pautas contradictorias (paciente: «contra» → por confirmar, sin obligación)
 x=await open(9062,pac([{ex:'',name:'Caminar',dose:'todos los días',days:[1,3]}]));t=await txt(x.p);
 ok('10 · días guardados que contradicen la dosis escrita → «Frecuencia por confirmar», sin contarla como de hoy',/Frecuencia por confirmar[\s\S]{0,400}Caminar/.test(t)&&!/de hoy hechos/.test(t),t.slice(0,500));await x.b.close();
 // 11 · suspendido
 x=await open(9062,pac([{ex:'',name:'Elongar',dose:'2×10',freq:{k:'susp'}},{ex:'mmii_ext_rodilla',dose:'2×10',freq:{k:'daily',n:1}}]));t=await txt(x.p);
 r=await x.p.evaluate(()=>({btn:(document.querySelector('[data-act=rxStart]')||{}).textContent||'',mark:[...document.querySelectorAll('.rxchk,.rxrun')].some(b=>/Elongar/.test(b.getAttribute('aria-label')||''))}));
 ok('11 · suspendido: se ve, no se puede marcar y «Empezar» nunca lo elige',/Suspendido por ahora/.test(t)&&!r.mark&&!/Elongar/.test(r.btn),r);await x.b.close();
 // 12 · pautas antiguas sin frecuencia
 x=await open(9062,pac([{ex:'',name:'Elongar isquiotibiales',dose:'2×10'}],st=>{st.rxDone={'2026-11-28':{'c:Elongar isquiotibiales':5}}}));t=await txt(x.p);
 r=await x.p.evaluate(()=>({st:S.rxDone['2026-11-28'],run:S.rxRun,btn:!!document.querySelector('[data-act=rxStart]')}));
 ok('12 · pauta antigua sin frecuencia: «Frecuencia por confirmar» con el mensaje aprobado, sin obligación ni «Empezar»',/Frecuencia por confirmar/.test(t)&&/consulta antes de hacerlo/.test(t)&&!r.btn,r);
 ok('12 · su registro antiguo queda intacto y no se le crean ejecuciones ficticias',JSON.stringify(r.st)==='{"c:Elongar isquiotibiales":5}'&&!(r.run&&r.run['2026-11-28']),r);await x.b.close();
 // 13 · pausa clínica con todo pendiente
 x=await open(9062,pac([V],st=>{st.onboard.health=true;st.train=Object.assign(st.train||{},{hold:{kind:'dolor',at:Date.parse(CLK),pain:8}})}));
 await x.p.evaluate(()=>{S.ui.simple=true;render()});t=await txt(x.p);r=await x.p.evaluate(()=>!!document.querySelector('[data-act=rxRun]'));
 ok('13 · con pausa clínica, el aviso de pausa va arriba y no se pueden registrar ejecuciones',(/Tu pauta está en pausa|Marcaste dolor/.test(t))&&(!r||await x.p.evaluate(()=>rxBlocked())),{t:t.slice(0,300),r});await x.b.close();
 // 14 · guardar y recuperar la pauta (editor → paciente)
 const pt={id:7,email:EM,name:'Paciente ficticia',since:'2026-10-01',stage:1,parq:Array(10).fill(false),parqKey:'x',clear:[],rxVersions:1,sessions:[],done:{},rxDone:{},rxFb:{},dayFb:{},loads:{},rx:[{ex:'',name:'Vestibular',dose:'3×30 s'}]};
 x=await open(9062,{email:'kine.ficticio@ejemplo.cl',state:J(F.B),pro:[pt],clock:CLK});await txt(x.p,'pacientes');
 await x.p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await x.p.waitForTimeout(250);
 await x.p.selectOption('select.rxFq[data-i="0"]','daily');await x.p.waitForTimeout(150);
 await x.p.fill('input.rxFqN[data-i="0"][data-f="n"]','3');await x.p.dispatchEvent('input.rxFqN[data-i="0"][data-f="n"]','change');await x.p.waitForTimeout(150);
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(400);
 const saved=await x.p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx);await x.b.close();
 ok('14 · el editor guarda la frecuencia (3 veces al día, desde hoy), la dosis sin cambios y los 7 días para v78',saved[0].dose==='3×30 s'&&JSON.stringify(saved[0].freq)===JSON.stringify({k:'daily',n:3,since:T})&&saved[0].days.length===7,saved);
 x=await open(9062,{email:EM,state:J(F.B),mine:mine(saved),clock:CLK});t=await txt(x.p);
 ok('14 · el paciente la recupera igual (vía share_mine_v2): «Realizado hoy: 0 de 3»',/Vestibular[\s\S]{0,80}Realizado hoy: 0 de 3/.test(t),t.slice(0,300));await x.b.close();
 // 15 · coexistencia v78/v79 (cliente; el servidor está en sectest/t_compat_sql.js)
 x=await open(9062,{email:EM,state:J(F.B),mine:mine(saved),clock:CLK});await x.p.evaluate(()=>localStorage.setItem('stub.nov2','1'));await x.p.evaluate(()=>loadShares());await x.p.waitForTimeout(300);t=await txt(x.p);
 ok('15 · si el servidor aún no tiene share_mine_v2, v79 usa share_mine y la pauta se ve igual',/Realizado hoy: 0 de 3/.test(t),t.slice(0,300));
 r=await x.p.evaluate(()=>{const v78={v:1,rxDone:{[today()]:{'c:Vestibular':1}}};const mine=JSON.parse(JSON.stringify(S));mine.rxRun={[today()]:{'c:Vestibular':[{id:'p',at:1},{id:'q',at:2}]}};const m=mergeState(mine,v78);return{n:m.rxRun[today()]['c:Vestibular'].length,done:!!m.rxDone[today()]['c:Vestibular']}});
 ok('15 · si llega un estado escrito por v78 (sin rxRun), v79 conserva sus ejecuciones al fusionar',r.n===2&&r.done,r);
 r=await x.p.evaluate(()=>{S.rxRun={[today()]:{'c:Vestibular':[{id:'p',at:Date.now()}]}};rxMark('c:Vestibular',true);return{rxDone:!!S.rxDone[today()]['c:Vestibular']}});
 ok('15 · v79 sigue escribiendo rxDone (lo que lee v78) además de rxRun',r.rxDone,r);await x.b.close();
 srv.close()})();
