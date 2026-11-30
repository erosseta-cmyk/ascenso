// Compatibilidad · lo que el SQL preparado entrega a v78 (share_mine adaptado, generado por sectest/t_compat_sql.js en /tmp/v78_view.json),
// mostrado en la pantalla REAL de v78 (código de e292dd7 en /tmp/v78site). Perfil ficticio. Martes 01-12-2026 10:00.
// Comprueba que v78 no contradice a v79: solo lo confirmado diario/días fijos es «de hoy», nada dice «Todos los días» junto a «No es diario»,
// y ningún ejercicio desaparece (todos siguen en «Tu pauta» con su dosis).
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const V='/tmp/v78_view.json',SITE78='/tmp/v78site';
(async()=>{if(!fs.existsSync(V)||!fs.existsSync(SITE78+'/index.html')){ok('Requisitos: ejecutar antes sectest/t_compat_sql.js y extraer v78 (git archive e292dd7) en /tmp/v78site',false);return}
 const rx=JSON.parse(fs.readFileSync(V,'utf8'));const srv=await serve(9084,SITE78);
 for(const simple of [false,true]){const st=J(F.B);st.ui={simpleAsked:true,simple,big:true};
  const x=await open(9084,{email:'f.v78@ejemplo.cl',state:st,mine:[{id:7,email:'kine.ficticio@ejemplo.cl',since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-30',rx,clear:[]}],width:360,clock:'2026-12-01T10:00:00-03:00'});
  await x.p.evaluate(()=>{view.evo=null;S.seenStage=99;tab='dia';render()});await x.p.waitForTimeout(500);const t=await x.p.innerText('#main');const m=simple?'simple':'normal';
  await x.p.screenshot({path:`/tmp/v78_${m}_dia.png`,fullPage:true});
  const hoy=t.match(/(\d+) de (\d+)/);
  ok(`v78 ${m}, Mi día: cuenta como de hoy lo confirmado diario/días fijos del martes (Vestibular, Tobillo, Caminar) y la antigua leída como diaria, que v78 siempre vio así (= 4); nada semanal, suspendido ni por confirmar`,hoy&&hoy[2]==='4',hoy&&hoy[0]);
  ok(`v78 ${m}, Mi día: no invita a semanal, día por medio, cada N, personalizada, suspendido ni a lo no confirmado`,!/(Empezar|siguiente)[^\n]*(Sentadilla|Equilibrio|Marcha|Respiración|Elongar|Antigua)/.test(t),t.slice(0,600));
  // «Tu pauta» (v78: pestaña Entreno en modo normal; «Mis ejercicios» en modo simple)
  await x.p.evaluate(s=>{if(s){view.ssub='entreno'}else{tab='entreno'}render()},simple);await x.p.waitForTimeout(400);const u=await x.p.innerText('#main');
  await x.p.screenshot({path:`/tmp/v78_${m}_pauta.png`,fullPage:true});
  ok(`v78 ${m}, Tu pauta: los 11 ejercicios siguen visibles con su dosis`,rx.every(it=>u.includes(it.name)),rx.filter(it=>!u.includes(it.name)).map(it=>it.name));
  const lines=u.split('\n');const clash=lines.filter((l,i)=>/No es diario|Frecuencia por confirmar|Suspendido por ahora/.test(l)&&/Todos los días/.test(lines.slice(i,i+3).join(' ')));
  ok(`v78 ${m}, Tu pauta: ningún «Todos los días» junto a una indicación que no es diaria`,!clash.length,clash);
  ok(`v78 ${m}, Tu pauta: lo que no es de hoy dice «hoy no toca»`,(u.match(/hoy no toca/g)||[]).length>=7,(u.match(/hoy no toca/g)||[]).length);
  // Por ejercicio: la dosis no puede decir «todos los días»/«diario» si v78 dice «hoy no toca», ni «No es diario» si v78 dice «Todos los días».
  const cards=rx.map(it=>{const i=u.indexOf(it.name);const j=Math.min(...rx.map(o=>u.indexOf(o.name,i+1)).filter(k=>k>i).concat([u.length]));return[it.name,u.slice(i,j)]});
  const bad=cards.filter(([n,c])=>(/todos los días|(?<!No es )diari/i.test(c.split('📅')[0])&&/hoy no toca/.test(c))||(/No es diario|por confirmar|Suspendido/i.test(c)&&/📅 Todos los días/.test(c)));
  ok(`v78 ${m}, Tu pauta: ningún ejercicio dice a la vez una frecuencia y su contraria`,!bad.length,bad.map(b=>b[1].slice(0,160)));
  ok(`v78 ${m}: sin errores de la página`,!x.errs.length,x.errs);await x.b.close()}
 srv.close()})();
