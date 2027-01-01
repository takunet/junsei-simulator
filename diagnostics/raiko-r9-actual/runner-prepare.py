"""Pending R9 exact actual binder preparation; refuses without newest approved raw.
No local build, product change, browser execution, or Git write in this template.
"""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
b=Path(os.environ['RAIKO_BASE']).resolve();q=Path(os.environ['RAIKO_DIAG']).resolve()
root=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-r9-actual-control';scope=os.environ['RAIKO_SCOPE']
scopes=['fixed-390-1x','fixed-390-3x','fixed-667-1x','fixed-667-3x','natural-390','natural-667','control-390-3x','control-667-3x','related']
assert scope in scopes and not root.exists() and shutil.disk_usage(root.parent).free>=2*1024**3
def read(n):return json.loads((D/n).read_text())
# These files must be produced by *latest* approved clean build and independent QA bind.
a=read('approval.json');rec=read('build-receipt.json');pv=read('final-proof.json');old=read('base-all-blobs.json');new=read('candidate-all-blobs.json');am=read('artifact-manifest.json')
for name in ['officialCommit','officialTree','productTree']:assert re.fullmatch('[0-9a-f]{40}',a[name])
assert a['rawBuildVerified'] and a['scope9']==scopes and not a.get('releaseApproved',False)
assert os.environ['RAIKO_BASE_COMMIT']==a['officialCommit']==rec['baseCommit'] and rec['baseTree']==a['officialTree'] and rec['productTree']==a['productTree']
assert len(old)==len(new) and tree(old)==a['officialTree'] and tree(new)==a['productTree']
assert pv['status']=='R9_BUILD_ONLY_ARTIFACT_EXACT' and pv['base']==a['officialCommit'] and pv['tree']==a['productTree'] and pv['allWeb46'] and pv['fullInverseExact'] and pv['onlyNineFirstChanged'] and pv['other51Second9Exact']
for n,v in a['pins'].items():assert h((D/n).read_bytes())==v
assert a['pins']['build-receipt.json']==a['receiptSHA'] and a['pins']['final-proof.json']==a['proofSHA']
def git(path,*argv):return sp.check_output(['git','-C',str(path),*argv]).decode().strip()
def rows(path):
 out={}
 for entry in sp.check_output(['git','-C',str(path),'ls-tree','-rz','HEAD']).split(b'\0'):
  if entry:
   k,n=entry.decode().split('\t',1);mode,kind,blob=k.split();assert kind=='blob';out[n]=(mode,blob)
 return out
assert git(b,'rev-parse','HEAD')==a['officialCommit'] and git(b,'rev-parse','HEAD^{tree}')==a['officialTree']
assert git(q,'rev-parse','HEAD')==os.environ['RAIKO_DIAG_HEAD']
expect=lambda d:{n:(v['mode'],v['blob'])for n,v in d.items()}
assert rows(b)==expect(old) and {n:meta(b/n) for n in old}==old
head=rows(q);assert all(head.get(n)==t for n,t in expect(new).items())
prefix='diagnostics/raiko-r9-actual/'
assert set(head)-set(new)=={'.github/workflows/raiko-r9-actual.yml',prefix+'approval.json'}|{prefix+n for n in a['pins']}
assert {n:meta(q/n)for n in new}==new
changed={n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)}
assert changed==set(rec['paths']) and len(changed)==7
for n,v in rec['paths'].items():
 if v['status']=='removed':assert n not in new and v['oldBlob']==old[n]['blob'];continue
 assert meta(q/n)==new[n]=={k:v[k]for k in ('mode','blob','sha256','bytes')}
 assert am['product/'+n]=={k:new[n][k]for k in ('bytes','sha256')}
assert {n[8:]for n in am if n.startswith('product/')}==changed-set(old.keys()-new.keys())
m0,n0=web(lambda n:(b/n).read_bytes());m1,n1=web(lambda n:(q/n).read_bytes());s0,rt0,r0=inverse_web(lambda n:(b/n).read_bytes(),m0);s1,rt1,r1=inverse_web(lambda n:(q/n).read_bytes(),m1)
assert r0==r1 and rt0==rt1 and h(r0)==a['oldRuntimeSHA']==a['nextRuntimeSHA']
lowpath=lambda m:[n for n in m['generated'] if '/raiko-low-' in n][0]
lo0,lo1=lowpath(m0),lowpath(m1);p=b'window.__JUN_WEB_ASSETS.low='
raw0=(b/lo0).read_bytes();raw1=(q/lo1).read_bytes();assert raw0.startswith(p) and raw0.endswith(b';\n') and raw1.startswith(p)and raw1.endswith(b';\n')
bank0,bank1=raw0[len(p):-2],raw1[len(p):-2];x,y=json.loads(bank0),json.loads(bank1)
ids=json.loads((D/'driver/r8-images.json').read_text());ids={k['id']:k for k in ids};assert len(ids)==9 and len(x)==len(y)==69 and list(x)==list(y)
for k in x:
 if k in ids:
  assert h(base64.b64decode(x[k],validate=True))==ids[k]['oldBaseSHA'] and h(base64.b64decode(y[k],validate=True))==ids[k]['baseSHA']
 else:assert x[k]==y[k],k
 for_id=ids.get(k.removesuffix('-followup')) if k.endswith('-followup') else None
 if for_id:assert h(base64.b64decode(y[k],validate=True))==for_id['followSHA']
assert one(s0,bank0,bank1)==s1 and one(s1,bank1,bank0)==s0
source='src/art/raiko103-ordinary/asset-catalog.json';rCat0=(b/source).read_bytes();rCat1=(q/source).read_bytes();c0,c1=json.loads(rCat0),json.loads(rCat1)
assert list(c0['entries'])==list(c1['entries']) and len(c0['entries'])==len(c1['entries'])==60
for k,v in c0['entries'].items():
 if k in ids:
  assert v['base64']==x[k] and c1['entries'][k]['base64']==y[k] and v['sha256']==ids[k]['oldBaseSHA'] and c1['entries'][k]['sha256']==ids[k]['baseSHA']
 else:assert c1['entries'][k]==v
for n in ['src/pachinko_base.html','src/build.js','src/build_web.js','src/art/raiko103-ordinary-followup/asset-catalog.json','src/art/raiko103-story/asset-catalog.json','src/audio/raiko103-story/asset-catalog.json','src/game_center.js','src/game_gambling.js','src/jun-trade-connected.html','src/jun-finance-channel.js']:assert old[n]==new[n],n
assert m0['resourceCounts']==m1['resourceCounts'] and m0['resourceCounts']['low']==69 and m0['cardPack']==m1['cardPack'] and m0['staticFiles']==m1['staticFiles']
assert len(n0)==len(n1)==46 and (n0^n1)=={lo0,lo1}
assert changed=={source,lo0,lo1,'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'}
assert all((b/n).read_bytes()==(q/n).read_bytes()for n in n0&n1 if n not in ('index.html','junsei-simulator.html','service-worker.js','web-manifest.json'))
assert h(s0)==rec['modes']['on']['old']['standaloneSHA'] and h(s1)==rec['modes']['on']['next']['standaloneSHA']
root.mkdir();singles=root/'private-inverse-input';singles.mkdir();(singles/'old.html').write_bytes(s0);(singles/'next.html').write_bytes(s1)
def cfg(k,path,m,rt,items):return {'tree':tree(items),'single':str(singles/(k+'.html')),'web':str(path),'source':str(path/'src/pachinko_base.html'),'scripts':str(path/'scripts'),'engine':str(path/'src/jun-finance-lifecycle-engine.js'),'engineSHA':items['src/jun-finance-lifecycle-engine.js']['sha256'],'runtimeSHA':h(rt),'singleSHA':m['offlineSha256'],'manifestSHA':h((path/'web-manifest.json').read_bytes())}
config={'baseCommit':a['officialCommit'],'old':cfg('old',b,m0,r0,old),'next':cfg('next',q,m1,r1,new),'out':str(root/'actual')}
(root/'qa-config.json').write_text(json.dumps(config,indent=2)+'\n')
# Keep inherited shard whitelist filename. It contains R9 reviewed binding, not R8 authority.
shutil.copy2(D/'approval.json',root/'r8-reviewed-binding.json')
proof={'scope':scope,'startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'baseCommit':a['officialCommit'],'baseTree':tree(old),'productTree':tree(new),'diagHead':os.environ['RAIKO_DIAG_HEAD'],'allLeavesExact':len(new),'sevenChangedPaths':sorted(changed),'onlyNineFirstChanged':True,'other51Second9Exact':True,'allWeb46':True,'runtimeExactSame':True,'fullInverseExact':True,'oldStandaloneSHA':h(s0),'newStandaloneSHA':h(s1),'privateInputsExcludedFromRaw':True,'releaseApproved':False}
(root/'runner-proof.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
