const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=process.env.SITE;
function serve(port,root){const RT=root||ROOT;return new Promise(r=>{const s=http.createServer((q,res)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';
 if(u==='/supabase.js'){res.writeHead(200,{'content-type':'text/javascript'});return res.end(fs.readFileSync(__dirname+'/stub.js'))}
 if(u==='/sw.js'&&!process.env.ALLOW_SW){res.writeHead(404);return res.end()}
 const f=path.join(RT,u);if(!f.startsWith(RT)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 const ext=path.extname(f).slice(1);res.writeHead(200,{'content-type':{html:'text/html',js:'text/javascript',jpg:'image/jpeg',png:'image/png',json:'application/json',webmanifest:'application/json'}[ext]||'application/octet-stream'});res.end(fs.readFileSync(f))}).listen(port,()=>r(s))})}
async function open(port,{email,state,mine,rv,pro,adm,ct,member,width=390,path='',clock,confirm}={}){const b=await chromium.launch();const ctx=await b.newContext({viewport:{width,height:844},deviceScaleFactor:1,timezoneId:'America/Santiago'});if(clock)await ctx.clock.install({time:new Date(clock)});
 await ctx.addInitScript(({email,state,mine,rv,pro,adm,ct,member})=>{if(sessionStorage.getItem('init'))return;sessionStorage.setItem('init','1');localStorage.clear();if(adm)localStorage.setItem('stub.adm',JSON.stringify(adm));if(ct)localStorage.setItem('stub.ct.'+email,JSON.stringify(ct));if(member)localStorage.setItem('stub.member',JSON.stringify(member));if(email)localStorage.setItem('stub.email',email);if(state)localStorage.setItem('stub.state.'+email,JSON.stringify({data:state,rev:5}));if(mine)localStorage.setItem('stub.mine.'+email,JSON.stringify(mine));if(rv)localStorage.setItem('stub.rv',JSON.stringify(rv));if(pro)localStorage.setItem('stub.pro',JSON.stringify(pro))},{email,state,mine,rv,pro,adm,ct,member});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e.message)));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|favicon|bad HTTP response code \(404\)/.test(m.text()))errs.push(m.text())});
 await p.goto(`http://localhost:${port}/${path}`);await p.waitForTimeout(1500);if(confirm)await confirmRx(p);return{b,p,errs}}
/* Decisión 30-11 (punto 1): lo leído de una dosis antigua no genera obligación hasta que el kinesiólogo lo confirma. Las pruebas que estudian
   OTRA cosa con pautas de la época v78 (flujo de «Empezar», modo simple, panel) usan {confirm:true}: hace lo mismo que la confirmación en bloque
   del editor (la propuesta = lo que lee rxFreq de la app, sin copiar su lógica) y deja las pautas como confirmadas. Las pruebas de la decisión
   misma (pautas antiguas por confirmar) NO lo usan. */
async function confirmRx(p){await p.evaluate(()=>{const fx=it=>{if(!it||it.freq)return;const f=rxFreq(it);if(!['daily','days','week','alt','every'].includes(f.k))return;const o={k:f.k};['n','d','max','e','h','start'].forEach(x=>{if(f[x]!=null)o[x]=f[x]});it.freq=o;if(o.k==='daily')it.days=[0,1,2,3,4,5,6];else if(o.k==='days')it.days=o.d.slice();else delete it.days};
 for(const k of Object.keys(localStorage)){if(k.startsWith('stub.mine.')){const L=JSON.parse(localStorage.getItem(k)||'[]');L.forEach(x=>(x.rx||[]).forEach(fx));localStorage.setItem(k,JSON.stringify(L))}if(k==='stub.pro'){const L=JSON.parse(localStorage.getItem(k)||'[]');L.forEach(x=>(x.rx||[]).forEach(fx));localStorage.setItem(k,JSON.stringify(L))}}
 (SH.mine||[]).forEach(x=>(x.rx||[]).forEach(fx));(SH.pro||[]).forEach(x=>(x.rx||[]).forEach(fx));render()});await p.waitForTimeout(150)}
const RETIRADOS=[/menor detectado por la fecha/,/F03 pasa a la autorización del adulto/,/edad 15 entra \(con autorización pendiente\)/,/15 años queda pendiente del adulto/,/adulto ve «Autorizar a un menor de edad»/,/#14 Familia con las tres acciones/];
let fails=0,runs=0,retired=0,exc=0;function ok(n,c,extra){if(!c&&RETIRADOS.some(r=>r.test(n))){retired++;console.log('RETIRADO (L1 solo adultos) '+n);return}runs++;console.log((c?'OK   ':'FAIL ')+n+(c||extra===undefined?'':' :: '+JSON.stringify(extra).slice(0,400)));if(!c)fails++}
// Código de salida: 1 si alguna comprobación falló (para la evidencia por archivo).
// Excepciones no controladas (p. ej. TimeoutError): se anotan y la salida es 1, aunque no haya fallado ninguna comprobación.
process.on('unhandledRejection',e=>{exc++;console.log('EXCEPCIÓN no controlada: '+(e&&e.name||'')+' '+String(e&&e.message||e).split('\n')[0]);process.exit(1)});
process.on('uncaughtException',e=>{exc++;console.log('EXCEPCIÓN no controlada: '+(e&&e.name||'')+' '+String(e&&e.message||e).split('\n')[0]);process.exit(1)});
process.on('exit',c=>{console.log(`LIB-RESUMEN ejecutadas=${runs} fallidas=${fails} retiradas=${retired} excepciones=${exc}`);if((fails||exc)&&!c)process.exitCode=1});
module.exports={serve,open,ok,confirmRx,get fails(){return fails}};
