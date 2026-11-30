// Etapa 2 (ensayo, 30-11): relación entre la pauta del kinesiólogo, el Plan Ascenso y los hábitos personales de actividad física.
// Base: caso c7 de recorrido.js (plan lun-mié-vie, caminata del plan 15 min, hábito «Tomar agua"), con pautas y hábitos ficticios propios.
// Reloj: martes 01-12-2026 (caminata del plan) o lunes 30-11-2026 (fuerza del plan).
const {serve,open,ok}=require('./lib');const {CASOS}=require('./recorrido');const J=o=>JSON.parse(JSON.stringify(o));
const KINE='kine.ficticio@ejemplo.cl',EM='f.e2@ejemplo.cl',MAR='2026-12-01',LUN='2026-11-30';
const W10=(rel,fq)=>Object.assign({ex:'',name:'Caminar 10 minutos',dose:'10 min',freq:fq||{k:'daily',n:1,since:'2026-11-20'},days:[0,1,2,3,4,5,6]},rel?{rel}:{});
const HAB={id:'mc',name:'Caminar 30 minutos',cat:'Actividad',xp:20,time:'18:00',dur:30,days:[0,1,2,3,4,5,6],created:'2026-11-01'};
const RUT={id:'mr',name:'Hacer mi rutina de Ascenso',cat:'Actividad',xp:20,time:'',dur:0,days:[0,1,2,3,4,5,6],created:'2026-11-01'};
const caso=(rx,{day=MAR,hab=[HAB,RUT],simple=0}={})=>{const cs=CASOS.c7,{state}=cs.mk(MAR);state.missions=state.missions.concat(J(hab));state.ui={simpleAsked:true,simple:!!simple,big:!!simple};
 return{email:EM,state:J(state),mine:[{id:7,email:KINE,since:'2026-11-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-20',rx:J(rx),clear:[]}],clock:day+'T10:00:00-03:00'}};
const ir=async(p,k)=>{await p.evaluate(k=>{view.evo=null;S.seenStage=99;view.sOut=false;tab=k;render();scrollTo(0,0)},k||'dia');await p.waitForTimeout(300);return p.innerText('#main')};
(async()=>{const srv=await serve(9064);let x,t,r;
 // 1 · Sin relación definida en un ejercicio propio: pendiente, no se asume independiente, no suma carga
 x=await open(9064,caso([W10()]));t=await ir(x.p);
 ok('1 · ejercicio propio sin relación: la caminata del plan queda «por confirmar con tu kinesiólogo», sin invitarla',/Tu kinesiólogo aún no confirma si puedes hacer la caminata del Plan Ascenso junto con tus ejercicios/.test(t)&&!/Tu plan de hoy indica caminar 15/.test(t)&&!/Hoy toca[\s\S]{0,40}Caminata de 15/.test(t),t.slice(0,700));
 ok('1 · y no se deduce «sustituye» por el nombre «Caminar»: no aparece «Hoy tu kinesiólogo te indicó caminar 10 minutos» como reemplazo',!/Hoy tu kinesiólogo te indicó caminar 10 minutos/.test(t));
 ok('1 · coherencia entre tarjetas: la nota del hábito de caminar no cita la caminata del plan como algo de hoy',!/La caminata de tu plan hoy es de 15 minutos/.test(t),t.slice(0,1500));
 ok('1 · pendiente no toca los hábitos personales (no se borran ni se pausan)',await x.p.evaluate(()=>!mPaused(S.missions.find(m=>m.id==='mc'),today())));
 t=await ir(x.p,'entreno');ok('1 · Entreno: mismo aviso y solo «Registrar una sesión que ya hiciste» (secundario, no invitación)',/aún no confirma si puedes hacer la caminata del Plan Ascenso/.test(t)&&await x.p.evaluate(()=>{const b=document.querySelector('[data-act=openLog]');return!!b&&/Registrar una sesión que ya hiciste/.test(b.textContent)&&!b.classList.contains('pri')}),t.slice(0,500));
 await x.b.close();
 // 2b · Grupos por condición (muletas, sin carga, postoperatorio) no implican superposición: «Extensión de rodilla sentado» → solo fuerza
 x=await open(9064,caso([{ex:'mmii_ext_rodilla',dose:'2×10',freq:{k:'daily',n:1,since:'2026-11-20'},days:[0,1,2,3,4,5,6]}]));t=await ir(x.p);
 r=await x.p.evaluate(()=>rxRelAreas(rxAll()[0]));ok('2b · la extensión de rodilla (también listada en «muletas») solo puede superponerse con la fuerza, no con la caminata: el martes el plan de caminata sigue igual',JSON.stringify(r)==='["fuerza"]'&&!/aún no confirma/.test(t),{r,t:t.slice(0,300)});await x.b.close();
 // 2 · Sin deducción por nombre: un ejercicio vestibular «caminando» de la biblioteca (grupo vestibular) es independiente
 x=await open(9064,caso([{ex:'ves_giros_caminando',dose:'2×1 min',freq:{k:'daily',n:1,since:'2026-11-20'},days:[0,1,2,3,4,5,6]}]));t=await ir(x.p);
 ok('2 · «Giros caminando» (vestibular) no se toma como caminata: el plan sigue igual y no se pide nada',/Caminata de 15|caminar 15 minutos/i.test(t)&&!/aún no confirma/.test(t)&&!/Hoy tu kinesiólogo te indicó/.test(t),t.slice(0,600));
 r=await x.p.evaluate(()=>rxRel(rxAll()[0]).t);ok('2 · su relación es «independiente» sin pedir revisión (sin superposición relevante)',r==='indep',r);await x.b.close();
 // 3 · Sustituye: 10 del kinesiólogo en vez de 15 del plan, y meta personal de 30 sin exigir ese día
 x=await open(9064,caso([W10({t:'sust',a:['caminata','habito'],desde:'2026-11-20'})]));t=await ir(x.p);
 ok('3 · sustituye: la acción es la caminata de 10 del kinesiólogo; no se pide además la de 15',/Hoy tu kinesiólogo te indicó caminar 10 minutos/.test(t)&&!/Tu plan de hoy indica caminar 15/.test(t),t.slice(0,600));
 ok('3 · sustituye «hábitos»: la meta personal de 30 min dice «Hoy lo reemplaza lo que indicó tu kinesiólogo» (no tres obligaciones)',/Caminar 30 minutos[\s\S]{0,120}Hoy lo reemplaza lo que indicó tu kinesiólogo/.test(t),t.slice(0,1500));
 r=await x.p.evaluate(()=>({tomar:!mPaused(S.missions.find(m=>m.name==='Tomar agua'),today()),pd:!!(S.pauseDays||{})[today()]}));
 ok('3 · los hábitos no físicos siguen disponibles y el día queda protegido para la racha',r.tomar&&r.pd,r);
 r=await x.p.evaluate(()=>{A.toggle({dataset:{id:'mc'}});return{done:!!(S.done[today()]||{}).mc,toast:document.querySelector('#toast').textContent}});
 ok('3 · tocar la meta reemplazada no la marca ni da puntos (no incentiva sumar carga)',!r.done&&/kinesiólogo/.test(r.toast),r);
 await x.b.close();
 x=await open(9064,caso([W10({t:'sust',a:['caminata','habito']},{k:'days',d:[1],n:1,since:'2026-11-20'})]));t=await ir(x.p);
 ok('3 · sustituye solo el día que toca el ejercicio del kinesiólogo: el martes (no le toca) vuelven el plan y la meta personal',!/Hoy tu kinesiólogo te indicó/.test(t)&&await x.p.evaluate(()=>!mPaused(S.missions.find(m=>m.id==='mc'),today())),t.slice(0,400));await x.b.close();
 // 4 · Restringe, con fecha y nota
 const R4=W10({t:'restr',a:['caminata','habito'],hasta:'2026-12-05',nota:'Reposo de caminata por esguince',desde:'2026-11-28'},{k:'susp'});
 x=await open(9064,caso([R4]));t=await ir(x.p);
 ok('4 · restringe: «Por indicación de tu kinesiólogo, por ahora no corresponde la caminata del Plan Ascenso», con la nota y la fecha',/Por indicación de tu kinesiólogo, por ahora no corresponde la caminata del Plan Ascenso/.test(t)&&/Reposo de caminata por esguince/.test(t)&&/Hasta el/.test(t)&&/no afecta tu racha/.test(t),t.slice(0,700));
 ok('4 · el hábito físico queda «En pausa por indicación de tu kinesiólogo» (no se borra); «Tomar agua» sigue disponible',/Caminar 30 minutos[\s\S]{0,120}En pausa por indicación de tu kinesiólogo/.test(t)&&await x.p.evaluate(()=>S.missions.some(m=>m.id==='mc')&&!mPaused(S.missions.find(m=>m.name==='Tomar agua'),today())),t.slice(0,1500));
 r=await x.p.evaluate(()=>{const m=S.missions.find(m=>m.id==='mc');return{alarma:mPaused(m,today()),toast:(A.toggle({dataset:{id:'mc'}}),document.querySelector('#toast').textContent)}});
 ok('4 · la alarma local del hábito restringido se omite y tocarlo explica la pausa',r.alarma&&/en pausa por indicación de tu kinesiólogo/i.test(r.toast),r);
 t=await ir(x.p,'entreno');ok('4 · Entreno coincide (mismo aviso arriba)',/por ahora no corresponde la caminata del Plan Ascenso/.test(t));
 await x.p.reload();await x.p.waitForTimeout(1500);t=await ir(x.p);ok('4 · al reabrir la app, sigue igual',/por ahora no corresponde la caminata del Plan Ascenso/.test(t));await x.b.close();
 x=await open(9064,caso([R4],{day:'2026-12-07'}));t=await ir(x.p);
 ok('4 · pasada la fecha (lunes 07-12, fuerza): sin restricción y la meta personal vuelve',!/por ahora no corresponde/.test(t)&&await x.p.evaluate(()=>!mPaused(S.missions.find(m=>m.id==='mc'),today())),t.slice(0,400));await x.b.close();
 // 5 · Restringe la fuerza del plan (lunes) y la rutina de Ascenso
 x=await open(9064,caso([{ex:'',name:'Reposo de rodilla',dose:'Sin sentadillas',freq:{k:'susp'},rel:{t:'restr',a:['fuerza'],desde:'2026-11-28'}}],{day:LUN}));t=await ir(x.p);
 ok('5 · restringe fuerza (lunes): la sesión de fuerza del plan no se invita y la rutina de Ascenso queda en pausa; la caminata personal sigue',/por ahora no corresponde la sesión de fuerza del Plan Ascenso/.test(t)&&!/Fuerza · etapa/.test(t)&&await x.p.evaluate(()=>mPaused(S.missions.find(m=>m.id==='mr'),today())&&!mPaused(S.missions.find(m=>m.id==='mc'),today())),t.slice(0,700));await x.b.close();
 // 6 · Complementa: ambos, sin cambios
 x=await open(9064,caso([W10({t:'comp',a:['caminata']})]));t=await ir(x.p);
 ok('6 · complementa: se muestran ambos (kinesiólogo y plan) sin «por confirmar» ni pausa',/Caminata de 15|caminar 15 minutos/i.test(t)&&/Caminar 10 minutos/.test(t)&&!/aún no confirma|no corresponde/.test(t),t.slice(0,700));await x.b.close();
 // 7 · Prioridad: restringe > pendiente > sustituye
 x=await open(9064,caso([W10({t:'sust',a:['caminata']}),{ex:'',name:'Reposo',dose:'Sin caminar',freq:{k:'susp'},rel:{t:'restr',a:['caminata']}}]));t=await ir(x.p);
 ok('7 · si una indicación sustituye y otra restringe la caminata, manda la restricción',/por ahora no corresponde la caminata del Plan Ascenso/.test(t)&&!/Hoy tu kinesiólogo te indicó caminar 10/.test(t),t.slice(0,600));await x.b.close();
 // 8 · Racha: un día restringido sin hacer el hábito físico no corta la racha
 x=await open(9064,caso([R4],{hab:[HAB]}));
 r=await x.p.evaluate(()=>{const d=today();S.created='2026-11-20';S.missions=S.missions.filter(m=>m.id==='mc');S.done={};S.pauseDays={};for(const q of ['2026-11-25','2026-11-26','2026-11-27'])S.done[q]={mc:1};/* 28 y 29: restringido (desde 28), sin hacer; 30: hecho */S.done['2026-11-30']={mc:1};return{st:streak(),hab:rxRelHabDay('2026-11-28')}});
 ok('8 · racha: los días restringidos (28 y 29) sin el hábito físico no la cortan, aunque la app no se haya abierto esos días',r.hab&&r.st>=4,r);await x.b.close();
 // 9 · Editor: propuesta de la biblioteca visible pero no aplicada; se guarda con fecha de inicio
 const pt={id:7,email:EM,name:'Paciente ficticia',since:'2026-10-01',stage:1,parq:Array(10).fill(false),parqKey:'x',clear:[],rxVersions:1,sessions:[],done:{},rxDone:{},rxFb:{},dayFb:{},loads:{},plan:{days:'lun-mie-vie',walk:15},
  rx:[{ex:'res_caminata_bloques',dose:'10 min',freq:{k:'daily',n:1}},{ex:'ves_x1h',dose:'3×30 s',freq:{k:'daily',n:1}},{ex:'',name:'Bicicleta estática',dose:'15 min',freq:{k:'week',n:3}}]};
 x=await open(9064,{email:KINE,state:J(CASOS.c7.mk(MAR).state),pro:[pt],clock:MAR+'T10:00:00-03:00'});await ir(x.p,'pacientes');
 await x.p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await x.p.waitForTimeout(300);t=await x.p.innerText('#main');
 ok('9 · editor: muestra la relación solo donde puede haber superposición (caminata en bloques y bicicleta propia), no en el vestibular',(await x.p.$$('select.rxRelT')).length===2&&!(await x.p.$('select.rxRelT[data-i="1"]')));
 ok('9 · la propuesta de la biblioteca («Sustituye · caminata del plan») se muestra y queda «Pendiente de definir» hasta tocarla',/Propuesta de la biblioteca: Sustituye · caminata del plan\. No se aplica sola/.test(t)&&await x.p.inputValue('select.rxRelT[data-i="0"]')==='pend');
 await x.p.evaluate(()=>document.querySelector('[data-act=rxRelSug][data-i="0"]').click());await x.p.waitForTimeout(150);
 await x.p.selectOption('select.rxRelT[data-i="2"]','restr');await x.p.waitForTimeout(150);
 await x.p.fill('input.rxRelH[data-i="2"]','2026-12-20');await x.p.dispatchEvent('input.rxRelH[data-i="2"]','change');await x.p.fill('input.rxRelN[data-i="2"]','Sin caminatas largas');await x.p.dispatchEvent('input.rxRelN[data-i="2"]','change');await x.p.waitForTimeout(150);
 await x.p.evaluate(()=>{const c=document.querySelector('input.rxRelA[data-i="2"][data-a="fuerza"]');if(c&&c.checked)c.click()});await x.p.waitForTimeout(150);
 await x.p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await x.p.waitForTimeout(400);
 const sv=await x.p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx);
 ok('9 · se guarda lo que eligió el kinesiólogo, con la fecha desde la que rige; el vestibular sin relación',JSON.stringify(sv[0].rel)===JSON.stringify({t:'sust',a:['caminata'],desde:MAR})&&!sv[1].rel&&JSON.stringify(sv[2].rel)===JSON.stringify({t:'restr',a:['caminata'],hasta:'2026-12-20',nota:'Sin caminatas largas',desde:MAR}),sv.map(o=>o.rel));
 await x.b.close();
 // 10 · Coherencia antes/después de registrar, corregir y cambiar de pestaña (sustituye)
 x=await open(9064,caso([W10({t:'sust',a:['caminata']})]));
 const a1=await ir(x.p);await x.p.evaluate(()=>{rxMark('c:Caminar 10 minutos',true);save();render()});const a2=await ir(x.p);await ir(x.p,'entreno');const a3=await ir(x.p);await x.p.evaluate(()=>{rxMark('c:Caminar 10 minutos',false);save();render()});const a4=await ir(x.p);
 ok('10 · antes y después de registrar, al cambiar de pestaña y al corregir, la caminata del plan nunca se pide además',[a1,a2,a3,a4].every(s=>!/Tu plan de hoy indica caminar 15/.test(s))&&/Marcaste la caminata que te indicó tu kinesiólogo/.test(a2)&&/Hoy tu kinesiólogo te indicó caminar 10/.test(a4));
 ok('10 · sin errores de la página',!x.errs.length,x.errs);await x.b.close();
 srv.close()})();
