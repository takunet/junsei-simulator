"""One isolated, explicitly authorized, nonmerge build. No browser/Git writes."""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
wr=lambda p,x:p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def inputs():
    spec=json.loads((D/'binding.json').read_text());expected=json.loads((D/'base-all-blobs.json').read_text())
    plan=json.loads((D/'source-plan.json').read_text());live=json.loads((D/'live-source-read.json').read_text());proj=json.loads((D/'projected-runtime.json').read_text())
    assert spec['officialCommit']=='23560faa69133fd7e8e375b1d21c047f5d395329' and spec['officialTree']=='ae4a6443a46f79a41d2f9a57ac95a1f6275c2866'
    assert len(expected)==413 and tree(expected)==spec['officialTree'] and proj['old']['path'] in expected
    pin=json.loads((D/'input-sha256.json').read_text())
    for n,d in pin.items():assert h((D/n).read_bytes())==d
    for n,d in live.items():assert all(expected[n][k]==v for k,v in d.items())
    assert proj['old']['sha256']==expected[proj['old']['path']]['sha256']
    assert h((D/'base-web-manifest.json').read_bytes())==expected['web-manifest.json']['sha256']
    rebound=json.loads((D/'official-git-proof.json').read_text());assert rebound['tree']==spec['officialTree'] and rebound['main']==spec['officialCommit'] and rebound['all413GitMetadataExact'];assert h((D/'landscape-exact.css').read_bytes())==spec['landscapeSHA'] and (D/'landscape-exact.css').stat().st_size==spec['landscapeBytes']
    assert h((D/'pachinko_base.candidate.txt').read_bytes())==spec['sourceAfterSHA']
    return spec,expected,plan,proj
def check_base(A,spec,expected):
    git=lambda *x:sp.check_output(['git','-C',str(A),*x]).decode().strip()
    assert git('rev-parse','HEAD')==spec['officialCommit'] and git('rev-parse','HEAD^{tree}')==spec['officialTree']
    leaves={}
    for item in sp.check_output(['git','-C',str(A),'ls-tree','-rz','HEAD']).split(b'\0'):
       if item:
          key,n=item.decode().split('\t',1);mode,typ,blob=key.split();assert typ=='blob';leaves[n]=(mode,blob)
    assert leaves=={n:(d['mode'],d['blob'])for n,d in expected.items()}
    assert {n:meta(A/n)for n in expected}==expected
def project(before,after,m0,m1,s0,s1,rt0,rt1,r0,r1,plan,proj,spec):
    assert h(before)==spec['sourceBeforeSHA'] and h(after)==spec['sourceAfterSHA']
    ops=source_projection(before,after,plan)
    css=(D/'landscape-exact.css').read_bytes();assert before.count(css)==after.count(css)==1 and before.index(css)==after.index(css) and before[:before.index(b'</style>')]==after[:after.index(b'</style>')]
    assert rt0==proj['old']['path'] and rt1==proj['new']['path']
    for k,r in [('old',r0),('new',r1)]:
       p=proj[k];assert len(r)==p['bytes'] and h(r)==p['sha256'] and obj('blob',r)==p['blob']
    assert apply(r0,ops)==r1 and revert(r1,ops)==r0 and len(r1)<=8*1024**2
    assert h(s0)==proj['standaloneBeforeSHA'] and len(s1)==proj['standaloneProjectedBytes']
    assert apply(s0,ops)==s1 and revert(s1,ops)==s0
    assert stable(m0)==stable(m1) and m0['staticFiles']==m1['staticFiles'] and m0['cardPack']==m1['cardPack'] and m0['resourceCounts']==m1['resourceCounts']
def main():
    assert os.environ.get('RAIKO_BUILD_GO')=='parent-approved-r7-immutable-integrated-main'
    spec,expected,plan,proj=inputs()
    base=Path(os.environ['RAIKO_BASE']).resolve()
    assert os.environ.get('RAIKO_BASE_COMMIT')==spec['officialCommit']
    root=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-r7-after-integrated-build'
    assert not root.exists() and shutil.disk_usage(root.parent).free>=2*1024**3
    check_base(base,spec,expected)
    before=(base/'src/pachinko_base.html').read_bytes();after=(D/'pachinko_base.candidate.txt').read_bytes();ops=source_projection(before,after,plan)
    m0,n0=web(lambda n:(base/n).read_bytes());s0,rt0,r0=inverse_web(lambda n:(base/n).read_bytes(),m0)
    assert h(r0)==proj['old']['sha256'] and h(s0)==proj['standaloneBeforeSHA'] and m0['offlineSha256']==proj['standaloneBeforeSHA']
    start=jst();root.mkdir();c=root/'candidate-offline';w=root/'candidate-web';e=root/'evidence';e.mkdir()
    def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
    for n in expected:cp(base/n,c/n)
    (c/'src/pachinko_base.html').write_bytes(after)
    def run(args,name):
       env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
       with (e/name).open('w') as log:sp.run(args,cwd=c,stdout=log,stderr=sp.STDOUT,env=env,timeout=145,check=True)
    run(['node','src/build.js'],'next-build.log')
    run(['node','scripts/verify.js'],'next-verify.log')
    run(['node','docs/setouchi-legends/ledger.test.cjs'],'next-card29-ledger.log')
    assert 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in (e/'next-card29-ledger.log').read_text()
    run(['node','src/build_web.js','--out',str(w)],'next-web.log')
    run(['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)],'next-web-verify.log')
    m1,n1=web(lambda n:(w/n).read_bytes());s1,rt1,r1=inverse_web(lambda n:(w/n).read_bytes(),m1)
    assert h((w/'index.html').read_bytes())==spec['projectedCombinedIndexSHA']
    assert s1==(c/'index.html').read_bytes()==(c/'junsei-simulator.html').read_bytes()
    project(before,after,m0,m1,s0,s1,rt0,rt1,r0,r1,plan,proj,spec)
    candidate=dict(expected)
    for n in n0-n1:candidate.pop(n)
    for n in n1|{'src/pachinko_base.html'}:candidate[n]=meta((w if n in n1 else c)/n)
    changed={n for n in candidate.keys()|expected.keys()if candidate.get(n)!=expected.get(n)}
    assert len(candidate)==413 and sum(expected.get(n)==candidate.get(n)for n in candidate)==407
    assert changed=={'src/pachinko_base.html','index.html','junsei-simulator.html','service-worker.js','web-manifest.json',rt0,rt1}
    assert {n:meta((w if n in n1 else c)/n)for n in candidate}==candidate
    assert {n:meta(base/n)for n in expected}==expected
    paths={}
    for n in sorted(changed):
       if n not in candidate:paths[n]={'status':'removed','oldBlob':expected[n]['blob']}
       else:
          cp((w if n in n1 else c)/n,e/'product'/n);paths[n]={'status':'changed'if n in expected else 'added',**candidate[n],'path':'product/'+n}
    rec={'startJST':start,'endJST':jst(),'scope':'isolated build only; no browser/Git write/publication','baseCommit':spec['officialCommit'],'baseTree':tree(expected),'productTree':tree(candidate),'beforeFiles':413,'afterFiles':413,'unchanged':407,'paths':paths,'sourceBeforeSHA':h(before),'sourceAfterSHA':h(after),'oldRuntimePath':rt0,'runtimePath':rt1,'projection':proj,'standalone':{'oldSHA':h(s0),'newSHA':h(s1),'oldBytes':len(s0),'newBytes':len(s1)},'oldManifestSHA':h((base/'web-manifest.json').read_bytes()),'newManifestSHA':h((w/'web-manifest.json').read_bytes()),'allWeb46Exact':True,'inverseSourceRuntimeStandaloneExact':True,'card29PackExactAndLedgerPass':True,'fxCalendarTideLandscapeSlotAndAll407Exact':True,'oldBaseStillExact':True,'reviewedSourceArchiveSHA':spec['reviewedSourceArchiveSHA'],'priorNG':spec['oldActualNG'],'landscapeBytesExact':spec['landscapeBytes'],'previousRawBuildSHA':spec['previousRawBuildSHA']}
    wr(e/'base-all-blobs.json',expected);wr(e/'candidate-all-blobs.json',candidate);wr(e/'build-receipt.json',rec)
    wr(e/'artifact-manifest.json',{f.relative_to(e).as_posix():{'bytes':f.stat().st_size,'sha256':h(f.read_bytes())}for f in e.rglob('*')if f.is_file()})
    print(json.dumps(rec,ensure_ascii=False))
if __name__=='__main__':main()
