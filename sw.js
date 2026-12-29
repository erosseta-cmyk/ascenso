/* ASCENSO 2B local: shell versionado, instalación fail-closed, actualización sin toma forzada.
 * No se eliminan caches legacy ni de otros scopes; la limpieza será una operación separada. */
const BUILD="V81-2", VERSION="v81";
const SCOPE=new URL(self.registration.scope);
const VP='ascenso-2b:'+SCOPE.href+':', V=VP+BUILD;
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','supabase.js','591.supabase.js'];
const HASHES={"index.html":"3b415aae15eeb698daece9d1268767a4cf02ae71293eb7b7a73c7e31b3229708","manifest.webmanifest":"e191dc424bc47ee21748eeb3a8dfcf29849b10ad115dacccc462d4ed15952ec7","supabase.js":"8596965fe918e656600a1b568d3a168f5c0d3d22a600886bb6f44a6555db01e7","591.supabase.js":"9c305b77dab63dd79eb96efab9069366fb2255bd8731d6b862287558d2560406","icon-192.png":"e4658efa1441b970b5ecb7369f20c839496e4fe307c1f055ebb15e5b2e9524a6","icon-512.png":"efc4c2eb13c84b2d6ddcb1b2de4e17d8ea48945eb9263aa78e9fa75bbf4f7e74"};
const url=f=>new URL(f,SCOPE).href;
// v81.2: láminas reemplazadas con el mismo nombre de archivo.
const OBSOLETAS=['ex/lib_tob_caminar_talones_f.jpg','ex/lib_tob_caminar_talones_m.jpg'];
async function digest(res){const a=await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer());return [...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function fetchShell(f){
  const res=await fetch(url(f),{cache:'no-store',redirect:'error'});
  if(!res.ok||res.url!==url(f))throw Error('shell no disponible: '+f);
  if(f==='index.html'){
    const text=await res.clone().text();
    if(!text.includes('APPV="'+VERSION+'", APP_BUILD="'+BUILD+'"'))throw Error('HTML de otra compilación');
  }
  if(f==='manifest.webmanifest'){
    const m=await res.clone().json();
    if(new URL(m.scope||'./',SCOPE).href!==SCOPE.href||new URL(m.start_url,SCOPE).href!==SCOPE.href)throw Error('manifest de otro scope');
  }
  if(HASHES[f]&&await digest(res)!==HASHES[f])throw Error('recurso de otra compilación: '+f);
  return res;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  // Descarga y valida TODO antes de crear/escribir el cache. Si el proceso cae, no se activa.
  const resources=await Promise.all(SHELL.filter(f=>f!=='./').map(async f=>[f,await fetchShell(f)]));
  const cache=await caches.open(V);
  for(const [f,res] of resources){if(f==='index.html')await cache.put(url('./'),res.clone());await cache.put(url(f),res)}
  for(const f of SHELL)if(!await cache.match(url(f)))throw Error('shell incompleto: '+f);
  // NO skipWaiting: se activa cuando ya no queden clientes controlados por la versión anterior.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const cache=await caches.open(V);
  for(const f of SHELL)if(!await cache.match(url(f)))throw Error('shell incompleto al activar');
  // v81.2: descarta las láminas antiguas guardadas por compilaciones anteriores de ESTE scope (el resto no se toca).
  try{for(const k of await caches.keys()){if(k===V||!k.startsWith(VP))continue;const c=await caches.open(k);for(const f of OBSOLETAS)await c.delete(url(f))}}catch(_){}
  // NO clients.claim: un documento antiguo no debe quedar controlado por un shell nuevo.
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==SCOPE.origin||!u.pathname.startsWith(SCOPE.pathname))return;
  const rel=u.pathname.slice(SCOPE.pathname.length);
  // Solo raíz/HTML de este scope y recursos exactos del shell. No cachear API, auth, datos personales ni otros sitios.
  const f=rel===''?'./':rel;
  if(SHELL.includes(f)){
    event.respondWith((async()=>{
      const hit=await (await caches.open(V)).match(url(f));
      return hit||new Response('Compilación incompleta. No borres tus datos; solicita ayuda.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());return;
  }
  // Imágenes públicas de la biblioteca de ejercicios/personajes: caché propia de esta compilación.
  if(/^(ex|evo)\/[a-zA-Z0-9_.-]+\.(jpg|png|webp)$/.test(rel)&&!u.search){
    event.respondWith((async()=>{let c=null;try{c=await caches.open(V);const hit=await c.match(r);if(hit)return hit}catch(_){}
      const res=OBSOLETAS.includes(rel)?await fetch(r,{cache:'no-cache'}):await fetch(r);if(c&&res.ok&&res.url===r.url&&/^image\//.test(res.headers.get('content-type')||'')){try{await c.put(r,res.clone())}catch(_){/* optional public asset: no impact on validated shell */}}return res})());
  }
});

var FN="https://gtwqhrmobusntfsqebdc.supabase.co/functions/v1/push-tick",PUSH=true;
/* B3: lo que se ve fuera de la app (incluida la pantalla bloqueada) nunca lleva el nombre del hábito, la dosis, el dolor ni datos del paciente,
   aunque el servidor envíe otro texto. El detalle se muestra dentro de Ascenso, según el perfil y el estado actual. */
var NT="Ascenso",NB="Tienes un recordatorio pendiente. Abre Ascenso para revisarlo.";
function kindOf(d){if(d.mid)return"m";if(/^(rx|vence|pro)$/.test(String(d.k||"")))return d.k;var t=String(d.title||"");/* servidor anterior: sin «k», se deduce del título (que nunca se muestra) */return /paciente/i.test(t)?"pro":/vence/i.test(t)?"vence":/ejercicios/i.test(t)?"rx":/pro-alert/.test(String(d.tag||""))?"pro":"x"}
self.addEventListener("push",function(e){var d={};try{d=e.data?e.data.json():{}}catch(x){}
 var mid=typeof d.mid==="string"?d.mid.slice(0,80):null,k=kindOf(d);
 e.waitUntil(self.registration.showNotification(NT,{body:NB,tag:mid?"m-"+mid:"a-"+k,icon:"icon-192.png",badge:"icon-192.png",renotify:true,requireInteraction:true,vibrate:[300,150,300,150,300],data:{mid:mid,k:k},actions:mid?[{action:"snooze",title:"Posponer 10 min"},{action:"open",title:"Abrir"}]:[]}))});
self.addEventListener("notificationclick",function(e){var n=e.notification;n.close();var mid=n.data&&n.data.mid;
 if(e.action==="snooze"&&mid&&PUSH){e.waitUntil(self.registration.pushManager.getSubscription().then(function(s){return s?fetch(FN,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"snooze",endpoint:s.endpoint,mission_id:mid})}):null}).catch(function(){}));return}
 var av=mid?"m:"+mid:(n.data&&n.data.k)||"x";
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){for(var k=0;k<cs.length;k++){if("focus" in cs[k]){try{cs[k].postMessage({t:"aviso",v:av})}catch(x){}return cs[k].focus()}}return self.clients.openWindow("./?aviso="+encodeURIComponent(av))}))});
