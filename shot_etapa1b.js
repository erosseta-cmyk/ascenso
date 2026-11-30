// Capturas Etapa 1b (perfil ficticio): «Realizado hoy» 0→1→2 de 2, secciones de Mi día, modo simple y panel. Uso: SITE=<carpeta> OUT=<carpeta> node shot_etapa1b.js
const {serve,open}=require('./lib');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const OUT=process.env.OUT,CLK='2026-12-01T10:00:00-03:00';fs.mkdirSync(OUT,{recursive:true});
const rx=[{ex:'',name:'Ejercicio vestibular',dose:'3×30 s',freq:{k:'daily',n:2,since:'2026-11-30'},days:[0,1,2,3,4,5,6]},{ex:'mmii_ext_rodilla',dose:'2×10 por lado',freq:{k:'daily',n:1,since:'2026-11-30'},days:[0,1,2,3,4,5,6]},
 {ex:'fz_hip_thrust',dose:'3×8-12',c0:'8',freq:{k:'week',n:2,max:3,since:'2026-11-30'}},{ex:'',name:'Elongar isquiotibiales',dose:'2×10'},{ex:'',name:'Respiración diafragmática',dose:'10 resp.',freq:{k:'susp'}}];
const mine=[{id:7,email:'kine.ficticio@ejemplo.cl',since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-30',rx:J(rx),clear:[]}];
const shot=async(p,n)=>{await p.evaluate(()=>{view.evo=null;S.seenStage=99;tab='dia';render();scrollTo(0,0)});await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/${n}.png`,fullPage:true});fs.writeFileSync(`${OUT}/${n}.txt`,await p.innerText('#main'))};
(async()=>{const srv=await serve(9083,process.env.SITE);
 for(const simple of [0,1]){const st=J(F.B);st.ui={big:true,simple:!!simple,simpleAsked:true};const x=await open(9083,{email:'f.e1b@ejemplo.cl',state:st,mine,width:360,clock:CLK});const m=simple?'simple':'normal';
  await shot(x.p,`1_midia_${m}_0de2`);
  for(const i of [1,2]){await x.p.evaluate(()=>{for(const z in RXTAP)delete RXTAP[z];rxRunAdd('c:Ejercicio vestibular');save()});await shot(x.p,`${i+1}_midia_${m}_${i}de2`)}
  await x.b.close()}
 const pt={id:7,email:'f.e1b@ejemplo.cl',name:'Paciente ficticia',since:'2026-10-01',stage:1,parq:Array(10).fill(false),parqKey:'x',clear:[],rxVersions:1,sessions:[],done:{},rxDone:{},rxFb:{},dayFb:{},loads:{},rx:J(rx)};
 const pt2=Object.assign(J(pt),{id:8,email:'f.e1b2@ejemplo.cl',name:'Paciente ficticio 2',rx:[{ex:'',name:'Caminar',dose:'todos los días',days:[1,3]},{ex:'',name:'Puente',dose:'2×10, 3 veces por semana'}]});
 const x=await open(9083,{email:'kine.ficticio@ejemplo.cl',state:J(F.B),pro:[pt,pt2],width:390,clock:CLK});await x.p.evaluate(()=>{view.evo=null;S.seenStage=99;tab='pacientes';render()});await x.p.waitForTimeout(500);
 await x.p.screenshot({path:`${OUT}/4_panel_390.png`,fullPage:true});fs.writeFileSync(`${OUT}/4_panel.txt`,await x.p.innerText('#main'));
 await x.p.evaluate(()=>{const b=[...document.querySelectorAll('[data-act=rxOpen]')].pop();if(b)b.click()});await x.p.waitForTimeout(300);
 await x.p.selectOption('select.rxFq[data-i="0"]','days');await x.p.waitForTimeout(150);for(const d of [1,3])await x.p.evaluate(d=>document.querySelector(`[data-act=rxDay][data-i="0"][data-d="${d}"]`).click(),d);await x.p.waitForTimeout(200);
 await x.p.screenshot({path:`${OUT}/5_editor_contradiccion_390.png`,fullPage:true});fs.writeFileSync(`${OUT}/5_editor.txt`,await x.p.innerText('#main'));await x.b.close();srv.close()})();
