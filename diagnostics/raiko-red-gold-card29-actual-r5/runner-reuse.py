"""Future actual diagnostic: product-byte-only replay from the separate
build-only artifact (no product rebuild). The nonmerge head has exactly
the independently approved product 413 plus diagnostics/workflow only.
"""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
R=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-red-gold-card29-actual-r5-control'
A=Path(os.environ['RAIKO_BASE']).resolve();H=Path(os.environ['RAIKO_DIAG']).resolve()
assert not R.exists() and shutil.disk_usage(R.parent).free>=1024**3+200*1024**2
approval=json.loads((D/'approval.json').read_text());receipt=json.loads((D/'build-receipt.json').read_text())
base=approval['officialCommit'];bt=approval['officialTree'];nt=receipt['productTree']
assert base=='6b5dab715a332a49f5a0701e6aeb0707b7105a34' and bt=='0dc4dcb1abd5a7de4c6d3b0a3db6818b7870f0e9' and nt=='368bdcada1887386a8513e1aea04d4551853843d'
assert base==os.environ['RAIKO_BASE_COMMIT']==receipt['baseCommit'] and bt==receipt['baseTree']
assert approval['productTree']==nt and approval['buildReceiptSHA']==h((D/'build-receipt.json').read_bytes())
assert approval['candidateMapSHA']==h((D/'candidate-all-blobs.json').read_bytes()) and approval['baseMapSHA']==h((D/'card29-candidate-413.json').read_bytes())
assert approval['artifactManifestSHA']==h((D/'artifact-manifest.json').read_bytes()) and approval['driverMapSHA']==h((D/'r5-driver-map.json').read_bytes())
assert approval['buildArtifactSHA']=='794c09eeee8e476516f81391d499e469750a633b28165fbeaa95b21002616169' and approval['buildArtifactId']==18244757100 and approval['buildPR']==280 and approval['buildRun']==52760359436
assert approval['originalR4V2ArchiveSHA']==receipt['driverSHA']=='3994a0602353a0c341276ebe28cba7d06a742fc60dc04877e0333c19a191663f'
assert approval['approvedBuildsSHA']==h((D/'driver/approved-builds.json').read_bytes())=='10fa7e075dd85ae9f375d1a34d33d1bb5818a5e90ddcd5b17490364ad7ddbd4d'
assert approval['splitRawSHA']==h((D/'split-raw.py').read_bytes()) and approval['verifyShardsSHA']==h((D/'verify-shards.py').read_bytes())
assert approval['priorR4ActualSHA']==h((D/'driver/prior-r4-actual.json').read_bytes()) and approval['opportunityApprovedSHA']==h((D/'driver/opportunity-approved.json').read_bytes())
priorR4=json.loads((D/'driver/prior-r4-actual.json').read_text());opp=json.loads((D/'driver/opportunity-approved.json').read_text())
assert priorR4['status']=='NG' and priorR4['counts']==dict(fixedPairs=12,fixedFramePairs=84,naturalContexts=22,actualSpeeds=44,nonTargets=7,promotionObserved=0,promotionRuns=4,relatedRuns=4)
assert priorR4['reportSHA']=='a105dc8b62db176a30c996af62b777c5497e7bfaf2ee158d83e86c9b32dc7204' and priorR4['old45sNGPreserved'] and priorR4['priorGrade4UnobservedPreserved'] and not priorR4['part01And02LocallyVerified']
assert approval['r5StaticOriginalSHA']=='6ee579905cfee708c5f73ab2325e2483cf749286fd7bf3033af615c67846b95c' and opp['base']==base and opp['product']==nt
assert approval['priorR3ArchiveSHA']=='e5706f2930c0d685e951b665e3dd6a1a79ccea8f4eac6c707c10852ab452a06b' and approval['priorR3ReportSHA']=='05933274b2a541c7bcbc330965fdafe8a9d2e1cf6e1864f1b3d7a291841f1239'
approved=json.loads((D/'driver/approved-builds.json').read_text());assert approved['approvedBase']==base and approved['approvedTree']==bt and approved['approvedProduct']==nt and approved['actualBuildArtifactSHA']==approval['buildArtifactSHA']
assert approved['oldR3']['archiveSHA']==approval['priorR3ArchiveSHA'] and approved['oldR3']['reportSHA']==approval['priorR3ReportSHA'] and approved['oldR3']['runnerProofSHA']==approval['priorR3RunnerProofSHA']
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
old=json.loads((D/'card29-candidate-413.json').read_text());new=json.loads((D/'candidate-all-blobs.json').read_text())
assert tree(old)==bt and tree(new)==nt and len(old)==len(new)==413
assert {n:meta(A/n)for n in old}==old and gitrows(A)=={n:(r['mode'],r['blob'])for n,r in old.items()}
head=gitrows(H);assert {n:head[n]for n in new}=={n:(r['mode'],r['blob'])for n,r in new.items()}
extra=set(head)-set(new)
prefix='diagnostics/raiko-red-gold-card29-actual-r5/'
dm=json.loads((D/'r5-driver-map.json').read_text())
expectedExtra={'.github/workflows/raiko-red-gold-card29-actual-r5.yml'}|{prefix+n for n in ['approval.json','artifact-manifest.json','build-receipt.json','candidate-all-blobs.json','exact_common.py','card29-candidate-413.json','r5-driver-map.json','runner-reuse.py','split-raw.py','verify-shards.py']}|{prefix+'driver/'+n for n in dm}
assert extra==expectedExtra and len(extra)==32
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
assert len(dm)==21 and all(len(x['frames'])==7 for x in prior['fixedRepresentative'])
assert approved['oldR3']['counts']==dict(fixedPairs=12,fixedFramePairs=84,naturalContexts=0,actualSpeeds=0,nonTargets=7,promotionObserved=0,promotionRuns=4) and approved['oldR3']['allRepresentativePriorExact']
m0,N0=web(lambda n:(A/n).read_bytes());m1,N1=web(lambda n:(H/n).read_bytes())
assert h((A/'web-manifest.json').read_bytes())==receipt['oldManifestSHA'] and h((H/'web-manifest.json').read_bytes())==receipt['newManifestSHA']
s0,rt0,r0=inverse_web(lambda n:(A/n).read_bytes(),m0)
s1,rt1,r1=inverse_web(lambda n:(H/n).read_bytes(),m1)
ops=source_projection((A/'src/pachinko_base.html').read_bytes(),(H/'src/pachinko_base.html').read_bytes())
assert s1==apply(s0,ops)and revert(s1,ops)==s0 and r1==apply(r0,ops)and revert(r1,ops)==r0
pr=receipt['projection'];assert h(s1)==pr['single']['projectedSHA']=='c00641f427633b509a857155f0889baad152e67072a1dfc62b6ee5c1516e3d79' and h(r1)==pr['runtime']['projectedSHA']=='421ac347b8e72c890704f9aa233f2ce601c00aef31a3cacf912b872e50a8e261'and len(r1)==7842999<=8*1024**2 and len(s1)==40746604
assert stable(m0)==stable(m1)and m0['staticFiles']==m1['staticFiles'] and m0['cardPack']==m1['cardPack'] and m0['resourceCounts']==m1['resourceCounts']
for n in ['src/jun-finance-lifecycle-engine.js','src/jun-trade-connected.html','src/v5-finance-host.js','src/jun-finance-channel.js','src/onomichi_campus.js']:assert old[n]==new[n]
assert receipt['card29Ledger29'] and receipt['card29PackExact'] and m0['cardPack']==approved['card29Pack']
assert all(old[n]==new[n]==r for n,r in receipt['card29AndP1ProtectedPaths'].items())
assert approved['builds']['old']['tree']==bt and approved['builds']['next']['tree']==nt
assert approved['builds']['old']['singleSHA']==h(s0) and approved['builds']['next']['singleSHA']==h(s1)
assert approved['builds']['old']['runtimeSHA']==h(r0) and approved['builds']['next']['runtimeSHA']==h(r1)
assert h((H/'src/pachinko_base.html').read_bytes())==approval['productSourceSHA']
for n,v in json.loads((driver/'official-scripts.json').read_text()).items():assert old['scripts/'+n]==new['scripts/'+n] and new['scripts/'+n]['sha256']==v
R.mkdir();singles=R/'private-inverse-input';singles.mkdir();(singles/'old.html').write_bytes(s0);(singles/'next.html').write_bytes(s1)
def config(k,q,m,rt,rows,tr):
 return dict(tree=tr,single=str(singles/(k+'.html')),web=str(q),source=str(q/'src/pachinko_base.html'),scripts=str(q/'scripts'),engine=str(q/'src/jun-finance-lifecycle-engine.js'),engineSHA=rows['src/jun-finance-lifecycle-engine.js']['sha256'],singleSHA=m['offlineSha256'],runtimeSHA=rows[rt]['sha256'],manifestSHA=rows['web-manifest.json']['sha256'])
cfg=dict(old=config('old',A,m0,rt0,old,bt),next=config('next',H,m1,rt1,new,nt),out=str(R/'actual'))
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n')
# Do not upload the reconstructed 80MB offline input copies; the Web
# originals remain exact, and these private inverse inputs are local only.
summary=dict(scope='exact candidate product413 and actual driver input, no product build',atJST=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),baseCommit=base,baseTree=bt,productTree=nt,diagnosticHead=os.environ['RAIKO_DIAG_HEAD'],extraOnlyQA=sorted(extra),all413OldNewExact=True,unchanged407=True,reverseSingleAndRuntimeExact=True,oldSingleSHA=h(s0),nextSingleSHA=h(s1),driverR5AllFilesExact=True,originalR4V2ArchiveSHA=approval['originalR4V2ArchiveSHA'],approvedBuildsSHA=approval['approvedBuildsSHA'],priorR3ArchiveSHA=approval['priorR3ArchiveSHA'],priorR3ReportSHA=approval['priorR3ReportSHA'],priorR3RunnerProofSHA=approval['priorR3RunnerProofSHA'],priorActualArchiveSHA=approval['priorActualArchiveSHA'],priorActualReportSHA=approval['priorActualReportSHA'],priorActualRunnerProofSHA=approval['priorActualRunnerProofSHA'],priorFixedProofSHA=approval['priorFixedProofSHA'],retainedPriorCounts=prior['counts'],r5ExecutionPlan=dict(oldAdditionalNatural=2,old1xMs=90000,old3xMs=45000,matchedOpportunity=2,maxNormalStartsPerSide=300,maxWallMsPerSide=1800000,priorGrade4Substitution=False),priorR4=priorR4,opportunityApprovedSHA=approval['opportunityApprovedSHA'],retainedPriorR3Counts=approved['oldR3']['counts'],card29PackAndP1Exact=True,shards=dict(payload=7500000,maxZip=8000000,maxParts=14),buildArtifactSHA=approval['buildArtifactSHA'],buildReceiptSHA=approval['buildReceiptSHA'],artifactManifestSHA=approval['artifactManifestSHA'],exactProductOnlyChanges=True)
(R/'runner-proof.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary))
