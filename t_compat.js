// Actualización desde v78 (360af17, archivos de producción) a la candidata, con un perfil ficticio con historial. Sitio en /tmp/compat_site.
const {serve,ok}=require('./lib');const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process');
const SITE='/tmp/compat_site',V78='/tmp/compat_v78',CAND=process.env.SITE||'/home/claude/ascenso';process.env.ALLOW_SW='1';
const put=src=>{cp.execSync(`rm -rf ${SITE} && mkdir -p ${SITE} && cp -r ${src}/index.html ${src}/sw.js ${src}/manifest.webmanifest ${src}/icon-192.png ${src}/icon-512.png ${src}/ex ${src}/evo ${SITE}/ && (cp ${src}/591.supabase.js ${SITE}/ 2>/dev/null||true)`)};
const T='2026-12-01',iso=n=>{const d=new Date(T+'T12:00:00-03:00');d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})};
const C=iso(-60);
const st={v:1,updatedAt:Date.now(),created:C,profile:{name:'Rosa',route:'aventurera',birthY:1951,birthM:4,ageR:'60-74',age60:true,av:{ch:'camina',v:'f',hair:'corto'},motion:false},onboard:{at:Date.parse(C+'T09:00:00-03:00'),version:'2026-10-05-v1',health:true,healthAt:Date.parse(C+'T09:00:00-03:00')},
 missions:[{id:'m1',name:'Caminar 20 minutos',cat:'Cuerpo',xp:20,time:'08:30',dur:20,days:[0,1,2,3,4,5,6],created:C},{id:'m2',name:'Tomar agua',cat:'Alimentación',xp:10,time:'12:00',dur:0,days:[0,1,2,3,4,5,6],created:C},{id:'m3',name:'Leer 30 minutos',cat:'Mente',xp:40,time:'21:00',dur:30,days:[1,3,5],created:C}],
 done:{},journal:[{id:'j1',at:Date.now()-5*864e5,text:'Me sentí bien'}],rxDone:{},loads:{fz_hip_thrust:[{d:iso(-3),c:'10',r:[12,12,10],p:1}]},dayFb:{},
 train:{parq:Array(10).fill(false),parqAt:iso(-50),parqLog:[],cleared:null,clearedBy:null,hold:null,plan:{days:'lun-mie-vie',walk:15,since:iso(-50)},senior:true,stage:2,stageAt:Date.now()-20*864e5,lvl:1,lvlAt:Date.now()-6*864e5,walkAt:0,sessions:[],deleted:[]},member:{trialStart:null,periods:[],suspended:false,audit:[]},timer:null,ui:{big:true,simple:false,simpleAsked:true},seenStage:99};
for(let i=1;i<=55;i++){if(i%4)st.done[iso(-i)]={m1:20,m2:10}}for(let i=0;i<10;i++)st.rxDone[iso(-i)]={mmii_ext_rodilla:Date.now()-i*864e5};
for(let i=1;i<=40;i+=2){const fz=i%4===1;st.train.sessions.push({id:'s'+i,at:Date.now()-i*864e5,date:iso(-i),type:fz?'fuerza':'caminata',stage:i<20?2:1,result:'completa',borg:5,pain:1,painNew:false,alert:false,note:'',ex:fz?['a','b','c','d']:[],exN:fz?4:0,xp:50})}
const mine=[{id:7,email:'kinerecupera@gmail.com',since:iso(-50)+'T12:00:00Z',pro_name:'Klgo. Ficticio',rxAt:iso(-20),rx:[{ex:'mmii_ext_rodilla',dose:'2×10 por lado, 1 vez al día'},{ex:'fz_hip_thrust',dose:'3×8-12, 3 veces por semana',c0:'8',days:[1,3,5]}]}];
const EM='ficticia.compat@ejemplo.cl';
const rl=async(p,ms=2500)=>{try{await p.reload({waitUntil:'domcontentloaded'})}catch(e){}await p.waitForTimeout(ms);try{await p.waitForFunction(()=>typeof S!=='undefined'&&S&&S.profile,{timeout:8000})}catch(e){}};
const snap=p=>p.evaluate(()=>({S:JSON.parse(JSON.stringify(S)),xp:totalXP(),streak:streak(),ses:S.train.sessions.length,ms:S.missions.length,rx:Object.keys(S.rxDone||{}).length,session:!!session,big:document.documentElement.classList.contains('big'),ver:(document.body.innerText.match(/\bv7\d\b/)||[])[0]}));
const diff=(a,b,pre='')=>{const o=[];const ks=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);for(const k of ks){if(['updatedAt'].includes(k))continue;const x=a?a[k]:undefined,y=b?b[k]:undefined;if(x&&y&&typeof x==='object'&&typeof y==='object'&&!Array.isArray(x))o.push(...diff(x,y,pre+k+'.'));else if(JSON.stringify(x)!==JSON.stringify(y))o.push(pre+k)}return o};
async function run(pendiente){put(V78);const srv=await serve(9071,SITE);const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Santiago',serviceWorkers:'allow'});await ctx.clock.install({time:new Date(T+'T10:00:00-03:00')});
 await ctx.addInitScript(({st,mine,EM})=>{if(localStorage.getItem('stub.email'))return;localStorage.setItem('stub.email',EM);localStorage.setItem('stub.state.'+EM,JSON.stringify({data:st,rev:5}));localStorage.setItem('stub.mine.'+EM,JSON.stringify(mine))},{st,mine,EM});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e.message)));await p.goto('http://localhost:9071/');await p.waitForTimeout(2500);
 await rl(p,1500);const ctl=await p.evaluate(()=>!!navigator.serviceWorker.controller);
 for(const k of ['dia','entreno','evolucion','progreso'])await p.evaluate(k=>{tab=k;render()},k);await p.waitForTimeout(300);
 if(pendiente){await p.evaluate(()=>{localStorage.setItem('stub.off','1');A.toggle({dataset:{id:'m3'}})});await p.waitForTimeout(2500)}
 const a=await snap(p);const cacheA=await p.evaluate(()=>caches.keys());
 // --- actualizar a la candidata ---
 put(CAND);await rl(p);await rl(p);
 const b1=await snap(p);const cacheB=await p.evaluate(()=>caches.keys());const swv=await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();const u=r&&r.active&&r.active.scriptURL;const t=await (await fetch('sw.js',{cache:'no-store'})).text();return{u,v:(t.match(/V="([^"]+)"/)||[])[1],cand:typeof rxSet==='function'}});
 for(const k of ['dia','entreno','evolucion','progreso','misiones','ajustes'])await p.evaluate(k=>{tab=k;render()},k);await p.waitForTimeout(400);const b2=await snap(p);
 let up=null;if(pendiente){await p.evaluate(()=>{localStorage.removeItem('stub.off');window.dispatchEvent(new Event('online'))});await p.waitForTimeout(3500);up=await p.evaluate(EM=>{const d=JSON.parse(localStorage.getItem('stub.state.'+EM));const t=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'});return{m3:!!((d.data.done||{})[t]||{}).m3,rev:d.rev,badge:(document.querySelector('#syncState')||{}).innerText}},EM)}
 await b.close();srv.close();return{ctl,a,b1,b2,cacheA,cacheB,swv,up,errs}}
(async()=>{for(const pend of [false,true]){const r=await run(pend);const tag=pend?' (con un pendiente de sincronizar)':'';
 ok(`v78 queda controlada por su service worker${tag}`,r.ctl&&r.cacheA.includes('ascenso-v78'),r.cacheA);
 ok(`Tras actualizar se carga la candidata y su service worker${tag}`,r.swv.cand&&r.swv.v==='ascenso-v79'&&r.cacheB.includes('ascenso-v79')&&!r.cacheB.includes('ascenso-v78'),{swv:r.swv,cacheB:r.cacheB});
 ok(`Se conserva la vía de acceso: sigue con la sesión iniciada${tag}`,r.b1.session&&r.b2.session);
 const d1=diff(r.a.S,r.b1.S),d2=diff(r.a.S,r.b2.S);
 ok(`Los datos guardados no cambian al actualizar${tag}`,d1.length===0,d1);
 ok(`Los datos no cambian al recorrer las pantallas de la candidata${tag}`,d2.every(k=>/^pauseDays/.test(k)),d2);
 ok(`XP, racha, sesiones, hábitos y marcas de la pauta se mantienen${tag}`,r.a.xp===r.b2.xp&&r.a.streak===r.b2.streak&&r.a.ses===r.b2.ses&&r.a.ms===r.b2.ms&&r.a.rx===r.b2.rx,{a:[r.a.xp,r.a.streak,r.a.ses,r.a.ms,r.a.rx],b:[r.b2.xp,r.b2.streak,r.b2.ses,r.b2.ms,r.b2.rx]});
 ok(`Preferencias conservadas: letra grande y sin animaciones${tag}`,r.b2.big&&r.b2.S.profile.motion===false&&r.b2.S.ui.big===true);
 if(pend)ok('El pendiente creado en v78 sube una vez al volver internet con la candidata abierta',r.up&&r.up.m3,r.up);
 ok(`sin errores de página${tag}`,!r.errs.length,r.errs)}
process.exit(require('./lib').fails?1:0)})();
