// t_v60 (reemplazo, 29-11-2026). La versión original probaba las animaciones de fichas de v60, que se anularon en v61
// (a22ca47, «se anula v60 … a pedido del kinesiólogo; vuelven las imágenes fijas»), y fallaba antes de comprobar nada
// (ReferenceError LIBANIM). Esta versión comprueba lo vigente: cada imagen fija de la biblioteca (LIBIMG) existe y carga,
// y libImg() elige la ilustración según el perfil sin quedar vacía en los ejercicios con imagen.
const {serve,open,ok}=require('./lib');const F=require('./fixtures');const J=o=>JSON.parse(JSON.stringify(o));
(async()=>{const srv=await serve(8989);
let {b,p,errs}=await open(8989,{email:'pac@x.cl',state:J(F.B)});
const r=await p.evaluate(async()=>{const out={n:LIBIMG.length,bad:[]};
 for(const k of LIBIMG){const u=`ex/lib_${k}.jpg`;const x=await fetch(u);if(!x.ok){out.bad.push(u);continue}const im=await createImageBitmap(await x.blob());if(!im.width||!im.height)out.bad.push(u+' (vacía)')}
 const ids=[...new Set(LIBIMG.map(k=>k.replace(/_(f|m)(_y)?(_[a-z]\d+)?$/,'')))];out.ids=ids.length;const vacio=[];
 for(const route of ['aventurera','otra']){S.profile.route=route;for(const id of ids){const h=libImg(id,{n:id});if(!/<img |class="seq|<div/.test(h))vacio.push(route+':'+id)}}
 out.vacio=vacio;S.profile.route='aventurera';out.f=libImg(ids[0],{n:'x'});S.profile.route='otra';out.m=libImg(ids[0],{n:'x'});return out});
ok(`hay imágenes fijas registradas (${r.n})`,r.n>50,r.n);
ok(`las ${r.n} imágenes fijas existen y cargan`,!r.bad.length,r.bad.slice(0,10));
ok(`los ${r.ids} ejercicios con imagen muestran una ilustración en ambos perfiles`,!r.vacio.length,r.vacio.slice(0,10));
ok('el perfil cambia la ilustración elegida',r.f!==r.m,{f:r.f.slice(0,120),m:r.m.slice(0,120)});
ok('sin errores',!errs.length,errs);await b.close();srv.close()})();
