"""Build isolated official #253 descendants exactly once, no Git operations.
Local base has separate Web and standalone trees; runner base is checked-out
distribution and its manifest proves the standalone inverse by SHA."""
from pathlib import Path
import os,sys,hashlib,json,shutil,base64,datetime,subprocess as sp,tempfile
D=Path(__file__).resolve().parent
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
h=lambda b:hashlib.sha256(b).hexdigest()
def obj(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def meta(f,m):
 b=f.read_bytes();return dict(mode=m,blob=obj('blob',b),sha256=h(b),bytes=len(b))
def tree(rows):
 root={}
 for n,r in rows.items():
  d=root;k=n.split('/')
  assert n and all(x not in ['..','.',''] for x in k)
  for x in k[:-1]:d=d.setdefault(x,{})
  d[k[-1]]=(r['mode'],r['blob'])
 def encode(d):
  a=[(k+'/','40000',k,encode(v)) if isinstance(v,dict) else (k,v[0],k,v[1]) for k,v in d.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(i) for _,m,k,i in sorted(a,key=lambda t:t[0].encode())))
 return encode(root)
def wr(f,v):f.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def cp(src,dst,immutable=False):
 dst.parent.mkdir(parents=True,exist_ok=True)
 if immutable:
  try:os.link(src.resolve(),dst);return
  except OSError:pass
 shutil.copy2(src,dst)
def webdata(w):
 m=json.loads((w/'web-manifest.json').read_text())
 return m,set(m['generated'])|set(m['staticFiles'])|{'web-manifest.json'}
spec=json.loads((D/'source.json').read_text());old=json.loads((D/'base-all-blobs.json').read_text())
assert len(old)==413 and tree(old)==spec['officialTree']
assert h((D/'layout.patch').read_bytes())==spec['patchSHA']
local='--local' in sys.argv
if local:
 CAMPUS=Path('/tmp/campus-assessment-r2-253-canonical-1755')
 AO=CAMPUS/'candidate-offline';AW=CAMPUS/'candidate-web';R=D/'build-output'
 assert shutil.disk_usage(D).free>=int(1.25*1024**3)+320*1024**2,'workspace minimum reserve + predicted output' 
else:
 AO=AW=Path(os.environ['FX_P0_BASE']).resolve();R=Path(os.environ['FX_P0_BUILD']).resolve()
 assert os.environ['FX_P0_BASE_COMMIT']==spec['officialCommit']
 begin=jst()
m0,web0=webdata(AW);assert len(web0)==46
if local:assert h((AO/'index.html').read_bytes())==m0['offlineSha256']==m0['roundTripSha256']
sources={n:(AW if n in web0 else AO)/n for n in old}
# Full official tree proof before any candidate build.
observed={}
for n,v in old.items():
 observed[n]=meta(sources[n],v['mode']);assert observed[n]==v,n
assert tree(observed)==spec['officialTree']
if local:
 # The campus canonical tree itself was just read byte-for-byte. Reuse only
 # exact same workspace inode content from prior official market for 407
 # unchanged paths to avoid cross-mount duplicate copies.
 previousRows=json.loads((D.parent/'fx-p0-formal-253/base-all-blobs.json').read_text())
 assert len(previousRows)==413 and tree(previousRows)==spec['priorMarketTree']
 previous=D.parent/'fx-market397-formal-247/build-output/on';previousWeb=previous/'web-verified'
 _,previousNames=webdata(previousWeb)
 for n in old:
  if previousRows.get(n)==old[n]:
   f=(previousWeb if n in previousNames else previous)/n
   assert meta(f,old[n]['mode'])==old[n],n
   sources[n]=f
assert set(spec['candidate'])=={'src/jun-trade-connected.html'}
for n,v in spec['ancestor'].items():assert h(sources[n].read_bytes())==v,n
begin=jst();assert not R.exists(),R;R.mkdir(parents=True)
proof={'startJST':begin,'officialBaseCommit':spec['officialCommit'],'baseTree':tree(observed),'officialFiles':len(observed),'fullBaseByteSHAAndBlobExact':True,'patchSHA':spec['patchSHA'],'modes':{},'scope':'isolated build only; native browser not run here'}
wr(R/'verified-base-all-blobs.json',observed)
# Legacy copy is a reconstructed exact official tree for later refusal/compat.
L=R/'legacy';L.mkdir()
for n in web0:cp(sources[n],L/'web-verified'/n,True)
for n in ['src/jun-finance-lifecycle-engine.js','src/v5-finance-host.js','src/jun-trade-connected.html','src/jun-finance-channel.js']:cp(sources[n],L/n,True)
for mode in ['on','off']:
 b=R/mode
 b.mkdir()
 assert shutil.disk_usage(b).free>(1200 if local else 650)*1024**2,'insufficient free isolated build space'
 for n,v in old.items():
  f=sources[n];mutable=n in spec['candidate'] or n in ('index.html','junsei-simulator.html')
  executable=bool(f.stat().st_mode&0o111)
  expectedExec=v['mode']=='100755'
  cp(f,b/n,immutable=not mutable and executable==expectedExec)
  if executable!=expectedExec:(b/n).chmod(0o755 if expectedExec else 0o644)
 sp.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(D/'layout.patch')],cwd=b,check=True)
 assert all(h((b/n).read_bytes())==v for n,v in spec['candidate'].items())
 assert all(h((b/n).read_bytes())==v for n,v in spec['ancestor'].items() if n not in spec['candidate'])
 assert set(old)=={f.relative_to(b).as_posix() for f in b.rglob('*') if f.is_file()}
 w=b/'web-verified';env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 if mode=='off':env['JUN_FREE_FINANCE']='0'
 with (R/(mode+'-build.log')).open('w') as log:
  for cmd in (['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):
   sp.run(cmd,cwd=b,env=env,check=True,stdout=log,stderr=sp.STDOUT,timeout=145)
 m,ns=webdata(w);assert len(ns)==46 and m['staticFiles']==m0['staticFiles']
 stable=lambda x:{k:v for k,v in x['generated'].items() if '/runtime-' not in k and k not in ('index.html','junsei-simulator.html','service-worker.js')}
 assert stable(m)==stable(m0)
 for n,v in {**m['generated'],**m['staticFiles']}.items():
  raw=(w/n).read_bytes();assert h(raw)==v['sha256'] and len(raw)==v['bytes'] and ('sri' not in v or v['sri']=='sha256-'+base64.b64encode(hashlib.sha256(raw).digest()).decode()),n
 t=next(n for n in ns if '/runtime-' in n);t0=next(n for n in web0 if '/runtime-' in n);single=(b/'index.html').read_bytes();runtime=(w/t).read_bytes()
 assert single==(b/'junsei-simulator.html').read_bytes() and h(single)==m['offlineSha256']==m['roundTripSha256'] and m['offlineGitBlobSha1']==obj('blob',single) and len(single)==m['bytes'] and len(runtime)<=8*1024**2
 activation=b';globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withFinance(s=>{JunTradeV5Host.validateIntegrated(JunTrade,s);return true});'
 assert runtime.count((b/'src/jun-finance-lifecycle-engine.js').read_bytes())==1 and runtime.count((b/'src/v5-finance-host.js').read_bytes())==1
 assert runtime.count(activation)==(1 if mode=='on' else 0)
 campus=(b/spec['universitySource']['path']).read_bytes()
 former=(D/'previous-campus.js').read_bytes()
 assert h(campus)==spec['universitySource']['currentSHA'] and h(former)==spec['universitySource']['ancestorBeforeCampusSHA']
 assert runtime.count(campus)==1 and single.count(campus)==1
 proof['universitySourcePreservedAndEmbedded']=True
 if mode=='on':
  def undo(data):
   for n in spec['candidate']:
    a=sources[n].read_bytes();z=(b/n).read_bytes()
    if n.endswith('.html'):a=base64.b64encode(a);z=base64.b64encode(z)
    assert data.count(z)==1,n;data=data.replace(z,a)
   return data
  assert undo(runtime)==(AW/t0).read_bytes()
  us=undo(single);assert h(us)==m0['offlineSha256']==m0['roundTripSha256']
  if local:assert us==(AO/'index.html').read_bytes()
  new=dict(old)
  for n in web0-ns:new.pop(n)
  for n in ns|set(spec['candidate']):new[n]=meta((w if n in ns else b)/n,old.get(n,{'mode':'100644'})['mode'])
  changed={n for n in new.keys()|old.keys() if old.get(n)!=new.get(n)}
  assert len(new)==413 and changed==set(spec['candidate'])|{t,t0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'}
  paths={n:{'status':'removed','oldBlob':old[n]['blob']} if n not in new else {'status':'changed' if n in old else 'added','path':'on/'+('web-verified/' if n in ns else '')+n,**new[n]} for n in sorted(changed)}
  wr(R/'candidate-all-blobs.json',new);wr(R/'proposed-release-tree.json',dict(officialBase=spec['officialCommit'],officialTree=spec['officialTree'],proposedOnlyTree=tree(new),existingFiles=413,proposedFiles=413,paths=paths,officialGitChanged=False))
  proof['productTree']=tree(new);proof['restoredBaselineRuntimeAndOffline']=True;proof['changedOnly']=sorted(changed)
 else:
  assert b"const junTradeConnectedDocument = '';" in runtime and (b/'src/jun-finance-channel.js').read_bytes() not in runtime and base64.b64encode((b/'src/jun-trade-connected.html').read_bytes()) not in runtime
  assert b'function makeCore(tape)' in runtime
  proof['offEnginePresentForExistingBuildContract']=True
  proof['offContainsNoFinanceConnectedCandidate']=True
  prior=json.loads((D/'prior-market-off-expected.json').read_text())
  assert h(runtime.replace(campus,former))==prior['runtimeSHA256'] and h(single.replace(campus,former))==prior['singleSHA256']
  proof['offRestoredMarket397BeforeCampus']=True
  exactOff=dict(runtimePath=t,runtimeBytes=len(runtime),runtimeSHA256=h(runtime),singleBytes=len(single),singleSHA256=h(single),webSHA256={n:h((w/n).read_bytes()) for n in sorted(ns)})
  if local:
   previous=D.parent/'fx-market397-formal-247/build-output/off';pw=previous/'web-verified'
   assert runtime.replace(campus,former)==(pw/prior['runtimePath']).read_bytes() and single.replace(campus,former)==(previous/'index.html').read_bytes()
   assert not (D/'prior-off-expected.json').exists()
   wr(D/'prior-off-expected.json',exactOff)
  else:
   assert exactOff==json.loads((D/'prior-off-expected.json').read_text())
  proof['offExactExpected']=True
 proof['modes'][mode]=dict(runtimePath=t,runtimeBytes=len(runtime),runtimeSHA256=h(runtime),singleBytes=len(single),singleSHA256=h(single),webSHA256={n:h((w/n).read_bytes()) for n in sorted(ns)})
 print(mode,t,len(runtime),h(single),flush=True)
# Hardlinks are only for files not written by the audited builders; verify sources again.
assert all(meta(f,old[n]['mode'])==old[n] for n,f in sources.items())
if local:
 assert all(meta((AW if n in web0 else AO)/n,old[n]['mode'])==old[n] for n in old)
proof['original413StillExact']=True;proof['endJST']=jst();wr(R/'product-proof.json',proof)
if not local:
 want=json.loads((D/'product-expected.json').read_text());assert all(proof[k]==want[k] for k in ('officialBaseCommit','baseTree','officialFiles','fullBaseByteSHAAndBlobExact','patchSHA','modes','productTree','restoredBaselineRuntimeAndOffline','offContainsNoFinanceConnectedCandidate','offEnginePresentForExistingBuildContract','offRestoredMarket397BeforeCampus','offExactExpected','universitySourcePreservedAndEmbedded','changedOnly','original413StillExact'))
print('isolated build',proof['productTree'],proof['endJST'])

