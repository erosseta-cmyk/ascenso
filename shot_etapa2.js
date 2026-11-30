// Capturas antes/después (perfiles ficticios, 360 px, letra grande). Uso: SITE=<carpeta> OUT=<carpeta> node shot_etapa2.js
const {serve,open}=require('./lib');const {CASOS}=require('./recorrido');const F=require('./fixtures');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const OUT=process.env.OUT,MAR='2026-12-01',CLK=MAR+'T10:00:00-03:00',KINE='kine.ficticio@ejemplo.cl';fs.mkdirSync(OUT,{recursive:true});
const LEG=[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, todos los días'},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8'},{ex:'',name:'Puente en cama',dose:'2×10',days:[1,3]},{ex:'',name:'Elongar isquiotibiales',dose:'2×10'}];
const mine=rx=>[{id:7,email:KINE,since:'2026-10-01T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:'2026-11-20',rx:J(rx),clear:[]}];
const shot=async(p,n,tab)=>{await p.evaluate(t=>{view.evo=null;S.seenStage=99;view.sOut=false;tab=t;render();scrollTo(0,0)},tab||'dia');await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/${n}.png`,fullPage:true});fs.writeFileSync(`${OUT}/${n}.txt`,await p.innerText('#main'))};
(async()=>{const srv=await serve(9085,process.env.SITE);let x;
 for(const simple of [0,1]){const st=J(F.B);st.ui={simpleAsked:true,simple:!!simple,big:true};x=await open(9085,{email:'f.s1@ejemplo.cl',state:st,mine:mine(LEG),width:360,clock:CLK});await shot(x.p,`1_pauta_antigua_${simple?'simple':'normal'}`);await x.b.close()}
 const pt={id:7,email:'f.s1@ejemplo.cl',name:'Paciente ficticia',since:'2026-10-01',stage:1,parq:Array(10).fill(false),parqKey:'x',clear:[],rxVersions:1,sessions:[],done:{},rxDone:{[MAR]:{mmii_ext_rodilla:1}},rxFb:{},dayFb:{},loads:{},rx:J(LEG)};
 x=await open(9085,{email:KINE,state:J(F.B),pro:[pt],width:390,clock:CLK});await shot(x.p,'2_panel','pacientes');
 await x.p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await x.p.waitForTimeout(300);await x.p.screenshot({path:`${OUT}/3_editor_propuestas.png`,fullPage:true});
 const con=await x.p.$('select.rxFq[data-i="1"]');if(con){await x.p.selectOption('select.rxFq[data-i="1"]','daily');await x.p.waitForTimeout(250)}await x.p.screenshot({path:`${OUT}/4_editor_contradiccion.png`,fullPage:true});fs.writeFileSync(`${OUT}/4_editor.txt`,await x.p.innerText('#main'));await x.b.close();
 const cs=CASOS.c7,{state}=cs.mk(MAR);state.missions.push({id:'mc',name:'Caminar 30 minutos',cat:'Actividad',xp:20,time:'18:00',dur:30,days:[0,1,2,3,4,5,6],created:'2026-11-01'});state.ui={simpleAsked:true,big:true};
 const W=rel=>Object.assign({ex:'',name:'Caminar 10 minutos',dose:'10 min',freq:{k:'daily',n:1,since:'2026-11-20'},days:[0,1,2,3,4,5,6]},rel?{rel}:{});
 for(const [n,rx] of [['5_caminata_sin_relacion',[W()]],['6_caminata_sustituye',[W({t:'sust',a:['caminata','habito']})]],['7_restringe',[Object.assign(W({t:'restr',a:['caminata','habito'],hasta:'2026-12-05',nota:'Reposo de caminata por esguince'}),{freq:{k:'susp'}})]]]){x=await open(9085,{email:'f.s2@ejemplo.cl',state:J(state),mine:mine(rx),width:360,clock:CLK});await shot(x.p,n);await x.b.close()}
 const V2={ex:'',name:'Vestibular',dose:'3×30 s',freq:{k:'daily',n:2,since:'2026-11-30'},days:[0,1,2,3,4,5,6]};const st2=J(F.B);st2.ui={simpleAsked:true,big:true};st2.rxRun={[MAR]:{'c:Vestibular':[{id:'a',at:Date.parse(CLK)-7200e3},{id:'b',at:Date.parse(CLK)-3600e3},{id:'c',at:Date.parse(CLK)-600e3,x:1}]}};st2.rxDone={[MAR]:{'c:Vestibular':Date.parse(CLK)-7200e3}};
 x=await open(9085,{email:'f.s3@ejemplo.cl',state:st2,mine:mine([V2]),width:360,clock:CLK});await shot(x.p,'8_ejecucion_adicional');await x.b.close();
 srv.close()})();
