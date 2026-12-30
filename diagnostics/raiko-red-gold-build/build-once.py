"""Future separate GO only: one remote canonical build of the Raiko product.
No browser/Git writes; run only on the exact officially merged market500 SHA.
"""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
wr=lambda p,x:p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
assert os.environ.get('RAIKO_BUILD_GO')=='parent-approved-immutable-market500'
A=Path(os.environ['RAIKO_BASE']).resolve()
R=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-red-gold-build-only'
assert not R.exists() and shutil.disk_usage(R.parent).free>=1342177280+150*1024**2
approval=json.loads((D/'approval.json').read_text());base=approval['officialCommit'];bt=approval['officialTree']
assert base=='7758fcbd6b49975c1b83acc51d6c89acce0336cd' and bt=='c083083cbd3dc4f3912bff903db324c7e22d3b77' and os.environ['RAIKO_BASE_COMMIT']==base
git=lambda *a:sp.check_output(['git','-C',str(A),*a]).decode().strip()
assert git('rev-parse','HEAD')==base and git('rev-parse','HEAD^{tree}')==bt
expected=json.loads((D/'market500-candidate-413.json').read_text());proof=json.loads((D/'read-only-proof.json').read_text())
assert len(expected)==413 and tree(expected)==bt
actual={}
for item in sp.check_output(['git','-C',str(A),'ls-tree','-rz','HEAD']).split(b'\0'):
 if item:
  key,n=item.decode().split('\t',1);mode,kind,blob=key.split();assert kind=='blob';actual[n]=(mode,blob)
assert actual=={n:(x['mode'],x['blob'])for n,x in expected.items()}
assert {n:meta(A/n)for n in expected}==expected
before=(A/'src/pachinko_base.html').read_bytes();after=(D/'pachinko_base.candidate.txt').read_bytes()
assert h(before)==proof['sourceBeforeSHA']and h(after)==proof['sourceAfterSHA'];ops=source_projection(before,after)
m0,n0=web(lambda n:(A/n).read_bytes());s0,rt0,r0=inverse_web(lambda n:(A/n).read_bytes(),m0);assert h(s0)==proof['projection']['single']['beforeSHA']and h(r0)==proof['projection']['runtime']['beforeSHA']
for n,d in proof['officialScriptsSeven'].items():assert h((A/'scripts'/n).read_bytes())==d
start=jst();R.mkdir();C=R/'candidate-offline';W=R/'candidate-web';E=R/'evidence';E.mkdir()
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
for n in expected:cp(A/n,C/n)
(C/'src/pachinko_base.html').write_bytes(after)
def run(args,name):
 env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 with(E/name).open('w')as log:sp.run(args,cwd=C,stdout=log,stderr=sp.STDOUT,env=env,timeout=145,check=True)
run(['node','src/build.js'],'next-build.log')
run(['node','scripts/verify.js'],'next-verify.log')
run(['node','src/build_web.js','--out',str(W)],'next-web.log')
run(['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(W)],'next-web-verify.log')
s1=(C/'index.html').read_bytes();assert s1==(C/'junsei-simulator.html').read_bytes()
m1,n1=web(lambda n:(W/n).read_bytes());si,rt1,r1=inverse_web(lambda n:(W/n).read_bytes(),m1)
assert s1==si==apply(s0,ops) and revert(s1,ops)==s0
assert r1==apply(r0,ops) and revert(r1,ops)==r0
assert h(s1)==proof['projection']['single']['projectedSHA'] and len(s1)==proof['projection']['single']['projectedBytes']
assert h(r1)==proof['projection']['runtime']['projectedSHA'] and len(r1)==proof['projection']['runtime']['projectedBytes']<=8*1024**2
assert stable(m0)==stable(m1) and m0['staticFiles']==m1['staticFiles'] and m0['cardPack']==m1['cardPack'] and m0['resourceCounts']==m1['resourceCounts']
candidate=dict(expected)
for n in n0-n1:candidate.pop(n)
for n in n1|{'src/pachinko_base.html'}:candidate[n]=meta((W if n in n1 else C)/n)
assert len(candidate)==413
changed=sorted(n for n in candidate.keys()|expected.keys()if candidate.get(n)!=expected.get(n))
assert set(changed)=={'src/pachinko_base.html','index.html','junsei-simulator.html','service-worker.js','web-manifest.json',rt0,rt1}
assert sum(expected.get(n)==candidate.get(n)for n in candidate)==407
assert {n:meta((W if n in n1 else C)/n)for n in candidate}==candidate
assert {n:meta(A/n)for n in expected}==expected
paths={}
for n in changed:
 if n not in candidate:paths[n]={'status':'removed','oldBlob':expected[n]['blob']}
 else:
  cp((W if n in n1 else C)/n,E/'product'/n)
  paths[n]={'status':'changed'if n in expected else 'added',**candidate[n],'path':'product/'+n}
receipt=dict(startJST=start,endJST=jst(),scope='one isolated build-only; no browser/Git writes',baseCommit=base,baseTree=bt,productTree=tree(candidate),beforeFiles=413,afterFiles=413,unchanged=407,paths=paths,projection=proof['projection'],reverseSingleAndRuntimeExact=True,sourceOnly=proof['sourceOnly'],driverSHA=proof['runnerDriverR2SHA'],oldManifestSHA=h((A/'web-manifest.json').read_bytes()),newManifestSHA=h((W/'web-manifest.json').read_bytes()),runtimePath=rt1,oldRuntimePath=rt0,allWeb46Exact=True,oldBaseStillExact=True)
wr(E/'base-all-blobs.json',expected);wr(E/'candidate-all-blobs.json',candidate);wr(E/'build-receipt.json',receipt)
wr(E/'artifact-manifest.json',{str(f.relative_to(E)):{'bytes':f.stat().st_size,'sha256':h(f.read_bytes())}for f in E.rglob('*')if f.is_file()})
print(json.dumps(receipt,ensure_ascii=False))
