"""Future separate independent GO: one remote canonical build-only against the exact current official main. Never silently continue if main moved."""
from project import *
import os,shutil,subprocess as sp
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
start=jst()
assert os.environ.get('CARD_BUILD_GO')=='parent-approved-card29-exact-base'
approval=json.loads((D/'approval.json').read_bytes())
assert approval['approved'] is True and approval['independentPriorityGo'] is True
A=Path(os.environ['CARD_BASE']).resolve()
base=approval['officialCommit'];bt=approval['officialTree']
assert re.fullmatch('[a-f0-9]{40}',base)and re.fullmatch('[a-f0-9]{40}',bt)and base==os.environ['CARD_BASE_COMMIT']
assert approval['mainObservedBeforeGO']==base,'fresh official main check is required at GO'
R=Path(os.environ['RUNNER_TEMP']).resolve()/'card29-build-only'
assert not R.exists() and shutil.disk_usage(R.parent).free>=1342177280+150*1024**2
git=lambda *args:sp.check_output(['git','-C',str(A),*args],timeout=45).decode().strip()
assert git('rev-parse','HEAD')==base and git('rev-parse','HEAD^{tree}')==bt
def remote_main():
 result=git('ls-remote','--exit-code','origin','refs/heads/main').splitlines()
 assert len(result)==1
 sha,ref=result[0].split('\t')
 assert ref=='refs/heads/main' and re.fullmatch('[a-f0-9]{40}',sha)
 return sha
remoteAtStart=remote_main()
assert remoteAtStart==base,'official main changed before build: STOP and rebase; no old runner'
for n in ['base-all-blobs.json','projected-all-blobs.json','projection-proof.json','projected-web-manifest.json']:
 assert h((D/n).read_bytes())==approval['freezeSHAs'][n],n
old=json.loads((D/'base-all-blobs.json').read_bytes());new=json.loads((D/'projected-all-blobs.json').read_bytes());proof=json.loads((D/'projection-proof.json').read_bytes())
assert len(old)==len(new)==413 and tree(old)==bt and proof['baseCommit']==base and proof['baseTree']==bt
assert proof['projectedTree']==tree(new)
observed={}
for item in sp.check_output(['git','-C',str(A),'ls-tree','-rz','HEAD']).split(b'\0'):
 if item:
  k,n=item.decode().split('\t',1);mo,kind,b=k.split();assert kind=='blob';observed[n]=(mo,b)
assert observed=={n:(r['mode'],r['blob'])for n,r in old.items()}
assert {n:meta(A/n)for n in old}==old
S=['docs/setouchi-legends/index.html','docs/setouchi-legends/ledger.test.cjs']
for n in S:assert meta(D/'candidate'/n)==new[n]
read=lambda n:(A/n).read_bytes()
bproj,rm,mp,sproj,rproj=project(read,(D/'candidate'/S[0]).read_bytes())
assert h(sproj)==proof['standalone']['newSHA']and h(rproj)==proof['runtime']['newSHA']
assert pretty(mp)==(D/'projected-web-manifest.json').read_bytes()
C=R/'offline';W=R/'web';E=R/'evidence';E.mkdir(parents=True)
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
for n in old:cp(A/n,C/n)
for n in S:cp(D/'candidate'/n,C/n)
def run(args,name):
 env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 with(E/name).open('w')as log:sp.run(args,cwd=C,stdout=log,stderr=sp.STDOUT,env=env,timeout=180,check=True)
run(['node','src/build.js'],'build.log')
run(['node','scripts/verify.js'],'verify.log')
run(['node','docs/setouchi-legends/ledger.test.cjs'],'ledger.log')
run(['node','src/build_web.js','--out',str(W)],'web.log')
run(['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(W)],'web-verify.log')
mweb,nweb=web(lambda n:(W/n).read_bytes());s,rt,r=inverse_web(lambda n:(W/n).read_bytes(),mweb)
assert s==sproj==(C/'index.html').read_bytes()==(C/'junsei-simulator.html').read_bytes()and r==rproj
assert (W/'web-manifest.json').read_bytes()==pretty(mp)
actual={n:meta((W if n in nweb else C)/n)for n in new}
assert actual==new and tree(actual)==proof['projectedTree']
assert all(not (W/n).exists() for n in rm) and len(nweb)==46
assert old=={n:meta(A/n)for n in old}
remoteAtFinish=remote_main()
assert remoteAtFinish==base,'official main changed during build: do not release; rebase'
delta={n for n in old.keys()|actual.keys()if old.get(n)!=actual.get(n)}
assert len(delta)==12 and sum(old.get(n)==new[n]for n in new)==404 and delta==set(proof['changedPaths'])
for n in delta:
 if n in actual:cp((W if n in nweb else C)/n,E/'product'/n)
for n in ['base-all-blobs.json','projected-all-blobs.json','projection-proof.json','projected-web-manifest.json','approval.json']:cp(D/n,E/n)
receipt=dict(scope='one remote isolated exact build-only; no browser and no product Git writes',startJST=start,endJST=jst(),officialCommit=base,officialTree=bt,remoteMainAtStart=remoteAtStart,remoteMainAtFinish=remoteAtFinish,productTree=tree(new),all413Exact=True,unchanged404=True,changedPaths=sorted(delta),allWeb46=True,standaloneSHA=h(s),standaloneBytes=len(s),runtimeSHA=h(r),runtimeBytes=len(r),manifestSHA=h((W/'web-manifest.json').read_bytes()),originalBaseStillExact=True)
(E/'build-receipt.json').write_bytes(pretty(receipt))
(E/'artifact-manifest.json').write_bytes(pretty({str(f.relative_to(E)):{'bytes':f.stat().st_size,'sha256':h(f.read_bytes())}for f in E.rglob('*')if f.is_file()}))
print(json.dumps(receipt,ensure_ascii=False))
