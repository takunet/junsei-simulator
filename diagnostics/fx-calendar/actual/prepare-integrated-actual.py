from pathlib import Path
import os,runpy,shutil,subprocess as sp,json,hashlib
D=Path(__file__).resolve().parent;G=runpy.run_path(str(D.parent/'build-only.py'));sha=G['sha'];read=G['read'];write=G['write'];meta=G['meta'];cp=G['cp'];tree=G['tree'];web=G['web'];verify_web=G['verify_web'];mode_report=G['mode_report']
R=Path(os.environ['FX_CAL_BUILD']);B=Path(os.environ['FX_CAL_BASE']);Q=Path(os.environ['RUNNER_TEMP'])/'fx-calendar-control';x=read(D/'expected-product.json');b=read(R/'evidence/binding.json');p=read(R/'evidence/product-proof.json');base=read(R/'evidence/verified-base-all-blobs.json')
assert p['productTree']==x['productTree'] and tree(base)==x['baseTree'] and len(base)==413 and shutil.disk_usage(R).free>2*1024**3
# Exact current official ON source rebuilt for diagnostic reference independent of integrated product.
old=R/'old-on';assert not old.exists();old.mkdir()
for n,v in base.items():assert meta(B/n,v['mode'])==v;cp(B/n,old/n)
w=old/'web-verified';env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
with (Q/'old-on-actual-reference-build.log').open('w') as log:
 for cmd in (['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):sp.run(cmd,cwd=old,env=env,stdout=log,stderr=sp.STDOUT,check=True,timeout=160)
v,raw,single,m=mode_report(old,w);official,paths=web(B);assert v['webSHA256']==verify_web(B,official,paths) and all((w/n).read_bytes()==(B/n).read_bytes() for n in paths)
assert sha(single)==x['baseStandaloneSHA256'] and len(single)==b['baseStandaloneBytes'] and sha(raw)==b['baseRuntimeSHA256']
assert all(meta(B/n,z['mode'])==z for n,z in base.items());write(Q/'official-on-reference-exact.json',{'all46':True,'officialBase':x['officialBaseCommit'],'officialTree':x['baseTree'],'mode':v})
# Current exact combined ON product; related tests get only these two verified builds.
next=R/'on';nextMode=p['modes']['on'];assert sha((next/'index.html').read_bytes())==nextMode['singleSHA256'];assert sha((next/'web-verified'/nextMode['runtimePath']).read_bytes())==nextMode['runtimeSHA256'];assert all(sha((next/'web-verified'/n).read_bytes())==h for n,h in nextMode['webSHA256'].items())
def cfg(d,v):return {'web':str(d/'web-verified'),'single':str(d/'index.html'),'sourcePath':str(d/'src'),'singleSHA':v['singleSHA256'],'manifestSHA':v['webSHA256']['web-manifest.json'],'runtimeSHA':v['runtimeSHA256']}
qa=Path(os.environ['RUNNER_TEMP'])/'fx-calendar-actual-evidence';qa.mkdir(exist_ok=True)
write(Q/'horizontal-config.json',{'old':cfg(old,v),'next':cfg(next,nextMode),'base':x['officialBaseCommit'],'productTree':x['productTree'],'out':str(qa/'horizontal')})
write(Q/'tide-config.json',{'baseCommit':x['officialBaseCommit'],'baseTree':x['baseTree'],'candidateProjectedTree':x['productTree'],'oldStandalone':{'sha':v['singleSHA256'],'bytes':v['singleBytes']},'projectedStandalone':{'sha':nextMode['singleSHA256'],'bytes':nextMode['singleBytes']}})
print(x['productTree'],'exact old ON reference, exact new ON product, 46 each')
