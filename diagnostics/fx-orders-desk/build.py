"""Stage 413 proven originals and two independent patches. Local canonical build or readonly runner recheck."""
from pathlib import Path
import os,sys,hashlib,json,shutil,base64,datetime,subprocess as sp,tempfile
D=Path(__file__).resolve().parent;spec=json.loads((D/'source.json').read_text());local='--local' in sys.argv;only='--stage-only' in sys.argv
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
def h(b):return hashlib.sha256(b).hexdigest()
def o(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def meta(f,m):
 b=f.read_bytes();return dict(mode=m,blob=o('blob',b),sha256=h(b),bytes=len(b))
def tree(rows):
 root={}
 for n,r in rows.items():
  d=root;k=n.split('/')
  for x in k[:-1]:d=d.setdefault(x,{})
  d[k[-1]]=(r['mode'],r['blob'])
 def enc(d):
  a=[(k+'/','40000',k,enc(v))if isinstance(v,dict)else(k,v[0],k,v[1])for k,v in d.items()]
  return o('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(i)for _,m,k,i in sorted(a,key=lambda t:t[0].encode())))
 return enc(root)
def wr(f,v):f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
def cp(f,y,immutable=False):
 y.parent.mkdir(parents=True,exist_ok=True)
 if immutable:
  try:os.link(f,y);return
  except OSError:pass
 shutil.copyfile(f,y)
def webdata(w):
 m=json.loads((w/'web-manifest.json').read_text());return m,set(m['generated'])|set(m['staticFiles'])|{'web-manifest.json'}
def checkout(*args):return sp.check_output(['git',*args],cwd=repo)
assert all(h((D/k).read_bytes())==v for k,v in spec['patches'].items())
assert all(h((D/'orders'/k).read_bytes())==v for k,v in spec['ordersQA'].items())and h((D/'desk.cjs').read_bytes())==spec['deskQA']
commit=os.environ['FX_BASE_SHA'];assert len(commit)==40 and all(c in 'abcdef0123456789' for c in commit)
begin=jst();tree0=spec['tree']
if local:
 H=D.parents[2];B=H.parent/'baccarat-after242-canonical';AO=B/'candidate-offline';AW=B/'candidate-web';old=json.loads((B/'candidate-all-blobs.json').read_text());R=H/('stage-probe'if only else 'build-output')
else:
 repo=Path(os.environ['GITHUB_WORKSPACE'])/'base';assert checkout('rev-parse','HEAD').decode().strip()==commit and checkout('rev-parse','HEAD^{tree}').decode().strip()==tree0
 AO=AW=repo;R=Path(os.environ['RUNNER_TEMP'])/'fx-build';old={}
 for row in checkout('ls-tree','-rz','HEAD').split(b'\0'):
  if row:
   m,n=row.split(b'\t',1);n=n.decode();mode,kind,blob=m.decode().split();assert kind=='blob' and '..' not in Path(n).parts and not Path(n).is_absolute();v=meta(repo/n,mode);assert v['blob']==blob;old[n]=v
m0,web0=webdata(AW);assert len(old)==spec['files']==413 and tree(old)==tree0 and len(web0)==46
# Any existing output means a previously-owned run. Leave it intact.
assert not R.exists(),R;R.mkdir(parents=True)
OR=Path(tempfile.mkdtemp(prefix='fx-off-exact-')) if local else R/'off'
if local:(R/'off').symlink_to(OR,target_is_directory=True)
proof={'startJST':begin,'officialBaseCommit':commit,'baseTree':tree0,'officialFiles':len(old),'modes':{},'patches':spec['patches'],'staticOnly':only,'scope':'Product build only; browser checks recorded separately.'}
if not only:
 ref=R/'legacy'
 for n in web0:cp(AW/n,ref/'web-verified'/n,True)
 cp(AO/'src/jun-finance-lifecycle-engine.js',ref/'src/jun-finance-lifecycle-engine.js',True)
for mode in ('on','off'):
 b=R/mode;b.mkdir(exist_ok=mode=='off' and local)
 assert shutil.disk_usage(b).free>1024**3
 for n,v in old.items():
  f=(AW if n in web0 else AO)/n;assert meta(f,v['mode'])==v,n
  cp(f,b/n,immutable=n not in spec['base'] and n not in ('index.html','junsei-simulator.html'))
  if v['mode']=='100755' and not (b/n).stat().st_mode&0o111:(b/n).chmod(0o755)
 for stage in ('r2','desk','fix'):
  f=D/(stage+'.patch')
  sp.run(['git','apply','--check',str(f)],cwd=b,check=True);sp.run(['git','apply',str(f)],cwd=b,check=True)
  expected=spec[stage if stage!='fix' else 'final']
  assert all(h((b/n).read_bytes())==v for n,v in expected.items())
  if stage=='r2' and mode=='on':
   for n in expected:cp(b/n,R/'r2-src'/Path(n).name)
 assert set(old)=={p.relative_to(b).as_posix() for p in b.rglob('*') if p.is_file()}
 if only:continue
 w=b/'web-verified';env=dict(os.environ);env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 if mode=='off':env['JUN_FREE_FINANCE']='0'
 with (R/(mode+'-build.log')).open('w')as log:
  for cmd in (['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):sp.run(cmd,cwd=b,env=env,check=True,stdout=log,stderr=sp.STDOUT,timeout=145)
 m,ns=webdata(w);assert len(ns)==46 and m['staticFiles']==m0['staticFiles']
 stable=lambda x:{k:v for k,v in x['generated'].items() if '/runtime-' not in k and k not in ('index.html','junsei-simulator.html','service-worker.js')}
 assert stable(m)==stable(m0)
 for n,v in {**m['generated'],**m['staticFiles']}.items():
  raw=(w/n).read_bytes();assert h(raw)==v['sha256'] and len(raw)==v['bytes'] and ('sri' not in v or v['sri']=='sha256-'+base64.b64encode(hashlib.sha256(raw).digest()).decode()),n
 t=next(n for n in ns if '/runtime-'in n);t0=next(n for n in web0 if '/runtime-'in n);single=(b/'index.html').read_bytes();runtime=(w/t).read_bytes();assert single==(b/'junsei-simulator.html').read_bytes() and h(single)==m['offlineSha256']==m['roundTripSha256'] and m['offlineGitBlobSha1']==o('blob',single) and len(single)==m['bytes'] and len(runtime)<=8*1024**2
 if mode=='on':
  def undo(data):
   for n in spec['final']:
    a=(AO/n).read_bytes();z=(b/n).read_bytes()
    if n.endswith('.html'):a=base64.b64encode(a);z=base64.b64encode(z)
    assert data.count(z)==1,n;data=data.replace(z,a)
   return data
  assert undo(runtime)==(AW/t0).read_bytes()
  if local:assert undo(single)==(AO/'index.html').read_bytes()
  else:assert h(undo(single))==m0['offlineSha256']==m0['roundTripSha256']
  new=dict(old)
  for n in web0-ns:new.pop(n)
  for n in ns|set(spec['final']):new[n]=meta((w if n in ns else b)/n,old.get(n,{'mode':'100644'})['mode'])
  changed={n for n in new.keys()|old.keys() if old.get(n)!=new.get(n)}
  assert len(new)==413 and changed==set(spec['final'])|{t,t0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'}
  paths={n:{'status':'removed','oldBlob':old[n]['blob']}if n not in new else {'status':'changed' if n in old else 'added','path':'on/'+('web-verified/' if n in ns else '')+n,**new[n]}for n in sorted(changed)}
  wr(R/'base-all-blobs.json',old);wr(R/'candidate-all-blobs.json',new);wr(R/'proposed-release-tree.json',dict(officialBase=commit,officialTree=tree0,proposedOnlyTree=tree(new),existingFiles=413,proposedFiles=413,paths=paths,officialGitChanged=False))
  proof['productTree']=tree(new);proof['restoredBaselineRuntimeAndOffline']=True
 else:
  assert b"const junTradeConnectedDocument = '';"in runtime and (b/'src/jun-finance-channel.js').read_bytes()not in runtime and base64.b64encode((b/'src/jun-trade-connected.html').read_bytes())not in runtime
 proof['modes'][mode]=dict(runtimePath=t,runtimeBytes=len(runtime),runtimeSHA256=h(runtime),singleBytes=len(single),singleSHA256=h(single),webSHA256={n:h((w/n).read_bytes())for n in sorted(ns)})
 print(mode,t,len(runtime),h(single),flush=True)
proof['endJST']=jst();wr(R/'product-proof.json',proof)
if not local:
 localProof=json.loads((D/'product-expected.json').read_text())
 assert all(proof[k]==localProof[k]for k in ('officialBaseCommit','baseTree','officialFiles','modes','patches','productTree','restoredBaselineRuntimeAndOffline'))
print('build',proof.get('productTree'),proof['endJST'])
