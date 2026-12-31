"""Remote actual input prep after root GO. No build, product write or download."""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
b=Path(os.environ['RAIKO_BASE']).resolve();q=Path(os.environ['RAIKO_DIAG']).resolve()
root=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-r6c-slot-fixed-control'
scope=os.environ['RAIKO_SCOPE']
assert scope in ['natural-rebind','freight-fixed','related'] or scope in [f'fixed-{i}'for i in range(12)]
assert not root.exists() and shutil.disk_usage(root.parent).free>=2*1024**3
def read(n):return json.loads((D/n).read_text())
a=read('approval.json');rec=read('build-receipt.json');pv=read('final-proof.json');old=read('base-all-blobs.json');new=read('candidate-all-blobs.json');am=read('artifact-manifest.json');plan=read('patch-layers.json')
assert a['officialCommit']=='b75c09b5334a4c2f33ac8242a4cec33d93cfbdab' and a['officialTree']=='b43cc5be4caa541e82d47b21e7b73dface9ec5aa' and re.fullmatch(r'[0-9a-f]{40}',a['productTree'])
assert os.environ['RAIKO_BASE_COMMIT']==rec['baseCommit']==a['officialCommit'] and rec['baseTree']==a['officialTree'] and rec['productTree']==a['productTree']
assert a['reviewedPreviousBuildArtifactID']==18314930385 and a['reviewedPreviousBuildArtifactSHA']=='2111bda02884083b8a71f4b9bc52a9664594dd8c545ddbb63880f687455af035' and a['buildPR']!=299 and isinstance(a['buildRun'],int) and isinstance(a['archiveID'],int) and re.fullmatch(r'[0-9a-f]{64}',a['archiveSHA'])
assert a['pins']['build-receipt.json']==a['receiptSHA'] and a['pins']['final-proof.json']==a['proofSHA']
for n,v in a['pins'].items():assert h((D/n).read_bytes())==v
assert pv['status']=='BUILD_ONLY_ARTIFACT_EXACT' and pv['base']==a['officialCommit'] and pv['tree']==a['productTree'] and pv['all413'] and pv['same407'] and pv['allWeb46'] and pv['standaloneRuntimeSourceInverseExact'] and pv['card29FXIndicatorsSlotCSSExact'] and pv['ledger29Pass']
assert len(old)==len(new)==413 and tree(old)==a['officialTree'] and tree(new)==a['productTree']
def git(path,*argv):return sp.check_output(['git','-C',str(path),*argv]).decode().strip()
def rows(path):
    out={}
    for entry in sp.check_output(['git','-C',str(path),'ls-tree','-rz','HEAD']).split(b'\0'):
      if entry:
        k,n=entry.decode().split('\t',1);mode,kind,blob=k.split();assert kind=='blob';out[n]=(mode,blob)
    return out
assert git(b,'rev-parse','HEAD')==a['officialCommit'] and git(b,'rev-parse','HEAD^{tree}')==a['officialTree']
assert git(q,'rev-parse','HEAD')==os.environ['RAIKO_DIAG_HEAD']
expected=lambda d:{n:(v['mode'],v['blob'])for n,v in d.items()}
assert rows(b)==expected(old) and {n:meta(b/n)for n in old}==old
head=rows(q);assert all(head.get(n)==t for n,t in expected(new).items())
prefix='diagnostics/raiko-r6c-slotbase-fixed/'
extra=set(head)-set(new)
assert extra=={'.github/workflows/raiko-r6c-slotbase-fixed.yml',prefix+'approval.json'}|{prefix+n for n in a['pins']}
assert {n:meta(q/n)for n in new}==new
changed={n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)}
rt0,rt1=rec['oldRuntimePath'],rec['runtimePath']
assert changed=={'src/pachinko_base.html','index.html','junsei-simulator.html','service-worker.js','web-manifest.json',rt0,rt1}==set(rec['paths'])
assert sum(old.get(n)==new.get(n)for n in new)==407
for n,v in rec['paths'].items():
    if v['status']=='removed':assert n not in new and v['oldBlob']==old[n]['blob'];continue
    assert meta(q/n)==new[n]=={k:v[k]for k in ('mode','blob','sha256','bytes')}
    assert am['product/'+n]=={k:new[n][k]for k in ('bytes','sha256')}
assert {n[8:]for n in am if n.startswith('product/')}==changed-{rt0}
m0,n0=web(lambda n:(b/n).read_bytes());m1,n1=web(lambda n:(q/n).read_bytes())
s0,rr0,r0=inverse_web(lambda n:(b/n).read_bytes(),m0);s1,rr1,r1=inverse_web(lambda n:(q/n).read_bytes(),m1)
ops=source_projection((b/'src/pachinko_base.html').read_bytes(),(q/'src/pachinko_base.html').read_bytes(),plan)
assert len(ops)==13 and apply(s0,ops)==s1 and revert(s1,ops)==s0 and apply(r0,ops)==r1 and revert(r1,ops)==r0
assert rt0==rr0 and rt1==rr1 and h(r0)==rec['projection']['old']['sha256'] and h(r1)==rec['projection']['new']['sha256'] and len(r1)==7919797
assert h(s0)==rec['standalone']['oldSHA'] and h(s1)==rec['standalone']['newSHA'] and len(s1)==40824480
assert stable(m0)==stable(m1) and m0['staticFiles']==m1['staticFiles'] and m0['cardPack']==m1['cardPack'] and m0['resourceCounts']==m1['resourceCounts'] and old['src/rpg_styles.css']==new['src/rpg_styles.css']
for n,v in read('driver/official-scripts.json').items():assert old['scripts/'+n]==new['scripts/'+n] and v==old['scripts/'+n]['sha256']
root.mkdir();singles=root/'private-inverse-input';singles.mkdir();(singles/'old.html').write_bytes(s0);(singles/'next.html').write_bytes(s1)
def cfg(k,path,m,rt,items):
    return {'tree':tree(items),'single':str(singles/(k+'.html')),'web':str(path),'source':str(path/'src/pachinko_base.html'),'scripts':str(path/'scripts'),'engine':str(path/'src/jun-finance-lifecycle-engine.js'),'engineSHA':items['src/jun-finance-lifecycle-engine.js']['sha256'],'singleSHA':m['offlineSha256'],'runtimeSHA':items[rt]['sha256'],'manifestSHA':items['web-manifest.json']['sha256']}
config={'baseCommit':a['officialCommit'],'old':cfg('old',b,m0,rt0,old),'next':cfg('next',q,m1,rt1,new),'out':str(root/'actual')}
(root/'qa-config.json').write_text(json.dumps(config,indent=2)+'\n')
proof={'scope':scope,'startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'baseCommit':a['officialCommit'],'baseTree':tree(old),'productTree':tree(new),'diagHead':os.environ['RAIKO_DIAG_HEAD'],'product413Exact':True,'unchanged407':True,'allWeb46Exact':True,'inverseSingleRuntimeExact':True,'oldSingleSHA':h(s0),'nextSingleSHA':h(s1),'buildReceiptSHA':a['pins']['build-receipt.json'],'independentBuildProofSHA':a['pins']['final-proof.json'],'originalArchiveSHA':a['archiveSHA'],'sourceR6c':rec['sourceAfterSHA'],'previousR5NG':rec['priorNG'],'actualRun':False}
(root/'runner-proof.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
