# Genera legal/manifiesto_textos.json y legal/textos/<sha256>.txt a partir del historial de git (main y beta/) y de la copia de ensayo.
import subprocess,hashlib,json,os,sys,re
REPO='/home/claude/ascenso';OUT=sys.argv[1]
def run(*a):return subprocess.run(a,capture_output=True,text=True,cwd=REPO).stdout
def legal(src):
  p=subprocess.run(['node','/tmp/legal.js','/tmp/_lm.json'],input=src,capture_output=True,text=True)
  try:return json.load(open('/tmp/_lm.json'))
  except Exception:return None
def snip(s,a,b):
  i=s.find(a)
  if i<0:return None
  j=s.find(b,i);return s[i:j+len(b)] if j>0 else None
def plain(h):return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',re.sub(r'\$\{[^}]*\}','',h or ''))).strip() if h else None
def docs(src):
  L=legal(src)
  if not L:return None
  v=(re.search(r'consentVersion:"([^"]+)"',src) or [None,None])[1]
  d={'terminos':L.get('terms'),'privacidad':L.get('privacy'),'aviso_salud':L.get('health'),
     'casilla_terminos_bienvenida':plain(snip(src,'id="obTerms"','</label>')),
     'casilla_salud_bienvenida':plain(snip(src,'id="obHealth"','</label>')),
     'tarjeta_salud_entreno':plain(snip(src,'<h3>Plan de fuerza desactivado</h3>','</p>'))}
  return v,d
os.makedirs(OUT+'/textos',exist_ok=True)
ent=[];open_={}
def add(canal,rev,fecha,v,d):
  for tipo,txt in d.items():
    if not txt:continue
    h=hashlib.sha256(txt.encode()).hexdigest();open(f'{OUT}/textos/{h}.txt','w').write(txt)
    k=(canal,tipo);cur=open_.get(k)
    if cur and cur['sha256']==h and cur['version_declarada']==v:continue
    if cur:cur['vigente_hasta']=fecha
    e={'tipo':tipo,'canal':canal,'version_declarada':v,'sha256':h,'revision':rev,'vigente_desde':fecha,'vigente_hasta':None,'texto':f'textos/{h}.txt'};ent.append(e);open_[k]=e
for canal,path in [('produccion (main, raíz del sitio)','index.html'),('beta pública (main, carpeta beta/)','beta/index.html')]:
  for c in run('git','log','--first-parent','main','--format=%h|%cI','--reverse','--',path).split():
    h,f=c.split('|');src=run('git','show',f'{h}:{path}')
    if 'const LEGAL=' not in src:continue
    r=docs(src)
    if r:add(canal,h,f,r[0],r[1])
head=run('git','rev-parse','--short','HEAD').strip();r=docs(open(REPO+'/index.html').read())
for tipo,txt in r[1].items():
  if not txt:continue
  h=hashlib.sha256(txt.encode()).hexdigest();open(f'{OUT}/textos/{h}.txt','w').write(txt)
  ent.append({'tipo':tipo,'canal':'ensayo (rama beta-20261123, no publicada)','version_declarada':r[0],'sha256':h,'revision':head,'vigente_desde':None,'vigente_hasta':None,'texto':f'textos/{h}.txt'})
for tipo,f in [('terminos','borrador_v5/terminos.txt'),('privacidad','borrador_v5/privacidad.txt')]:
  p=os.path.join(OUT,f)
  if os.path.exists(p):
    txt=open(p).read();h=hashlib.sha256(txt.encode()).hexdigest()
    ent.append({'tipo':tipo,'canal':'borrador v5 (no publicado, pendiente de aprobación)','version_declarada':None,'sha256':h,'revision':None,'vigente_desde':None,'vigente_hasta':None,'texto':f})
nota="Fechas = fecha del commit en main (aproximación a la publicación en GitHub Pages). «vigente_hasta» vacío = sigue publicada en ese canal. aviso_salud es el «Aviso de salud» (no es el texto del consentimiento de datos de salud). Las casillas se guardan sin el marcado HTML."
json.dump({'generado':'2026-11-27','nota':nota,'entradas':ent},open(OUT+'/manifiesto_textos.json','w'),ensure_ascii=False,indent=1)
import collections;print(len(ent),collections.Counter((e['canal'][:12],e['tipo']) for e in ent))
