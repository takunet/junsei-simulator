"""Independent R3 FX + tide material three-source diagnostic. No product/Git write."""
from pathlib import Path
import os,hashlib,json,shutil,base64,datetime,subprocess as sp,runpy
D=Path(__file__).resolve().parent
G=runpy.run_path(str(D/'build-only.py'))
SOURCE=G['SOURCE'];TIDE='src/game_center.js';PACH='src/pachinko_base.html';SOURCES={SOURCE,TIDE,PACH}
sha=G['sha'];obj=G['obj'];meta=G['meta'];tree=G['tree'];cp=G['cp'];read=G['read'];write=G['write'];web=G['web'];runtime_path=G['runtime_path'];verify_web=G['verify_web'];mode_report=G['mode_report']
CAP=G['CAP'];ACT=G['ACTIVATION'];REQUIRED=G['REQUIRED']|{TIDE};CHANNEL=G['CHANNEL'];ENGINE=G['ENGINE'];HOST=G['HOST'];CAMPUS=G['CAMPUS'];PARENT=G['PARENT']
NOW=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
def tide_guard(old,new):
 p=read(D/'source/tide-material-purity.json');a=(D/'source/tide-before-region.txt').read_bytes();b=(D/'source/tide-after-region.txt').read_bytes()
 assert sha(old)==p['beforeSourceSHA'] and sha(new)==p['afterSourceSHA'];assert len(a)==2747 and len(b)==3227 and sha(a)==p['beforeRegionSHA'] and sha(b)==p['afterRegionSHA']
 assert old.count(a)==new.count(b)==1 and old.replace(a,b,1)==new and new.replace(b,a,1)==old
 prefix,suffix=old.split(a,1);assert sha(prefix)==p['outsidePrefixSHA'] and sha(suffix)==p['outsideSuffixSHA'] and new==prefix+b+suffix
 assert p['canonicalMatch'] and p['physicsRNGSaveOutsideExact']
 return {'exactOneMaterialRegionAndInverse':True,'outsideExact':True,'geometryCanonicalMatch':True,'physicsRNGSaveOutsideExact':True,'sourceBeforeSHA':sha(old),'sourceAfterSHA':sha(new),'deltaBytes':len(b)-len(a)},a,b
def landscape_guard(old,new):
 p=read(D/'source/landscape-static-proof.json');patch=(D/'source/landscape.patch.css').read_bytes();i=p['insertByte']
 assert i==57115 and len(patch)==4242 and sha(patch)==p['patchSHA'] and len(old)==p['oldBytes'] and len(new)==p['candidateBytes']
 assert sha(old)==p['baseSHA'] and sha(new)==p['candidateSHA'] and obj('blob',old)==p['baseBlob'] and obj('blob',new)==p['candidateBlob']
 assert old.find(b'</style>')==i and old.count(patch)==0 and new.count(patch)==1 and old[:i]+patch+old[i:]==new and new[:i]+new[i+len(patch):]==old
 assert p['exactReverse'] and p['allScriptAndDOMAfterFirstStyleExact']
 return {'exactCSSInsertionAndInverse':True,'onlyFirstStyleBeforeClosing':True,'domScriptUnchanged':True,'patchBytes':len(patch),'patchSHA':sha(patch),'sourceBeforeSHA':sha(old),'sourceAfterSHA':sha(new)},patch

def main():
 assert os.environ.get('GITHUB_ACTIONS')=='true';bind=read(D/'binding.json');assert bind['bound'] and bind['officialCount']==413 and bind['webCount']==46 and os.environ['FX_CAL_BASE_COMMIT']==bind['officialCommit']
 for n,h in bind['diagnosticInputsSHA256'].items():assert sha((D/n).read_bytes())==h,n
 base=read(D/'base-all-blobs.json');assert len(base)==413 and tree(base)==bind['officialTree'] and REQUIRED<=set(base)
 B=Path(os.environ['FX_CAL_BASE']).resolve();R=Path(os.environ['FX_CAL_BUILD']).resolve()
 assert R!=B and B not in R.parents and R not in B.parents and not R.exists() and shutil.disk_usage(R.parent).free>=2*1024**3
 fs={n:B/n for n in base};assert all(f.is_file() and not f.is_symlink() and bool(f.stat().st_mode&0o111)==(base[n]['mode']=='100755') for n,f in fs.items());actual={n:meta(f,base[n]['mode']) for n,f in fs.items()};assert actual==base
 assert set(sp.check_output(['git','ls-files','-z'],cwd=B).decode().split('\x00'))-{''}==set(base)
 baseline,web0=web(B);verify_web(B,baseline,web0);rt0=runtime_path(B);baselineRt=(B/rt0).read_bytes()
 assert sha(baselineRt)==bind['baseRuntimeSHA256'] and len(baselineRt)==bind['baseRuntimeBytes'];assert baseline['offlineSha256']==baseline['roundTripSha256']==bind['baseStandaloneSHA256'] and baseline['bytes']==bind['baseStandaloneBytes']
 for n in REQUIRED-SOURCES:assert base[n]['sha256']==bind['preservedSources'][n],n
 oldFX=fs[SOURCE].read_bytes();newFX=(D/'source/candidate.html').read_bytes();oldTide=fs[TIDE].read_bytes();newTide=(D/'source/candidate-game-center.js').read_bytes();oldPach=fs[PACH].read_bytes();newPach=(D/'source/candidate-pachinko-base.html').read_bytes()
 fx=G['verify_source'](oldFX,newFX);tide,a,b=tide_guard(oldTide,newTide);land,patch=landscape_guard(oldPach,newPach);ob,cb=base64.b64encode(oldFX),base64.b64encode(newFX)
 assert baselineRt.count(ob)==baselineRt.count(a)==1
 proj=baselineRt.replace(ob,cb,1).replace(a,b,1)
 assert proj==baselineRt.replace(a,b,1).replace(ob,cb,1) and sha(proj)==bind['expectedRuntimeSHA256'] and len(proj)==bind['expectedRuntimeBytes']<=CAP and len(proj)-len(baselineRt)==fx['runtimeDelta']+tide['deltaBytes']
 assert baselineRt.count(patch)==proj.count(patch)==0
 assert baseline['bytes']+len(proj)-len(baselineRt)+len(patch)==bind['expectedSingleBytes']
 R.mkdir();e=R/'evidence';e.mkdir();write(e/'verified-base-all-blobs.json',actual);write(e/'source-guard-proof.json',{'FX':fx,'tide':tide,'landscape':land,'sourceOnlyThree':True,'commutativeEmbedding':True});cp(D/'binding.json',e/'binding.json')
 # Existing verified calendar contracts, with exact base engine and CSS.
 T=R/'source-node';td=T/'fx-calendar/candidate-r2'
 for n in ['calendar-bridge.js','calendar-contract-readonly.js','calendar-view-model.js','calendar.css','retained-wire-r1.js','test-calendar-actions.cjs','test-css-layout.cjs','test-live-projection.cjs','test-calendar-scroll.cjs']:cp(D/'source'/n,td/n)
 cp(fs[ENGINE],T/'fx-resumption/verify-source/jun-finance-lifecycle-engine.js');cp(fs[PARENT],T/'fx-resumption/verify-source/parent-insert.css')
 node={};expect=read(D/'source/proof.json')['testEvidence']
 for n,v in expect.items():node[n]=json.loads(sp.check_output(['node',n],cwd=td,timeout=120));assert node[n]==v,n
 write(e/'node-proof.json',node)
 result={'startJST':NOW(),'officialBaseCommit':bind['officialCommit'],'baseTree':bind['officialTree'],'officialFiles':413,'fullBaseByteSHAAndBlobExact':True,'sourceGuard':{'FX':fx,'tide':tide,'landscape':land,'sourceOnlyThree':True,'commutativeEmbedding':True},'nodeAssertionsExact':True,'modes':{},'scope':'clean independent source-only three feature combination; diagnostic no publication'}
 reports={}
 for mode,fxOn,tideOn,pachOn,finance in [('off-original',False,False,False,False),('off-tide-horizontal',False,True,True,False),('on',True,True,True,True),('off',True,True,True,False)]:
  d=R/mode;d.mkdir()
  for n,f in fs.items():cp(f,d/n)
  if fxOn:(d/SOURCE).write_bytes(newFX)
  if tideOn:(d/TIDE).write_bytes(newTide)
  if pachOn:(d/PACH).write_bytes(newPach)
  expected={SOURCE:newFX if fxOn else oldFX,TIDE:newTide if tideOn else oldTide,PACH:newPach if pachOn else oldPach}
  assert {f.relative_to(d).as_posix() for f in d.rglob('*') if f.is_file()}==set(base)
  for n in base:
   if n in expected:assert (d/n).read_bytes()==expected[n]
   else:assert meta(d/n,base[n]['mode'])==base[n],n
  w=d/'web-verified';env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
  if not finance:env['JUN_FREE_FINANCE']='0'
  with (e/(mode+'-build.log')).open('w') as log:
   for cmd in (['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):sp.run(cmd,cwd=d,env=env,stdout=log,stderr=sp.STDOUT,check=True,timeout=160)
  v,raw,single,m=mode_report(d,w)
  assert m['resourceCounts']==baseline['resourceCounts'] and m['cardPack']==baseline['cardPack'] and m['staticFiles']==baseline['staticFiles']
  stable=lambda q:{k:x for k,x in q['generated'].items() if '/runtime-' not in k and k not in ('index.html','junsei-simulator.html','service-worker.js')}
  assert stable(m)==stable(baseline)
  assert {f.relative_to(d).as_posix() for f in d.rglob('*') if f.is_file() and 'web-verified' not in f.relative_to(d).parts}==set(base)
  for n in set(base)-SOURCES-{'index.html','junsei-simulator.html'}:assert meta(d/n,base[n]['mode'])==base[n],n
  for n,x in expected.items():assert (d/n).read_bytes()==x
  assert raw.count(patch)==0 and single.count(patch)==int(pachOn) and (w/'index.html').read_bytes().count(patch)==int(pachOn)
  for data in (raw,single):
   assert all(data.count(fs[n].read_bytes())==1 for n in (ENGINE,HOST,CAMPUS))
   assert data.count(ACT)==int(finance)
   assert data.count(b if tideOn else a)==1
   if finance:assert data.count(fs[CHANNEL].read_bytes())==1 and data.count(cb)==1
   else:assert b"const junTradeConnectedDocument = '';" in data and fs[CHANNEL].read_bytes() not in data and cb not in data and ob not in data
  if mode=='off-tide-horizontal':
   q=reports['off-original'];original=R/'off-original'
   ur=raw.replace(b,a,1);us=single.replace(b,a,1).replace(patch,b'',1)
   assert ur==(original/'web-verified'/q['runtimePath']).read_bytes() and us==(original/'index.html').read_bytes() and us==single.replace(patch,b'',1).replace(b,a,1)
   assert sha(single.replace(b,a,1))==bind['landscapeOnlyOffStandaloneSHA256']
   result['offTideHorizontalInverseOriginalExact']=True
  if mode=='on':
   # Exact individual and joint inverse to separately built, validated earlier products. All bytes rebuilt from clean base.
   fxInvR=raw.replace(cb,ob,1);fxInvS=single.replace(cb,ob,1)
   tideInvR=raw.replace(b,a,1);tideInvS=single.replace(b,a,1)
   landInvR=raw;landInvS=single.replace(patch,b'',1)
   ur=fxInvR.replace(b,a,1);us=fxInvS.replace(b,a,1).replace(patch,b'',1)
   import itertools
   pairs=[(cb,ob),(b,a),(patch,b'')]
   for order in itertools.permutations(pairs):
    rev=single
    for before,after in order:assert rev.count(before)==1;rev=rev.replace(before,after,1)
    assert rev==us
   assert ur==tideInvR.replace(cb,ob,1)==baselineRt
   assert sha(us)==baseline['offlineSha256'] and len(us)==baseline['bytes'] and obj('blob',us)==baseline['offlineGitBlobSha1']
   fxs=landInvS.replace(b,a,1);tides=landInvS.replace(cb,ob,1);lands=fxInvS.replace(b,a,1)
   assert (sha(tideInvR),sha(fxs))==(bind['fxOnlyRuntimeSHA256'],bind['fxOnlyStandaloneSHA256'])
   assert (sha(fxInvR),sha(tides))==(bind['tideOnlyRuntimeSHA256'],bind['tideOnlyStandaloneSHA256'])
   assert (sha(ur),sha(lands))==(bind['landscapeOnlyRuntimeSHA256'],bind['landscapeOnlyStandaloneSHA256'])
   assert len(landInvS)==bind['expectedSingleBytes']-len(patch) and sha(landInvR)==bind['expectedRuntimeSHA256']
   assert len(raw)==bind['expectedRuntimeBytes'] and sha(raw)==bind['expectedRuntimeSHA256'] and len(single)==bind['expectedSingleBytes']
   new=dict(base);valid=set(v['webSHA256']);assert len(valid)==46
   for n in web0-valid:new.pop(n)
   for n in valid|SOURCES:new[n]=meta((w if n in valid else d)/n,base.get(n,{'mode':'100644'})['mode'])
   changed={n for n in new.keys()|base.keys() if new.get(n)!=base.get(n)}
   assert len(new)==len(base)==413 and changed==SOURCES|{v['runtimePath'],rt0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'} and len(changed)==9
   assert sum(new.get(n)==base.get(n) for n in base)==405
   paths={n:{'status':'removed','oldBlob':base[n]['blob']} if n not in new else {'status':'changed' if n in base else 'added','artifactPath':'product/'+n,**new[n]} for n in sorted(changed)}
   for n,x in paths.items():
    if x['status']!='removed':cp((w if n in valid else d)/n,e/x['artifactPath']);assert meta(e/x['artifactPath'],x['mode'])==new[n]
   write(e/'candidate-all-blobs.json',new);write(e/'proposed-release-tree.json',{'officialBase':bind['officialCommit'],'officialTree':bind['officialTree'],'proposedOnlyTree':tree(new),'existingFiles':413,'proposedFiles':413,'paths':paths,'officialGitChanged':False})
   result.update({'productTree':tree(new),'sourceOnlyThree':True,'changedOnly':sorted(changed),'onInverseExact':True,'individualInverseExact':True,'commutativeInverseExact':True,'allSixInversePermutationsExact':True,'tideOnlyRuntimeInverseSHA':sha(fxInvR),'tideOnlyStandaloneInverseSHA':sha(tides),'fxOnlyRuntimeInverseSHA':sha(tideInvR),'fxOnlyStandaloneInverseSHA':sha(fxs),'landscapeOnlyRuntimeInverseSHA':sha(ur),'landscapeOnlyStandaloneInverseSHA':sha(lands)})
   v['runtimeInverseSHA']=sha(ur);v['standaloneInverseSHA']=sha(us)
  if mode=='off':
   q=reports['off-tide-horizontal'];original=R/'off-tide-horizontal';assert v==q and raw==(original/'web-verified'/q['runtimePath']).read_bytes() and single==(original/'index.html').read_bytes()
   for n in v['webSHA256']:assert (w/n).read_bytes()==(original/'web-verified'/n).read_bytes()
   result.update({'offExactTideHorizontalReference':True,'offExcludesConnectedCandidate':True})
  reports[mode]=v;result['modes'][mode]=v;cp(w/'web-manifest.json',e/(mode+'-web-manifest.json'));print(mode,v['runtimeBytes'],v['singleSHA256'],flush=True)
 assert all(meta(f,base[n]['mode'])==base[n] for n,f in fs.items());result['original413StillExact']=True;result['endJST']=NOW();write(e/'product-proof.json',result)
 files={f.relative_to(e).as_posix():{'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())} for f in sorted(e.rglob('*')) if f.is_file()}
 write(e/'artifact-manifest.json',{'files':files,'productTree':result['productTree'],'officialBase':bind['officialCommit'],'buildOnly':True})
 print('integrated isolated build only',result['productTree'],result['endJST'],flush=True)
if __name__=='__main__':main()
