"""Official #258 market500 build-only runner. No Git writes, no UI.
Remote default intentionally copies files into isolated mode trees. Local mode
is available only with parent separate capacity GO and verified 413 local paths.
The output is the expected product bytes/map for a subsequent independent
non-merge actual browser runner, not a release.
"""
from pathlib import Path
import os,sys,hashlib,json,shutil,base64,datetime,subprocess as sp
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
def wr(f,v):f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def cp(src,dst,immutable=False):
 dst.parent.mkdir(parents=True,exist_ok=True)
 if immutable:
  try:os.link(src.resolve(),dst);return
  except OSError:pass
 shutil.copy2(src,dst)
def webdata(w):
 m=json.loads((w/'web-manifest.json').read_text());return m,set(m['generated'])|set(m['staticFiles'])|{'web-manifest.json'}
def verify_web(w,m,ns,prior,mode):
 assert len(ns)==46 and m['staticFiles']==prior['staticFiles']
 stable=lambda x:{k:v for k,v in x['generated'].items() if '/runtime-' not in k and k not in ('index.html','junsei-simulator.html','service-worker.js')}
 assert stable(m)==stable(prior)
 for n,v in {**m['generated'],**m['staticFiles']}.items():
  raw=(w/n).read_bytes();assert h(raw)==v['sha256'] and len(raw)==v['bytes'] and ('sri' not in v or v['sri']=='sha256-'+base64.b64encode(hashlib.sha256(raw).digest()).decode()),(mode,n)
spec=json.loads((D/'source.json').read_text());old=json.loads((D/'base-all-blobs.json').read_text());priorProof=json.loads((D/'prior-p0-product-expected.json').read_text());oldOff=json.loads((D/'prior-off-expected.json').read_text())
assert len(old)==413 and tree(old)==spec['officialTree']==priorProof['productTree']
assert h((D/'market500-post-p0.patch').read_bytes())==spec['patchSHA'];assert oldOff==priorProof['modes']['off']
assert set(spec['candidate'])=={'src/jun-finance-lifecycle-engine.js','src/jun-trade-connected.html','src/v5-finance-host.js'}
local='--local' in sys.argv
if local:
 # Mandatory minimum reserve AND forecast. This is checked before any output.
 # If complete ON/OFF output forecast is not safe, stop; do not clean other work.
 assert os.environ.get('FX_MARKET500_LOCAL_GO')=='explicit-parent-go'
 R=D/'build-output'
 free=shutil.disk_usage(D).free;forecast=max(150*1024**2,int(os.environ['FX_MARKET500_LOCAL_OUTPUT_FORECAST']))
 assert free>=int(1.25*1024**3)+forecast,('capacity',free,forecast)
 proof0=json.loads((D/'official-recheck.json').read_text())
 assert proof0['officialCommit']==spec['officialCommit'] and proof0['tree']==spec['officialTree'] and proof0['localAllByteExact']==413
 # Resolve only positively verified actual sources; if cleanup changed one,
 # fail rather than concealing it under any hypothetical missing path.
 sources={n:(D.parent/v['relativePath']).resolve() for n,v in proof0['observed'].items()}
 AW=sources['web-manifest.json'].parent
else:
 AO=AW=Path(os.environ['FX_MARKET500_BASE']).resolve();R=Path(os.environ['FX_MARKET500_BUILD']).resolve()
 assert os.environ['FX_MARKET500_BASE_COMMIT']==spec['officialCommit']
 assert shutil.disk_usage(R.parent).free>=2*1024**3,'remote isolated build free space'
 sources={n:AO/n for n in old}
observed={n:meta(f,old[n]['mode']) for n,f in sources.items()}
assert observed==old and tree(observed)==spec['officialTree']
if not local:
 for n,v in old.items():assert bool(sources[n].stat().st_mode&0o111)==(v['mode']=='100755'),n
for n,v in spec['ancestor'].items():assert h(sources[n].read_bytes())==v,n
m0,web0=webdata(AW);assert len(web0)==46
assert m0['offlineSha256']==m0['roundTripSha256']==priorProof['modes']['on']['singleSHA256']
assert set(sources)==set(old)
assert not R.exists(),R;R.mkdir(parents=True)
evidence=R/'evidence';evidence.mkdir();wr(evidence/'verified-base-all-blobs.json',observed)
shutil.copy2(D/'source.json',evidence/'source.json')
proof={'startJST':jst(),'officialBaseCommit':spec['officialCommit'],'baseTree':tree(observed),'officialFiles':413,'fullBaseByteSHAAndBlobExact':True,'patchSHA':spec['patchSHA'],'modes':{},'scope':'build-only; no browser, no Git mutation','fixed500SourceArchive':spec['fixedSourceArchiveSHA'],'diagnosticR3Archive':spec['diagnosticR3ArchiveSHA'],'local':local}
L=R/'legacy';L.mkdir()
for n in web0:cp(sources[n],L/'web-verified'/n,local)
for n in spec['ancestor']:cp(sources[n],L/n,local)
for mode in ['on','off']:
 b=R/mode;b.mkdir()
 for n,v in old.items():
  f=sources[n];mutable=n in spec['candidate'] or n in ('index.html','junsei-simulator.html')
  exe=bool(f.stat().st_mode&0o111);expected=v['mode']=='100755'
  cp(f,b/n,local and not mutable and exe==expected)
  if exe!=expected:(b/n).chmod(0o755 if expected else 0o644)
 # Patch is relative to src, not repository root. exact fuzz=0 only.
 sp.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(D/'market500-post-p0.patch')],cwd=b/'src',check=True)
 assert all(h((b/n).read_bytes())==v for n,v in spec['candidate'].items())
 for n,v in spec['ancestor'].items():
  if n not in spec['candidate']:assert h((b/n).read_bytes())==v,n
 assert set(old)=={f.relative_to(b).as_posix() for f in b.rglob('*') if f.is_file()}
 # Independent reverse patch of exactly 3 source files on disposable src copy.
 reverse=R/(mode+'-reverse-source');reverse.mkdir()
 for n in spec['candidate']:cp(b/n,reverse/Path(n).name)
 sp.run(['patch','--batch','--reverse','--fuzz=0','-p1','-i',str(D/'market500-post-p0.patch')],cwd=reverse,check=True)
 for n in spec['candidate']:assert (reverse/Path(n).name).read_bytes()==sources[n].read_bytes(),n
 w=b/'web-verified';env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 if mode=='off':env['JUN_FREE_FINANCE']='0'
 with (evidence/(mode+'-build.log')).open('w') as log:
  for cmd in (['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):
   sp.run(cmd,cwd=b,env=env,check=True,stdout=log,stderr=sp.STDOUT,timeout=160)
 m,ns=webdata(w);verify_web(w,m,ns,m0,mode)
 t=next(n for n in ns if '/runtime-' in n);t0=next(n for n in web0 if '/runtime-' in n)
 single=(b/'index.html').read_bytes();runtime=(w/t).read_bytes()
 assert single==(b/'junsei-simulator.html').read_bytes() and h(single)==m['offlineSha256']==m['roundTripSha256'] and m['offlineGitBlobSha1']==obj('blob',single) and len(single)==m['bytes'] and len(runtime)<=8*1024**2
 activation=b';globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withFinance(s=>{JunTradeV5Host.validateIntegrated(JunTrade,s);return true});'
 eng=(b/'src/jun-finance-lifecycle-engine.js').read_bytes();host=(b/'src/v5-finance-host.js').read_bytes();channel=(b/'src/jun-finance-channel.js').read_bytes();campus=(b/'src/onomichi_campus.js').read_bytes();html=(b/'src/jun-trade-connected.html').read_bytes()
 for data in (runtime,single):
  assert data.count(eng)==data.count(host)==data.count(campus)==1
  assert data.count(activation)==(1 if mode=='on' else 0)
  if mode=='on':assert data.count(channel)==1 and data.count(base64.b64encode(html))==1
  else:assert b"const junTradeConnectedDocument = '';" in data and channel not in data and base64.b64encode(html) not in data and b'function makeCore(tape)' in data
 def undo(data):
  for n in spec['candidate']:
   if mode=='off' and n.endswith('.html'):continue
   a=sources[n].read_bytes();z=(b/n).read_bytes()
   if n.endswith('.html'):a=base64.b64encode(a);z=base64.b64encode(z)
   assert data.count(z)==1,(mode,n);data=data.replace(z,a)
  return data
 ur=undo(runtime);us=undo(single)
 if mode=='on':
  assert ur==sources[t0].read_bytes()
  assert h(us)==m0['offlineSha256']==m0['roundTripSha256'] and len(us)==priorProof['modes']['on']['singleBytes']
  assert h(ur)==priorProof['modes']['on']['runtimeSHA256']
  new=dict(old)
  for n in web0-ns:new.pop(n)
  for n in ns|set(spec['candidate']):new[n]=meta((w if n in ns else b)/n,old.get(n,{'mode':'100644'})['mode'])
  changed={n for n in new.keys()|old.keys() if old.get(n)!=new.get(n)}
  assert len(new)==413 and changed==set(spec['candidate'])|{t,t0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'}
  paths={n:{'status':'removed','oldBlob':old[n]['blob']} if n not in new else {'status':'changed' if n in old else 'added','artifactPath':'product/'+n,**new[n]} for n in sorted(changed)}
  for n,r in paths.items():
   if r['status']=='removed':continue
   dest=evidence/r['artifactPath'];cp((w if n in ns else b)/n,dest)
   assert meta(dest,r['mode'])==new[n]
  wr(evidence/'candidate-all-blobs.json',new)
  wr(evidence/'proposed-release-tree.json',dict(officialBase=spec['officialCommit'],officialTree=spec['officialTree'],proposedOnlyTree=tree(new),existingFiles=413,proposedFiles=413,paths=paths,officialGitChanged=False))
  proof['productTree']=tree(new);proof['restoredBaselineRuntimeAndOffline']=True;proof['changedOnly']=sorted(changed)
 else:
  assert h(ur)==oldOff['runtimeSHA256'] and len(ur)==oldOff['runtimeBytes']
  assert h(us)==oldOff['singleSHA256'] and len(us)==oldOff['singleBytes']
  assert m['staticFiles']==m0['staticFiles']
  for n,v in oldOff['webSHA256'].items():
   if '/runtime-' not in n and n not in ('service-worker.js','web-manifest.json','index.html','junsei-simulator.html'):assert h((w/n).read_bytes())==v,n
  proof['offEnginePresentForExistingBuildContract']=True;proof['offContainsNoFinanceConnectedCandidate']=True;proof['offRestoredPriorExactRuntimeAndStandalone']=True
 proof['modes'][mode]=dict(runtimePath=t,runtimeBytes=len(runtime),runtimeSHA256=h(runtime),singleBytes=len(single),singleSHA256=h(single),webSHA256={n:h((w/n).read_bytes()) for n in sorted(ns)},runtimeInverseSHA=h(ur),standaloneInverseSHA=h(us),runtimeSizeBelow8MiB=True,webFiles46=True,sourceReverseExact=True,universityExactlyEmbedded=True)
 shutil.copy2(w/'web-manifest.json',evidence/(mode+'-web-manifest.json'))
 print(mode,t,len(runtime),h(single),flush=True)
assert all(meta(f,old[n]['mode'])==old[n] for n,f in sources.items())
proof['original413StillExact']=True;proof['endJST']=jst();wr(evidence/'product-proof.json',proof)
# Leaf manifest covers the actual changed product bytes, complete 413-map and proof;
# no browser artifact is asserted here. Next runner must rebuild independently.
files={f.relative_to(evidence).as_posix():dict(bytes=f.stat().st_size,sha256=h(f.read_bytes())) for f in sorted(evidence.rglob('*')) if f.is_file()}
wr(evidence/'artifact-manifest.json',{'files':files,'productTree':proof['productTree'],'officialBase':spec['officialCommit'],'buildOnly':True})
print('isolated market500 build-only',proof['productTree'],proof['endJST'])
