"""Bind actual-only diagnostics to freshly built two-source product; no rebuild."""
from exact_common import *
import os,subprocess as sp,datetime,shutil
D=Path(__file__).resolve().parent;load=lambda n:json.loads((D/n).read_bytes());write=lambda p,x:p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
b=Path(os.environ['RAIKO_BASE']).resolve();q=Path(os.environ['RAIKO_DIAG']).resolve();root=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-smart-actual-control';scope=os.environ['RAIKO_SCOPE']
assert scope in ('smart-paid','regular-smoke','fixedvoice','related') and not root.exists() and shutil.disk_usage(root.parent).free>=2*1024**3
a=load('approval.json');rec=load('build-receipt.json');pv=load('final-proof.json');old=load('base-all-blobs.json');new=load('candidate-all-blobs.json');am=load('artifact-manifest.json');plan=load('source-plan.json');spec=load('binding.json')
assert a['rawBuildVerified'] and a['officialCommit']==spec['officialCommit']=='23560faa69133fd7e8e375b1d21c047f5d395329' and a['officialTree']==spec['officialTree']=='ae4a6443a46f79a41d2f9a57ac95a1f6275c2866' and os.environ['RAIKO_BASE_COMMIT']==a['officialCommit']
for n,v in a['pins'].items():assert h((D/n).read_bytes())==v
assert a['pins']['build-receipt.json']==a['receiptSHA'] and a['pins']['final-proof.json']==a['proofSHA'] and pv['all413'] and pv['unchanged406'] and pv['allWeb46Exact'] and pv['onOffFullIndividualInverseExact'] and pv['productTree']==a['productTree']==rec['productTree']
assert len(old)==len(new)==413 and tree(old)==a['officialTree'] and tree(new)==a['productTree']
def git(path,*argv):return sp.check_output(['git','-C',str(path),*argv]).decode().strip()
def rows(path):
 out={}
 for e in sp.check_output(['git','-C',str(path),'ls-tree','-rz','HEAD']).split(b'\0'):
  if e:
   k,n=e.decode().split('\t',1);mode,kind,blob=k.split();assert kind=='blob';out[n]=(mode,blob)
 return out
assert git(b,'rev-parse','HEAD')==a['officialCommit'] and git(b,'rev-parse','HEAD^{tree}')==a['officialTree'] and git(q,'rev-parse','HEAD')==os.environ['RAIKO_DIAG_HEAD']
expected=lambda d:{n:(v['mode'],v['blob'])for n,v in d.items()};assert rows(b)==expected(old) and {n:meta(b/n)for n in old}==old
head=rows(q);assert all(head.get(n)==t for n,t in expected(new).items());prefix='diagnostics/raiko-smart-integrated-actual/'
assert set(head)-set(new)=={'.github/workflows/raiko-smart-integrated-actual.yml',prefix+'approval.json'}|{prefix+n for n in a['pins']}
assert {n:meta(q/n)for n in new}==new
changes={n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)};rt0=rec['modes']['on']['old']['runtimePath'];rt1=rec['modes']['on']['next']['runtimePath']
assert changes=={'src/pachinko_base.html','src/game_center.js','index.html','junsei-simulator.html','service-worker.js','web-manifest.json',rt0,rt1}==set(rec['paths']) and sum(old.get(n)==new.get(n)for n in new)==406
for n,v in rec['paths'].items():
 if v['status']=='removed':assert n not in new and old[n]['blob']==v['oldBlob'];continue
 assert meta(q/n)==new[n]=={k:v[k]for k in ('mode','blob','sha256','bytes')} and am['product/'+n]=={k:v[k]for k in ('bytes','sha256')}
m0,n0=web(lambda n:(b/n).read_bytes());m1,n1=web(lambda n:(q/n).read_bytes());s0,rr0,r0=inverse_web(lambda n:(b/n).read_bytes(),m0);s1,rr1,r1=inverse_web(lambda n:(q/n).read_bytes(),m1)
A=source_projection((b/'src/pachinko_base.html').read_bytes(),(q/'src/pachinko_base.html').read_bytes(),plan);C=[((D/u).read_bytes(),(D/v).read_bytes())for u,v in [('drawSmart.original.js.txt','drawSmart.candidate.js.txt'),('input-r1-original.txt','input-r3-candidate.txt')]]
assert apply((b/'src/game_center.js').read_bytes(),C)==(q/'src/game_center.js').read_bytes() and revert((q/'src/game_center.js').read_bytes(),C)==(b/'src/game_center.js').read_bytes()
for prior,current in [(r0,r1),(s0,s1)]:
 assert apply(apply(prior,A),C)==current==apply(apply(prior,C),A) and revert(current,C)==apply(prior,A) and revert(current,A)==apply(prior,C) and revert(revert(current,A),C)==prior
assert h(r1)==spec['runtime']['combined']['sha'] and len(r1)==7963868 and rr1==rt1 and rr0==rt0 and h(revert(r1,C))==spec['runtime']['raiko']['sha'] and h(revert(r1,A))==spec['runtime']['smart']['sha']
assert h(s0)==rec['modes']['on']['old']['standaloneSHA'] and h(s1)==rec['modes']['on']['next']['standaloneSHA'] and m0['staticFiles']==m1['staticFiles'] and m0['cardPack']==m1['cardPack'] and m0['resourceCounts']==m1['resourceCounts'] and stable(m0)==stable(m1)
for n,v in load('driver/official-scripts.json').items():assert old['scripts/'+n]==new['scripts/'+n] and old['scripts/'+n]['sha256']==v
root.mkdir();singles=root/'private-inverse-input';singles.mkdir();(singles/'old.html').write_bytes(s0);(singles/'next.html').write_bytes(s1)
def cfg(k,path,m,rt,items):
 return {'tree':tree(items),'single':str(singles/(k+'.html')),'web':str(path),'source':str(path/'src/pachinko_base.html'),'sourcePath':str(path/'src'),'scripts':str(path/'scripts'),'engine':str(path/'src/jun-finance-lifecycle-engine.js'),'engineSHA':items['src/jun-finance-lifecycle-engine.js']['sha256'],'singleSHA':m['offlineSha256'],'runtimeSHA':items[rt]['sha256'],'manifestSHA':items['web-manifest.json']['sha256']}
config={'baseCommit':a['officialCommit'],'base':a['officialCommit'],'productTree':a['productTree'],'old':cfg('old',b,m0,rt0,old),'next':cfg('next',q,m1,rt1,new),'out':str(root/'actual')}
write(root/'qa-config.json',config);shutil.copy2(D/'approval.json',root/'r7-reviewed-binding.json')
write(root/'runner-proof.json',{'scope':scope,'startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'baseCommit':a['officialCommit'],'baseTree':tree(old),'productTree':tree(new),'diagHead':os.environ['RAIKO_DIAG_HEAD'],'product413Exact':True,'unchanged406':True,'allWeb46Exact':True,'twoSourceIndividualFullInverseExact':True,'oldSingleSHA':h(s0),'nextSingleSHA':h(s1),'buildArchiveSHA':a['archiveSHA'],'buildReceiptSHA':a['receiptSHA'],'independentRawProofSHA':a['proofSHA'],'actualRun':False})
