"""Cloud official remote-only build; requires fresh card release binding.
No browser, Git write, credential use, network access, or local build.
"""
from pathlib import Path
import os,sys,hashlib,json,shutil,base64,datetime,subprocess as sp,runpy
D=Path(__file__).resolve().parent
G=runpy.run_path(str(D/'source-guard.py'));SOURCE=G['SOURCE'];SOURCES=G['SOURCES'];sha=G['sha'];verify_source=G['verify_source']
NOW=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
SINGLE_CAP=8*1024**2
ACTIVATION=b';globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withFinance(s=>{JunTradeV5Host.validateIntegrated(JunTrade,s);return true});'
CHANNEL='src/jun-finance-channel.js'; ENGINE='src/jun-finance-lifecycle-engine.js';HOST='src/v5-finance-host.js';CAMPUS='src/onomichi_campus.js';PARENT='src/design_system.css'
REQUIRED={SOURCE,CHANNEL,ENGINE,HOST,CAMPUS,PARENT,'src/rpg_hub.js','src/setouchi_card_pack.js','src/build.js','src/build_web.js','scripts/verify-web-release.cjs','docs/setouchi-legends/index.html','docs/setouchi-legends/ledger.test.cjs'}

def obj(kind,b):return hashlib.sha1((kind+' '+str(len(b))+'\x00').encode()+b).hexdigest()
def meta(file,mode):
 b=file.read_bytes();return {'mode':mode,'blob':obj('blob',b),'sha256':sha(b),'bytes':len(b)}
def tree(rows):
 root={}
 for path,row in rows.items():
  parts=path.split('/');assert all(x not in ['','.','..'] for x in parts) and parts[0]!='.git';d=root
  for p in parts[:-1]:d=d.setdefault(p,{})
  assert parts[-1] not in d;d[parts[-1]]=(row['mode'],row['blob'])
 def enc(d):
  a=[(k+'/','40000',k,enc(v)) if isinstance(v,dict) else (k,v[0],k,v[1]) for k,v in d.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\x00'+bytes.fromhex(s) for _,m,k,s in sorted(a,key=lambda r:r[0].encode())))
 return enc(root)
def cp(f,d):d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(f,d)
def write(f,v):f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def read(f):return json.loads(f.read_text())
def web(w):
 m=read(w/'web-manifest.json');names=set(m['generated'])|set(m['staticFiles'])|{'web-manifest.json'};assert len(names)==46 and not(set(m['generated'])&set(m['staticFiles']))
 return m,names
def runtime_path(w):
 m,names=web(w);r=[n for n in names if '/runtime-' in n and n.endswith('.js')];assert len(r)==1;return r[0]
def verify_web(w,m,names):
 hashes={}
 for n,v in {**m['generated'],**m['staticFiles']}.items():
  b=(w/n).read_bytes();assert len(b)==v['bytes'] and sha(b)==v['sha256'] and ('sri' not in v or v['sri']=='sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()),n;hashes[n]=sha(b)
 hashes['web-manifest.json']=sha((w/'web-manifest.json').read_bytes());assert set(hashes)==names;return dict(sorted(hashes.items()))
def mode_report(b,w):
 m,names=web(w);hashes=verify_web(w,m,names);t=runtime_path(w);runtime=(w/t).read_bytes();single=(b/'index.html').read_bytes()
 assert len(runtime)<=SINGLE_CAP and single==(b/'junsei-simulator.html').read_bytes()
 assert len(single)==m['bytes'] and sha(single)==m['offlineSha256']==m['roundTripSha256'] and obj('blob',single)==m['offlineGitBlobSha1']
 return dict(runtimePath=t,runtimeBytes=len(runtime),runtimeSHA256=sha(runtime),singleBytes=len(single),singleSHA256=sha(single),webSHA256=hashes,runtimeSizeBelow8MiB=True,webCount=len(names)),runtime,single,m

def main():
 # Never run outside pinned remote diagnostic. This template's binding is intentionally UNBOUND.
 assert os.environ.get('GITHUB_ACTIONS')=='true' and '--local' not in sys.argv
 binding=read(D/'binding.json');assert binding['bound'] is True and binding['officialCount']==413 and binding['webCount']==46
 assert os.environ['FX_IND_BASE_COMMIT']==binding['officialCommit']
 assert len(binding['officialCommit'])==40 and len(binding['officialTree'])==40 and binding['sourceGuardSHA256']==sha((D/'source-guard.py').read_bytes())
 assert binding['builderSHA256']==sha(Path(__file__).read_bytes())
 old=read(D/'base-all-blobs.json');assert len(old)==binding['officialCount'] and tree(old)==binding['officialTree'] and REQUIRED<=set(old)
 assert sha((D/'base-all-blobs.json').read_bytes())==binding['baseMapSHA256']
 R=Path(os.environ['FX_IND_BUILD']).resolve();B=Path(os.environ['FX_IND_BASE']).resolve()
 assert R!=B and B not in R.parents and R not in B.parents and not R.exists()
 assert shutil.disk_usage(R.parent).free>=2*1024**3,'isolated official remote volume too small'
 oldfiles={n:B/n for n in old};assert all(f.is_file() and not f.is_symlink() and bool(f.stat().st_mode&0o111)==(old[n]['mode']=='100755') for n,f in oldfiles.items())
 observed={n:meta(f,old[n]['mode']) for n,f in oldfiles.items()};assert observed==old and tree(observed)==binding['officialTree']
 baseline,web0=web(B);old_hash=verify_web(B,baseline,web0);rt0=runtime_path(B);baseRt=(B/rt0).read_bytes()
 assert old['web-manifest.json']['sha256']==binding['onManifestSHA256'];assert baseline['offlineSha256']==baseline['roundTripSha256']==binding['onStandaloneSHA256'] and baseline['bytes']==binding['onStandaloneBytes']
 assert sha(baseRt)==binding['onRuntimeSHA256'] and len(baseRt)==binding['onRuntimeBytes']
 candidate=(D/'source/candidate.html').read_bytes();candidate_channel=(D/'source/candidate-channel.js').read_bytes();original=oldfiles[SOURCE].read_bytes();original_channel=oldfiles[CHANNEL].read_bytes();guard=verify_source(original,original_channel,candidate,candidate_channel)
 assert guard['candidateHTMLSHA256']==binding['candidateHTMLSHA256'] and guard['candidateChannelSHA256']==binding['candidateChannelSHA256'] and binding['sourceArchiveSHA256']=='27c2d4710b1214b00dd876751c8bd45950f5ade13180ff9a4d0d779cf2674eb1'
 assert len(baseRt)+guard['runtimeDelta']<=SINGLE_CAP,'preflight runtime size exceeds 8MiB'
 for n in REQUIRED-SOURCES:assert old[n]['sha256']==binding['preservedSources'][n],n
 R.mkdir();e=R/'evidence';e.mkdir();write(e/'verified-base-all-blobs.json',observed);write(e/'source-guard-proof.json',guard);cp(D/'binding.json',e/'binding.json')
 result={'startJST':NOW(),'officialBaseCommit':binding['officialCommit'],'baseTree':binding['officialTree'],'officialFiles':len(old),'fullBaseByteSHAAndBlobExact':True,'sourceGuard':guard,'modes':{},'scope':'remote build-only; isolated synthetic product no browser/Git write','baseOffSource':'independently frozen released ancestor OFF evidence' if binding.get('offEvidence') else 'fresh baseline OFF from exact released ancestor before candidate; necessary because card OFF was not previously built'}
 # For OFF use either exact previously validated card OFF proof, or fresh base OFF.
 # Candidate OFF build is always separate. No pretending ON/earlier P1 OFF equals card OFF.
 mode_list=(['off-original'] if not binding.get('offEvidence') else [])+['on','off'];report={}
 for mode in mode_list:
  target=mode!='off-original';b=R/mode;b.mkdir()
  for n,f in oldfiles.items():cp(f,b/n)
  if target:
   (b/SOURCE).write_bytes(candidate);(b/CHANNEL).write_bytes(candidate_channel);assert verify_source(original,original_channel,(b/SOURCE).read_bytes(),(b/CHANNEL).read_bytes())==guard
  expected=set(old);assert {f.relative_to(b).as_posix() for f in b.rglob('*') if f.is_file()}==expected
  for n in old:
   if target and n in SOURCES:assert (b/n).read_bytes()==(candidate if n==SOURCE else candidate_channel)
   else:assert meta(b/n,old[n]['mode'])==old[n],n
  w=b/'web-verified';env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
  if mode!='on':env['JUN_FREE_FINANCE']='0'
  with (e/(mode+'-build.log')).open('w') as log:
   for cmd in (['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):sp.run(cmd,cwd=b,env=env,stdout=log,stderr=sp.STDOUT,check=True,timeout=160)
  v,raw,single,m=mode_report(b,w);assert m['resourceCounts']==baseline['resourceCounts'] and m['cardPack']==baseline['cardPack'] and m['staticFiles']==baseline['staticFiles']
  # No changed static/source/control dependency. Only runtime/stubs/SW/manifest allowable.
  stable=lambda q:{k:x for k,x in q['generated'].items() if '/runtime-' not in k and k not in ('index.html','junsei-simulator.html','service-worker.js')}
  assert stable(m)==stable(baseline)
  # The build may rewrite only the standalone twins plus web-verified outputs.
  # Read every other repository path after build, not only key state modules.
  assert {f.relative_to(b).as_posix() for f in b.rglob('*') if f.is_file() and 'web-verified' not in f.relative_to(b).parts}==set(old)
  for n in set(old)-SOURCES-{'index.html','junsei-simulator.html'}:assert meta(b/n,old[n]['mode'])==old[n],n
  assert sha((b/SOURCE).read_bytes())==(binding['candidateHTMLSHA256'] if target else G['BASE']);assert sha((b/CHANNEL).read_bytes())==(binding['candidateChannelSHA256'] if target else G['BASE_CHANNEL'])
  for data in (raw,single):
   assert all(data.count(oldfiles[n].read_bytes())==1 for n in (ENGINE,HOST,CAMPUS))
   assert data.count(ACTIVATION)==int(mode=='on')
   if mode=='on':assert data.count(candidate_channel)==1 and data.count(base64.b64encode(candidate))==1
   else:assert b"const junTradeConnectedDocument = '';" in data and original_channel not in data and candidate_channel not in data and base64.b64encode(candidate) not in data and base64.b64encode(original) not in data
  if mode=='on':
   # Strict identity of every original byte apart from the single embedded base64 HTML.
   ob,cb=base64.b64encode(original),base64.b64encode(candidate)
   ur=raw.replace(cb,ob,1).replace(candidate_channel,original_channel,1);us=single.replace(cb,ob,1).replace(candidate_channel,original_channel,1)
   assert ur==baseRt and sha(us)==baseline['offlineSha256'] and len(us)==baseline['bytes'] and obj('blob',us)==baseline['offlineGitBlobSha1']
   assert len(raw)==len(baseRt)+guard['runtimeDelta'] and len(single)==baseline['bytes']+guard['runtimeDelta']
   new=dict(old);valid_web=set(v['webSHA256']);assert len(valid_web)==46
   for n in web0-valid_web:new.pop(n)
   for n in valid_web|SOURCES:new[n]=meta((w if n in valid_web else b)/n,old.get(n,{'mode':'100644'})['mode'])
   changed={n for n in new.keys()|old.keys() if new.get(n)!=old.get(n)};new_rt=v['runtimePath'];assert len(new)==len(old)==413 and changed==SOURCES|{new_rt,rt0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'}
   assert sum(new.get(n)==old.get(n) for n in old)==406
   paths={n:{'status':'removed','oldBlob':old[n]['blob']} if n not in new else {'status':'changed' if n in old else 'added','artifactPath':'product/'+n,**new[n]} for n in sorted(changed)}
   for n,x in paths.items():
    if x['status']!='removed':cp((w if n in valid_web else b)/n,e/x['artifactPath']);assert meta(e/x['artifactPath'],x['mode'])==new[n]
   write(e/'candidate-all-blobs.json',new);write(e/'proposed-release-tree.json',{'officialBase':binding['officialCommit'],'officialTree':binding['officialTree'],'proposedOnlyTree':tree(new),'existingFiles':len(old),'proposedFiles':len(new),'paths':paths,'officialGitChanged':False})
   result['productTree']=tree(new);result['sourceOnlyTwo']=True;result['changedOnly']=sorted(changed);result['onInverseExact']=True;v['runtimeInverseSHA']=sha(ur);v['standaloneInverseSHA']=sha(us)
  elif mode=='off':
   if not binding.get('offEvidence'):
    q=report['off-original'];qbase=R/'off-original';assert raw==(qbase/'web-verified'/q['runtimePath']).read_bytes() and single==(qbase/'index.html').read_bytes();assert v==q
    for n in v['webSHA256']:assert (w/n).read_bytes()==(qbase/'web-verified'/n).read_bytes()
   else:
    q=read(D/'base-off-expected.json');assert sha((D/'base-off-expected.json').read_bytes())==binding['offEvidence']['sha256'] and v==q
   result['offExactReleasedAncestor']=True;result['offExcludesConnectedCandidate']=True
  report[mode]=v;result['modes'][mode]=v;cp(w/'web-manifest.json',e/(mode+'-web-manifest.json'));print(mode,v['runtimeBytes'],v['singleSHA256'],flush=True)
 assert all(meta(f,old[n]['mode'])==old[n] for n,f in oldfiles.items());result['original413StillExact']=True;result['endJST']=NOW();write(e/'product-proof.json',result)
 files={f.relative_to(e).as_posix():{'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())} for f in sorted(e.rglob('*')) if f.is_file()};write(e/'artifact-manifest.json',{'files':files,'productTree':result['productTree'],'officialBase':binding['officialCommit'],'buildOnly':True})
 print('isolated indicator build only',result['productTree'],result['endJST'],flush=True)
if __name__=='__main__':main()
