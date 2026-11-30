// Recorrido «sesión de hoy» con perfiles ficticios: 6 casos × vista normal/simple × 360/390 px × letra normal/grande.
// Uso: SITE=<carpeta> OUT=<carpeta> [SOLO=c1a,c2...] [COMBOS=all|min] node recorrido.js
const {serve,open}=require('./lib');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const OUT=process.env.OUT||'/home/claude/recorrido/antes';if(require.main===module)fs.mkdirSync(OUT,{recursive:true});
const SOLO=(process.env.SOLO||'').split(',').filter(Boolean),COMBOS=process.env.COMBOS||'all';
const iso=(t,n)=>{const d=new Date(t+'T12:00:00-03:00');d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})};
const ms=(t,n,h=18)=>Date.parse(iso(t,n)+'T'+String(h).padStart(2,'0')+':00:00-03:00');
function base(T,created){return{v:1,updatedAt:Date.now(),created,profile:{name:'Rosa',route:'aventurera',birthY:1951,birthM:4,ageR:'60-74',age60:true,av:{ch:'camina',v:'f'}},onboard:{at:ms(created,0,9),version:'2026-10-05-v1',health:true,healthAt:ms(created,0,9)},missions:[],done:{},journal:[],train:{parq:Array(10).fill(false),parqAt:created,parqLog:[],cleared:null,clearedBy:null,hold:null,plan:null,stage:1,stageAt:0,walkAt:0,sessions:[],deleted:[]},member:{trialStart:null,periods:[],suspended:false,audit:[]},timer:null,ui:{},seenStage:99}}
const agua=c=>({id:'m2',name:'Tomar agua',cat:'Alimentación',xp:10,time:'',dur:0,days:[0,1,2,3,4,5,6],created:c});
const RX=c=>[{id:7,email:'kinerecupera@gmail.com',since:c+'T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:c,rx:[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día'},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8'},{ex:'',name:'Caminar 10 minutos',dose:'todos los días'}]}];
// T = fecha de prueba. 30-11-2026 es lunes (fuerza con plan lun-mie-vie); 01-12-2026 es martes (caminata).
const CASOS={
 c1a:{T:'2026-11-30',titulo:'Primera sesión, con pauta del kinesiólogo y plan',mk:T=>{const s=base(T,T);s.train.plan={days:'lun-mie-vie',walk:15,since:T};s.train.senior=true;s.missions=[agua(T)];return{state:s,mine:RX(T)}}},
 c1b:{T:'2026-11-30',titulo:'Cuenta nueva sin pauta ni plan',mk:T=>{const s=base(T,T);return{state:s}}},
 c2:{T:'2026-12-01',titulo:'Caminata indicada de 15 min y meta personal de 20',mk:T=>{const c=iso(T,-10);const s=base(T,c);s.train.plan={days:'lun-mie-vie',walk:15,since:c};s.train.senior=true;s.missions=[{id:'m1',name:'Caminar 20 minutos',cat:'Cuerpo',xp:20,time:'',dur:20,days:[0,1,2,3,4,5,6],created:c},agua(c)];s.train.sessions=[{id:'f1',at:ms(T,-1),date:iso(T,-1),type:'fuerza',stage:1,result:'completa',borg:4,pain:1,painNew:false,alert:false,note:'',ex:['a','b','c','d'],exN:4,xp:50}];return{state:s}}},
 c3a:{T:'2026-12-01',titulo:'Plan en pausa por síntomas, con hábito de agua',mk:T=>{const c=iso(T,-10);const s=base(T,c);s.train.plan={days:'lun-mie-vie',walk:15,since:c};s.missions=[agua(c)];s.train.sessions=[{id:'s1',at:ms(T,-1),date:iso(T,-1),type:'fuerza',stage:1,result:'parcial',borg:7,pain:3,painNew:false,alert:true,sx:['mareo'],note:'',ex:['a','b'],exN:4,xp:30}];s.train.hold={at:iso(T,-1),kind:'sintomas',sid:'s1'};return{state:s}}},
 c3b:{T:'2026-12-01',titulo:'Plan en pausa con cuestionario vencido',mk:T=>{const c=iso(T,-400);const s=base(T,c);s.train.parqAt=iso(T,-380);s.train.plan={days:'lun-mie-vie',walk:15,since:iso(T,-10)};s.missions=[agua(c)];s.train.sessions=[{id:'s1',at:ms(T,-1),date:iso(T,-1),type:'fuerza',stage:1,result:'parcial',borg:7,pain:3,painNew:false,alert:true,sx:['mareo'],note:'',ex:['a','b'],exN:4,xp:30}];s.train.hold={at:iso(T,-1),kind:'sintomas',sid:'s1'};return{state:s}}},
 c4:{T:'2026-11-30',titulo:'Sesión de fuerza de hoy ya registrada como parcial',mk:T=>{const c=iso(T,-10);const s=base(T,c);s.train.plan={days:'lun-mie-vie',walk:15,since:c};s.missions=[agua(c)];s.train.sessions=[{id:'h1',at:ms(T,0,9),date:T,type:'fuerza',stage:1,result:'parcial',borg:4,pain:1,painNew:false,alert:false,note:'',ex:['a','b'],exN:4,xp:30}];return{state:s}}},
 c7:{T:'2026-12-01',titulo:'Pauta del kinesiólogo con caminata diaria de 10 min y Plan Ascenso de 15 el mismo día',mk:T=>{const c=iso(T,-10);const s=base(T,c);s.train.plan={days:'lun-mie-vie',walk:15,since:c};s.train.senior=true;s.missions=[agua(c)];return{state:s,mine:[{id:7,email:'kinerecupera@gmail.com',since:c+'T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:c,rx:[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día',days:[0,1,2,3,4,5,6]},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8'},{ex:'',name:'Caminar 10 minutos',dose:'todos los días',days:[0,1,2,3,4,5,6]}]}]}}},
 c6:{T:'2026-12-01',titulo:'Evolución y progreso con tres semanas de uso',mk:T=>{const c=iso(T,-22);const s=base(T,c);s.train.plan={days:'lun-mie-vie',walk:15,since:c};s.train.stage=2;s.train.stageAt=ms(T,-8);s.missions=[{id:'m1',name:'Caminar 20 minutos',cat:'Cuerpo',xp:20,time:'',dur:20,days:[0,1,2,3,4,5,6],created:c},agua(c)];for(let i=1;i<=21;i++){if(i%3)s.done[iso(T,-i)]={m1:20,m2:10}}let id=0;for(let i=1;i<=20;i+=2){const fz=i%4===1;s.train.sessions.push({id:'s'+(id++),at:ms(T,-i),date:iso(T,-i),type:fz?'fuerza':'caminata',stage:i<8?2:1,result:'completa',borg:5,pain:1,painNew:false,alert:false,note:'',ex:fz?['a','b','c','d']:[],exN:fz?4:0,xp:50})}return{state:s,mine:RX(c)}}},
};
const VIEWS=[['dia','Mi día'],['entreno','Entreno']];
const EXTRA={c6:[['evolucion','Evolución'],['progreso','Progreso']]};
const combos=COMBOS==='min'?[[360,1,0],[360,1,1]]:[[360,0,0],[360,1,0],[390,0,0],[390,1,0],[360,0,1],[360,1,1],[390,0,1],[390,1,1]];
const audit=()=>{const W=innerWidth,out=[];const hid=e=>{for(let x=e;x;x=x.parentElement){const cs=getComputedStyle(x);if(cs.display==='none'||cs.visibility==='hidden')return true}return false};
 const docOver=document.documentElement.scrollWidth>W+1;
 for(const e of document.querySelectorAll('#main *')){if(hid(e))continue;const r=e.getBoundingClientRect();if(!r.width)continue;
  if(r.right>W+1&&!(e.closest('.scrollx,[data-scroll],table')))out.push({t:'sale del ancho',sel:e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):''),txt:(e.innerText||'').trim().slice(0,60),right:Math.round(r.right)});
  const cs=getComputedStyle(e);if((cs.overflow==='hidden'||cs.textOverflow==='ellipsis'||cs.overflowX==='hidden')&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0)out.push({t:'texto cortado',sel:e.tagName.toLowerCase()+(e.id?'#'+e.id:''),txt:(e.innerText||'').trim().slice(0,60)});
  if((e.tagName==='BUTTON'||e.getAttribute('role')==='button'||e.tagName==='A')&&r.height<40&&r.height>0)out.push({t:'botón bajo 40 px',sel:e.tagName.toLowerCase()+(e.id?'#'+e.id:''),txt:(e.innerText||'').trim().slice(0,40),h:Math.round(r.height)})}
 const seen=new Set();return{docOver,issues:out.filter(o=>{const k=o.t+o.sel+o.txt;if(seen.has(k))return false;seen.add(k);return true}).slice(0,40)}};
module.exports={CASOS,audit};if(require.main===module)(async()=>{const srv=await serve(8993);const R={};
for(const [id,cs] of Object.entries(CASOS)){if(SOLO.length&&!SOLO.includes(id))continue;
 for(const [w,big,simple] of combos){const {state,mine}=cs.mk(cs.T);state.ui={big:!!big,simple:!!simple,simpleAsked:true};
  const {b,p,errs}=await open(8993,{email:'ficticio.'+id+'@ejemplo.cl',state:J(state),mine:mine?J(mine):undefined,width:w,clock:cs.T+'T10:00:00-03:00'});
  const views=[...VIEWS,...(EXTRA[id]||[])];
  for(const [k,l] of views){const tag=`${id}_${k}_${w}_${big?'grande':'normal'}_${simple?'simple':'normal'}`;
   await p.evaluate(k=>{view.sOut=false;tab=k;render();window.scrollTo(0,0)},k);await p.waitForTimeout(500);
   const a=await p.evaluate(audit);const txt=await p.evaluate(()=>document.querySelector('#main').innerText);
   const h=await p.evaluate(()=>Math.min(document.documentElement.scrollHeight,4200));await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120);
   await p.screenshot({path:`${OUT}/${tag}.png`});await p.setViewportSize({width:w,height:844});
   fs.writeFileSync(`${OUT}/${tag}.txt`,txt);R[tag]={caso:cs.titulo,...a,errs:errs.slice()};}
  await b.close()}}
fs.writeFileSync(OUT+'/auditoria.json',JSON.stringify(R,null,1));
const sum={};for(const [k,v] of Object.entries(R)){const n=v.issues.filter(i=>i.t!=='botón bajo 40 px').length;if(v.docOver||n||v.errs.length)sum[k]={docOver:v.docOver,n,ej:v.issues.filter(i=>i.t!=='botón bajo 40 px').slice(0,3),errs:v.errs.slice(0,2)}}
console.log(JSON.stringify(sum,null,1).slice(0,6000));console.log('capturas',Object.keys(R).length);srv.close();process.exit(0)})();
