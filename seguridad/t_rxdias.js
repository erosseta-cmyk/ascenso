// Etapa 1 (29-11-2026): la frecuencia de la pauta en el servidor (aviso de las 19:00) = misma regla que la app (rxFreq/rxDue).
// Compara app y servidor en un corpus de dosis escritas, con y sin calendario guardado y con «freq» del editor.
const {PGlite}=require('@electric-sql/pglite');const {pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');const fs=require('fs');
const SQL=['sql/base.sql','sql/push_prod.sql','/home/claude/ascenso/supabase/sql/b2b3_avisos_PENDIENTE.sql'].map(f=>fs.readFileSync(f.startsWith('/')?f:__dirname+'/'+f,'utf8'));
let F=0,P=0;const ok=(n,c,x)=>{c?P++:F++;console.log((c?'OK  ':'FAIL ')+n+(c?'':' :: '+JSON.stringify(x).slice(0,500)))};
const html=fs.readFileSync('/home/claude/ascenso/index.html','utf8');const i=html.indexOf('const RXDN=');const j=html.indexOf('function rxDow(',i);
const DOWO=[1,2,3,4,5,6,0];eval(html.slice(i,j)+';global.rxRead=rxRead;global.rxFreq=rxFreq;');
const D=["1 vez a la semana","2 veces semanales","3 veces por semana","3×8-12, 3 veces por semana","2 veces al día","3 veces al día","Cada 48 horas","Día por medio","Lunes, miércoles y viernes","Solo fines de semana","2 a 3 veces por semana","Cada 72 horas","Según indicación profesional","10 veces por semana","0 veces por semana","No hacer día por medio","2×10","3x30 s","10","todos los días","2×10 por lado, 1 vez al día","3x10 diario","Cada 8 horas","lunes a viernes","5 veces/semana","4-5 veces por semana","una vez al día","dos veces por semana","3 veces por semana: lunes, miércoles y viernes","3 veces por semana, todos los días","día por medio, 2 veces al día","cada 3 días","cada 5 horas","2 x semana","3 días a la semana","Caminar 20 minutos","a tolerancia","sábados","martes a jueves","viernes a lunes","5 de 3 s, al inicio de cada práctica","3×20 s, antes de cada práctica","Según indicación",""];
const CAL=[undefined,[],[1,3,5],[1],[0,1,2,3,4,5,6],[2,4]];
const FQ=[{k:'daily',n:2},{k:'days',d:[1,3,5],n:1},{k:'days',d:[0,1,2,3,4,5,6]},{k:'week',n:3},{k:'week',n:2,max:3},{k:'alt'},{k:'every',e:4},{k:'every',e:2},{k:'custom',t:'cuando tengas rigidez'},{k:'susp'},{k:'week',n:0},{k:'days',d:[]},{k:'nada'}];
const norm=f=>({k:f.k==='contra'?'contra':f.k,d:f.d||null,n:f.k==='daily'||f.k==='days'||f.k==='week'?(f.n||1):null,max:f.k==='week'?(f.max||0):null,e:f.k==='every'?f.e:null});
// Decisión 30-11 (punto 1): solo lo confirmado por el kinesiólogo (src «kine») genera obligación; lo leído de la dosis o del calendario, no.
const due=(f,w)=>f.src==='kine'&&(f.k==='daily'||(f.k==='days'&&f.d.includes(w)));
(async()=>{
 const db=new PGlite({extensions:{pgcrypto}});for(const s of SQL)await db.exec(s);
 const items=[];for(const dose of D)for(const days of CAL)items.push({ex:'a',dose,...(days?{days}:{})});for(const freq of FQ)items.push({ex:'a',dose:'10',freq});
 let bad=[],badDue=[];
 for(const it of items){const a=norm(rxFreq(it)),sr=(await db.query('select app.rx_freq($1::jsonb) f',[JSON.stringify(it)])).rows[0].f,b=norm(sr);
  if(JSON.stringify(a)!==JSON.stringify(b))bad.push({it,app:a,srv:b});
  for(let w=0;w<7;w++){const s=(await db.query('select app.rx_due($1::jsonb,$2) d',[JSON.stringify(it),w])).rows[0].d;if(s!==due(rxFreq(it),w))badDue.push({it,w,app:due(rxFreq(it),w),srv:s})}}
 ok(`clasificación: app y servidor coinciden en ${items.length} ejercicios (${D.length} dosis × ${CAL.length} calendarios + ${FQ.length} frecuencias del editor)`,!bad.length,bad.slice(0,4));
 ok(`«le toca hoy»: app y servidor coinciden en los 7 días de la semana (${items.length*7} casos)`,!badDue.length,badDue.slice(0,4));
 const k=d=>rxFreq({dose:d}).k;
 ok('nunca «Todos los días» por no entender: «2×10», «10», «3x30 s», «Caminar 20 minutos» y vacío quedan por confirmar',["2×10","10","3x30 s","Caminar 20 minutos",""].every(d=>k(d)==='pend'));
 ok('semanal claramente escrita: 1, 2, 3, 10 por semana y «2 a 3» quedan semanales sin días fijos (sin tope de 7)',[["1 vez a la semana",1],["2 veces semanales",2],["3 días a la semana",3],["10 veces por semana",10]].every(([d,n])=>{const f=rxFreq({dose:d});return f.k==='week'&&f.n===n})&&rxFreq({dose:"2 a 3 veces por semana"}).max===3);
 ok('negación y cero no se convierten en frecuencia: «No hacer día por medio», «0 veces por semana»',k("No hacer día por medio")==='pend'&&k("0 veces por semana")==='pend');
 ok('contradicción entre dosis y días guardados: «2×10, todos los días» con lunes y miércoles → contra',rxFreq({dose:"2×10, todos los días",days:[1,3]}).k==='contra');
 ok('«freq» del editor manda sobre la dosis escrita',rxFreq({dose:"todos los días",freq:{k:'week',n:3}}).k==='week');
 // conteo de las 19:00 (viernes 27-11-2026, dow 5)
 const id=(await db.query("select gen_random_uuid() id")).rows[0].id;await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'rx@prueba.cl',now())",[id]);
 const data={onboard:{health:true},missions:[],done:{},rxDone:{},train:{parq:Array(10).fill(false),parqAt:'2026-11-01',parqTs:'1730000000000',plan:null,sessions:[],hold:null}};
 // Ajuste 30-11: «todos los días» escrito y el calendario guardado SIN confirmar ya no avisan (decisión 30-11, punto 1); se agregan sus versiones confirmadas.
 const C=[['dosis «10» sin calendario (por confirmar)',{ex:'a',dose:'10'},0],['«todos los días» leído de la dosis, sin confirmar',{ex:'a',dose:'2×10, todos los días'},0],['«todos los días» confirmado',{ex:'a',dose:'2×10, todos los días',freq:{k:'daily',n:1},days:[0,1,2,3,4,5,6]},1],['«3 veces por semana» sin días',{ex:'a',dose:'3×8-12, 3 veces por semana'},0],['«día por medio»',{ex:'a',dose:'día por medio'},0],
  ['calendario guardado con viernes, sin confirmar',{ex:'a',dose:'3×10',days:[1,3,5]},0],['días confirmados con viernes',{ex:'a',dose:'3×10',days:[1,3,5],freq:{k:'days',d:[1,3,5],n:1}},1],['calendario sin viernes',{ex:'a',dose:'10',days:[1,3]},0],['contradicción',{ex:'a',dose:'todos los días',days:[1,5]},0],
  ['freq diaria 2 veces',{ex:'a',dose:'10',freq:{k:'daily',n:2}},1],['freq semanal',{ex:'a',dose:'10',freq:{k:'week',n:3}},0],['freq suspendida',{ex:'a',dose:'todos los días',freq:{k:'susp'}},0],['freq personalizada',{ex:'a',dose:'10',freq:{k:'custom',t:'x'}},0]];
 for(const [n,it,exp] of C){await db.query('delete from public.shares where patient_id=$1',[id]);await db.query("insert into public.shares(patient_id,pro_email,rx) values($1,'kine@prueba.cl',$2)",[id,JSON.stringify([it])]);
  const r=(await db.query("select app.push_rx_pending($1,$2,'2026-11-27 19:00:00-03'::timestamptz) n",[id,JSON.stringify(data)])).rows[0].n;ok(`19:00 · ${n}: ${exp?'cuenta':'no cuenta'}`,r===exp,{r,exp})}
 await db.query('delete from public.shares where patient_id=$1',[id]);await db.query("insert into public.shares(patient_id,pro_email,rx) values($1,'kine@prueba.cl',$2)",[id,JSON.stringify([{ex:'a',dose:'todos los días',freq:{k:'daily',n:1}}])]);
 const r=(await db.query("select app.push_rx_pending($1,$2,'2026-11-27 19:00:00-03'::timestamptz) n",[id,JSON.stringify(Object.assign({},data,{rxDone:{'2026-11-27':{a:1}}}))])).rows[0].n;ok('19:00 · marcado hoy: no cuenta',r===0,r);
 console.log(`RESUMEN OK=${P} FAIL=${F}`);if(F)process.exitCode=1})().catch(e=>{console.log('FAIL excepción',e.message);process.exit(1)});
