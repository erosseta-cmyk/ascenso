// Capturas antes/después de la Etapa 1 (perfil ficticio). Uso: SITE=<carpeta> OUT=<carpeta> TAG=antes|despues node shot_freq.js
const {serve,open}=require('./lib');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const OUT=process.env.OUT,TAG=process.env.TAG,CLK='2026-12-01T10:00:00-03:00';fs.mkdirSync(OUT,{recursive:true});
const rx=[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día'},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8'},{ex:'',name:'Elongar isquiotibiales',dose:'2×10'},{ex:'',name:'Equilibrio en un pie',dose:'3×30 s, 1 vez a la semana'}];
(async()=>{const srv=await serve(9081,process.env.SITE);
 for(const simple of [0,1]){const st=J(F.B);st.ui={big:true,simple:!!simple,simpleAsked:true};const x=await open(9081,{email:'f.frec@ejemplo.cl',state:st,mine:[{id:7,email:'kine.ficticio@ejemplo.cl',since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-20',rx:J(rx),clear:[]}],width:360,clock:CLK});
  await x.p.evaluate(()=>{view.evo=null;S.seenStage=99;tab='dia';render();scrollTo(0,0)});await x.p.waitForTimeout(400);
  await x.p.screenshot({path:`${OUT}/${TAG}_midia_${simple?'simple':'normal'}_360_grande.png`,fullPage:true});fs.writeFileSync(`${OUT}/${TAG}_midia_${simple?'simple':'normal'}.txt`,await x.p.innerText('#main'));await x.b.close()}
 const pt={id:7,email:'f.frec@ejemplo.cl',name:'Paciente ficticia',since:'2026-10-01',stage:1,parq:Array(10).fill(false),parqKey:'x',clear:[],rxVersions:1,sessions:[],done:{},rxDone:{},rxFb:{},dayFb:{},loads:{},rx:J(rx)};
 const x=await open(9081,{email:'kine.ficticio@ejemplo.cl',state:J(F.B),pro:[pt],width:390,clock:CLK});await x.p.evaluate(()=>{view.evo=null;S.seenStage=99;tab='pacientes';render()});await x.p.waitForTimeout(500);
 await x.p.evaluate(()=>{const b=document.querySelector('[data-act=rxOpen]');if(b)b.click()});await x.p.waitForTimeout(400);
 await x.p.screenshot({path:`${OUT}/${TAG}_panel_editor_390.png`,fullPage:true});fs.writeFileSync(`${OUT}/${TAG}_panel_editor.txt`,await x.p.innerText('#main'));await x.b.close();srv.close()})();
