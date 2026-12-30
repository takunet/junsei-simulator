"""One real build-only in official isolated remote runner after explicit GO. No product Git write."""
import importlib.util
spec=importlib.util.spec_from_file_location('bound',__file__.replace('build-only.py','bound-common.py'));q=importlib.util.module_from_spec(spec);spec.loader.exec_module(q)
from project import *
import shutil,os,subprocess as sp
D=Path(__file__).resolve().parent
assert os.environ.get('SHIOGANE_BUILD_GO')=='root-approved-cabinet-r2-exact-build'
approval=json.loads((D/'build-approval.json').read_bytes())
assert {'build-only.py','build-only.workflow.template.yml'}<=set(approval['freezeSHAs'])
start=q.JST()
A,old,new,proof,blobs,rm,m,s0,s,rt=q.exact_inputs(approval,'build-only')
R=Path(os.environ['RUNNER_TEMP']).resolve()/'shiogane-r2-build-only';assert not R.exists()and shutil.disk_usage(R.parent).free>=1342177280+250*1024**2
C0=R/'baseline';C=R/'offline';W=R/'web';E=R/'evidence';E.mkdir(parents=True)
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
for n in old:cp(A/n,C0/n);cp(A/n,C/n)
cp(D/'game_center.js',C/'src/game_center.js')
def run(c,args,name):
 env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 with(E/name).open('w')as log:sp.run(args,cwd=c,stdout=log,stderr=sp.STDOUT,env=env,timeout=180,check=True)
run(C0,['node','src/build.js'],'base-build.log');run(C0,['node','scripts/verify.js'],'base-verify.log')
assert (C0/'index.html').read_bytes()==(C0/'junsei-simulator.html').read_bytes()==s0
run(C,['node','src/build.js'],'candidate-build.log');run(C,['node','scripts/verify.js'],'candidate-verify.log')
run(C,['node','docs/setouchi-legends/ledger.test.cjs'],'card-ledger-regression.log')
run(C,['node','src/build_web.js','--out',str(W)],'candidate-web.log')
run(C,['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(W)],'candidate-web-verify.log')
m1,nweb=web(lambda n:(W/n).read_bytes());ss,rr,rrb=inverse_web(lambda n:(W/n).read_bytes(),m1)
assert ss==s==(C/'index.html').read_bytes()==(C/'junsei-simulator.html').read_bytes()and rrb==rt
assert (W/'web-manifest.json').read_bytes()==pretty(m)
actual={n:meta((W if n in nweb else C)/n)for n in new};assert actual==new and tree(actual)==q.PT
delta={n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)}
assert len(delta)==7 and sum(old.get(n)==new[n]for n in new)==407 and delta==set(proof['changedPaths'])
assert len(nweb)==46 and all(not (W/n).exists()for n in rm)
assert old=={n:meta(A/n)for n in old} and q.remote_main(A)==q.BASE
for n in delta:
 if n in actual:cp((W if n in nweb else C)/n,E/'product'/n)
for n in ['base-all-blobs.json','projected-all-blobs.json','projection-proof.json','projected-web-manifest.json','build-approval.json']:cp(D/n,E/n)
r={'scope':'actual official isolated build-only; no browser/product Git writes','startJST':start,'endJST':q.JST(),'officialCommit':q.BASE,'officialTree':q.BT,'remoteMainAtStart':q.BASE,'remoteMainAtFinish':q.BASE,'productTree':q.PT,'all413Exact':True,'unchanged407':True,'changedPaths':sorted(delta),'allWeb46':True,'card29P1SourceByteExact':True,'baselineStandaloneSHA':h(s0),'baselineStandaloneBytes':len(s0),'standaloneSHA':h(s),'standaloneBytes':len(s),'runtimeSHA':h(rt),'runtimeBytes':len(rt),'manifestSHA':h((W/'web-manifest.json').read_bytes()),'originalBaseStillExact':True}
(E/'build-receipt.json').write_bytes(pretty(r))
(E/'artifact-manifest.json').write_bytes(pretty({str(f.relative_to(E)):{'bytes':f.stat().st_size,'sha256':h(f.read_bytes())}for f in E.rglob('*')if f.is_file()}))
assert sum(f.stat().st_size for f in E.rglob('*')if f.is_file())<32*1024**2
print(json.dumps(r,ensure_ascii=False))
