// Días de los ejercicios de la pauta en el servidor (aviso de las 19:00) = misma regla que la app (rxHasDays/rxOn).
const {PGlite}=require('@electric-sql/pglite');const {pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');const fs=require('fs');
const SQL=['sql/base.sql','sql/push_prod.sql','/home/claude/ascenso/supabase/sql/b2b3_avisos_PENDIENTE.sql'].map(f=>fs.readFileSync(f.startsWith('/')?f:__dirname+'/'+f,'utf8'));
let F=0,P=0;const ok=(n,c,x)=>{c?P++:F++;console.log((c?'OK  ':'FAIL ')+n+(c?'':' :: '+JSON.stringify(x).slice(0,400)))};
const html=fs.readFileSync('/home/claude/ascenso/index.html','utf8');
const src=html.match(/function rxPerWeek\(dose\)\{[\s\S]*?return 7\}/)[0];const rxPerWeek=eval('('+src+')');
(async()=>{
 const db=new PGlite({extensions:{pgcrypto}});for(const s of SQL)await db.exec(s);
 // 1) el lector de la dosis del servidor coincide con el de la app
 const D=['10','3×10','2×10 por lado, 1 vez al día','todos los días','3×8-12, 3 veces por semana','2 a 3 veces por semana','1 vez a la semana','día por medio','Dia por medio','5 veces/semana','7 veces por semana','4-5 veces por semana',''];
 for(const d of D){const s=(await db.query('select app.rx_per_week($1) n',[d])).rows[0].n;ok(`dosis «${d}»: servidor ${s} = app ${rxPerWeek(d)}`,s===rxPerWeek(d),{s,a:rxPerWeek(d)})}
 // 2) conteo de las 19:00 (viernes 27-11-2026, dow 5)
 const id=(await db.query("select gen_random_uuid() id")).rows[0].id;await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'rx@prueba.cl',now())",[id]);
 const data={onboard:{health:true},missions:[],done:{},rxDone:{},train:{parq:Array(10).fill(false),parqAt:'2026-11-01',parqTs:'1730000000000',plan:null,sessions:[],hold:null}};
 const C=[['sin arreglo, dosis «10» (v78: todos los días)',{ex:'a',dose:'10'},1],
  ['sin arreglo, «todos los días»',{ex:'a',dose:'2×10, todos los días'},1],
  ['sin arreglo, «3 veces por semana»',{ex:'a',dose:'3×8-12, 3 veces por semana'},0],
  ['sin arreglo, «día por medio»',{ex:'a',dose:'día por medio'},0],
  ['arreglo vacío (profesional apagó todos los días)',{ex:'a',dose:'10',days:[]},0],
  ['arreglo con hoy (viernes)',{ex:'a',dose:'3 veces por semana',days:[1,3,5]},1],
  ['arreglo sin hoy',{ex:'a',dose:'10',days:[1,3]},0],
  ['arreglo con los 7 días',{ex:'a',dose:'10',days:[0,1,2,3,4,5,6]},1]];
 for(const [n,it,exp] of C){await db.query('delete from public.shares where patient_id=$1',[id]);await db.query("insert into public.shares(patient_id,pro_email,rx) values($1,'kine@prueba.cl',$2)",[id,JSON.stringify([it])]);
  const r=(await db.query("select app.push_rx_pending($1,$2,'2026-11-27 19:00:00-03'::timestamptz) n",[id,JSON.stringify(data)])).rows[0].n;ok(`19:00 · ${n}: ${exp?'cuenta':'no cuenta'}`,r===exp,{r,exp})}
 // 3) marcado hoy → no cuenta
 await db.query('delete from public.shares where patient_id=$1',[id]);await db.query("insert into public.shares(patient_id,pro_email,rx) values($1,'kine@prueba.cl',$2)",[id,JSON.stringify([{ex:'a',dose:'10'}])]);
 const r=(await db.query("select app.push_rx_pending($1,$2,'2026-11-27 19:00:00-03'::timestamptz) n",[id,JSON.stringify(Object.assign({},data,{rxDone:{'2026-11-27':{a:1}}}))])).rows[0].n;ok('19:00 · marcado hoy: no cuenta',r===0,r);
 console.log(`RESUMEN OK=${P} FAIL=${F}`)})().catch(e=>{console.log('FAIL excepción',e.message);process.exit(1)});
