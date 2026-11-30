// Etapa 1b · persistencia y compatibilidad v78/v79 en el servidor simulado (PGlite), con las copias de producción leídas el 29-11.
const {PGlite}=require('@electric-sql/pglite');const {pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');const fs=require('fs');
const A='/home/claude/ascenso/supabase/sql/';const rd=f=>fs.readFileSync(f.startsWith('/')?f:__dirname+'/'+f,'utf8');
const C=v=>Array.isArray(v)?v.map(C):v&&typeof v==='object'?Object.keys(v).sort().reduce((o,k)=>(o[k]=C(v[k]),o),{}):v;const EQ=(a,b)=>JSON.stringify(C(a))===JSON.stringify(C(b));
let F=0,P=0;const ok=(n,c,x)=>{c?P++:F++;console.log((c?'OK  ':'FAIL ')+n+(c?'':' :: '+JSON.stringify(x).slice(0,400)))};
(async()=>{const db=new PGlite({extensions:{pgcrypto}});
 for(const f of ['sql/base.sql','sql/push_prod.sql',A+'b2b3_avisos_PENDIENTE.sql',A+'prod_copia_29-11/pro_assign.sql',A+'prod_copia_29-11/save_state_v2.sql',A+'prod_copia_29-11/share_mine.sql'])await db.exec(rd(f));
 const mk=async e=>{const id=(await db.query("select gen_random_uuid() id")).rows[0].id;await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())",[id,e]);return id};
 const kine=await mk('kine.ficticio@ejemplo.cl'),pac=await mk('paciente.ficticia@ejemplo.cl');await db.query("insert into public.pro_emails(email) values('kine.ficticio@ejemplo.cl')");
 await db.query("insert into public.memberships(user_id,trial_start) values($1,now())",[pac]);
 const sh=(await db.query("insert into public.shares(patient_id,pro_email) values($1,'kine.ficticio@ejemplo.cl') returning id",[pac])).rows[0].id;
 const as=async u=>db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:u})]);
 const assign=async items=>{await as(kine);return(await db.query('select public.pro_assign($1,$2::jsonb) r',[sh,JSON.stringify(items)])).rows[0].r};
 const rx=async()=>(await db.query('select rx from public.shares where id=$1',[sh])).rows[0].rx;
 const FQ=[{ex:'',name:'Vestibular',dose:'3×30 s',freq:{k:'daily',n:2,since:'2026-11-30'}},{ex:'',name:'Tobillo',dose:'10',freq:{k:'daily',n:3,h:8}},{ex:'',name:'Puente',dose:'2×10',freq:{k:'days',d:[1,3,5],n:1},days:[1,3,5]},
  {ex:'',name:'Sentadilla',dose:'3×10',freq:{k:'week',n:2,max:3}},{ex:'',name:'Equilibrio',dose:'30 s',freq:{k:'alt',start:'2026-12-01'}},{ex:'',name:'Marcha',dose:'5 min',freq:{k:'every',e:3,start:'2026-11-30'}},
  {ex:'',name:'Respiración',dose:'10 resp.',freq:{k:'custom',t:'cuando sientas ahogo'}},{ex:'',name:'Elongar',dose:'2×10',freq:{k:'susp'}},{ex:'',name:'Caminar',dose:'10 min',freq:{k:'daily',n:1},days:[0,1,2,3,4,5,6]}];
 // ---- producción tal cual
 let r=await assign(FQ);ok('Producción: pro_assign acepta y guarda la pauta con «freq»',r.ok===true,r);
 ok('Producción: conserva «freq» de todos los tipos (varias al día, intervalo horario, días, rango, día por medio y cada N con fecha de inicio, personalizada, suspendida) y los 7 días explícitos',EQ(await rx(),FQ),await rx());
 r=await assign([{ex:'',name:'Elongar',dose:'2×10',days:[]}]);ok('Producción: rechaza «days» vacío (v79 nunca lo envía)',r.ok===false,r);
 r=await assign([{ex:'',name:'Elongar',dose:'2×10',freq:{k:'week',n:'tres'}}]);ok('Producción: NO valida «freq» (acepta una forma inválida) → se corrige en la preparación',r.ok===true,r);
 const big=Array.from({length:12},(_,i)=>({ex:'',name:('Ejercicio '+i+' ').padEnd(60,'n'),dose:'d'.repeat(40),note:'n'.repeat(200),c0:'c'.repeat(20),lock:false,freq:{k:'custom',t:'t'.repeat(80)}}));
 const bigNo=big.map(({freq,...o})=>o);const tl=async v=>(await db.query('select length($1::jsonb::text) n',[JSON.stringify(v)])).rows[0].n;
 const len=await tl(big),lenNo=await tl(bigNo);console.log(`     (medida) pauta máxima sin «freq» = ${lenNo} caracteres; con «freq» personalizada = ${len}; límite de producción 6000`);
 r=await assign(bigNo);ok(`Producción: la pauta máxima SIN frecuencia (${lenNo}) ${lenNo>6000?'ya excede':'cabe en'} el límite`,(lenNo>6000)===(r.ok===false),{lenNo,r});
 r=await assign(big);ok(`Producción: la pauta máxima CON frecuencia personalizada (${len}) se rechaza con el mensaje «Máximo 12 ejercicios», que no explica el motivo`,len>6000&&r.ok===false&&/Máximo 12/.test(r.msg),{len,r});
 // v78 edita una pauta con freq (manda los mismos ejercicios sin freq)
 await assign(FQ);const v78=FQ.map(({freq,...o})=>o);r=await assign(v78);ok('Producción: un editor v78 sobrescribe la pauta y se pierde «freq»',r.ok===true&&!(await rx()).some(x=>x.freq),r);
 // ---- con la preparación
 await db.exec(rd(A+'etapa1_compat_PENDIENTE.sql'));
 r=await assign(FQ);ok('Preparado: acepta la pauta con todas las frecuencias válidas',r.ok===true,r);
 r=await assign([{ex:'',name:'Elongar',dose:'2×10',freq:{k:'week',n:'tres'}}]);ok('Preparado: rechaza «freq» inválida',r.ok===false,r);
 for(const bad of [{k:'daily',n:2,h:8},{k:'days',d:[]},{k:'week',n:3,max:2},{k:'every',e:1},{k:'custom',t:'x'},{k:'alt',start:'1/12/2026'},{k:'daily',n:1,since:'ayer'},{k:'nada'}]){r=await assign([{ex:'',name:'Elongar',dose:'2×10',freq:bad}]);ok(`Preparado: rechaza ${JSON.stringify(bad)}`,r.ok===false,r)}
 r=await assign(big);ok('Preparado: la pauta máxima con frecuencias cabe (límite 9000)',r.ok===true,{len,r});
 await assign(FQ);r=await assign(v78);ok('Preparado: un editor v78 NO puede sobrescribir una pauta con «freq» y se le pide actualizar',r.ok===false&&/versión nueva/.test(r.msg)&&(await rx()).every(x=>x.freq),r);
 await db.query('update public.shares set rx=null where id=$1',[sh]);r=await assign(v78);ok('Preparado: un editor v78 sigue pudiendo crear una pauta nueva sin «freq» (sin romper a quien no actualizó)',r.ok===true,r);
 await assign(FQ);
 // share_mine (v78) y share_mine_v2 (v79)
 await as(pac);const m1=(await db.query('select public.share_mine() r')).rows[0].r[0].rx,m2=(await db.query('select public.share_mine_v2() r')).rows[0].r[0].rx;
 ok('v79 recibe la pauta sin adaptar (share_mine_v2)',EQ(m2,FQ),m2);
 const g=n=>m1.find(x=>x.name===n);
 for(const x of m1)console.log('     v78 ve:',x.name,'→',x.dose,x.days?JSON.stringify(x.days):'');
 ok('v78 recibe «freq» quitado y la frecuencia escrita en la dosis: semanal con rango, día por medio, cada 3 días, personalizada con su texto exacto, suspendido, 2 veces al día, cada 8 horas ≠ 3 veces al día, fecha de inicio',
  /2 a 3 veces por semana, sin días fijos/.test(g('Sentadilla').dose)&&/día por medio/.test(g('Equilibrio').dose)&&/cada 3 días/.test(g('Marcha').dose)&&/cuando sientas ahogo/.test(g('Respiración').dose)&&/^Suspendido por ahora/.test(g('Elongar').dose)&&/2 veces al día/.test(g('Vestibular').dose)&&/cada 8 horas \(hasta 3 veces al día\)/.test(g('Tobillo').dose)&&/desde el 01-12/.test(g('Equilibrio').dose)&&m1.every(x=>!x.freq),m1);
 ok('v78 recibe los días fijos como «days»',JSON.stringify(g('Puente').days)===JSON.stringify([1,3,5]));
 // save_state_v2: v78 guarda sin rxRun
 const st={v:1,onboard:{health:true},rxDone:{'2026-12-01':{'c:Vestibular':1}},rxRun:{'2026-12-01':{'c:Vestibular':[{id:'a',at:1},{id:'b',at:2}]}},rxRunDel:{'2026-12-01':['c:Vestibular|z']}};
 r=(await db.query('select public.save_state_v2($1::jsonb,null) r',[JSON.stringify(st)])).rows[0].r;const rev=r.rev;
 const {rxRun,rxRunDel,...v78st}=st;r=(await db.query('select public.save_state_v2($1::jsonb,$2) r',[JSON.stringify(v78st),rev])).rows[0].r;
 const kept=(await db.query('select data from public.app_state where user_id=$1',[pac])).rows[0].data;
 ok('Preparado: si un cliente v78 guarda sin las ejecuciones, el servidor las conserva (rxRun y rxRunDel)',r.ok&&EQ(kept.rxRun,rxRun)&&EQ(kept.rxRunDel,rxRunDel),kept);
 // 19:00 con ejecuciones: Vestibular 2 veces al día, 1 registrada → falta; 2 registradas → no falta
 const pend=async data=>(await db.query("select app.push_rx_pending($1,$2::jsonb,'2026-12-01 19:00:00-03'::timestamptz) n",[pac,JSON.stringify(data)])).rows[0].n;
 await db.query('update public.shares set rx=$2 where id=$1',[sh,JSON.stringify([FQ[0]])]);
 ok('19:00: «2 veces al día» con 1 ejecución registrada todavía avisa',await pend({onboard:{health:true},rxRun:{'2026-12-01':{'c:Vestibular':[{id:'a',at:1}]}},rxDone:{'2026-12-01':{'c:Vestibular':1}}})===1);
 ok('19:00: con las 2 ejecuciones registradas no avisa',await pend({onboard:{health:true},rxRun:{'2026-12-01':{'c:Vestibular':[{id:'a',at:1},{id:'b',at:2}]}},rxDone:{'2026-12-01':{'c:Vestibular':1}}})===0);
 ok('19:00: una corrección que dejó 0 ejecuciones vuelve a avisar aunque quede la marca antigua',await pend({onboard:{health:true},rxRunDel:{'2026-12-01':['c:Vestibular|a']},rxDone:{'2026-12-01':{'c:Vestibular':1}}})===1);
 await db.query('update public.shares set rx=$2 where id=$1',[sh,JSON.stringify([FQ[4]])]);
 ok('19:00: día por medio con fecha de inicio 01-12 avisa ese día (martes)',await pend({onboard:{health:true}})===1);
 ok('19:00: y no el día siguiente',(await db.query("select app.push_rx_pending($1,$2::jsonb,'2026-12-02 19:00:00-03'::timestamptz) n",[pac,JSON.stringify({onboard:{health:true}})])).rows[0].n===0);
 await db.query('update public.shares set rx=$2 where id=$1',[sh,JSON.stringify([FQ[3],FQ[6],FQ[7]])]);
 ok('19:00: semanal con rango, personalizada y suspendida no avisan',await pend({onboard:{health:true}})===0);
 console.log(`RESUMEN OK=${P} FAIL=${F}`)})().catch(e=>{console.log('FAIL excepción',e.message);process.exit(1)});
