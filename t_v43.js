// Ajuste 30-11 (decisión 30-11, punto 1): esta prueba usa pautas de la época v78 para estudiar otra cosa; con {confirm:true} el arnés
// las deja confirmadas, igual que la confirmación en bloque del editor. La decisión misma (antiguas = por confirmar) se prueba en t_etapa1c.js.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const L=require('./lib');
(async()=>{const port=8911;const srv=await serve(port);
// C: paciente con pauta
let {b,p,errs}=await open(port,{confirm:true,email:"c@x.cl",state:F.C,mine:F.mineC});
let t=await p.innerText('#main');let h=await p.innerText('header').catch(()=>"");
ok('C sin "Nivel" en la cabecera',!/Nivel \d/.test(await p.evaluate(()=>document.body.innerText)),h);
ok('C botón Seguir',/Seguir \(\d de 3\)|Empezar|Ver el siguiente ejercicio|Ver el último ejercicio/.test(t),t.slice(0,300));
ok('C sin chips de contadores',!(await p.$('#main .chips')));
ok('C héroe compacto',!!(await p.$('#main .hero.mini')));
await p.screenshot({path:'shots/v43_C_dia.png',fullPage:true});
await p.click('#main [data-act=rxStart]');await p.waitForTimeout(500);
ok('Empezar abre el primero pendiente',await p.evaluate(()=>view.rxh!==null&&!rxIsDone(rxKey(rxAll()[view.rxh]))));
await p.screenshot({path:'shots/v43_C_empezar.png'});
const ux=await p.evaluate(()=>JSON.parse(localStorage.getItem('stub.ux')||'{}'));ok('conteos anónimos',ux.open===1&&ux.open_rx===1&&ux.rx_start===1,ux);
const before=await p.evaluate(()=>JSON.stringify([totalXP(),S.train.stage,Object.keys(S.rxDone).length]));
await p.evaluate(()=>{tab='entreno';render()});await p.waitForTimeout(300);t=await p.innerText('#main');ok('C Entreno sin pregunta de edad',!t.includes('rango de edad'));
ok('C datos intactos',before===await p.evaluate(()=>JSON.stringify([totalXP(),S.train.stage,Object.keys(S.rxDone).length])));
ok('C sin errores',!errs.length,errs);await b.close();
// B: usuario con plan, etapa 2 escalón 1
({b,p,errs}=await open(port,{confirm:true,email:"b@x.cl",state:F.B}));
t=await p.innerText('#main');h=await p.evaluate(()=>document.getElementById('whoLevel').textContent);
ok('B cabecera etapa y escalón',h==='Etapa 2 de 6 · escalón 1',h);
ok('B barra de etapa',t.includes('Etapa 2 de 6 · escalón 1 de 3')&&/faltan? .* para la etapa 3|Ya puedes pasar/.test(t),t.slice(0,500));
ok('B mantiene contadores',!!(await p.$('#main .chips')));
ok('B personaje sin número',!t.includes('de 16'));
await p.screenshot({path:'shots/v43_B_dia.png',fullPage:true});
await p.evaluate(()=>{tab='entreno';render()});await p.waitForTimeout(300);t=await p.innerText('#main');ok('B Entreno dice escalón',t.includes('escalón 1 de 3')&&!/\bpaso 1\b/.test(t),t.match(/Etapa[^\n]*/));
await p.evaluate(()=>{tab='evolucion';render()});await p.waitForTimeout(300);t=await p.innerText('#main');ok('B Evolución sin "Nivel N"',!/Nivel \d/.test(t)&&t.includes('Por descubrir'),t.slice(0,400));
await p.evaluate(()=>{window.progression=()=>({state:"keep",n:1});window.stepReady=()=>true;tab='dia';render()});await p.waitForTimeout(300);t=await p.innerText('#main');ok('B tarjeta subir escalón',t.includes('Subir un escalón')||/Aplicar aumento desde (hoy|mi próxima sesión de fuerza)/.test(t),t.slice(0,300));/* texto aprobado en la ronda B2/B3 */
ok('B sin errores',!errs.length,errs);await b.close();
// A0 (30-11): usuario REALMENTE nuevo (cuenta sin ningún dato guardado). Confirma qué pide hoy la app sobre la edad, sin suponerlo.
({b,p,errs}=await open(port,{confirm:true,email:"nuevo.ficticio@ejemplo.cl"}));
t=await p.innerText('body');ok('A0 usuario nuevo: el registro pide «Año de nacimiento» y «Mes de nacimiento», no el rango de edad ni «Ahora no»',/Año de nacimiento/.test(t)&&/Mes de nacimiento/.test(t)&&!/rango de edad/.test(t)&&!(await p.$('[data-act=ageNo]')),t.slice(0,300));
await p.fill('#obName','Ficticia');await p.check('#obTerms');await p.evaluate(()=>document.querySelector('[data-act=onboard]').click());await p.waitForTimeout(500);
t=await p.innerText('body');ok('A0 usuario nuevo: sin año de nacimiento no puede entrar (la edad no se omite)',/[Aa]ño de nacimiento/.test(t)&&!(await p.evaluate(()=>!!(window.S&&S.onboard&&S.onboard.done))),await p.evaluate(()=>document.querySelector('#toast')&&document.querySelector('#toast').textContent));
ok('A0 sin errores',!errs.length,errs);await b.close();
// A: usuario existente sin fecha de nacimiento guardada (cuenta antigua)
// Ajuste 30-11 (explicación del TimeoutError): el escenario A probaba la pregunta opcional «¿Cuál es tu rango de edad?» con «Ahora no».
// Desde Ola 1 la fecha de nacimiento es obligatoria («Completa tus datos»): con fecha no se pregunta el rango, y sin fecha se pide la fecha.
// El botón «Ahora no» ya no aparece en ningún camino; el clic esperaba 30 s, la prueba se caía (TimeoutError) y las 4 comprobaciones
// siguientes nunca corrían, aunque el resumen decía FAIL=0. Se retiran con su motivo y se prueba el comportamiento actual.
({b,p,errs}=await open(port,{confirm:true,email:"a@x.cl",state:F.A}));
t=await p.innerText('#main');ok('A con fecha de nacimiento: no pregunta el rango de edad',!t.includes('rango de edad'));await b.close();
({b,p,errs}=await open(port,{confirm:true,email:"a@x.cl",state:(()=>{const s=JSON.parse(JSON.stringify(F.A));delete s.profile.birthY;delete s.profile.birthM;return s})()}));
t=await p.innerText('#main');ok('A sin fecha de nacimiento: pide año y mes (obligatorios) y no la pregunta antigua de rango de edad',/Año de nacimiento/.test(t)&&/Mes de nacimiento/.test(t)&&!t.includes('rango de edad'),t.slice(0,200));
await p.screenshot({path:'shots/v43_A_dia.png',fullPage:true});
for(const n of ['A Ahora no la oculta','A no vuelve tras recargar','A guarda ageNo sin tocar formato'])console.log('RETIRADO (Ola 1: fecha de nacimiento obligatoria; «Ahora no» sin camino de uso) '+n);
ok('A sin errores',!errs.length,errs);await b.close();
console.log('FALLAS',L.fails);srv.close()})();
