"""Build-only runner for the now-pending official 436-leaf base.
No remote, writes to checkout or Git, browser, CI launch or publish.
Receipts and separate GO are mandatory; refusing to execute is intentional.
"""
import os,sys,subprocess as sp,base64,datetime,shutil,re,json,itertools
from pathlib import Path
from utilities import *
D=Path(__file__).resolve().parents[1];inputs=D/'input';S=D/'calendar-nav-fix-369'/'candidate'/'src'
E,H,C,CH='src/jun-finance-lifecycle-engine.js','src/v5-finance-host.js','src/jun-trade-connected.html','src/jun-finance-channel.js'
SOURCE={E,H,C};ACT=b'\n;globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withFinance(s=>{JunTradeV5Host.validateIntegrated(JunTrade,s);return true});\n'
COMMIT='bea1034995aba3757af7536ba0ca4979b4f42c41';TREE='40add353ffc00660754cd8fb185ef9ec5b392fd8'
def now():return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
def pathmap(doc):return {x['path']:{'mode':x['mode'],'blob':x['sha'],'bytes':x['size']} for x in doc['tree'] if x['type']=='blob'}
def transform(raw,pairs):
 results=[]
 for order in itertools.permutations(pairs):
  x=raw
  for a,b in order:
   assert x.count(a)==1,(a[:45],x.count(a));x=x.replace(a,b,1)
  y=x
  for a,b in reversed(order):
   assert y.count(b)==1;y=y.replace(b,a,1)
  assert y==raw;results.append((len(x),sha(x)))
 assert len(set(results))==1;return x
def off(raw,child,channel):
 # Include actual enclosing delimiters, not free-standing empty replacement.
 triples=[(ACT,b''),(channel,b''),(base64.b64encode(child),b'')]
 assert all(raw.count(x)==1 for x,_ in triples)
 x=raw
 for a,b in triples:x=x.replace(a,b,1)
 assert x.count(b"const junTradeConnectedDocument = '';")==1
 return x
def main():
 assert os.environ.get('FX369_NAV_OFFICIAL_FOUR_BUILD_GO')=='root-authorized-before-execution'
 assert len(sys.argv)==4
 base=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();receipt=read(Path(sys.argv[3]))
 assert receipt['officialRebindApproved'] is True and receipt['commit']==COMMIT and receipt['tree']==TREE and receipt['leaves']==436
 assert receipt['pages']['run']==53107499929 and receipt['pages']['success']==3
 assert receipt['mainCI']['run']==53107501413 and receipt['mainCI']['success']==19
 assert receipt['http46Exact'] is True and receipt['roots3Exact'] is True and receipt['singleInverseExact'] is True
 assert base.is_dir() and out.parent.is_dir() and out not in base.parents and base not in out.parents and not out.exists()
 assert shutil.disk_usage(out.parent).free>=3*1024**3
 begin=now();oldMap=pathmap(read(inputs/'tree-arc.json'));assert len(oldMap)==436 and tree(oldMap)==TREE
 # The SHA-1 blobs come from an independent pinned Git tree, SHA-256 values
 # from actual file bytes. Check every mode before building.
 names={p.relative_to(base).as_posix() for p in base.rglob('*') if p.is_file() and '.git' not in p.relative_to(base).parts}
 assert names==set(oldMap),sorted(names^set(oldMap))[:20]
 checked={}
 for p,v in oldMap.items():
  f=base/p;assert f.is_file() and not f.is_symlink() and bool(f.stat().st_mode&0o111)==(v['mode']=='100755'),p
  b=meta(f,v['mode']);assert all(b[k]==val for k,val in v.items()),p
  checked[p]=b
 assert tree(checked)==TREE
 M,n0=web(base);web0=verify_web(base,M,n0);rt0=runtime_path(base);raw0=(base/rt0).read_bytes();assert sha(raw0)=='a25f6beac9d0a47384a9f34f9246f788774f33a1f42f93eb5e92c5fc95e80cdb' and sha(raw0)==read(D/'evidence/static-proof.json')['arcRuntime']['sha256']
 old={p:(base/p).read_bytes() for p in SOURCE}
 new={p:(S/Path(p).name).read_bytes() for p in SOURCE}
 t367=read(D/'calendar-nav-fix-369/proof/official-three-source-map.json')
 for p in SOURCE:assert meta(inputs/'old'/Path(p).name,oldMap[p]['mode'])==checked[p] and all(meta(S/Path(p).name,t367[p]['mode'])[k]==v for k,v in t367[p].items())
 guards={p:{'old':checked[p], 'new':meta(S/Path(p).name,t367[p]['mode'])} for p in sorted(SOURCE)}
 pairs=[(old[E],new[E]),(old[H],new[H]),(base64.b64encode(old[C]),base64.b64encode(new[C]))]
 channel=(base/CH).read_bytes();assert obj('blob',channel)=='dd51cadc25c8faddd69dec6f487dd1fe85a7dce4'
 oldOff=off(raw0,old[C],channel);newOn=transform(raw0,pairs);newOff=transform(oldOff,pairs[:2]);assert off(newOn,new[C],channel)==newOff
 expected={'old-on':raw0,'old-off':oldOff,'new-on':newOn,'new-off':newOff}
 assert [(len(expected[k]),sha(expected[k])) for k in ['old-on','old-off','new-on','new-off']]==[(8061335,sha(raw0)),(7544319,'afad05af6d6fbd21a3c644d31909857be556a76dbfd2d1b945dc648f8e9c6292'),(8089467,'46fae45b9381c280144015c3e297135da7022c963676602aa0205a31866f4aad'),(7555279,'271b69f808581525dc2bffdf4f2b572f70c0f943a976fecf955deb1ed6adc3b5')]
 out.mkdir();ev=out/'evidence';ev.mkdir()
 write(ev/'binding.json',dict(receipt,officialCommit=COMMIT,officialTree=TREE,officialLeaves=436,bound=True,expectedRuntimeSHA256=sha(newOn),expectedRuntimeBytes=len(newOn)))
 write(ev/'verified-base-all-blobs.json',checked);write(ev/'source-guard-proof.json',guards)
 pure=D/'calendar-nav-fix-369/proof'
 actual=read(pure/'pure-b16-result.json');accepted=read(D/'pure-check/test-b16.cjs.out.json');accepted['childSHA']=sha(new[C]);assert actual==accepted;cp(pure/'pure-b16-result.json',ev/'pure-b16-result.json')
 doc=read(pure/'candidate-ui.stdout');assert doc['pass'] and doc['readOnlyBusyNavigation'] and doc['zeroOrderOrStorageCalls'];cp(pure/'candidate-ui.stdout',ev/'ui-nav-result.json')
 prior=D/'official-four-build';oldProof=read(prior/'evidence/product-proof.json');oldProd=read(prior/'evidence/candidate-all-blobs.json')
 assert oldProof['productTree']==tree(oldProd)=='b7643a957aebd262690018932f17f96abb4ccc16' and len(oldProd)==436
 assert sha((prior/'evidence/product-proof.json').read_bytes())=='63da2c33f3be825d0cfed351e64e4050aaf1d804220d279a869eb2119bf4e1b8' and sha((prior/'evidence/candidate-all-blobs.json').read_bytes())=='61821b4fb4b5d2a049ad7b7fd24595e0903efe9312bf365ba96ecfc9802f10b9'
 nav=D/'calendar-nav-fix-369';oldChild=(nav/'baseline/src/jun-trade-connected.html').read_bytes();navPairs=[(base64.b64encode(oldChild),base64.b64encode(new[C]))]
 priorPairs=pairs[:2]+[(base64.b64encode(old[C]),base64.b64encode(oldChild))];priorOn=transform(raw0,priorPairs);assert sha(priorOn)==oldProof['modes']['new-on']['runtimeSHA256'];assert transform(priorOn,navPairs)==newOn
 priorSingle=None
 assert (nav/'proof/candidate-ui.stderr').read_bytes()==b'' and read(nav/'proof/pure-summary.json')['candidate']['UIExit']==0 and read(nav/'proof/pure-summary.json')['baseline']['UIExit']!=0
 assert b'pass 4' in (nav/'proof/ticket-order-four.txt').read_bytes() and b'pass 1' in (nav/'proof/passive-nav-unit.txt').read_bytes()
 reports={};singles={};views={};product=None;deltaPrior=None
 for key in ['old-on','old-off','new-on','new-off']:
  finance=key.endswith('-on');changed=key.startswith('new-');src=new if changed else old
  d=out/key;d.mkdir()
  for p in sorted(checked):cp(base/p,d/p)
  if changed:
   for p,b in new.items():(d/p).write_bytes(b)
  for p,v in checked.items():assert meta(d/p,v['mode'])==(guards[p]['new'] if changed and p in SOURCE else v),p
  w=d/'web-verified';env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
  if not finance:env['JUN_FREE_FINANCE']='0'
  with (ev/(key+'-build.log')).open('w') as log:
   for cmd in [['node','src/build.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]]:
    sp.run(cmd,cwd=d,env=env,stdout=log,stderr=sp.STDOUT,timeout=180,check=True)
  v,raw,single,m=mode_report(d,w);assert raw==expected[key] and v['webCount']==len(n0)==46 and m['resourceCounts']==M['resourceCounts'] and m['cardPack']==M['cardPack'] and m['staticFiles']==M['staticFiles']
  stable=lambda n:{k:x for k,x in n['generated'].items() if '/runtime-' not in k and k not in ('index.html','junsei-simulator.html','service-worker.js')}
  assert stable(M)==stable(m)
  assert {f.relative_to(d).as_posix() for f in d.rglob('*') if f.is_file() and 'web-verified' not in f.relative_to(d).parts}==set(checked)
  for p in set(checked)-SOURCE-{'index.html','junsei-simulator.html'}:assert meta(d/p,checked[p]['mode'])==checked[p],p
  for p,b in src.items():assert (d/p).read_bytes()==b
  for b in (raw,single):
   assert b.count(src[E])==b.count(src[H])==1 and b.count((base/'src/game_center.js').read_bytes())==b.count((base/'src/onomichi_campus.js').read_bytes())==1
   if finance:assert b.count(base64.b64encode(src[C]))==b.count(channel)==b.count(ACT)==1
   else:assert b.count(b"const junTradeConnectedDocument = '';")==1 and ACT not in b and channel not in b
  if key=='old-on':
   assert v['webSHA256']==web0 and v['singleSHA256']==M['offlineSha256'] and v['singleBytes']==M['bytes']
   priorSingle=transform(single,priorPairs);assert sha(priorSingle)==oldProof['modes']['new-on']['singleSHA256'];assert sha(transform(priorSingle,navPairs))=='f967d92e5725ba222add6a22c9034651db9add253ac51f80fbe95fec8e4cb1c6'
  if key=='old-off':assert off(singles['old-on'],old[C],channel)==single and v==oldProof['modes']['old-off']
  if key=='new-on':
   assert transform(singles['old-on'],pairs)==single and len(single)==42140044 and single==transform(priorSingle,navPairs)
   product=dict(checked);valid=set(v['webSHA256'])
   for p in n0-valid:product.pop(p)
   for p in valid|SOURCE:product[p]=meta((w if p in valid else d)/p,checked.get(p,{'mode':'100644'})['mode'])
   delta=sorted(p for p in product.keys()|checked.keys() if product.get(p)!=checked.get(p))
   assert set(delta)==SOURCE|{v['runtimePath'],rt0,'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'} and len(product)==436
   deltaPrior=sorted(p for p in product.keys()|oldProd.keys() if product.get(p)!=oldProd.get(p))
   assert len(deltaPrior)==7 and set(deltaPrior)=={C,oldProof['modes']['new-on']['runtimePath'],v['runtimePath'],'service-worker.js','web-manifest.json','index.html','junsei-simulator.html'}
   changePaths={p:{'status':'removed','oldBlob':checked[p]['blob']} if p not in product else {'status':'changed' if p in checked else 'added','artifactPath':'product/'+p,**product[p]} for p in delta}
   for p in delta:
    if p in product:cp((w if p in valid else d)/p,ev/'product'/p);assert meta(ev/'product'/p,product[p]['mode'])==product[p]
   write(ev/'candidate-all-blobs.json',product);write(ev/'proposed-release-tree.json',dict(officialBase=COMMIT,officialTree=TREE,proposedOnlyTree=tree(product),existingFiles=436,proposedFiles=436,paths=changePaths,officialGitChanged=False))
  if key=='new-off':assert transform(singles['old-off'],pairs[:2])==single and off(singles['new-on'],new[C],channel)==single and v==oldProof['modes']['new-off']
  reports[key]=v;singles[key]=single;views[key]=m;cp(w/'web-manifest.json',ev/(key+'-web-manifest.json'));print(now(),key,len(raw),sha(raw),flush=True)
 assert product and len(product)==436 and all(meta(base/p,v['mode'])==v for p,v in checked.items())
 proof=dict(startJST=begin,endJST=now(),officialBaseCommit=COMMIT,baseTree=TREE,officialFiles=436,fullBaseByteSHAAndBlobExact=True,nodeAssertionsExact=True,originalAllLeavesStillExact=True,sourceGuard=guards,sourceOnlyThree=True,onAllSixOrdersInverseExact=True,offBothOrdersInverseExact=True,offExcludesConnectedUIChannelActivation=True,offFromOnIndependent=True,oldNGPreserved=True,buildOnly=True,cabinetShowSmokeExecuted=False,actualBrowserPending=True,productTree=tree(product),changedOnly=delta,priorProduct=tree(oldProd),changedRelativePrior=deltaPrior,oneHTMLSourceSincePrior=True,modes=reports)
 write(ev/'product-proof.json',proof);files={f.relative_to(ev).as_posix():{'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())} for f in sorted(ev.rglob('*')) if f.is_file()};write(ev/'artifact-manifest.json',dict(files=files,productTree=proof['productTree'],officialBase=COMMIT,buildOnly=True))
 print('isolated build only:',proof['productTree'],proof['endJST'],flush=True)
if __name__=='__main__':main()

