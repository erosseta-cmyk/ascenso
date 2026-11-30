// Etapas 1b y 2 · persistencia, validación y compatibilidad v78/v79 en el servidor simulado (PGlite = Postgres en memoria).
// Primero con las copias textuales de producción (leídas en modo solo lectura) y después con el SQL preparado (no aplicado).
// Escribe /tmp/v78_view.json: lo que v78 recibiría, para comprobarlo en la pantalla real de v78 (qa/t_v78view.js).
const {PGlite}=require('@electric-sql/pglite');const {pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');const fs=require('fs');
const A='/home/claude/ascenso/supabase/sql/';const rd=f=>fs.readFileSync(f.startsWith('/')?f:__dirname+'/'+f,'utf8');
const C=v=>Array.isArray(v)?v.map(C):v&&typeof v==='object'?Object.keys(v).sort().reduce((o,k)=>(o[k]=C(v[k]),o),{}):v;const EQ=(a,b)=>JSON.stringify(C(a))===JSON.stringify(C(b));
let F=0,P=0;const ok=(n,c,x)=>{c?P++:F++;console.log((c?'OK  ':'FAIL ')+n+(c?'':' :: '+JSON.stringify(x).slice(0,500)))};
process.on('unhandledRejection',e=>{console.log('FAIL excepción no controlada',e&&e.message);process.exitCode=1});
(async()=>{const db=new PGlite({extensions:{pgcrypto}});
 for(const f of ['sql/base.sql','sql/push_prod.sql',A+'b2b3_avisos_PENDIENTE.sql'])await db.exec(rd(f));
 await db.exec("alter table public.shares add column if not exists minor_ok_at timestamptz");
 for(const f of ['pro_assign','save_state_v2','share_mine','pro_patients'])await db.exec(rd(A+'prod_copia_29-11/'+f+'.sql'));
 const mk=async e=>{const id=(await db.query("select gen_random_uuid() id")).rows[0].id;await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())",[id,e]);return id};
 const kine=await mk('kine.ficticio@ejemplo.cl'),pac=await mk('paciente.ficticia@ejemplo.cl');await db.query("insert into public.pro_emails(email) values('kine.ficticio@ejemplo.cl')");
 await db.query("insert into public.memberships(user_id,trial_start) values($1,now())",[pac]);
 await db.query("insert into public.app_state(user_id,data,rev) values($1,$2,1)",[pac,JSON.stringify({onboard:{health:true}})]);
 const sh=(await db.query("insert into public.shares(patient_id,pro_email) values($1,'kine.ficticio@ejemplo.cl') returning id",[pac])).rows[0].id;
 const as=async u=>db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:u})]);
 const assign=async items=>{await as(kine);return(await db.query('select public.pro_assign($1,$2::jsonb) r',[sh,JSON.stringify(items)])).rows[0].r};
 const rx=async()=>(await db.query('select rx from public.shares where id=$1',[sh])).rows[0].rx;const setRx=async v=>db.query('update public.shares set rx=$2 where id=$1',[sh,v==null?null:JSON.stringify(v)]);
 const FQ=[{ex:'',name:'Vestibular',dose:'3×30 s',freq:{k:'daily',n:2,since:'2026-11-30'},days:[0,1,2,3,4,5,6]},{ex:'',name:'Tobillo',dose:'10',freq:{k:'daily',n:3,h:8},days:[0,1,2,3,4,5,6]},{ex:'',name:'Puente',dose:'2×10',freq:{k:'days',d:[1,3,5],n:1},days:[1,3,5]},
  {ex:'',name:'Sentadilla',dose:'3×10',freq:{k:'week',n:2,max:3}},{ex:'',name:'Equilibrio',dose:'30 s',freq:{k:'alt',start:'2026-12-01'}},{ex:'',name:'Marcha',dose:'5 min',freq:{k:'every',e:3,start:'2026-11-30'}},
  {ex:'',name:'Respiración',dose:'10 resp.',freq:{k:'custom',t:'cuando sientas ahogo'}},{ex:'',name:'Elongar',dose:'2×10',freq:{k:'susp'}},{ex:'',name:'Caminar',dose:'10 min',freq:{k:'daily',n:1},days:[0,1,2,3,4,5,6],rel:{t:'sust',a:['caminata']}},
  {ex:'',name:'Antigua diaria',dose:'2×10, todos los días'},{ex:'',name:'Antigua sin frecuencia',dose:'2×10'}];
 const MAXI=()=>Array.from({length:12},(_,i)=>({ex:('x'+i).padEnd(40,'x'),name:'n'.repeat(60),dose:'d'.repeat(40),note:'o'.repeat(200),c0:'c'.repeat(20),lock:false,freq:{k:'custom',t:'t'.repeat(80),since:'2026-12-01',start:'2026-12-01'},rel:{t:'restr',a:['caminata','fuerza','habito'],hasta:'2026-12-31',nota:'r'.repeat(120)}}));
 const tl=async v=>(await db.query('select length($1::jsonb::text) n',[JSON.stringify(v)])).rows[0].n;
 // ================= Producción (copias) =================
 let r=await assign(FQ.slice(0,9));ok('Producción: pro_assign guarda la pauta con «freq»',r.ok===true,r);
 ok('Producción: conserva «freq» de todos los tipos y los 7 días explícitos (guarda tal cual)',EQ(await rx(),FQ.slice(0,9)),await rx());
 r=await assign([{ex:'',name:'Elongar',dose:'2×10',days:[]}]);ok('Producción: rechaza «days» vacío',r.ok===false,r);
 r=await assign([{ex:'',name:'Elongar',dose:'2×10',freq:{k:'week',n:'tres'}}]);ok('Producción: NO valida «freq» (acepta una forma inválida)',r.ok===true,r);
 r=await assign([{ex:'',name:'Elongar',dose:'2×10',hack:'x'.repeat(3000)}]);ok('Producción: acepta campos desconocidos (manipulados)',r.ok===true,r);
 const mx=MAXI(),lmx=await tl(mx);r=await assign(mx);ok(`Producción: la pauta máxima (${lmx} caracteres) se rechaza con «Máximo 12 ejercicios», que no explica el motivo`,lmx>6000&&r.ok===false&&/Máximo 12/.test(r.msg),{lmx,r});
 await assign(FQ.slice(0,9));r=await assign(FQ.slice(0,9).map(({freq,rel,...o})=>o));ok('Producción: un editor v78 sobrescribe la pauta y se pierde «freq»',r.ok===true&&!(await rx()).some(x=>x.freq),r);
 // pauta histórica con «days» vacío, guardada antes de la validación
 await setRx([{ex:'',name:'Histórica',dose:'2×10',days:[]}]);await as(pac);
 ok('Producción: una pauta histórica con «days» vacío se entrega tal cual (v78 la muestra como «todos los días»)',EQ((await db.query('select public.share_mine() r')).rows[0].r[0].rx,[{ex:'',name:'Histórica',dose:'2×10',days:[]}]));
 // ================= Preparado =================
 await db.exec(rd(A+'etapa1_compat_PENDIENTE.sql'));await setRx(null);
 r=await assign(FQ);ok('Preparado: acepta la pauta con todas las frecuencias válidas, relación y pautas antiguas sin frecuencia',r.ok===true,r);
 ok('Preparado: guarda todo tal cual (persistencia en el servidor simulado)',EQ(await rx(),FQ),await rx());
 const bads=[[{k:'week',n:'tres'},'freq texto'],[{k:'daily',n:2,h:8},'intervalo que no calza'],[{k:'days',d:[]},'días vacíos'],[{k:'week',n:3,max:2},'rango invertido'],[{k:'every',e:1},'cada 1 día'],[{k:'custom',t:'x'},'personalizada sin texto'],[{k:'alt',start:'1/12/2026'},'fecha mal escrita'],[{k:'daily',n:1,since:'ayer'},'since mal escrito'],[{k:'nada'},'tipo desconocido'],[{k:'daily',n:13},'13 veces al día']];
 for(const[b,why]of bads){r=await assign([{ex:'',name:'Elongar',dose:'2×10',freq:b}]);ok(`Preparado: rechaza freq inválida (${why})`,r.ok===false&&/frecuencia válida/.test(r.msg),r)}
 for(const[it,why]of [[{ex:'',name:'Elongar',dose:'2×10',freq:{k:'week',n:3},days:[1]},'semanal con días guardados'],[{ex:'',name:'Elongar',dose:'2×10',freq:{k:'days',d:[1,3],n:1},days:[1,4]},'días que no coinciden'],[{ex:'',name:'Elongar',dose:'2×10',freq:{k:'daily',n:1},days:[1,1,2]},'días repetidos'],[{ex:'',name:'Elongar',dose:'2×10',freq:{k:'daily',n:1},days:[]},'días vacíos']]){r=await assign([it]);ok(`Preparado: rechaza «days» incoherente con la frecuencia (${why})`,r.ok===false,r)}
 for(const[rel,good]of [[{t:'sust',a:['caminata']},1],[{t:'restr',a:['habito'],hasta:'2026-12-31',nota:'reposo relativo'},1],[{t:'pend'},1],[{t:'indep'},1],[{t:'sust'},0],[{t:'xx',a:['caminata']},0],[{t:'comp',a:['natacion']},0],[{t:'comp',a:['fuerza'],hasta:'2026-12-31'},0],[{t:'restr',a:['fuerza'],nota:'n'.repeat(121)},0],[{t:'pend',extra:1},0]]){r=await assign([{ex:'',name:'Caminar',dose:'10 min',freq:{k:'daily',n:1},days:[0,1,2,3,4,5,6],rel}]);ok(`Preparado: relación ${JSON.stringify(rel).slice(0,60)} ${good?'aceptada':'rechazada'}`,(r.ok===true)===!!good,r)}
 await setRx(null);r=await assign([{ex:'',name:'Elongar',dose:'2×10',hack:'x'}]);ok('Preparado: rechaza campos desconocidos con un mensaje que lo explica',r.ok===false&&/no reconoce/.test(r.msg),r);
 r=await assign([{ex:'',name:'Elongar',dose:{a:1}}]);ok('Preparado: rechaza una dosis que no es texto',r.ok===false,r);
 r=await assign(mx);ok(`Preparado: la pauta máxima admisible (${lmx} caracteres) se guarda (límite 10500)`,lmx<=10500&&r.ok===true,{lmx,r});
 const big=MAXI();big[0].note='o'.repeat(2000);const lb=await tl(big);r=await assign(big);ok(`Preparado: una pauta de ${lb} caracteres se rechaza explicando el tamaño, no «Máximo 12»`,r.ok===false&&/demasiado larga para guardarla \(\d+ de 10500 caracteres\)/.test(r.msg)&&!/Máximo 12/.test(r.msg),r);
 r=await assign(Array.from({length:13},(_,i)=>({ex:'',name:'Ejercicio '+i,dose:'2×10',freq:{k:'susp'}})));ok('Preparado: 13 ejercicios → «Máximo 12 ejercicios»',r.ok===false&&/Máximo 12/.test(r.msg),r);
 // clientes antiguos (FQ incluye ejercicios antiguos sin «freq»: solo existen como datos previos, por eso se ponen directo)
 await setRx(FQ);const v78=FQ.map(({freq,rel,...o})=>o);r=await assign(v78);ok('Preparado: un editor v78 NO sobrescribe una pauta con «freq» y se le pide actualizar; no cambia nada',r.ok===false&&/versión nueva/.test(r.msg)&&EQ(await rx(),FQ),r);
 await as(pac);const view=(await db.query('select public.share_mine() r')).rows[0].r[0].rx;
 r=await assign(view);ok('Preparado: la pauta que v78 recibió adaptada no se puede volver a guardar desde v78',r.ok===false&&/versión nueva/.test(r.msg)&&EQ(await rx(),FQ),r);
 await setRx(null);r=await assign([{ex:'',name:'Elongar',dose:'2×10'}]);ok('Preparado: un editor v78 sigue pudiendo crear una pauta nueva sin «freq»',r.ok===true,r);
 await setRx([{ex:'',name:'Histórica',dose:'2×10',days:[]}]);r=await assign([{ex:'',name:'Histórica',dose:'2×10'}]);ok('Preparado: una pauta histórica con «days» vacío se puede volver a guardar sin ese campo',r.ok===true,r);
 // lo que recibe cada versión
 await setRx(FQ);await as(pac);const m1=(await db.query('select public.share_mine() r')).rows[0].r[0].rx,m2=(await db.query('select public.share_mine_v2() r')).rows[0].r[0].rx;
 fs.writeFileSync('/tmp/v78_view.json',JSON.stringify(m1));
 ok('v79 recibe la pauta sin adaptar (share_mine_v2)',EQ(m2,FQ),m2);
 const g=n=>m1.find(x=>x.name===n);
 ok('v78: lo confirmado diario o de días fijos llega con sus días (obligación coherente con v79)',EQ(g('Vestibular').days,[0,1,2,3,4,5,6])&&EQ(g('Puente').days,[1,3,5])&&EQ(g('Caminar').days,[0,1,2,3,4,5,6])&&/2 veces al día/.test(g('Vestibular').dose)&&/cada 8 horas \(hasta 3 veces al día\)/.test(g('Tobillo').dose),m1);
 ok('v78: semanal, rango, día por medio, cada N, personalizada y suspendido llegan sin ningún día (−1) y con la frecuencia al inicio de la dosis',['Sentadilla','Equilibrio','Marcha','Respiración','Elongar'].every(n=>EQ(g(n).days,[-1]))&&/^No es diario: 2 a 3 veces por semana/.test(g('Sentadilla').dose)&&/^No es diario: día por medio desde el 01-12/.test(g('Equilibrio').dose)&&/^No es diario: cada 3 días desde el 30-11/.test(g('Marcha').dose)&&/^No es diario: cuando sientas ahogo/.test(g('Respiración').dose)&&/^Suspendido por ahora: no lo hagas/.test(g('Elongar').dose),m1);
 ok('v78: sin frecuencia → sin días (−1) y «Frecuencia por confirmar» al inicio de la dosis',EQ(g('Antigua sin frecuencia').days,[-1])&&/^Frecuencia por confirmar, consulta a tu kinesiólogo · 2×10$/.test(g('Antigua sin frecuencia').dose),m1);
 ok('v78: leída de la dosis como diaria y sin confirmar → llega como siempre (sin días = todos los días, igual que su dosis), sin texto agregado',!('days' in g('Antigua diaria'))&&g('Antigua diaria').dose==='2×10, todos los días',g('Antigua diaria'));
 ok('v78: no recibe «freq» ni «rel», y se conservan nombre y dosis original',m1.every(x=>!('freq' in x)&&!('rel' in x))&&m1.every((x,i)=>x.name===FQ[i].name&&x.dose.includes(FQ[i].dose)));
 // panel
 await db.query('update public.app_state set data=$2 where user_id=$1',[pac,JSON.stringify({onboard:{health:true},rxDone:{'2026-12-01':{'c:Vestibular':1}},rxRun:{'2026-12-01':{'c:Vestibular':[{id:'a',at:1},{id:'b',at:2},{id:'c',at:3,x:1}],'c:Ajeno':[{id:'z',at:1}]},'2020-01-01':{'c:Vestibular':[{id:'v',at:1}]}},rxRunDel:{'2026-12-01':['c:Vestibular|q']}})]);
 await as(kine);const p1=(await db.query('select public.pro_patients() r')).rows[0].r[0],p2=(await db.query('select public.pro_patients_v2() r')).rows[0].r[0];
 ok('Panel v78 (pro_patients): pauta adaptada igual que share_mine',EQ(p1.rx,m1)&&!('rxRun' in p1));
 ok('Panel v79 (pro_patients_v2): pauta sin adaptar + ejecuciones de los ejercicios de la pauta (incluida la adicional), sin las ajenas ni las de hace más de 91 días',EQ(p2.rx,FQ)&&p2.rxRun['2026-12-01']['c:Vestibular'].length===3&&!p2.rxRun['2026-12-01']['c:Ajeno']&&!p2.rxRun['2020-01-01']&&EQ(p2.rxRunDel['2026-12-01'],['c:Vestibular|q']),p2.rxRun);
 // save_state_v2: v78 guarda sin rxRun
 await as(pac);const cur=(await db.query('select data,rev from public.app_state where user_id=$1',[pac])).rows[0];const {rxRun,rxRunDel,...v78st}=cur.data;
 r=(await db.query('select public.save_state_v2($1::jsonb,$2) r',[JSON.stringify(v78st),cur.rev])).rows[0].r;const kept=(await db.query('select data from public.app_state where user_id=$1',[pac])).rows[0].data;
 ok('Preparado: si un cliente v78 guarda sin las ejecuciones, el servidor las conserva',r.ok&&EQ(kept.rxRun,rxRun)&&EQ(kept.rxRunDel,rxRunDel),kept);
 // ================= 19:00 =================
 const pend=async(rxv,data,at)=>{await setRx(rxv);return(await db.query("select app.push_rx_pending($1,$2::jsonb,$3::timestamptz) n",[pac,JSON.stringify(Object.assign({onboard:{health:true}},data)),at||'2026-12-01 19:00:00-03'])).rows[0].n};
 const T='2026-12-01',ms=h=>Date.parse(`${T}T${h}:00-03:00`);
 ok('19:00: «2 veces al día» confirmada con 1 ejecución → avisa',await pend([FQ[0]],{rxRun:{[T]:{'c:Vestibular':[{id:'a',at:ms('09:00')}]}}})===1);
 ok('19:00: con las 2 → no avisa',await pend([FQ[0]],{rxRun:{[T]:{'c:Vestibular':[{id:'a',at:1},{id:'b',at:2}]}}})===0);
 ok('19:00: una corrección que dejó 0 → vuelve a avisar',await pend([FQ[0]],{rxRunDel:{[T]:['c:Vestibular|a']},rxDone:{[T]:{'c:Vestibular':1}}})===1);
 ok('19:00: lo leído de la dosis («todos los días» sin confirmar) no avisa',await pend([FQ[9]],{})===0);
 ok('19:00: «cada 8 horas» con la última a las 15:30 → la próxima (23:30) cabe hoy → avisa',await pend([FQ[1]],{rxRun:{[T]:{'c:Tobillo':[{id:'a',at:ms('07:30')},{id:'b',at:ms('15:30')}]}}})===1);
 ok('19:00: «cada 8 horas» con la última a las 17:00 → la próxima (01:00) ya no cabe hoy → no invita a recuperarla',await pend([FQ[1]],{rxRun:{[T]:{'c:Tobillo':[{id:'a',at:ms('09:00')},{id:'b',at:ms('17:00')}]}}})===0);
 ok('19:00: día por medio con inicio 01-12 avisa ese día',await pend([FQ[4]],{})===1);
 ok('19:00: y no el día siguiente',await pend([FQ[4]],{},'2026-12-02 19:00:00-03')===0);
 ok('19:00: semanal con rango, personalizada y suspendido no avisan',await pend([FQ[3],FQ[6],FQ[7]],{})===0);
 ok('19:00: pausa clínica activa → no avisa',await pend([FQ[0]],{train:{hold:{kind:'dolor',at:T,sid:'s1'}}})===0);
 // ================= Etapa 2: avisos de hábitos =================
 const blk=async(rxv,name,day)=>{await setRx(rxv);return(await db.query("select app.push_rel_block($1,$2,$3) b",[pac,name,day])).rows[0].b};
 const W={ex:'',name:'Caminata indicada',dose:'10 min',freq:{k:'days',d:[2],n:1},days:[2]};
 ok('Etapa 2 · servidor: restringe «hábitos» vigente → «Caminar 30 minutos» sin aviso',await blk([Object.assign({},W,{rel:{t:'restr',a:['habito'],desde:'2026-11-30',hasta:'2026-12-10'}})],'Caminar 30 minutos','2026-12-01')===true);
 ok('Etapa 2 · servidor: la misma restricción ya vencida (hasta 30-11) → vuelve el aviso',await blk([Object.assign({},W,{rel:{t:'restr',a:['habito'],hasta:'2026-11-30'}})],'Caminar 30 minutos','2026-12-01')===false);
 ok('Etapa 2 · servidor: restringe «hábitos» no silencia un hábito no físico («Tomar agua»)',await blk([Object.assign({},W,{rel:{t:'restr',a:['habito']}})],'Tomar agua','2026-12-01')===false);
 ok('Etapa 2 · servidor: sustituye «hábitos» → sin aviso el martes (le toca) y con aviso el miércoles',await blk([Object.assign({},W,{rel:{t:'sust',a:['caminata','habito']}})],'Caminar 30 minutos','2026-12-01')===true&&await blk([Object.assign({},W,{rel:{t:'sust',a:['caminata','habito']}})],'Caminar 30 minutos','2026-12-02')===false);
 ok('Etapa 2 · servidor: restringe «fuerza» → «Hacer mi rutina de Ascenso» sin aviso; «Caminar» sigue',await blk([Object.assign({},W,{rel:{t:'restr',a:['fuerza']}})],'Hacer mi rutina de Ascenso','2026-12-01')===true&&await blk([Object.assign({},W,{rel:{t:'restr',a:['fuerza']}})],'Caminar 30 minutos','2026-12-01')===false);
 ok('Etapa 2 · servidor: «complementa», «independiente» y «pendiente» no silencian hábitos (no se borran ni se asumen)',!(await blk([Object.assign({},W,{rel:{t:'comp',a:['habito']}})],'Caminar 30 minutos','2026-12-01'))&&!(await blk([Object.assign({},W,{rel:{t:'pend'}})],'Caminar 30 minutos','2026-12-01')));
 // ================= Reversión =================
 await setRx(FQ);
 // 1) cliente vuelve a v78 manteniendo la capa de compatibilidad: v78 sigue recibiendo lo adaptado
 await as(pac);ok('Reversión 1 (cliente a v78, SQL de compatibilidad se mantiene): v78 sigue sin contradicciones y los datos nuevos quedan intactos',EQ((await db.query('select public.share_mine() r')).rows[0].r[0].rx,m1)&&EQ(await rx(),FQ));
 // 2) revertir también el SQL con pautas nuevas guardadas: v78 volvería a ver lo semanal como diario → la comprobación previa lo detecta
 const cnt=(await db.query("select count(*)::int n from public.shares where revoked_at is null and jsonb_typeof(rx) = 'array' and exists(select 1 from jsonb_array_elements(rx) x where x.value ? 'freq' or x.value ? 'rel')")).rows[0].n;
 for(const f of ['pro_assign','save_state_v2','share_mine','pro_patients'])await db.exec(rd(A+'prod_copia_29-11/'+f+'.sql'));
 await as(pac);const raw=(await db.query('select public.share_mine() r')).rows[0].r[0].rx;
 ok(`Reversión 2 (también el SQL): la comprobación previa encuentra ${cnt} pauta con frecuencias nuevas, y efectivamente v78 volvería a recibir el semanal sin días (=diario): por eso el procedimiento la prohíbe en ese caso`,cnt===1&&!raw.find(x=>x.name==='Sentadilla').days);
 ok('Reversión 2: aun así no se pierde ningún dato (freq, rel, ejecuciones)',EQ(await rx(),FQ)&&(await db.query('select data from public.app_state where user_id=$1',[pac])).rows[0].data.rxRun['2026-12-01']['c:Vestibular'].length===3);
 console.log(`RESUMEN OK=${P} FAIL=${F}`);if(F)process.exitCode=1})().catch(e=>{console.log('FAIL excepción',e.message);process.exit(1)});
