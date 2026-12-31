"""Actual diagnostic preparation: input checks and inverse reconstruction only."""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
b=Path(os.environ['RAIKO_BASE']).resolve();q=Path(os.environ['RAIKO_DIAG']).resolve()
root=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-r8-actual-control';scope=os.environ['RAIKO_SCOPE']
assert scope in ['fixed-390-1x','fixed-390-3x','fixed-667-1x','fixed-667-3x','natural-390','natural-667','related']
assert not root.exists() and shutil.disk_usage(root.parent).free>=2*1024**3
def read(n):return json.loads((D/n).read_text())
a=read('approval.json');rec=read('build-receipt.json');pv=read('final-proof.json');old=read('base-all-blobs.json');new=read('candidate-all-blobs.json');am=read('artifact-manifest.json');plan=read('source-plan.json')
assert re.fullmatch(r'[0-9a-f]{40}',a['officialCommit'])and re.fullmatch(r'[0-9a-f]{40}',a['officialTree'])and re.fullmatch(r'[0-9a-f]{40}',a['productTree'])
assert os.environ['RAIKO_BASE_COMMIT']==rec['baseCommit']==a['officialCommit'] and rec['baseTree']==a['officialTree'] and rec['productTree']==a['productTree']
assert a['rawBuildVerified'] and all(re.fullmatch('[0-9a-f]{64}',a[n])for n in ['archiveSHA','reviewedBuildOnlyBinderSHA','receiptSHA','proofSHA'])
assert a['pins']['build-receipt.json']==a['receiptSHA'] and a['pins']['final-proof.json']==a['proofSHA']
for n,v in a['pins'].items():assert h((D/n).read_bytes())==v
assert pv['status']=='R8_BUILD_ONLY_ARTIFACT_EXACT' and pv['base']==a['officialCommit'] and pv['tree']==a['productTree'] and pv['all414'] and pv['unchanged403'] and pv['allWeb46'] and pv['old60New9'] and pv['fullInverseExact']
assert len(old)==413 and len(new)==414 and tree(old)==a['officialTree'] and tree(new)==a['productTree']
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
prefix='diagnostics/raiko-r8-actual/'
assert set(head)-set(new)=={'.github/workflows/raiko-r8-actual.yml',prefix+'approval.json'}|{prefix+n for n in a['pins']}
assert {n:meta(q/n)for n in new}==new
changed={n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)}
assert changed==set(rec['paths']) and len(changed)==13 and sum(new.get(n)==v for n,v in old.items())==403
for n,v in rec['paths'].items():
 if v['status']=='removed':assert n not in new and v['oldBlob']==old[n]['blob'];continue
 assert meta(q/n)==new[n]=={k:v[k]for k in ('mode','blob','sha256','bytes')}
 assert am['product/'+n]=={k:new[n][k]for k in ('bytes','sha256')}
assert {n[8:]for n in am if n.startswith('product/')}==changed-set(old.keys()-new.keys())
m0,n0=web(lambda n:(b/n).read_bytes());m1,n1=web(lambda n:(q/n).read_bytes());s0,rt0,r0=inverse_web(lambda n:(b/n).read_bytes(),m0);s1,rt1,r1=inverse_web(lambda n:(q/n).read_bytes(),m1)
ops=lambda rows:[(x['old'].encode(),x['new'].encode())for x in rows]
for n,v in plan['anchors'].items():assert apply((b/n).read_bytes(),ops(v))==(q/n).read_bytes() and revert((q/n).read_bytes(),ops(v))==(b/n).read_bytes()
field=plan['runtimeGeneratedGuardAnchor'];A=ops(plan['anchors']['src/pachinko_base.html']);G=[(field['old'].encode(),field['new'].encode())]
lo=lambda m:[n for n in m['generated'] if '/raiko-low-' in n][0]
p=b'window.__JUN_WEB_ASSETS.low=';raw0=(b/lo(m0)).read_bytes();raw1=(q/lo(m1)).read_bytes()
assert raw0.startswith(p)and raw1.startswith(p)and raw0.endswith(b';\n')and raw1.endswith(b';\n')
L=[(raw0[len(p):-2],raw1[len(p):-2])]
assert apply(apply(r0,A),G)==r1==apply(apply(r0,G),A) and revert(revert(r1,G),A)==r0
assert apply(apply(s0,A),L)==s1==apply(apply(s0,L),A) and revert(revert(s1,L),A)==s0
o,j=json.loads(L[0][0]),json.loads(L[0][1]);assert len(o)==60 and len(j)==69 and list(j)[:60]==list(o) and all(j[k]==v for k,v in o.items())
assert m0['resourceCounts']['low']==60 and m1['resourceCounts']=={**m0['resourceCounts'],'low':69}
assert m0['cardPack']==m1['cardPack']and m0['staticFiles']==m1['staticFiles'] and len(n0)==len(n1)==46
assert h(r0)==a['oldRuntimeSHA'] and h(r1)==a['nextRuntimeSHA'] and h(s0)==rec['modes']['on']['old']['standaloneSHA'] and h(s1)==rec['modes']['on']['next']['standaloneSHA']
assert all(old[n]==new[n]for n in ['src/rpg_styles.css','src/game_center.js','src/jun-trade-connected.html','src/jun-finance-channel.js','src/cabinet_show_director.js','src/reveal_voice.js','src/art/raiko103-ordinary/asset-catalog.json'])
root.mkdir();singles=root/'private-inverse-input';singles.mkdir();(singles/'old.html').write_bytes(s0);(singles/'next.html').write_bytes(s1)
def cfg(k,path,m,rt,items):
 return {'tree':tree(items),'single':str(singles/(k+'.html')),'web':str(path),'source':str(path/'src/pachinko_base.html'),'scripts':str(path/'scripts'),'engine':str(path/'src/jun-finance-lifecycle-engine.js'),'engineSHA':items['src/jun-finance-lifecycle-engine.js']['sha256'],'singleSHA':m['offlineSha256'],'runtimeSHA':items[rt]['sha256'],'manifestSHA':items['web-manifest.json']['sha256']}
config={'baseCommit':a['officialCommit'],'old':cfg('old',b,m0,rt0,old),'next':cfg('next',q,m1,rt1,new),'out':str(root/'actual')}
(root/'qa-config.json').write_text(json.dumps(config,indent=2)+'\n');shutil.copy2(D/'approval.json',root/'r8-reviewed-binding.json')
proof={'scope':scope,'startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'baseCommit':a['officialCommit'],'baseTree':tree(old),'productTree':tree(new),'diagHead':os.environ['RAIKO_DIAG_HEAD'],'product414Exact':True,'unchanged403':True,'allWeb46Exact':True,'inverseSingleRuntimeExact':True,'old60New9Exact':True,'oldSingleSHA':h(s0),'nextSingleSHA':h(s1),'buildReceiptSHA':a['receiptSHA'],'independentBuildProofSHA':a['proofSHA'],'originalArchiveSHA':a['archiveSHA'],'actualRun':False}
(root/'runner-proof.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
