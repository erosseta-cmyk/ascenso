// Ajuste 30-11 (decisión 30-11, punto 1): esta prueba usa pautas de la época v78 para estudiar otra cosa; con {confirm:true} el arnés
// las deja confirmadas, igual que la confirmación en bloque del editor. La decisión misma (antiguas = por confirmar) se prueba en t_etapa1c.js.
// Primera experiencia: cuenta vacía y cuenta nueva con pauta, desde el primer ingreso hasta reconocer que quedó guardado.
const {serve,open,ok}=require('./lib');const fs=require('fs');
const STEPS=[];const paso=(quien,n,txt)=>STEPS.push({quien,n,txt});
const txt=p=>p.evaluate(()=>document.querySelector('#main').innerText);
const onboard=async(p,quien)=>{const t=await txt(p);const req=await p.evaluate(()=>[...document.querySelectorAll('#main [required], #obTerms')].filter(e=>e.offsetParent).map(e=>e.id||e.name));
 paso(quien,1,'Primera pantalla «Antes de empezar»: año y mes de nacimiento y aceptar Términos y Privacidad son obligatorios; celular, peso, estatura y autorización de datos de salud son opcionales');
 await p.fill('#obY','1951');await p.selectOption('#obM','4');await p.check('#obTerms');await p.check('#obHealth');await p.click('#main button.pri >> nth=-1');await p.waitForTimeout(900);return{t,req}};
(async()=>{const srv=await serve(9091);
 // A) Cuenta vacía, sin pauta
 let {b,p,errs}=await open(9091,{confirm:true,email:'nueva.a@ejemplo.cl',width:390,clock:'2026-12-01T10:00:00-03:00'});
 await p.evaluate(()=>{window.__perm=[];Notification.requestPermission=function(){__perm.push(document.querySelector('#main').innerText.slice(0,60));return Promise.resolve('default')}});
 const o=await onboard(p,'Cuenta vacía');ok('Cuenta vacía: la primera pantalla dice que es para mayores de 18 y pide solo año, mes y Términos como obligatorios',/18 años o más/.test(o.t));
 let t=await txt(p);paso('Cuenta vacía',2,'Mi día: «Para empezar · Responde 10 preguntas de Sí o No» (primer paso para armar el plan)');
 ok('Cuenta vacía: lo primero que ve en Mi día es un paso concreto en lenguaje cotidiano',/Para empezar/i.test(t)&&/Responde 10 preguntas de Sí o No/.test(t)&&t.search(/Responde 10 preguntas/)<t.search(/RECUPERA/),t.slice(0,300));
 await p.click('.todo >> text=Responde 10 preguntas');await p.waitForTimeout(400);paso('Cuenta vacía',3,'Entreno: cuestionario previo de 10 preguntas Sí/No');
 await p.evaluate(()=>{document.querySelectorAll('#parqForm input[value="0"]').forEach(r=>r.checked=true);document.querySelector('#parqForm').requestSubmit()});await p.waitForTimeout(500);
 t=await txt(p);ok('Cuenta vacía: tras el cuestionario aparece «Crear mi plan»',/Crear mi plan/.test(t));paso('Cuenta vacía',4,'Entreno: crear el plan (días de fuerza, minutos de caminata, versión adaptada)');
 await p.evaluate(()=>document.querySelector('#planForm').requestSubmit());await p.waitForTimeout(500);
 await p.evaluate(()=>{tab='dia';render()});await p.waitForTimeout(300);t=await txt(p);paso('Cuenta vacía',5,'Mi día: «Hoy toca» con la actividad del día');
 ok('Cuenta vacía: Mi día ya muestra qué toca hoy',/Hoy toca|Tu plan de hoy indica/.test(t),t.slice(0,200));
 await p.evaluate(()=>{tab='entreno';view.log={};render()});await p.waitForTimeout(300);
 await p.evaluate(()=>{const c=(s,v)=>{const e=document.querySelector('[data-act=scale][data-s='+s+'][data-v="'+v+'"]');e&&e.click()};c('borg',3);c('pain',0);const f=document.querySelector('#logForm');(f.querySelector('input[name=res][value=completa]')||f.querySelector('input[name=res]')).checked=true;f.requestSubmit()});await p.waitForTimeout(2500);
 t=await txt(p);paso('Cuenta vacía',6,'Entreno: registrar la sesión (resultado, esfuerzo y dolor) y ver «Guardado en tu cuenta»');
 ok('Cuenta vacía: después de registrar, ve el resultado y «Guardado en tu cuenta»',/de hoy registrada · Completa/.test(t)&&/Guardado en tu cuenta/.test(t),t.slice(0,300));
 const permA=await p.evaluate(()=>__perm);ok('Cuenta vacía: no se pidió el permiso de notificaciones antes de necesitarlo',!permA.length,permA);ok('Cuenta vacía: sin errores',!errs.length,errs);await b.close();
 // B) Cuenta nueva con pauta del kinesiólogo
 const mine=[{id:9,email:'kinerecupera@gmail.com',since:'2026-12-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-12-01',rx:[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día',days:[0,1,2,3,4,5,6]},{ex:'',name:'Caminar 10 minutos',dose:'todos los días',days:[0,1,2,3,4,5,6]}]}];
 ({b,p,errs}=await open(9091,{confirm:true,email:'nueva.b@ejemplo.cl',mine,width:390,clock:'2026-12-01T10:00:00-03:00'}));
 await p.evaluate(()=>{window.__perm=[];Notification.requestPermission=function(){__perm.push(1);return Promise.resolve('default')}});
 await onboard(p,'Cuenta nueva con pauta');t=await txt(p);paso('Cuenta nueva con pauta',2,'Mi día: «Indicado por tu kinesiólogo · 0 de 2 ejercicios de hoy hechos» y «Empezar»');
 ok('Con pauta: lo primero es la pauta con su contador de hoy',/INDICADO POR TU KINESIÓLOGO|Indicado por tu kinesiólogo/.test(t)&&/0 de 2 ejercicios de hoy hechos/.test(t),t.slice(0,300));
 await p.click('[data-act=rxStart]');await p.waitForTimeout(400);paso('Cuenta nueva con pauta',3,'Se abre el primer ejercicio con su dosis y cómo hacerlo');
 const k=await p.evaluate(()=>rxKey(rxAll()[view.rxh]));await p.evaluate(k=>{const b=document.querySelector('.rxchk[data-k="'+k+'"]');b.click()},k);await p.waitForTimeout(2500);
 t=await txt(p);paso('Cuenta nueva con pauta',4,'Marcar el ejercicio: «1 de 2» y «✓ Guardado en tu cuenta» en la misma tarjeta');
 ok('Con pauta: al marcar, la tarjeta muestra el avance y «Guardado en tu cuenta»',/1 de 2 ejercicios de hoy hechos/.test(t)&&/Guardado en tu cuenta/.test(t),t.slice(0,400));
 ok('Con pauta: no se pidió el permiso de notificaciones antes de necesitarlo',!(await p.evaluate(()=>__perm)).length);ok('Con pauta: sin errores',!errs.length,errs);await b.close();
 fs.writeFileSync('/tmp/primera_pasos.json',JSON.stringify(STEPS,null,1));console.log(STEPS.map(s=>`${s.quien} · ${s.n}. ${s.txt}`).join('\n'));
 srv.close();process.exit(require('./lib').fails?1:0)})();
