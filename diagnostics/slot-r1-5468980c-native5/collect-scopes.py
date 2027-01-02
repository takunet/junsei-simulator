"""Combine ONLY complete original five diagnostic scope artifacts. Never
modify originals, and never treat aggregation as visual or release approval."""
from pathlib import Path
import hashlib,json,shutil,sys,subprocess
D=Path(__file__).resolve().parent;J=lambda p:json.loads(p.read_bytes());B=lambda x:(json.dumps(x,indent=2,ensure_ascii=False)+'\n').encode();h=lambda b:hashlib.sha256(b).hexdigest()
SCOPES=['native320','native390','native667','native1365','fixed']
def entire(root,manifest,skip):
 paths={p.relative_to(root).as_posix():p for p in root.rglob('*')if p.is_file() and p.relative_to(root).as_posix()!=skip}
 assert all(not p.is_symlink()for p in root.rglob('*')) and set(paths)==set(manifest)
 for n,p in paths.items():x=p.read_bytes();assert manifest[n]=={'bytes':len(x),'sha256':h(x)},n
 return paths
def aggregate(inp,out):
 assert not out.exists() and {p.name for p in inp.iterdir()}==set(SCOPES)
 rows=[];pair=[];fixed=[];early=0;receipts={};copy={}
 for scope in SCOPES:
  r=inp/scope;m=J(r/'artifact-manifest.json');assert m['scope']==scope and m['driverExitCode']==0;entire(r,m['files'],'artifact-manifest.json')
  stop=J(r/'driver-exit.json');assert stop['scope']==scope and stop['base']=='5468980c61c90644bd49199e1187ecce1850e228' and stop['exitCode']==0 and stop['postMainMismatch'] is False and stop['releaseApproved'] is False
  proof=J(r/'runner-proof.json');assert proof['scope']==scope and proof['main']==stop['base'] and proof['diagTree']==stop['diagnosticTree'] and proof['allFourExact']
  expected=J(D/'bind.json')['modes'];assert set(proof['modes'])==set(expected)
  for n,v in proof['modes'].items():assert v['actualProductTree']==expected[n]['productTree'] and v['root438Exact'] and v['web46SRIExact'] and v['standaloneInverseSHA']==expected[n]['standaloneSHA']
  a=r/'actual';am=J(a/'raw-manifest.json');assert am['status']=='completed'and am['failure'] is None and am['scope']==scope
  files=entire(a,am['files'],'raw-manifest.json');x=J(a/'summary.json');p=J(a/'pair-results.json')
  assert p['actualHardware'] is False and p['pachinko3x137NGSeparate'] is True
  if scope=='fixed':
   assert not x and not p['pairs'] and len(p['fixed'])==16 and p['naturalFastEarlyObserved']==0
   assert {(z['scale'],z['n'])for z in p['fixed']}=={(s,n)for s in [2,3]for n in range(8)}
   expectedfiles={f'fixed-{s}-{n}-{i}.png'for s in [2,3]for n in range(8)for i in [0,1]};fixed+=p['fixed']
  else:
   w=int(scope[6:]);assert len(x)==4 and all(z['pass']is True and z['width']==w for z in x) and {(z['kind'],z['side'])for z in x}=={(k,s)for k in ['normal','fast10']for s in ['old','next']}
   assert len(p['pairs'])==1 and p['pairs'][0]['width']==w and not p['fixed']
   assert p['naturalFastEarlyObserved']==sum(z['kind']=='fast10'and z['ran']<10 for z in x)
   expectedfiles=set()
   for side in ['old','next']:
    n=f'{w}-normal-{side}/';expectedfiles|={n+j for j in ['seed.json','00-save-admission.json','05-save-owner-after-exit.json','07-save-readmission.json','02-native-frames.json','03-native-controls.json','03-before-counter-gate.json','04-natural-stop-result.json','05-cashout.json','05-audio-exit.json','05-linked-after-cashout.json','06-real-reload.json','trace.json','01-before-spin.png','02-rotating.png','03-registered-0.png','03-registered-1.png','03-registered-2.png','04-final-cabinet.png']}
    n=f'{w}-fast10-{side}/';expectedfiles|={n+j for j in ['seed.json','00-save-admission.json','05-save-owner-after-exit.json','07-save-readmission.json','00-before-fast-counter-gate.json','fast10.json','cashout.json','linked-after-fast-cashout.json','real-reload.json','trace.json','01-fast-final.png']}
   rows+=x;pair+=p['pairs'];early+=p['naturalFastEarlyObserved']
  assert set(files)==expectedfiles|{'summary.json','pair-results.json'},scope
  for n in expectedfiles:assert n not in copy;copy[n]=files[n]
  receipts[scope]={'outerManifestSHA':h((r/'artifact-manifest.json').read_bytes()),'rawManifestSHA':h((a/'raw-manifest.json').read_bytes()),'runnerProofSHA':h((r/'runner-proof.json').read_bytes()),'driverExitSHA':h((r/'driver-exit.json').read_bytes()),'diagnosticTree':proof['diagTree']}
 from admission_active import conditional_tree
 assert {v['diagnosticTree']for v in receipts.values()}=={conditional_tree(J(D/'approval.json'))} and len(rows)==16 and len(pair)==4 and len(fixed)==16
 out.mkdir(parents=True)
 for n,p in copy.items():q=out/n;q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q);assert q.read_bytes()==p.read_bytes()
 (out/'summary.json').write_bytes(B(rows));(out/'pair-results.json').write_bytes(B({'pairs':pair,'fixed':fixed,'naturalFastEarlyObserved':early,'actualHardware':False,'pachinko3x137NGSeparate':True}))
 files={p.relative_to(out).as_posix():{'bytes':p.stat().st_size,'sha256':h(p.read_bytes())}for p in out.rglob('*')if p.is_file()}
 (out/'raw-manifest.json').write_bytes(B({'status':'completed','failure':None,'derivedFromScopes':True,'files':files}))
 q=out.parent/(out.name+'-derived-provenance.json');assert not q.exists();q.write_bytes(B({'status':'DERIVED_AGGREGATE_ORIGINAL_SCOPE_FILES_UNCHANGED','scopes':receipts,'allRawFilesCopiedExact':True,'actualRawVerified':False,'visualApproved':False,'releaseApproved':False}))
if __name__=='__main__':
 assert len(sys.argv)==4 and sys.argv[1]=='--aggregate-complete';aggregate(Path(sys.argv[2]),Path(sys.argv[3]))
