"""Exact official original / corrected-old / corrected-R9 product-only bind. Remote diagnostic only.
No product build, no publication. Requires a separate root GO pin.
"""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
B=Path(os.environ['RAIKO_BASE']).resolve();Q=Path(os.environ['RAIKO_DIAG']).resolve()
temp=Path(os.environ['RUNNER_TEMP']).resolve();R=temp/'raiko-r9-final13';peer=temp/'raiko-r9-final13-corrected-old'
scope=os.environ['RAIKO_SCOPE'];scopes=['fixed-390-1x','fixed-390-3x','fixed-667-1x','fixed-667-3x','natural-390','natural-667','control-390-3x','control-667-3x','related','audio-old-101','audio-old-102','audio-next-101','audio-next-102']
assert scope in scopes and not R.exists() and not peer.exists() and shutil.disk_usage(temp).free>=2*1024**3
read=lambda n:json.loads((D/n).read_text())
a=read('approval.json');rec=read('build-receipt.json');pv=read('final-proof.json');original=read('official-base-all-blobs.json');old=read('corrected-old-all-blobs.json');new=read('corrected-next-all-blobs.json');am=read('artifact-manifest.json')
for n in ['officialCommit','officialTree','correctedOldTree','productTree']:assert re.fullmatch('[0-9a-f]{40}',a[n])
assert a['rawBuildVerified'] and a['scope13']==scopes and not a.get('releaseApproved',False)
assert a['scope2']==['audio-next-101','audio-next-102'] and scope in a['scope2'] and a['previousDiagnosticRun']==53121819367
assert a['scope1']==['audio-next-102'] and scope in a['scope1'] and a['previousNative2Run']==53123338020
assert os.environ['RAIKO_BASE_COMMIT']==a['officialCommit']==rec['officialBaseCommit'] and rec['officialBaseTree']==a['officialTree']
assert rec['correctedOldProductTree']==a['correctedOldTree'] and rec['correctedR9ProductTree']==a['productTree']
assert len(original)==len(old)==len(new)==436 and tree(original)==a['officialTree'] and tree(old)==a['correctedOldTree'] and tree(new)==a['productTree']
assert pv['status']=='COMBINED_R9_BUILD_ONLY_ARTIFACT_EXACT' and pv['base']==a['officialCommit'] and pv['tree']==a['productTree'] and pv['oldTree']==a['correctedOldTree'] and pv['allWeb46'] and pv['fullInverseExact'] and pv['sourceDrawblockAndTwoAudioAnchorsOnlyPlusOptionalCatalog']
for n,v in a['pins'].items():assert h((D/n).read_bytes())==v
assert a['pins']['build-receipt.json']==a['receiptSHA'] and a['pins']['final-proof.json']==a['proofSHA']
def git(path,*argv):return sp.check_output(['git','-C',str(path),*argv]).decode().strip()
def rows(path):
 out={}
 for entry in sp.check_output(['git','-C',str(path),'ls-tree','-rz','HEAD']).split(b'\0'):
  if entry:
   k,n=entry.decode().split('\t',1);mode,kind,blob=k.split();assert kind=='blob';out[n]=(mode,blob)
 return out
expect=lambda m:{n:(v['mode'],v['blob'])for n,v in m.items()}
assert git(B,'rev-parse','HEAD')==a['officialCommit'] and git(B,'rev-parse','HEAD^{tree}')==a['officialTree'] and rows(B)==expect(original) and {n:meta(B/n)for n in original}==original
assert git(Q,'rev-parse','HEAD')==os.environ['RAIKO_DIAG_HEAD']
head=rows(Q);assert all(head.get(n)==v for n,v in expect(new).items())
prefix='diagnostics/raiko-r9-final13/'
assert set(head)-set(new)=={'.github/workflows/raiko-r9-final13.yml',prefix+'approval.json'}|{prefix+n for n in a['pins']}
assert {n:meta(Q/n)for n in new}==new
def diff(x,y):return {n for n in x.keys()|y.keys() if x.get(n)!=y.get(n)}
assert diff(original,old)==set(rec['combinedOldUnion8']) and len(diff(original,old))==8
assert diff(original,new)==set(rec['combinedR9Union11']) and len(diff(original,new))==11
assert diff(old,new)==set(rec['matchedCorrectedOldR9Union7']) and len(diff(old,new))==7
for side,mp in [('old',old),('next',new)]:
 for n in diff(original,mp):
  if n not in mp:continue
  v=am['product-'+side+'/'+n];assert v=={k:mp[n][k]for k in ('bytes','sha256')}
# The corrected-old control product is exact materialization from new, original,
# and the four corrected-old shell files in the actual combined4clean raw.
peer.mkdir()
for n,v in old.items():
 if new.get(n)==v:src=Q/n
 elif original.get(n)==v:src=B/n
 else:src=D/'corrected-old-shell'/n;assert n in ('index.html','junsei-simulator.html','service-worker.js','web-manifest.json')
 assert meta(src)==v,n
 f=peer/n;f.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,f)
assert {n:meta(peer/n)for n in old}==old
R.mkdir();singles=R/'private-inverse-input';singles.mkdir()
cfg={'baseCommit':a['officialCommit'],'out':str(R/'actual')}
real={}
for side,path,mp in [('original',B,original),('old',peer,old),('next',Q,new)]:
 m,names=web(lambda n:(path/n).read_bytes());s,rt,r=inverse_web(lambda n:(path/n).read_bytes(),m)
 assert len(names)==46 and all(meta(path/n)==mp[n]for n in names)
 actual={'runtimeSHA':h(r),'runtimePath':rt,'runtimeBytes':len(r),'standaloneSHA':h(s),'standaloneBytes':len(s),'manifestSHA':h((path/'web-manifest.json').read_bytes())}
 assert actual==(a['originalModeON'] if side=='original' else rec['modes']['on'][side])
 if side in ('old','next'):assert actual['runtimeBytes']==8090285 and actual['runtimeSHA']==a['oldRuntimeSHA']==a['nextRuntimeSHA']
 f=singles/(side+'.html');f.write_bytes(s)
 cfg[side]={'tree':tree(mp),'single':str(f),'web':str(path),'source':str(path/'src/pachinko_base.html'),'scripts':str(path/'scripts'),'engine':str(path/'src/jun-finance-lifecycle-engine.js'),'engineSHA':mp['src/jun-finance-lifecycle-engine.js']['sha256'],'runtimeSHA':h(r),'singleSHA':h(s),'manifestSHA':actual['manifestSHA']}
 real[side]=(m,names,s,rt,r,actual)
m0,n0,s0,rt0,r0,v0=real['original'];m1,n1,s1,rt1,r1,v1=real['old'];m2,n2,s2,rt2,r2,v2=real['next']
ops=[(x['old'].encode(),x['new'].encode())for x in read('combined-anchors.json')]
assert len(ops)==3 and apply(r0,ops)==r1==r2 and revert(r1,ops)==r0 and apply(s0,ops)==s1 and revert(s1,ops)==s0
lowpath=lambda m:next(n for n in m['generated']if '/raiko-low-' in n)
l1,l2=lowpath(m1),lowpath(m2)
def bank(p):
 raw=p.read_bytes();prefix=b'window.__JUN_WEB_ASSETS.low=';assert raw.startswith(prefix)and raw.endswith(b';\n');return raw[len(prefix):-2]
bank1,bank2=bank(peer/l1),bank(Q/l2);x,y=json.loads(bank1),json.loads(bank2)
ids={v['id']:v for v in read('driver/r8-images.json')};assert len(x)==len(y)==69 and list(x)==list(y)
assert {n for n in x if x[n]!=y[n]}==set(ids) and one(s1,bank1,bank2)==s2 and one(s2,bank2,bank1)==s1
for k,v in ids.items():
 assert h(base64.b64decode(x[k],validate=True))==v['oldBaseSHA'] and h(base64.b64decode(y[k],validate=True))==v['baseSHA']
 assert x[k+'-followup']==y[k+'-followup'] and h(base64.b64decode(y[k+'-followup'],validate=True))==v['followSHA']
assert n1^n2=={l1,l2} and m0['resourceCounts']==m1['resourceCounts']==m2['resourceCounts'] and m0['cardPack']==m1['cardPack']==m2['cardPack'] and m0['staticFiles']==m1['staticFiles']==m2['staticFiles']
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n')
shutil.copy2(D/'approval.json',R/'r8-reviewed-binding.json')
proof={'scope':scope,'startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'baseCommit':a['officialCommit'],'baseTree':tree(original),'correctedOldTree':tree(old),'productTree':tree(new),'diagHead':os.environ['RAIKO_DIAG_HEAD'],'all3ProductLeaves436':True,'allWeb46EachExact':True,'fullStandaloneInverseExact':True,'originalToCorrectedSource3AnchorsExact':True,'eightAndElevenOfficialUnionExact':True,'matchedCorrectedOldNewSevenUnionExact':True,'matchedRuntimeExact':True,'all9FirstOnlyAssetExact':True,'second9AndOther51Exact':True,'privateInputsExcludedFromRaw':True,'old375And377Preserved':True,'releaseApproved':False}
(R/'runner-proof.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
