// Persona mayor con letra grande: 360 y 390 px, vista normal y simple. Diagramación, axe (WCAG 2.2 AA), nombres accesibles, orden de foco y acción principal.
const {serve,open,ok}=require('./lib');const {CASOS,audit}=require('./recorrido');const fs=require('fs');const J=o=>JSON.parse(JSON.stringify(o));
const AXE=fs.readFileSync('/tmp/claude-0/-home-claude/7a2f83a0-793b-5603-ac28-9e0e1bb9ef83/scratchpad/qa/node_modules/axe-core/axe.min.js','utf8');const OUT=[];
(async()=>{const srv=await serve(9101);
for(const id of ['c7','c3b','c4','c1b'])for(const w of [360,390])for(const simple of [0,1]){const cs=CASOS[id],{state,mine}=cs.mk(cs.T);state.ui={big:true,simple:!!simple,simpleAsked:true};
 const {b,p,errs}=await open(9101,{email:'f.'+id+'@ejemplo.cl',state:J(state),mine:mine?J(mine):undefined,width:w,clock:cs.T+'T10:00:00-03:00'});
 for(const k of ['dia','entreno']){if(simple&&k==='entreno')continue;await p.evaluate(k=>{view.sOut=false;tab=k;render();scrollTo(0,0)},k);await p.waitForTimeout(350);const tag=`${id} ${k} ${w}px ${simple?'simple':'normal'} letra grande`;
  const a=await p.evaluate(audit);const lay=a.issues.filter(i=>i.t!=='botón bajo 40 px');
  const chk=await p.evaluate(()=>[...document.querySelectorAll('.rxchk,.srow .sst,.mission .check')].every(c=>{const q=(c.closest('.rxi,.srow,.mission')||c).getBoundingClientRect(),r=c.getBoundingClientRect();return r.right<=q.right+1&&r.left>=q.left-1}));
  const dose=await p.evaluate(()=>[...document.querySelectorAll('.rxtx,.srow span')].every(e=>e.scrollWidth<=e.clientWidth+1));
  await p.evaluate(AXE);const ax=await p.evaluate(async()=>(await axe.run(document.querySelector('#main'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,ex:v.nodes[0].html.slice(0,90)})));
  const names=await p.evaluate(()=>[...document.querySelectorAll('#main button,#main [role=button],#main input,#main select')].filter(e=>e.offsetParent).filter(e=>{const n=(e.getAttribute('aria-label')||e.textContent||e.value||'').trim()||(e.labels&&e.labels[0]&&e.labels[0].innerText.trim());return!n}).map(e=>e.outerHTML.slice(0,80)));
  // orden de foco: las 6 primeras paradas dentro de #main
  await p.evaluate(()=>{document.activeElement&&document.activeElement.blur();const m=document.querySelector('#main');m.setAttribute('tabindex','-1');m.focus()});const foco=[];for(let i=0;i<6;i++){await p.keyboard.press('Tab');foco.push(await p.evaluate(()=>{const e=document.activeElement;return(e.getAttribute('aria-label')||e.innerText||e.tagName).trim().replace(/\s+/g,' ').slice(0,60)}))}
  const prim=await p.evaluate(()=>{const e=document.querySelector('#main .btn.pri,#main .todo,#main .sxl');return e?(e.getAttribute('aria-label')||e.innerText).trim().replace(/\s+/g,' ').slice(0,90):''});
  const samu=k==='entreno'?await p.evaluate(()=>/Llamar al 131/.test(document.querySelector('#main').innerText)):true;
  const serious=ax.filter(v=>v.impact==='serious'||v.impact==='critical');
  ok(`${tag}: sin desbordes, marcar dentro de la tarjeta, dosis completa`,!a.docOver&&!lay.length&&chk&&dose,{docOver:a.docOver,lay:lay.slice(0,3),chk,dose});
  ok(`${tag}: axe sin violaciones graves ni críticas y todos los controles con nombre accesible`,!serious.length&&!names.length,{serious,names:names.slice(0,3)});
  if(k==='entreno')ok(`${tag}: «Llamar al 131» sigue visible`,samu);
  OUT.push({tag,axe:ax,foco,primaria:prim})}
 const er=errs.filter(e=>!/fonts\.googleapis\.com/.test(e));ok(`${id} ${w}px ${simple?'simple':'normal'}: sin errores (se excluye la carga de fuentes externas, sin internet en ensayo)`,!er.length,er);await b.close()}
fs.writeFileSync('/tmp/a11y_hoy.json',JSON.stringify(OUT,null,1));
const menores=OUT.flatMap(o=>o.axe.filter(v=>v.impact!=='serious'&&v.impact!=='critical').map(v=>v.id));console.log('Avisos menores de axe:',[...new Set(menores)].join(', ')||'ninguno');
console.log('Ejemplos de orden de foco y acción principal:');for(const o of OUT.filter(o=>/360px/.test(o.tag)).slice(0,6))console.log(' ',o.tag,'| principal:',o.primaria,'| foco:',o.foco.slice(0,4).join(' → '));
srv.close();process.exit(require('./lib').fails?1:0)})();
