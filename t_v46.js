// Ajuste 30-11 (decisión 30-11, punto 1): esta prueba usa pautas de la época v78 para estudiar otra cosa; con {confirm:true} el arnés
// las deja confirmadas, igual que la confirmación en bloque del editor. La decisión misma (antiguas = por confirmar) se prueba en t_etapa1c.js.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');
(async()=>{const srv=await serve(8971);
const dow=new Date().getDay(),other=[1,2,3,4,5,6,0].filter(d=>d!==dow).slice(0,3);
const mk=rx=>[{email:"kine@recupera.cl",since:"2026-10-01",rx,rxAt:"2026-11-08",id:7,clear:[]}];
let {b,p,errs}=await open(8971,{confirm:true,email:"m@x.cl",state:F.B,mine:mk([{ex:"fz_silla",name:"",dose:"3×10",note:"",days:other},{ex:"tob_inv_ev",name:"",dose:"3×15",note:"",days:other}])});
await p.evaluate(()=>{view.evo=null;S.seenStage=99;render()});let t=await p.innerText('#main');
ok('día de descanso: mensaje claro',t.includes('Hoy no te tocan ejercicios'),t.slice(0,400));ok('indica el próximo día',/Los próximos son el/.test(t));
await p.evaluate(()=>{tab='entreno';render()});t=await p.innerText('#main');ok('Entreno muestra los días',t.includes('📅')&&t.includes('hoy no toca'));ok('sin errores',!errs.length,errs);await b.close();
({b,p,errs}=await open(8971,{confirm:true,email:"m@x.cl",state:F.B,mine:mk([{ex:"fz_silla",name:"",dose:"3×10",note:"",days:[dow]},{ex:"mmii_ext_cadera",name:"",dose:"2×10",note:"",days:other},{ex:"tob_inv_ev",name:"",dose:"3×15",note:""}])}));
await p.evaluate(()=>{view.evo=null;S.seenStage=99;render()});t=await p.innerText('#main');
// Etapa 1 (D5): el tobillo «3×15» sin días ya no se toma como diario; queda «Frecuencia por confirmar» (antes: «0 de 2»).
ok('Mi día solo muestra lo de hoy; la dosis sin frecuencia queda por confirmar',/0 de 1 ejercicios de hoy hechos/.test(t)&&/Frecuencia por confirmar/.test(t)&&!t.includes('Extensión de cadera'),t.slice(0,500));
await p.evaluate(()=>A.rxStart());const s=await p.evaluate(()=>rxName(rxAll()[view.rxh]));ok('Empezar abre uno de hoy',s.startsWith('Sentarse'),s);
const img=await p.evaluate(()=>rxSrc('tob_inv_ev'));ok('tobillo nuevo con imagen',!!img,img);ok('sin errores',!errs.length,errs);await b.close();
({b,p,errs}=await open(8971,{confirm:true,email:"kine@x.cl",state:F.B,pro:[{id:7,email:"m@x.cl",name:"P",since:"2026-10-01",stage:1,parq:Array(10).fill(false),parqKey:"x",clear:[],rx:[{ex:"fz_silla",name:"",dose:"3×10",note:"",days:other}],rxVersions:1,sessions:[],done:{},rxDone:{},loads:{}}]}));
await p.evaluate(()=>{tab='pacientes';view.evo=null;S.seenStage=99;render()});t=await p.innerText('#main');ok('panel: hoy no le toca',t.includes('hoy no le toca'),t.slice(0,600));
await p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await p.evaluate(()=>{SH.rxDraft.push({ex:"tob_inv_ev",name:"",dose:"3×15",note:""});render()});
await p.evaluate(()=>document.querySelector('[data-act=rxDaysAll][data-v="days:2,4,6"]').click());
await p.evaluate(()=>document.querySelector('[data-act=rxDay][data-i="1"][data-d="4"]').click());
const dr=await p.evaluate(()=>SH.rxDraft.map(x=>x.freq&&x.freq.d));ok('aplica a todos y ajusta uno',JSON.stringify(dr)===JSON.stringify([[2,4,6],[2,6]]),dr);
await p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await p.waitForTimeout(400);
const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx.map(x=>x.days));ok('se guardan los días',JSON.stringify(saved)===JSON.stringify([[2,4,6],[2,6]]),saved);
await p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('[data-act=rxDaysAll][data-v="daily"]').click());
await p.selectOption('select.rxFq[data-i="1"]','susp');await p.waitForTimeout(150);
await p.evaluate(()=>document.querySelector('[data-act=rxSave]').click());await p.waitForTimeout(400);
const saved2=await p.evaluate(()=>JSON.parse(localStorage.getItem('stub.pro'))[0].rx.map(x=>({f:x.freq,d:x.days})));/* Ajuste 29-11 (Etapa 1b): la frecuencia guarda «since» (desde qué día rige; hoy, al confirmarla) para no esperar ejecuciones anteriores a la indicación. */
const hoy46=await p.evaluate(()=>today());ok('Etapa 1: se guarda la frecuencia elegida (todos los días; suspendido), con la fecha desde la que rige',JSON.stringify(saved2)===JSON.stringify([{f:{k:'daily',n:1,since:hoy46},d:[0,1,2,3,4,5,6]},{f:{k:'susp',since:hoy46}}]),saved2);
t=await p.innerText('#main');ok('Etapa 1: el panel separa lo de hoy de lo que tiene otra frecuencia',/1 de 1 ejercicios que le tocan hoy|0 de 1 ejercicios que le tocan hoy/.test(t)&&/1 con otra frecuencia/.test(t),(t.match(/[^\n]*Hoy:[^\n]*/g)||[]).slice(0,3));
await p.evaluate(()=>document.querySelector('[data-act=rxOpen]').click());await p.waitForTimeout(200);
const el=await p.$('[data-act=rxDaysAll]');await el.scrollIntoViewIfNeeded();await p.screenshot({path:'shots/v46_editor.png'});
ok('pro sin errores',!errs.length,errs);await b.close();srv.close()})();
