// Sincronización pendiente: reconexión con la app abierta, reintento fallido, dos reconexiones, corrección del pendiente y cambio de cuenta.
const {serve,open,ok}=require('./lib');const fs=require('fs');
const T='2026-12-01',C='2026-11-21';
const mk=()=>({v:1,updatedAt:Date.now(),created:C,profile:{name:'Rosa',route:'aventurera',birthY:1951,birthM:4,ageR:'60-74',age60:true,av:{ch:'camina',v:'f'}},onboard:{at:Date.parse(C+'T09:00:00-03:00'),version:'2026-10-05-v1',health:true,healthAt:Date.parse(C+'T09:00:00-03:00')},missions:[{id:'m2',name:'Tomar agua',cat:'Alimentación',xp:10,time:'',dur:0,days:[0,1,2,3,4,5,6],created:C}],done:{},journal:[],train:{parq:Array(10).fill(false),parqAt:C,parqLog:[],cleared:null,clearedBy:null,hold:null,plan:{days:'lun-mie-vie',walk:15,since:C},stage:1,stageAt:0,walkAt:0,sessions:[],deleted:[]},member:{trialStart:null,periods:[],suspended:false,audit:[]},timer:null,ui:{},seenStage:99});
const A='ficticia.a@ejemplo.cl',B='ficticia.b@ejemplo.cl';
const srvState=(p,em)=>p.evaluate(em=>{const d=JSON.parse(localStorage.getItem('stub.state.'+em)||'{}');const t=((d.data||{}).train||{}).sessions||[];return{n:t.filter(x=>x.date===today()).length,res:t.filter(x=>x.date===today()).map(x=>x.result),xp:t.filter(x=>x.date===today()).reduce((a,x)=>a+(x.xp||0),0),rev:d.rev}},em);
const badge=p=>p.evaluate(()=>(document.querySelector('.savest')||{}).innerText||'');
const reg=async(p,res)=>{await p.evaluate(()=>{tab='entreno';view.log={};render()});await p.waitForTimeout(300);await p.evaluate(res=>{const c=(s,v)=>{const e=document.querySelector('[data-act=scale][data-s='+s+'][data-v="'+v+'"]');e&&e.click()};c('borg',3);c('pain',0);const f=document.querySelector('#logForm');(f.querySelector('input[name=res][value='+res+']')||f.querySelector('input[name=res]')).checked=true;f.requestSubmit()},res);await p.waitForTimeout(2500)};
const online=async p=>{await p.evaluate(()=>{localStorage.removeItem('stub.off');window.dispatchEvent(new Event('online'))});await p.waitForTimeout(3000)};
(async()=>{const srv=await serve(9061);let x,s,bd;
// 1) Registrar sin conexión, cerrar y abrir sin conexión, volver internet con la app abierta
x=await open(9061,{email:A,state:mk(),clock:T+'T10:00:00-03:00'});
await x.p.evaluate(()=>localStorage.setItem('stub.off','1'));await reg(x.p,'completa');
bd=await badge(x.p);ok('1. Sin conexión: junto al resultado dice «Guardado solo en este teléfono»',/Guardado solo en este teléfono/.test(bd),bd);
await x.p.reload();await x.p.waitForTimeout(2000);await x.p.evaluate(()=>{tab='entreno';render()});await x.p.waitForTimeout(300);
bd=await badge(x.p);s=await srvState(x.p,A);ok('1. Reabierta sin conexión: sigue «Guardado solo en este teléfono» y el servidor no tiene la sesión',/Guardado solo en este teléfono/.test(bd)&&s.n===0,{bd,s});
await online(x.p);s=await srvState(x.p,A);bd=await badge(x.p);
ok('1. Vuelve internet con la app abierta: la sesión sube una vez, sin cambiar de pestaña',s.n===1,s);
ok('1. El estado visible cambia solo a «Guardado en tu cuenta» después de la confirmación',/Guardado en tu cuenta/.test(bd),bd);
ok('1. XP: la sesión completa acredita 50 XP una sola vez',s.xp===50,s);
// 2) Dos reconexiones seguidas
await x.p.evaluate(()=>{window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('online'))});await x.p.waitForTimeout(3000);s=await srvState(x.p,A);
ok('2. Dos reconexiones seguidas: sigue habiendo una sola sesión y 50 XP',s.n===1&&s.xp===50,s);await x.b.close();
// 3) Primer reintento fallido
x=await open(9061,{email:A,state:mk(),clock:T+'T10:00:00-03:00'});await x.p.evaluate(()=>localStorage.setItem('stub.off','1'));await reg(x.p,'completa');
await x.p.reload();await x.p.waitForTimeout(2000);await x.p.evaluate(()=>{localStorage.setItem('stub.failsave','1');tab='entreno';render()});
await online(x.p);s=await srvState(x.p,A);bd=await badge(x.p);
ok('3. Primer reintento falla: el registro sigue en el teléfono, sin subir, y el aviso no dice «Guardado en tu cuenta»',s.n===0&&!/Guardado en tu cuenta/.test(bd)&&await x.p.evaluate(()=>S.train.sessions.filter(x=>x.date===today()).length===1),{s,bd});
await online(x.p);s=await srvState(x.p,A);bd=await badge(x.p);ok('3. Siguiente reconexión: sube una vez y confirma',s.n===1&&/Guardado en tu cuenta/.test(bd),{s,bd});await x.b.close();
// 4) Corrección de la sesión pendiente (completa → parcial) antes de reconectar
x=await open(9061,{email:A,state:mk(),clock:T+'T10:00:00-03:00'});await x.p.evaluate(()=>localStorage.setItem('stub.off','1'));await reg(x.p,'completa');
await x.p.evaluate(()=>{A.delToday()});await x.p.waitForTimeout(400);await reg(x.p,'parcial');
await x.p.reload();await x.p.waitForTimeout(2000);await online(x.p);s=await srvState(x.p,A);
ok('4. Corrección del pendiente: queda una sola sesión, con el resultado corregido (parcial) y 25 XP',s.n===1&&s.res[0]==='parcial'&&s.xp===25,s);
ok('4. La pantalla coincide con lo guardado',await x.p.evaluate(()=>{const t=S.train.sessions.filter(x=>x.date===today());return t.length===1&&t[0].result==='parcial'}));await x.b.close();
// 5) Cambio de cuenta en el mismo teléfono con un pendiente
x=await open(9061,{email:A,state:mk(),clock:T+'T10:00:00-03:00'});await x.p.evaluate(e=>{localStorage.setItem('stub.state.'+e,JSON.stringify({data:Object.assign(JSON.parse(localStorage.getItem('stub.state.'+localStorage.getItem('stub.email'))).data,{profile:{name:'Berta',route:'aventurera',birthY:1950,birthM:2,av:{ch:'camina',v:'f'}}}),rev:5}))},B);
await x.p.evaluate(()=>localStorage.setItem('stub.off','1'));await reg(x.p,'completa');
await x.p.evaluate(()=>A.logout());await x.p.waitForTimeout(800);const warn=await x.p.evaluate(()=>(document.querySelector('#toast')||{}).innerText||'');
ok('5. Al salir con un pendiente sin conexión, la app advierte antes de cerrar la sesión',/aún no se suben/.test(warn),warn);
await x.p.evaluate(()=>A.logout());await x.p.waitForTimeout(800);
const left=await x.p.evaluate(()=>Object.keys(localStorage).filter(k=>/^ascenso\.(s|state)/.test(k)&&!/ux/.test(k)));
await x.p.evaluate(e=>{localStorage.setItem('stub.email',e);localStorage.removeItem('stub.off')},B);await x.p.reload();await x.p.waitForTimeout(2500);
const who=await x.p.evaluate(()=>({name:S.profile.name,ses:S.train.sessions.filter(x=>x.date===today()).length}));await online(x.p);
const sB=await srvState(x.p,B),sA=await srvState(x.p,A);
ok('5. La cuenta B no ve ni recibe el pendiente de A',who.name==='Berta'&&who.ses===0&&sB.n===0,{who,sB,left});
ok('5. La sesión de A no se subió a ninguna cuenta (A eligió salir sin conexión)',sA.n===0,sA);
ok('sin errores de página',!x.errs.length,x.errs);await x.b.close();
srv.close();process.exit(require('./lib').fails?1:0)})();
