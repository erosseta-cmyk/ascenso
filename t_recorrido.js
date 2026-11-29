// Aceptación de las correcciones del recorrido «sesión de hoy» (perfiles ficticios de recorrido.js).
const {serve,open,ok}=require('./lib');const {CASOS,audit}=require('./recorrido');const J=o=>JSON.parse(JSON.stringify(o));
const abrir=async(id,w,big,simple)=>{const cs=CASOS[id],{state,mine}=cs.mk(cs.T);state.ui={big:!!big,simple:!!simple,simpleAsked:true};return open(8997,{email:'f.'+id+'@ejemplo.cl',state:J(state),mine:mine?J(mine):undefined,width:w,clock:cs.T+'T10:00:00-03:00'})};
const ir=(p,k)=>p.evaluate(k=>{view.sOut=false;tab=k;render();scrollTo(0,0)},k).then(()=>p.waitForTimeout(350));
(async()=>{const srv=await serve(8997);let x;
for(const w of [360,390]){x=await abrir('c6',w,1,0);await ir(x.p,'evolucion');ok(`Evolución con letra grande a ${w}px: sin desborde horizontal`,!(await x.p.evaluate(audit)).docOver);
 ok(`Evolución a ${w}px: el nombre de la forma cabe completo`,await x.p.evaluate(()=>{const h=document.querySelector('#main .hero h1');return h&&h.scrollWidth<=h.clientWidth+1}));await x.b.close()}
x=await abrir('c1a',360,1,0);await ir(x.p,'dia');ok('Mi día con letra grande a 360px: el botón para marcar cada ejercicio queda dentro de la tarjeta',await x.p.evaluate(()=>[...document.querySelectorAll('.rxi')].every(r=>{const c=r.querySelector('.rxchk').getBoundingClientRect(),q=r.getBoundingClientRect();return c.right<=q.right+1&&c.width>=44})));
ok('Mi día con letra grande: la dosis del kinesiólogo se lee completa',await x.p.evaluate(()=>[...document.querySelectorAll('.rxtx')].every(e=>e.scrollWidth<=e.clientWidth+1)));await x.b.close();
x=await abrir('c4',390,0,0);await ir(x.p,'dia');let t=await x.p.evaluate(()=>document.querySelector('#todoDone').innerText);
ok('Mi día: la sesión registrada muestra su resultado guardado',/Parcial \(2 de 4 ejercicios\)/.test(t),t);ok('Mi día: dice cómo corregirla',/Corregir el registro de hoy/.test(t));
ok('Mi día: muestra si quedó en la cuenta',await x.p.evaluate(()=>/Guardado en tu cuenta/.test(document.querySelector('.savest')?.innerText||'')));await x.b.close();
x=await abrir('c4',390,0,1);await ir(x.p,'dia');t=await x.p.evaluate(()=>document.querySelector('#main').innerText);
ok('Modo simple: la sesión registrada muestra su resultado y cómo corregirla',/Parcial \(2 de 4 ejercicios\)/.test(t)&&/Corregir el registro de hoy/.test(t));
ok('Modo simple: la tarea de hoy aparece antes que la invitación a compartir',t.indexOf('Tu plan Ascenso')>=0&&t.indexOf('Tu plan Ascenso')<t.indexOf('RECUPERA'));await x.b.close();
x=await abrir('c1b',390,0,1);await ir(x.p,'dia');t=await x.p.evaluate(()=>document.querySelector('#main').innerText);
ok('Modo simple sin pauta: orienta qué hacer',/Todavía no tienes ejercicios indicados ni un plan activo/.test(t)&&t.indexOf('Todavía no')<t.indexOf('RECUPERA'));await x.b.close();
x=await abrir('c2',390,0,0);await ir(x.p,'dia');t=await x.p.evaluate(()=>document.querySelector('#main').innerText);
ok('Caminata: el hábito de 20 min se presenta como meta personal y la del plan (15 min) como registro aparte',/Tu meta personal\. La caminata de tu plan hoy es de 15 minutos y se registra aparte/.test(t),t.slice(0,300));
await x.p.evaluate(()=>{S.train.sessions.unshift({id:'z',at:Date.now(),date:today(),type:'caminata',stage:1,result:'completa',borg:3,pain:0,ex:[],exN:0});render()});await x.p.waitForTimeout(300);
ok('Caminata: ya registrada, el hábito deja de mostrar esa nota',!/se registra aparte/.test(await x.p.evaluate(()=>document.querySelector('#main').innerText)));await x.b.close();
x=await abrir('c2',390,0,1);await ir(x.p,'dia');ok('Caminata en modo simple: misma explicación',/se registra aparte/.test(await x.p.evaluate(()=>document.querySelector('#main').innerText)));await x.b.close();
for(const id of ['c3a','c3b']){x=await abrir(id,390,0,0);await ir(x.p,'dia');t=await x.p.evaluate(()=>document.querySelector('#main').innerText);
 ok(`Pausa (${id}): dice qué sigue disponible`,/Puedes seguir marcando los hábitos que no son actividad física/.test(t));
 await ir(x.p,'entreno');t=await x.p.evaluate(()=>document.querySelector('#main').innerText);ok(`Pausa (${id}): Entreno ya no remite a «Entreno» estando en Entreno`,!/con él en Entreno/.test(t)&&/más abajo, en «Compartir mi avance con mi profesional»/.test(t));await x.b.close()}
x=await abrir('c6',390,0,0);await ir(x.p,'progreso');t=await x.p.evaluate(()=>document.querySelector('#main').innerText);ok('Progreso: aclara que el porcentaje es de hábitos',/de tus misiones \(hábitos\) cumplidas/.test(t)&&/No incluye las sesiones de tu plan/.test(t));ok('sin errores de página',!x.errs.length,x.errs);await x.b.close();
srv.close();process.exit(require('./lib').fails?1:0)})();
