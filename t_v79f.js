const {serve,open,ok}=require('./lib');const F=require('./fixtures');const J=o=>JSON.parse(JSON.stringify(o));
// v79: estas pruebas miden la progresión de la caminata del Plan Ascenso; se quita la caminata de la pauta del kinesiólogo,
// porque si está indicada para hoy tiene prioridad y el plan queda «para consulta» (eso se prueba en t_hoy.js).
const SINCAM=(()=>{const m=J(F.mineC);m[0].rx=m[0].rx.filter(x=>!/Caminar/i.test(x.name||''));return m})();
(async()=>{const srv=await serve(8987);const st=J(F.B);
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})};
st.missions=[{id:'mc',name:'Caminar 20 minutos',cat:'Cuerpo',xp:40,time:'08:00',dur:20,days:[0,1,2,3,4,5,6],created:d(30)},{id:'ma',name:'Tomar agua',cat:'Cuerpo',xp:20,time:'09:00',dur:0,days:[0,1,2,3,4,5,6],created:d(30)}];
st.done={};for(let i=2;i<=6;i++)st.done[d(i)]={mc:40,ma:20};st.created=d(30);
let {b,p,errs}=await open(8987,{email:'ana@x.cl',state:st,mine:SINCAM});
let r=await p.evaluate(()=>{view.evo=null;S.seenStage=99;S.minor=null;S.ui=S.ui||{};S.ui.simple=false;const t=S.train;t.parq=Array(10).fill(false);t.sessions=t.sessions.filter(x=>x.date!==today());t.sessions.unshift({id:'sx',date:today(),type:'caminata',stage:t.stage,result:'completa',borg:4,pain:2,alert:true,sx:['pecho'],at:Date.now()});t.hold={at:today(),kind:'sintomas',sid:'sx'};
 // ayer también hubo pausa y no hizo la caminata, pero sí el agua? no: no hizo nada
 S.pauseDays={[addDays(today(),-1)]:1};S.done[addDays(today(),-1)]={ma:20};
 tab='dia';render();const m=document.querySelector('#main');const rows=[...m.querySelectorAll('.mission')].map(x=>({n:x.querySelector('b').textContent,p:x.classList.contains('paused'),chk:!!x.querySelector('[data-act=toggle]'),tim:!!x.querySelector('[data-act=startTimer]')}));
 const msgs=[];const t0=window.toast;window.toast=x=>{msgs.push(x)};A.toggle({dataset:{id:'mc'}});window.toast=t0;
 return{rows,marcado:!!(S.done[today()]||{}).mc,msgs,stk:streak(),mood:moodDays(),pd:S.pauseDays[today()]}});
const cam=r.rows.find(x=>/Caminar/.test(x.n)),agua=r.rows.find(x=>/agua/.test(x.n));
ok('#59 caminata en pausa, sin marcar ni temporizador',cam&&cam.p&&!cam.chk&&!cam.tim&&!r.marcado&&r.msgs.some(x=>/en pausa junto con tu plan/.test(x)),r);
ok('#59 hábito no físico sigue activo',agua&&!agua.p&&agua.chk,r);
ok('#59 la pausa no corta la racha ni baja el ánimo',r.stk>=5&&r.mood===0&&r.pd===1,r);
r=await p.evaluate(()=>{const keep=S.missions;S.missions=S.missions.filter(m=>m.id==='mc');const y=addDays(today(),-1),y2=addDays(today(),-2);const dy=S.done[y],dy2=S.done[y2];delete S.done[y];delete S.done[y2];S.pauseDays[y]=1;S.pauseDays[y2]=1;const a=streak();delete S.pauseDays[y];delete S.pauseDays[y2];const b2=streak();S.pauseDays[y]=1;S.done[y]=dy;S.done[y2]=dy2;S.missions=keep;return{conPausa:a,sinPausa:b2}});
ok('#59 un día en pausa sin la caminata no corta la racha (sin pausa sí la cortaría)',r.conPausa>r.sinPausa,r);
r=await p.evaluate(()=>{S.ui.simple=true;render();const t=document.querySelector('#main').textContent;S.ui.simple=false;return/Caminar 20 minutos\s*En pausa junto con tu plan/.test(t)});ok('#59 modo simple: caminata en pausa',r,r);
r=await p.evaluate(()=>{tab='entreno';render();return{only:!!document.querySelector('#holdKineOnly'),chk:!!document.querySelector('#holdChk'),off:(()=>{const msgs=[];const t0=window.toast;window.toast=x=>msgs.push(x);A.holdOff({dataset:{m:'same'}});window.toast=t0;return{tr:trainReady(),msgs}})()}});
ok('síntomas: solo el kine levanta la pausa',r.only&&!r.chk&&r.off.tr==='hold'&&r.off.msgs.some(x=>/Solo tu kinesiólogo/.test(x)),r);
r=await p.evaluate(()=>{SH.mine[0].clear=[{kind:'hold',key:'sx',at:new Date().toISOString(),by:'kinerecupera@gmail.com'}];clrSync();return trainReady()});ok('síntomas: el kine la levanta desde su panel',r==='ok',r);
r=await p.evaluate(()=>{const t=S.train;t.hold={at:today(),kind:'dolor',sid:'sx'};t.sessions[0].alert=false;t.sessions[0].pain=7;tab='entreno';render();const has=!!document.querySelector('#holdChk');document.querySelector('#holdChk').checked=true;A.holdOff({dataset:{m:'same'}});return{has,tr:trainReady()}});
ok('dolor 6: el paciente sigue pudiendo reanudar',r.has&&r.tr==='ok',r);
r=await p.evaluate(()=>{const t=S.train;t.hold=null;t.sessions=t.sessions.filter(x=>x.id!=='sx');t.sessions.unshift({id:'p5',date:addDays(today(),-1),type:'fuerza',stage:t.stage,result:'completa',borg:4,pain:5,at:Date.now()-864e5});tab='dia';S.ui.simple=false;render();const m=document.querySelector('#main');const cam=[...m.querySelectorAll('.mission')].find(x=>/Caminar/.test(x.textContent));const u=lvUp();return{nota:cam?cam.textContent:'',walk:S.train.plan.walk,oferta:!!(u&&u.act==='walkUp'),keep:!!m.querySelector('#walkKeep')||!!m.querySelector('#hoyCaminata'),hc:(m.querySelector('#hoyCaminata')||{textContent:''}).textContent,tr:trainReady()}});
ok('dolor 5: con el grupo 3 a 5 (sin aumento, mantener caminata)',r.tr==='ok'&&!r.oferta&&r.keep,r);
ok('#60 misión de caminata dice lo que indica el plan (Ola 1 A2: la dosis va una vez, en la tarjeta de arriba)',new RegExp('Caminata indicada hoy: '+r.walk+' minutos').test(r.nota)||(/Hoy va primero la caminata de tu plan/.test(r.nota)&&new RegExp('Tu plan de hoy indica caminar '+r.walk+' minutos').test(r.hc)),r);
r=await p.evaluate(()=>{A.legal({dataset:{k:'privacy'}});const t=document.body.textContent;view.legal=null;render();return/Responsable del tratamiento: Esteban Rosset, kinesiólogo, Registro Superintendencia de Salud N\.º 525653/.test(t)});ok('L3: responsable en Privacidad',r,r);
ok('sin errores',!errs.length,errs);await b.close();srv.close();process.exit(require('./lib').fails?1:0)})();
