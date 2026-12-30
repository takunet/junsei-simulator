"""Future actual diagnostic: product-byte-only replay from the separate
build-only artifact (no product rebuild). The nonmerge head has exactly
the independently approved product 413 plus diagnostics/workflow only.
"""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
R=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-red-gold-actual-r3-control'
A=Path(os.environ['RAIKO_BASE']).resolve();H=Path(os.environ['RAIKO_DIAG']).resolve()
assert not R.exists() and shutil.disk_usage(R.parent).free>=1024**3+200*1024**2
approval=json.loads((D/'approval.json').read_text());receipt=json.loads((D/'build-receipt.json').read_text())
base=approval['officialCommit'];bt=approval['officialTree'];nt=receipt['productTree']
assert base=='7758fcbd6b49975c1b83acc51d6c89acce0336cd' and bt=='c083083cbd3dc4f3912bff903db324c7e22d3b77' and nt=='14edeec96927d799300eb2b5a8dffc376fb612ab'
assert base==os.environ['RAIKO_BASE_COMMIT']==receipt['baseCommit'] and bt==receipt['baseTree']
assert approval['productTree']==nt and approval['buildReceiptSHA']==h((D/'build-receipt.json').read_bytes())
assert approval['candidateMapSHA']==h((D/'candidate-all-blobs.json').read_bytes()) and approval['baseMapSHA']==h((D/'market500-candidate-413.json').read_bytes())
assert approval['artifactManifestSHA']==h((D/'artifact-manifest.json').read_bytes()) and approval['driverMapSHA']==h((D/'r3-driver-map.json').read_bytes())
assert approval['buildArtifactSHA']=='6ad884cc89a6345e9a815c61bf5775afee4b38a7bfe5443d3b9ce35a9a74cfc0' and approval['buildArtifactId']==18235865501
assert approval['buildOriginalDriverArchiveSHA']==receipt['driverSHA']=='634eb41b479fb72398a05b9c1acd61d83dd78ddd0cc7cd345f66943cad67984a'
assert approval['driverArchiveSHA']=='05fa55fef44cc9c03f14b445aa57fac7ae5e4c9cc0f3513e6f73c2a56ed6ef72'
assert approval['priorActualArchiveSHA']=='1b302689f188aa2b44b09d9c0d354cb88ab087e9f4756948045adfdbc51a1f08'
assert approval['priorActualReportSHA']=='4a9df1c2f2c60938746a7ec29830fd26cef3f6f6af121808c933c0ff261471e9'
assert approval['priorActualRunnerProofSHA']=='5aca2e022cbb40f305047475583bc5eac2027549dfcbe6009efcf48a7c18c510'
assert approval['priorFixedProofSHA']=='8e180f3562588e484303e4e86f1bbc43eda213f1f72d828bfca8d2f0a4e9ac09'
assert approval['priorActualRun']==52739221313 and approval['priorActualJob']==163227949408 and approval['priorActualPR']==264
def git(q,*args):return sp.check_output(['git','-C',str(q),*args]).decode().strip()
def gitrows(q):
 d={}
 for item in sp.check_output(['git','-C',str(q),'ls-tree','-rz','HEAD']).split(b'\0'):
  if item:
   key,n=item.decode().split('\t',1);mode,kind,blob=key.split();assert kind=='blob';d[n]=(mode,blob)
 return d
assert git(A,'rev-parse','HEAD')==base and git(A,'rev-parse','HEAD^{tree}')==bt
assert git(H,'rev-parse','HEAD')==os.environ['RAIKO_DIAG_HEAD']
old=json.loads((D/'market500-candidate-413.json').read_text());new=json.loads((D/'candidate-all-blobs.json').read_text())
assert tree(old)==bt and tree(new)==nt and len(old)==len(new)==413
assert {n:meta(A/n)for n in old}==old and gitrows(A)=={n:(r['mode'],r['blob'])for n,r in old.items()}
head=gitrows(H);assert {n:head[n]for n in new}=={n:(r['mode'],r['blob'])for n,r in new.items()}
extra=set(head)-set(new)
prefix='diagnostics/raiko-red-gold-actual-r3/'
dm=json.loads((D/'r3-driver-map.json').read_text())
expectedExtra={'.github/workflows/raiko-red-gold-actual-r3.yml'}|{prefix+n for n in ['approval.json','artifact-manifest.json','build-receipt.json','candidate-all-blobs.json','exact_common.py','market500-candidate-413.json','r3-driver-map.json','runner-reuse.py']}|{prefix+'driver/'+n for n in dm}
assert extra==expectedExtra and len(extra)==23
# All real changed product blobs must equal both the independently verified
# build receipt and the original remote artifact leaf manifest.
am=json.loads((D/'artifact-manifest.json').read_text())
for n,v in receipt['paths'].items():
 if v['status']=='removed':assert n not in new and old[n]['blob']==v['oldBlob'];continue
 assert meta(H/n)=={k:v[k]for k in ['bytes','mode','blob','sha256']}==new[n]
 assert am['product/'+n]=={'bytes':new[n]['bytes'],'sha256':new[n]['sha256']}
assert {n[len('product/'): ]for n in am if n.startswith('product/')}=={n for n,v in receipt['paths'].items()if v['status']!='removed'}

assert {n:meta(H/n)for n in new}==new
changed=sorted(n for n in old.keys()|new.keys()if old.get(n)!=new.get(n))
assert set(changed)==set(receipt['paths'])and len(changed)==7 and sum(old.get(n)==new.get(n)for n in new)==407
driver=D/'driver'
assert {str(n.relative_to(driver)):h(n.read_bytes())for n in driver.rglob('*')if n.is_file()}==dm
pp=driver/'prior-fixed-proof.json';assert h(pp.read_bytes())==approval['priorFixedProofSHA']
prior=json.loads(pp.read_text());assert prior['archiveSHA']==approval['priorActualArchiveSHA'] and prior['reportSHA']==approval['priorActualReportSHA'] and prior['runnerProofSHA']==approval['priorActualRunnerProofSHA']
assert prior['run']==approval['priorActualRun'] and prior['job']==approval['priorActualJob'] and prior['rawAllImageAndFailureHashVerified']
assert prior['counts']==dict(fixedPairs=240,fixedFramePairs=1680,naturalContexts=0,actualSpeeds=0,nonTargets=103,promotionObserved=0,promotionRuns=0)
assert len(prior['fixedRepresentative'])==12 and len(prior['negativeRepresentative'])==7
assert len(dm)==14 and all(len(x['frames'])==7 for x in prior['fixedRepresentative'])
m0,N0=web(lambda n:(A/n).read_bytes());m1,N1=web(lambda n:(H/n).read_bytes())
assert h((A/'web-manifest.json').read_bytes())==receipt['oldManifestSHA'] and h((H/'web-manifest.json').read_bytes())==receipt['newManifestSHA']
s0,rt0,r0=inverse_web(lambda n:(A/n).read_bytes(),m0)
s1,rt1,r1=inverse_web(lambda n:(H/n).read_bytes(),m1)
ops=source_projection((A/'src/pachinko_base.html').read_bytes(),(H/'src/pachinko_base.html').read_bytes())
assert s1==apply(s0,ops)and revert(s1,ops)==s0 and r1==apply(r0,ops)and revert(r1,ops)==r0
pr=receipt['projection'];assert h(s1)==pr['single']['projectedSHA']=='226c9aadabf74c9b86b4596a9102ce3fa601b1a4dc8134a781824f616af5a3bf' and h(r1)==pr['runtime']['projectedSHA']=='2c5df6f5e5e72bf52baa8aa290f52dbc9447ca74b376f849482f8443f20999a8'and len(r1)==7831327<=8*1024**2 and len(s1)==40248340
assert stable(m0)==stable(m1)and m0['staticFiles']==m1['staticFiles'] and m0['cardPack']==m1['cardPack'] and m0['resourceCounts']==m1['resourceCounts']
for n in ['src/jun-finance-lifecycle-engine.js','src/jun-trade-connected.html','src/v5-finance-host.js','src/jun-finance-channel.js','src/onomichi_campus.js']:assert old[n]==new[n]
assert h((H/'src/pachinko_base.html').read_bytes())==approval['productSourceSHA']
for n,v in json.loads((driver/'official-scripts.json').read_text()).items():assert old['scripts/'+n]==new['scripts/'+n] and new['scripts/'+n]['sha256']==v
R.mkdir();singles=R/'private-inverse-input';singles.mkdir();(singles/'old.html').write_bytes(s0);(singles/'next.html').write_bytes(s1)
def config(k,q,m,rt,rows,tr):
 return dict(tree=tr,single=str(singles/(k+'.html')),web=str(q),source=str(q/'src/pachinko_base.html'),scripts=str(q/'scripts'),engine=str(q/'src/jun-finance-lifecycle-engine.js'),engineSHA=rows['src/jun-finance-lifecycle-engine.js']['sha256'],singleSHA=m['offlineSha256'],runtimeSHA=rows[rt]['sha256'],manifestSHA=rows['web-manifest.json']['sha256'])
cfg=dict(old=config('old',A,m0,rt0,old,bt),next=config('next',H,m1,rt1,new,nt),out=str(R/'actual'))
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n')
# Do not upload the reconstructed 80MB offline input copies; the Web
# originals remain exact, and these private inverse inputs are local only.
summary=dict(scope='exact candidate product413 and actual driver input, no product build',atJST=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),baseCommit=base,baseTree=bt,productTree=nt,diagnosticHead=os.environ['RAIKO_DIAG_HEAD'],extraOnlyQA=sorted(extra),all413OldNewExact=True,unchanged407=True,reverseSingleAndRuntimeExact=True,oldSingleSHA=h(s0),nextSingleSHA=h(s1),driverR3AllFilesExact=True,driverArchiveSHA=approval['driverArchiveSHA'],priorActualArchiveSHA=approval['priorActualArchiveSHA'],priorActualReportSHA=approval['priorActualReportSHA'],priorActualRunnerProofSHA=approval['priorActualRunnerProofSHA'],priorFixedProofSHA=approval['priorFixedProofSHA'],retainedPriorCounts=prior['counts'],r3ExecutionPlan=dict(fixedPairs=12,fixedFramePairs=84,nonTargets=7,naturalContexts=24,actualSpeeds=48,promotionRuns=4),buildArtifactSHA=approval['buildArtifactSHA'],buildReceiptSHA=approval['buildReceiptSHA'],artifactManifestSHA=approval['artifactManifestSHA'],exactProductOnlyChanges=True)
(R/'runner-proof.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary))
