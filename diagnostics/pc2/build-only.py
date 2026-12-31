"""PC2 source-only remote build gate. Never merges/publishes or writes Git."""
from pathlib import Path
from html.parser import HTMLParser
import os,hashlib,base64,json,shutil,subprocess as sp,datetime
from utilities import *
D=Path(__file__).resolve().parent;S=D/'source';T=D/'source-tests';NOW=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
CH='src/jun-trade-connected.html';PH='src/jun-finance-channel.js';ENGINE='src/jun-finance-lifecycle-engine.js';SOURCES={CH,PH};ACT=b';globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withFinance(s=>{JunTradeV5Host.validateIntegrated(JunTrade,s);return true});'
class Scripts(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.ins=False;self.s=[];self.cur='';self.ids=[]
 def handle_starttag(self,t,a):
  if t=='script':self.ins=True;self.cur=''
  if 'id' in dict(a):self.ids.append(dict(a)['id'])
 def handle_data(self,v):
  if self.ins:self.cur+=v
 def handle_endtag(self,t):
  if t=='script':self.s.append(self.cur);self.ins=False

def source_guard(before,after,ledger,expected):
 assert sha(before)==expected['oldSHA'] and sha(after)==expected['newSHA'] and len(before)==expected['oldBytes'] and len(after)==expected['newBytes'];steps=read(ledger);assert len(steps)==expected['patches'];f=before
 for p in steps:
  a,b=p['before'].encode(),p['after'].encode();assert a!=b and f.count(a)==1;f=f.replace(a,b,1)
 assert f==after
 for p in reversed(steps):
  a,b=p['before'].encode(),p['after'].encode();assert f.count(b)==1;f=f.replace(b,a,1)
 assert f==before;return {'beforeSHA':sha(before),'afterSHA':sha(after),'patches':len(steps),'forwardReverseExact':True}

def run_tests(root,oldch,newch,oldph,newph,engine,proof):
 b=Scripts();a=Scripts();b.feed(oldch.decode());a.feed(newch.decode());assert len(b.s)==len(a.s)==8 and [i for i in range(8) if b.s[i]!=a.s[i]]==[1,7];assert set(b.ids)<=set(a.ids) and len(a.ids)==len(set(a.ids)) and sorted(set(a.ids)-set(b.ids))==proof['newIds']
 import re
 assert set(re.findall(rb'(?:src|href)="([^"]+)"',oldch))==set(re.findall(rb'(?:src|href)="([^"]+)"',newch))
 td=root/'source-node/fx-calendar/multi-chart-pc2-candidate';td.mkdir(parents=True);(td/'scripts').mkdir();write(root/'source-node/fx-calendar/actual324/actual/fx/portrait-390.json',read(T/'fixture-account.json'));cp(engine,root/'source-node/fx-resumption/verify-source/jun-finance-lifecycle-engine.js')
 for n in ['compare-contract.js','compare-view.js','compare-ui.js','candidate-view-actual.cjs','test-rpc.cjs','test-ui.cjs','test-candidate-view.cjs']:cp(T/n,td/n)
 for n,v in [('before-child.html',oldch),('candidate-child.html',newch),('before-parent.js',oldph),('candidate-parent.js',newph)]: (td/n).write_bytes(v)
 for i,s in enumerate(a.s):
  f=td/'scripts'/f'candidate-{i:02}.js';f.write_text(s);sp.run(['node','--check',str(f)],check=True,timeout=30)
 sp.run(['node','--check',str(td/'candidate-parent.js')],check=True,timeout=30)
 result={}
 for test,expected in [('test-rpc.cjs','rpc-proof.json'),('test-ui.cjs','ui-proof.json'),('test-candidate-view.cjs','candidate-view-proof.json')]:
  got=json.loads(sp.check_output(['node',test],cwd=td,timeout=120));want=read(T/expected)
  if 'elapsedMs' in want:assert got.pop('elapsedMs')>=0;want.pop('elapsedMs')
  assert got==want,(test,got,want);result[test]=got
 return {'old6ScriptsExact':True,'oldIDsAndResourceAttrsExact':True,'newIDs':proof['newIds'],'localContractsRepeatExact':True,'tests':result}

def main():
 assert os.environ.get('GITHUB_ACTIONS')=='true';bind=read(D/'binding.json');assert bind['bound'] and os.environ['PC2_BASE_COMMIT']==bind['officialCommit'];base=read(S/'base-all-blobs.json');assert len(base)==413 and tree(base)==bind['officialTree'];proof=read(S/'source-proof-final.json')
 for n,h in bind['diagnosticInputsSHA256'].items():assert sha((D/n).read_bytes())==h,n
 B=Path(os.environ['PC2_BASE']).resolve();R=Path(os.environ['PC2_BUILD']).resolve();assert R!=B and R not in B.parents and B not in R.parents and not R.exists() and shutil.disk_usage(R.parent).free>=2*1024**3
 fs={n:B/n for n in base};assert set(sp.check_output(['git','ls-files','-z'],cwd=B).decode().split('\0'))-{''}==set(base);assert all(f.is_file() and not f.is_symlink() and bool(f.stat().st_mode&0o111)==(base[n]['mode']=='100755') for n,f in fs.items());actual={n:meta(f,base[n]['mode']) for n,f in fs.items()};assert actual==base
 m0,web0=web(B);verify_web(B,m0,web0);rt0=runtime_path(B);raw0=(B/rt0).read_bytes();assert sha(raw0)==bind['baseRuntimeSHA256'] and len(raw0)==bind['baseRuntimeBytes'];assert m0['offlineSha256']==m0['roundTripSha256']==bind['baseStandaloneSHA256'] and m0['bytes']==bind['baseStandaloneBytes'];assert base['web-manifest.json']['sha256']==bind['baseManifestSHA256']
 oldch=fs[CH].read_bytes();oldph=fs[PH].read_bytes();newch=(S/'candidate-child.html').read_bytes();newph=(S/'candidate-parent.js').read_bytes();capture=(S/'r1b-one-insertion.txt').read_bytes();assert len(capture)==98 and newch.count(capture)==1 and sha(newch.replace(read(S/'r1c-sticky-reverse.json')['after'].encode(),read(S/'r1c-sticky-reverse.json')['before'].encode(),1).replace(capture,b'',1))==proof['R1bPreviousR1aChildSHA'] and proof['R1bPriorEventOrderNegative']['priorR1aFailedOnFirstPrimaryHover'];literal=read(S/'r1c-sticky-reverse.json');assert newch.count(literal['after'].encode())==1 and sha(newch.replace(literal['after'].encode(),literal['before'].encode(),1))==proof['R1cPreviousR1bChildSHA'] and proof['R1cEightScriptsIdentical'];guard={'child':source_guard(oldch,newch,S/'child-reverse.json',proof['child']),'parent':source_guard(oldph,newph,S/'parent-reverse.json',proof['parent'])};o,n=base64.b64encode(oldch),base64.b64encode(newch);assert raw0.count(o)==raw0.count(oldph)==1;project=raw0.replace(o,n,1).replace(oldph,newph,1);assert project==raw0.replace(oldph,newph,1).replace(o,n,1) and sha(project)==bind['expectedRuntimeSHA256'] and len(project)==bind['expectedRuntimeBytes']<=CAP;assert project.replace(n,o,1).replace(newph,oldph,1)==project.replace(newph,oldph,1).replace(n,o,1)==raw0;assert m0['bytes']+len(project)-len(raw0)==bind['expectedSingleBytes']
 for n0,h in bind['preservedSources'].items():assert base[n0]['sha256']==h
 R.mkdir();e=R/'evidence';e.mkdir();write(e/'verified-base-all-blobs.json',actual);write(e/'source-guard-proof.json',guard);cp(D/'binding.json',e/'binding.json');tests=run_tests(R,oldch,newch,oldph,newph,fs[ENGINE],proof);write(e/'node-proof.json',tests)
 result={'startJST':NOW(),'officialBaseCommit':bind['officialCommit'],'baseTree':bind['officialTree'],'officialFiles':413,'sourceGuard':guard,'nodeAssertionsExact':True,'sourceOnlyTwo':True,'fullBaseByteSHAAndBlobExact':True,'scope':'isolated PC2 source-only product build, no browser or publication','modes':{}};reports={};
 for mode,target,finance in [('off-original',False,False),('on',True,True),('off',True,False)]:
  d=R/mode;d.mkdir()
  for n0,f in fs.items():cp(f,d/n0)
  if target:(d/CH).write_bytes(newch);(d/PH).write_bytes(newph)
  expected={CH:newch if target else oldch,PH:newph if target else oldph};assert {f.relative_to(d).as_posix()for f in d.rglob('*')if f.is_file()}==set(base)
  for n0 in base:
   if n0 in expected:assert (d/n0).read_bytes()==expected[n0]
   else:assert meta(d/n0,base[n0]['mode'])==base[n0],n0
  w=d/'web-verified';env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
  if not finance:env['JUN_FREE_FINANCE']='0'
  with (e/(mode+'-build.log')).open('w') as log:
   for cmd in (['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):sp.run(cmd,cwd=d,env=env,stdout=log,stderr=sp.STDOUT,check=True,timeout=160)
  v,raw,single,m=mode_report(d,w);assert m['resourceCounts']==m0['resourceCounts'] and m['cardPack']==m0['cardPack'] and m['staticFiles']==m0['staticFiles'];stable=lambda q:{k:x for k,x in q['generated'].items() if '/runtime-' not in k and k not in ('index.html','junsei-simulator.html','service-worker.js')};assert stable(m)==stable(m0)
  assert {f.relative_to(d).as_posix() for f in d.rglob('*') if f.is_file() and 'web-verified' not in f.relative_to(d).parts}==set(base)
  for n0 in set(base)-SOURCES-{'index.html','junsei-simulator.html'}:assert meta(d/n0,base[n0]['mode'])==base[n0],n0
  for n0,x in expected.items():assert (d/n0).read_bytes()==x
  for data in (raw,single):
   assert all(data.count(fs[x].read_bytes())==1 for x in (ENGINE,'src/v5-finance-host.js','src/onomichi_campus.js','src/game_center.js')) and data.count(ACT)==int(finance)
   if finance:assert data.count(n)==data.count(newph)==1
   else:assert b"const junTradeConnectedDocument = '';" in data and n not in data and o not in data and newph not in data and oldph not in data
  if mode=='off-original':assert v['runtimeSHA256']==bind['baseOffRuntimeSHA256'] and v['singleSHA256']==bind['baseOffStandaloneSHA256'] and v['webSHA256']['web-manifest.json']==bind['baseOffManifestSHA256'] and len(v['webSHA256'])==46
  elif mode=='on':
   ur=raw.replace(n,o,1).replace(newph,oldph,1);us=single.replace(n,o,1).replace(newph,oldph,1);assert ur==raw.replace(newph,oldph,1).replace(n,o,1)==raw0;assert us==single.replace(newph,oldph,1).replace(n,o,1) and sha(us)==m0['offlineSha256'] and len(us)==m0['bytes'] and obj('blob',us)==m0['offlineGitBlobSha1'];assert len(raw)==bind['expectedRuntimeBytes'] and sha(raw)==bind['expectedRuntimeSHA256'] and len(single)==bind['expectedSingleBytes'];new=dict(base);valid=set(v['webSHA256']);assert len(valid)==46
   for x in web0-valid:new.pop(x)
   for x in valid|SOURCES:new[x]=meta((w if x in valid else d)/x,base.get(x,{'mode':'100644'})['mode'])
   changed={x for x in new.keys()|base.keys() if new.get(x)!=base.get(x)};assert len(new)==len(base)==413 and changed==SOURCES|{v['runtimePath'],rt0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'} and len(changed)==8 and sum(new.get(x)==base.get(x)for x in base)==406
   paths={x:{'status':'removed','oldBlob':base[x]['blob']} if x not in new else {'status':'changed' if x in base else 'added','artifactPath':'product/'+x,**new[x]} for x in sorted(changed)}
   for x,z in paths.items():
    if z['status']!='removed':cp((w if x in valid else d)/x,e/z['artifactPath']);assert meta(e/z['artifactPath'],z['mode'])==new[x]
   write(e/'candidate-all-blobs.json',new);write(e/'proposed-release-tree.json',{'officialBase':bind['officialCommit'],'officialTree':bind['officialTree'],'proposedOnlyTree':tree(new),'existingFiles':413,'proposedFiles':413,'paths':paths,'officialGitChanged':False});result.update({'productTree':tree(new),'changedOnly':sorted(changed),'onInverseExact':True,'bothInverseOrdersExact':True});v.update({'runtimeInverseSHA':sha(ur),'standaloneInverseSHA':sha(us)})
  else:
   q=reports['off-original'];ref=R/'off-original';assert v==q and raw==(ref/'web-verified'/q['runtimePath']).read_bytes() and single==(ref/'index.html').read_bytes();assert all((w/x).read_bytes()==(ref/'web-verified'/x).read_bytes() for x in v['webSHA256']);result.update({'offExactReleasedAncestor':True,'offExcludesBothConnectedSources':True})
  reports[mode]=v;result['modes'][mode]=v;cp(w/'web-manifest.json',e/(mode+'-web-manifest.json'));print(mode,v['runtimeBytes'],v['singleSHA256'],flush=True)
 assert all(meta(f,base[n0]['mode'])==base[n0] for n0,f in fs.items());result['original413StillExact']=True;result['endJST']=NOW();write(e/'product-proof.json',result);files={f.relative_to(e).as_posix():{'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())} for f in sorted(e.rglob('*')) if f.is_file()};write(e/'artifact-manifest.json',{'files':files,'productTree':result['productTree'],'officialBase':bind['officialCommit'],'buildOnly':True});print('PC2 isolated build-only',result['productTree'],result['endJST'],flush=True)
if __name__=='__main__':main()
