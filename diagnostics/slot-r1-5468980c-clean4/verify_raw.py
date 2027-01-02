"""Independent exact raw scope verification; no browser, build, or Git operation."""
from pathlib import Path
import json,sys,zipfile,re
from admission import D,J,H,MAIN,SCOPES,PROOF,maps,SOURCE,OFFICIAL,SOURCE_NEXT,conditional_tree
from exact_common import tree,web,inverse_web,one,obj
from build_clean import cmds

def verify(scope,root,fullweb=None,shared=None):
 assert scope in SCOPES and not (root/'STOP.json').exists();phase,mode=scope.split('-');rootm,webm,formal=maps(scope);m=PROOF['modes'][mode];rc=J(root/'receipt.json');p=J(root/'mode-proof.json');ad=J(root/'admission.json');assert rc['scope']==p['scope']==ad['scope']==scope and rc['main']==p['main']==ad['main']==MAIN and rc['actual']is p['actual']is p['actualBuildOnly']is True and rc['actualBrowser']is p['actualBrowser']is False and rc['releaseApproved']is p['releaseApproved']is ad['releaseApproved']is False and rc['freshOfficialAfter']is p['freshOfficialAfter']is True and ad['attempt']==1 and ad['buildOnly']is True and ad['inputLeaves']==438 and ad['inputTree']==tree(SOURCE_NEXT if phase=='next'else OFFICIAL) and p['admission']==ad
 assert ad['diagnosticTree']==conditional_tree(J(D/'approval.json')) and re.fullmatch('[0-9a-f]{40}',ad['diagnosticHead'])
 assert p['actualRootMap438']==rootm and p['actualWeb46Map']==webm and p['actualFormalMap438']==formal and p['rootTree']==rc['rootTree']==tree(rootm) and p['formalTree']==rc['formalTree']==tree(formal) and p['sourceAnchorForwardOrInverseExact']is True
 assert rc['startJST']==p['startJST']<=p['endJST']<=rc['endJST'];commands=J(root/'commands.json');assert len(commands)==9 and all(t['exit']==0 and t['startJST']<=t['endJST'] and t['freeBefore']>=512*1024**2 and t['freeAfter']>=512*1024**2 for t in commands);assert all(commands[i]['endJST']<=commands[i+1]['startJST']for i in range(len(commands)-1));o=Path(commands[-2]['argv'][-1]);assert [t['argv']for t in commands]==cmds(o);assert H((root/'build.log').read_bytes())==p['buildLogSHA']
 expOther=maps(('old'if phase=='next'else'next')+'-'+mode)[1];expectedShared={n:v for n,v in webm.items()if expOther.get(n)==v};expectedUnique=sorted(set(webm)-set(expectedShared));assert len(expectedShared)==41 and len(expectedUnique)==5 and p['shared41']==expectedShared and p['unique5']==expectedUnique
 zpath=root/rc['archive'];assert zpath.name==f'Slot-R1-5468980c-{scope}-actual-compact.zip' and zpath.stat().st_size==rc['bytes'] and H(zpath.read_bytes())==rc['sha256']
 with zipfile.ZipFile(zpath)as z:
  names=z.namelist();assert z.testzip()is None and len(names)==len(set(names))==rc['CRCEntries'];ix=json.loads(z.read('payload-index.json'));assert ix['scope']==scope and ix['actual']is True and ix['shared41']==expectedShared and ix['standaloneAliases']==['index.html','junsei-simulator.html'];required={'web/'+n for n in expectedUnique}|{'standalone/index.html','source/'+SOURCE,'mode-proof.json','build.log','commands.json','admission.json'};assert set(ix['payloads'])==required and set(names)==required|{'payload-index.json'} and len(required)==rc['payloadSHA'];assert all(H(z.read(n))==v['sha256']and len(z.read(n))==v['bytes'] and obj('blob',z.read(n))==v['blob']for n,v in ix['payloads'].items())
  for n in ['mode-proof.json','commands.json','admission.json','build.log']:assert z.read(n)==(root/n).read_bytes()
  st=z.read('standalone/index.html');source=z.read('source/'+SOURCE);assert obj('blob',source)==formal[SOURCE]['blob'] and H(source)==formal[SOURCE]['sha256'] and obj('blob',st)==rootm['index.html']['blob']==rootm['junsei-simulator.html']['blob']
  if fullweb is not None:read=lambda n:(fullweb/n).read_bytes()
  else:
   assert shared is not None and shared.is_dir();read=lambda n:z.read('web/'+n)if n in expectedUnique else(shared/n).read_bytes()
  assert all(H(read(n))==v['sha256']and len(read(n))==v['bytes']and obj('blob',read(n))==v['blob']for n,v in webm.items())
  mm,ns=web(read);ss,rt,r=inverse_web(read,mm);assert len(ns)==46 and ss==st and rt==p['runtimePath'] and r==z.read('web/'+rt) and H(r)==rc['runtimeSHA']==p['runtimeSHA']==m[phase+'RuntimeSHA'] and H(st)==rc['standaloneSHA']==p['standaloneSHA']==m[phase+'StandaloneSHA']
  a=J(D/'film-anchor.json');x,y=(a['old'].encode(),a['new'].encode())if phase=='old'else(a['new'].encode(),a['old'].encode());other='next'if phase=='old'else'old';assert H(one(r,x,y))==m[other+'RuntimeSHA']and H(one(st,x,y))==m[other+'StandaloneSHA']
 if fullweb is None:
  manifest=J(root/'artifact-manifest.json');driver=J(root/'driver-exit.json');assert manifest['scope']==driver['scope']==scope and manifest['driverExitCode']==driver['exitCode']==0 and driver['main']==MAIN and driver['postMainMismatch']is False and driver['diagnosticTree']==ad['diagnosticTree'] and driver['rawIndependentReview']=='PENDING_NOT_PASS' and manifest['releaseApproved']is driver['releaseApproved']is False
  files={k.relative_to(root).as_posix():k for k in root.rglob('*')if k.is_file()and k.name!='artifact-manifest.json'};assert set(files)==set(manifest['files']) and all(not k.is_symlink()for k in root.rglob('*')) and all(H(f.read_bytes())==manifest['files'][n]['sha256']and f.stat().st_size==manifest['files'][n]['bytes']for n,f in files.items())
 return {'scope':scope,'actualBuildOnly':True,'actualBrowser':False,'freshRoot438Exact':True,'web46SRIAndInverseExact':True,'formalTree':tree(formal),'crc':rc['CRCEntries'],'sha':rc['payloadSHA'],'shared41':True,'releaseApproved':False}
if __name__=='__main__':
 if sys.argv[1:]==['--self-test']:
  try:verify('old-on',D/'__absent__')
  except (AssertionError,FileNotFoundError):print('STATIC missing raw rejected');sys.exit(0)
  raise AssertionError('missing raw accepted')
 assert len(sys.argv)==5 and sys.argv[1] in ('--scope-local','--scope-preserved');a,s,p,w=sys.argv[1:];print(json.dumps(verify(s,Path(p),fullweb=Path(w)if a=='--scope-local'else None,shared=Path(w)if a=='--scope-preserved'else None)))
