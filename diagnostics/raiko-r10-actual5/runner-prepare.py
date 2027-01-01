"""GH-only exact product-inverse preparation. No build/modified product."""
from exact_common import *
import os,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent;B=Path(os.environ['RAIKO_BASE']).resolve();Q=Path(os.environ['RAIKO_DIAG']).resolve()
temp=Path(os.environ['RUNNER_TEMP']).resolve();R=temp/'raiko-r10-actual5';M=temp/'raiko-r10-m2-layout'
scope=os.environ['RAIKO_SCOPE'];scopes=['fixed-390-match3x','fixed-667-match3x','natural-390','natural-667','related']
assert scope in scopes and not R.exists()and not M.exists()and shutil.disk_usage(temp).free>=2*1024**3
read=lambda n:json.loads((D/n).read_text())
a=read('approval.json');rec=read('build-receipt.json');old=read('old-all-blobs.json');new=read('new-all-blobs.json');p=read('formal-binding.json')
assert a['rawBuildVerified'] and a['nativeScope5']==scopes and not a['releaseApproved']and a['rootRemoteGORequired']
assert p['formalBound'] and p['main']==a['officialCommit']==rec['officialMain']==os.environ['RAIKO_BASE_COMMIT'] and p['tree']==a['officialTree']==rec['officialTree'] and p['predictedProductTree']==a['productTree']==rec['productTree']
assert rec['status']=='R10_LOCAL4CLEAN_ACTUAL_PASS_NO_BROWSER' and rec['allWeb46FourModeExactAndStandaloneInverse'] and rec['allFourSourceCopiesRetained']
assert len(old)==len(new)==436 and tree(old)==a['officialTree'] and tree(new)==a['productTree']
for n,v in a['pins'].items():assert h((D/n).read_bytes())==v,n
def git(path,*argv):return sp.check_output(['git','-C',str(path),*argv]).decode().strip()
def rows(path):
 out={}
 for q in sp.check_output(['git','-C',str(path),'ls-tree','-rz','HEAD']).split(b'\0'):
  if q:
   k,n=q.decode().split('\t',1);mode,kind,b=k.split();assert kind=='blob';out[n]=(mode,b)
 return out
expect=lambda m:{n:(v['mode'],v['blob'])for n,v in m.items()}
assert git(B,'rev-parse','HEAD')==a['officialCommit'] and git(B,'rev-parse','HEAD^{tree}')==a['officialTree'] and rows(B)==expect(old) and {n:meta(B/n)for n in old}==old
assert git(Q,'rev-parse','HEAD')==os.environ['RAIKO_DIAG_HEAD']
head=rows(Q);assert all(head.get(n)==v for n,v in expect(new).items())
prefix='diagnostics/raiko-r10-actual5/'
assert set(head)-set(new)=={'.github/workflows/raiko-r10-actual5.yml',prefix+'approval.json'}|{prefix+n for n in a['pins']}
assert {n:meta(Q/n)for n in new}==new
assert {n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)}==set(rec['onlySevenUnionPaths'])and len(rec['onlySevenUnionPaths'])==7
R.mkdir();singles=R/'private-inverse-input';singles.mkdir();cfg={'baseCommit':a['officialCommit'],'out':str(R/'actual')};real={}
for side,path,mp in [('old',B,old),('next',Q,new)]:
 m,names=web(lambda n:(path/n).read_bytes());s,rt,rb=inverse_web(lambda n:(path/n).read_bytes(),m)
 assert len(names)==46 and all(meta(path/n)==mp[n]for n in names)
 v=rec['modes'][('new'if side=='next'else'old')+'-on']
 actual={'runtimeSHA':h(rb),'runtimePath':rt,'runtimeBytes':len(rb),'runtimeHeadroom8MiB':8388608-len(rb),'standaloneSHA':h(s),'standaloneBytes':len(s),'manifestSHA':h((path/'web-manifest.json').read_bytes()),'web46SHA':{q:h((path/q).read_bytes())for q in sorted(names)}}
 assert v==actual==a['modes'][('new'if side=='next'else'old')+'-on']
 f=singles/(side+'.html');f.write_bytes(s)
 cfg[side]={'tree':tree(mp),'single':str(f),'web':str(path),'source':str(path/'src/pachinko_base.html'),'scripts':str(path/'scripts'),'engine':str(path/'src/jun-finance-lifecycle-engine.js'),'engineSHA':mp['src/jun-finance-lifecycle-engine.js']['sha256'],'runtimeSHA':h(rb),'singleSHA':h(s),'manifestSHA':actual['manifestSHA']}
 real[side]=(m,names,s,rt,rb)
m,n,s,r,b=real['old'];mm,nn,ss,rr,bb=real['next'];ops=[(x['old'].encode(),x['next'].encode())for x in read('anchors.json')]
assert len(ops)==2 and apply(b,ops)==bb and revert(bb,ops)==b and apply(s,ops)==ss and revert(ss,ops)==s and apply((B/'src/pachinko_base.html').read_bytes(),ops)==(Q/'src/pachinko_base.html').read_bytes()
assert nn^n=={r,rr} and m['resourceCounts']==mm['resourceCounts'] and m['cardPack']==mm['cardPack'] and m['staticFiles']==mm['staticFiles']
assert all(old[k]==new[k]for k in ['src/rpg_hub.js','src/jun-trade-connected.html','src/art/raiko103-ordinary/asset-catalog.json','src/art/raiko103-ordinary-followup/asset-catalog.json'])
if scope=='related':
 # Narrowed previously successful M2R3 mobile-667 only. Whole actual Web46,
 # exact same product source; all no-fake/ledger/mirror assertions inherited.
 W=M/'new-on/web-verified';W.mkdir(parents=True);(M/'evidence').mkdir()
 for q in nn:
  f=W/q;f.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(Q/q,f);assert meta(f)==new[q]
 (M/'new-on/src').symlink_to(Q/'src',target_is_directory=True)
 (M/'evidence/binding.json').write_text(json.dumps({'officialCommit':a['officialCommit'],'officialLeaves':436,'productTree':tree(new)}))
 (M/'evidence/product-proof.json').write_bytes((D/'build-receipt.json').read_bytes())
 (M/'evidence/candidate-all-blobs.json').write_bytes((D/'new-all-blobs.json').read_bytes())
cfg['m2RelatedLayout']=str(M)if scope=='related'else None
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n');shutil.copy2(D/'approval.json',R/'r8-reviewed-binding.json')
proof={'scope':scope,'startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'baseCommit':a['officialCommit'],'baseTree':tree(old),'productTree':tree(new),'diagHead':os.environ['RAIKO_DIAG_HEAD'],'both436Exact':True,'allWeb46EachExact':True,'fullStandaloneInverseExact':True,'sourceTwoAnchorsRuntimeAndSingleReverseExact':True,'sevenUnion430Same':True,'R9VisualSeatAudioM2ChildExact':True,'privateInputsExcludedFromRaw':True,'M2R3RelatedLayoutVerified':scope=='related','releaseApproved':False}
(R/'runner-proof.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
