"""Reconstruct actual historical clean-root and Web maps from committed user
product bytes + exact OFF unique files/old legacy3. No build or browser."""
from pathlib import Path
import json,hashlib,os,sys
from exact_common import tree,meta,h,obj,web,inverse_web
from admission_active import MAIN,SCOPES,admit
D=Path(__file__).resolve().parent;J=lambda p:json.loads(p.read_bytes());W=lambda p,x:p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def readinfo(b,mode='100644'):return {'mode':mode,'blob':obj('blob',b),'sha256':h(b),'bytes':len(b)}
def reconstruct(product_read,extra_read,layout=None):
 maps={n:J(D/'maps'/f'{n}.json')for n in ['old-on','old-off','next-on','next-off']}
 bind=J(D/'bind.json');proof={}
 if layout is not None:assert not layout.exists();layout.mkdir(parents=True)
 for mode,m in maps.items():
  pin=m['pin'];wm=m['actualWeb46Map'];mr=m['actualRootMap'];pm=m['actualProductMap'];assert len(wm)==46 and len(mr)==len(pm)==436 and tree(pm)==bind['modes'][mode]['productTree']
  phase=mode.split('-')[0];on=phase+'-on';off=mode.endswith('off');unique=set(m['unique5'])if off else set()
  def product(n):
   if off and n in unique:b=extra_read(mode+'-unique5/'+n)
   else:b=product_read(on,n)
   assert readinfo(b,pm[n]['mode'])==pm[n],(mode,n);return b
  webread=lambda n:product(n)
  man,names=web(webread);st,rt,runtime=inverse_web(webread,man)
  assert set(names)==set(wm)and h(st)==pin['standaloneSHA']and h(runtime)==pin['runtimeSHA']and rt==pin['runtimePath']
  assert len(st)==pin['standaloneBytes']and len(runtime)==pin['runtimeBytes']
  for n in names:assert readinfo(webread(n),wm[n]['mode'])==wm[n]
  for n in pm:product(n)
  rec={n:v for n,v in mr.items()if not ('/runtime-'in n and n not in names)};rec.update(wm);assert rec==pm
  def root_read(n):
   v=mr[n]
   if n in ('index.html','junsei-simulator.html'):b=st
   elif n in pm and pm[n]==v:b=product(n)
   elif phase=='old':b=extra_read('old-legacy3/'+n)
   else:b=product_read('old-on',n)
   assert readinfo(b,v['mode'])==v,(mode,n);return b
  for n in mr:root_read(n)
  if layout is not None:
   dst=layout/mode;dst.mkdir();w=dst/'web-verified';w.mkdir()
   for table,reader,folder in ((mr,root_read,dst),(wm,webread,w)):
    for n,v in table.items():
     p=folder/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(reader(n));p.chmod(0o755 if v['mode']=='100755'else 0o644);assert meta(p)==v
   assert len([p for p in dst.rglob('*')if p.is_file()])==482
  proof[mode]={'actualProductTree':tree(pm),'root436Exact':True,'web46SRIExact':True,'standaloneInverseSHA':h(st),'runtimeSHA':h(runtime),'shared41Exact':len(m['shared41'])==41}
 return proof
if __name__=='__main__':
 assert len(sys.argv)==7 and sys.argv[1]=='--active-layout'
 scope,base,diag,layout,raw=sys.argv[2:];base,diag,layout,raw=map(Path,[base,diag,layout,raw]);assert scope in SCOPES
 ap,t=admit(scope,os.environ['APPROVAL_SHA'],base,diag)
 def prod(mode,n):return ((base if mode=='old-on'else diag)/n).read_bytes()
 def extra(n):return(D/n).read_bytes()
 p=reconstruct(prod,extra,layout);raw.mkdir(exist_ok=True)
 W(raw/'runner-proof.json',{'scope':scope,'main':MAIN,'diagTree':t,'allFourExact':True,'modes':p,'actualBrowser':False})
 seal={'actualApproved':True,'latestRebound':True,'independentClean4':True,'freshOfficialMain':MAIN,'bindSHA':h((D/'bind.json').read_bytes()),'roots':{n:str(layout/n)for n in p},'scope':scope,'out':str(raw/'actual')}
 W(raw/'qa-config.json',seal)
