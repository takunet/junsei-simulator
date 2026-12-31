"""Isolated B16 three-source build only. No browser, merge, publish, or Git write."""
from pathlib import Path
from html.parser import HTMLParser
import os,base64,itertools,shutil,subprocess as sp,datetime,re
from utilities import *
D=Path(__file__).resolve().parent;S=D/'source';NOW=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
CH='src/jun-trade-connected.html';E='src/jun-finance-lifecycle-engine.js';H='src/v5-finance-host.js';C='src/jun-finance-channel.js';SOURCES={CH,E,H}
ACT=b';globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withFinance(s=>{JunTradeV5Host.validateIntegrated(JunTrade,s);return true});'
class Scripts(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.inScript=False;self.cur='';self.s=[];self.ids=[]
 def handle_starttag(self,t,a):
  if t=='script':self.inScript=True;self.cur=''
  if 'id' in dict(a):self.ids.append(dict(a)['id'])
 def handle_data(self,x):
  if self.inScript:self.cur+=x
 def handle_endtag(self,t):
  if t=='script':self.s.append(self.cur);self.inScript=False
def reverse(old,new,ledger):
 r=read(ledger);assert sha(old)==r['oldSHA'] and sha(new)==r['newSHA'];p=new
 for x in reversed(r['ops']):
  b=base64.b64decode(x['new']);a=base64.b64decode(x['old']);i=x['newOffset'];assert p[i:i+len(b)]==b;p=p[:i]+a+p[i+len(b):]
 assert p==old;f=old
 for x in reversed(r['ops']):
  b=base64.b64decode(x['new']);a=base64.b64decode(x['old']);i=x['oldOffset'];assert f[i:i+len(a)]==a;f=f[:i]+b+f[i+len(a):]
 assert f==new;return dict(oldSHA=sha(old),newSHA=sha(new),inverseOps=len(r['ops']))
def replacement_pairs(old,new,on):
 p=[(old[E],new[E]),(old[H],new[H])]
 if on:p.append((base64.b64encode(old[CH]),base64.b64encode(new[CH])))
 return p
def project(data,pairs):
 outputs=[]
 for seq in itertools.permutations(pairs):
  x=data
  for a,b in seq:assert x.count(a)==1;x=x.replace(a,b,1)
  y=x
  for a,b in reversed(seq):assert y.count(b)==1;y=y.replace(b,a,1)
  assert y==data;outputs.append((len(x),sha(x)))
 assert len(set(outputs))==1;return x
def test_sources(R,old,new):
 assert old[CH].count(old[E])==new[CH].count(new[E])==1
 b=Scripts();a=Scripts();b.feed(old[CH].decode());a.feed(new[CH].decode());assert len(a.s)==len(b.s)==8
 assert [i for i in range(8) if a.s[i]!=b.s[i]]==[0,6,7]
 assert len(a.ids)==len(set(a.ids)) and set(a.ids)-set(b.ids)=={'regularReleaseNews','regularReleasePair','calSeriesHint'} and set(b.ids)<=set(a.ids)
 assert set(re.findall(rb'(?:src|href)="([^"]+)"',old[CH]))==set(re.findall(rb'(?:src|href)="([^"]+)"',new[CH]))
 t=R/'pure';t.mkdir()
 for n in ['old-engine.js','candidate-engine.js','old-host.js','candidate-host.js','old-child.html','candidate-child.html','test-b16.cjs','test-ui-b16.cjs']:cp(S/n,t/n)
 for i,s in enumerate(a.s):
  f=t/f'child-embedded-{i}.js';f.write_text(s);sp.run(['node','--check',str(f)],check=True,timeout=30)
 for p in ['candidate-engine.js','candidate-host.js']:sp.run(['node','--check',str(t/p)],check=True,timeout=30)
 out={}
 for name,receipt in [('test-b16.cjs','pure-result.json'),('test-ui-b16.cjs','ui-result.json')]:
  doc=json.loads(sp.check_output(['node',name],cwd=t,timeout=240));assert doc==read(S/receipt);out[name]=doc
 neg=sp.run(['node','test-ui-b16.cjs'],cwd=t,env={**os.environ,'B16_PRIOR_NEGATIVE':'1'},stdout=sp.PIPE,stderr=sp.STDOUT,timeout=40);assert neg.returncode!=0 and b'async related close must not restore calendar focus' in neg.stdout;out['oldR1Negative']=True
 return out
def main():
 assert os.environ.get('GITHUB_ACTIONS')=='true';bind=read(D/'binding.json');assert bind['bound'] and os.environ['B16_BASE_COMMIT']==bind['officialCommit']
 base=read(S/'base-map.json');assert len(base)==bind['officialLeaves'] and tree(base)==bind['officialTree']
 for n,h in bind['diagnosticInputsSHA256'].items():assert sha((D/n).read_bytes())==h,n
 B=Path(os.environ['B16_BASE']).resolve();R=Path(os.environ['B16_BUILD']).resolve();assert R!=B and R not in B.parents and B not in R.parents and not R.exists() and shutil.disk_usage(R.parent).free>=2*1024**3
 fs={n:B/n for n in base};assert set(sp.check_output(['git','ls-files','-z'],cwd=B).decode().split(chr(0)))-{''}==set(base);assert all(f.is_file() and not f.is_symlink() and bool(f.stat().st_mode&0o111)==(base[n]['mode']=='100755') for n,f in fs.items());actual={n:meta(f,base[n]['mode']) for n,f in fs.items()};assert actual==base
 # Build-only: cabinet-show-smoke requires Playwright and CABINET_BASE.
 # Do not execute it here; retain actual cabinet actions in actual/normal CI.
 sp.run(['node','--check',str(fs['scripts/cabinet-show-smoke.cjs'])],check=True,timeout=30)
 m0,web0=web(B);oldWeb=verify_web(B,m0,web0);rt0=runtime_path(B);raw0=(B/rt0).read_bytes();assert sha(raw0)==bind['baseRuntimeSHA256'] and len(raw0)==bind['baseRuntimeBytes'];assert m0['offlineSha256']==m0['roundTripSha256']==bind['baseStandaloneSHA256'] and m0['bytes']==bind['baseStandaloneBytes'];assert base['web-manifest.json']['sha256']==bind['baseManifestSHA256']
 names={E:('engine','js'),CH:('child','html'),H:('host','js')};old={p:fs[p].read_bytes() for p in SOURCES};new={p:(S/f'candidate-{k}.{ext}').read_bytes() for p,(k,ext) in names.items()}
 guard={p:reverse(old[p],new[p],S/(names[p][0]+'-reverse.json')) for p in SOURCES}
 projected=project(raw0,replacement_pairs(old,new,True));assert len(projected)==bind['expectedRuntimeBytes']<=CAP and sha(projected)==bind['expectedRuntimeSHA256'];assert m0['bytes']+len(projected)-len(raw0)==bind['expectedSingleBytes']
 R.mkdir();e=R/'evidence';e.mkdir();write(e/'verified-base-all-blobs.json',actual);write(e/'source-guard-proof.json',guard);cp(D/'binding.json',e/'binding.json');write(e/'node-proof.json',test_sources(R,old,new))
 result={'startJST':NOW(),'officialBaseCommit':bind['officialCommit'],'baseTree':bind['officialTree'],'officialFiles':len(base),'sourceGuard':guard,'nodeAssertionsExact':True,'sourceOnlyThree':True,'cabinetShowSmokeExecuted':False,'cabinetShowSyntaxOnly':True,'fullBaseByteSHAAndBlobExact':True,'scope':'isolated B16 source-only product build, no browser or publication','modes':{}};reports={};raws={};singles={};manifests={}
 for mode,target,finance in [('old-on',False,True),('old-off',False,False),('new-on',True,True),('new-off',True,False)]:
  d=R/mode;d.mkdir()
  for n0,f in fs.items():cp(f,d/n0)
  expected=new if target else old
  for p,x in expected.items():(d/p).write_bytes(x)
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
   assert all(data.count(expected[x])==1 for x in (E,H)) and all(data.count(fs[x].read_bytes())==1 for x in ('src/onomichi_campus.js','src/game_center.js')) and data.count(ACT)==int(finance)
   if finance:assert data.count(base64.b64encode(expected[CH]))==data.count(fs[C].read_bytes())==1
   else:assert b"const junTradeConnectedDocument = '';" in data and base64.b64encode(new[CH]) not in data and base64.b64encode(old[CH]) not in data and fs[C].read_bytes() not in data
  if mode=='old-on':assert raw==raw0 and v['webSHA256']==oldWeb and sha(single)==m0['offlineSha256'] and len(single)==m0['bytes']
  if mode=='old-off':assert v['runtimeSHA256']==bind['baseOffRuntimeSHA256'] and v['singleSHA256']==bind['baseOffStandaloneSHA256'] and v['webSHA256']['web-manifest.json']==bind['baseOffManifestSHA256'] and len(v['webSHA256'])==46
  if mode in ('new-on','new-off'):
   ref='old-on' if finance else 'old-off';pairs=replacement_pairs(old,new,finance);assert project(raws[ref],pairs)==raw and project(singles[ref],pairs)==single
   if finance:
    assert raw==projected and len(single)==bind['expectedSingleBytes'] and sha(raw)==bind['expectedRuntimeSHA256']
    newMap=dict(base);valid=set(v['webSHA256']);assert len(valid)==46
    for x in web0-valid:newMap.pop(x)
    for x in valid|SOURCES:newMap[x]=meta((w if x in valid else d)/x,base.get(x,{'mode':'100644'})['mode'])
    changed={x for x in newMap.keys()|base.keys() if newMap.get(x)!=base.get(x)};assert len(newMap)==len(base)==bind['officialLeaves'] and changed==SOURCES|{v['runtimePath'],rt0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'} and len(changed)==9 and sum(newMap.get(x)==base.get(x)for x in base)==len(base)-8
    paths={x:{'status':'removed','oldBlob':base[x]['blob']} if x not in newMap else {'status':'changed' if x in base else 'added','artifactPath':'product/'+x,**newMap[x]} for x in sorted(changed)}
    for x,z in paths.items():
     if z['status']!='removed':cp((w if x in valid else d)/x,e/z['artifactPath']);assert meta(e/z['artifactPath'],z['mode'])==newMap[x]
    write(e/'candidate-all-blobs.json',newMap);write(e/'proposed-release-tree.json',{'officialBase':bind['officialCommit'],'officialTree':bind['officialTree'],'proposedOnlyTree':tree(newMap),'existingFiles':len(base),'proposedFiles':len(newMap),'paths':paths,'officialGitChanged':False});result.update({'productTree':tree(newMap),'changedOnly':sorted(changed),'onAllSixOrdersInverseExact':True})
   else:result['offBothOrdersInverseExact']=True;result['offExcludesConnectedUIChannelActivation']=True
  reports[mode]=v;raws[mode]=raw;singles[mode]=single;manifests[mode]=m;result['modes'][mode]=v;cp(w/'web-manifest.json',e/(mode+'-web-manifest.json'));print(mode,v['runtimeBytes'],v['singleSHA256'],flush=True)
 assert all(meta(f,base[n0]['mode'])==base[n0] for n0,f in fs.items());result['originalAllLeavesStillExact']=True;result['endJST']=NOW();write(e/'product-proof.json',result);files={f.relative_to(e).as_posix():{'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())} for f in sorted(e.rglob('*')) if f.is_file()};write(e/'artifact-manifest.json',{'files':files,'productTree':result['productTree'],'officialBase':bind['officialCommit'],'buildOnly':True});print('B16 isolated build-only',result['productTree'],result['endJST'],flush=True)
if __name__=='__main__':main()
