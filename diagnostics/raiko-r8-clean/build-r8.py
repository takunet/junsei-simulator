"""Exact clean old/new R8 ON/OFF products; no browser/publication."""
from exact_common import *
import os,subprocess as sp,shutil,datetime
D=Path(__file__).resolve().parent
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
load=lambda p:json.loads(p.read_bytes())
write=lambda p,x:p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
def leaves(B):
 out={}
 for x in sp.check_output(['git','-C',str(B),'ls-tree','-rz','HEAD']).split(b'\0'):
  if x:
   k,n=x.decode().split('\t',1);mode,typ,blob=k.split();assert typ=='blob';out[n]=(mode,blob)
 return out
def pairs(x):return [(r['old'].encode(),r['new'].encode())for r in x]
def bank(m):
 rows=[n for n in m['generated'] if '/raiko-low-' in n];assert len(rows)==1;return rows[0]
def bankdata(data):
 p=b'window.__JUN_WEB_ASSETS.low=';assert data.startswith(p)and data.endswith(b';\n')
 return data[len(p):-2]
def permanent(m):return {n:v for n,v in stable(m).items()if '/raiko-low-' not in n}
def main():
 assert os.environ.get('R8_BUILD_GO')=='parent-approved-r8-exact-build-only'
 spec=load(D/'binding.json');m=load(D/'base-all-blobs.json');pin=load(D/'input-sha256.json');plan=load(D/'source-plan.json')
 B=Path(os.environ['R8_BASE']).resolve();Q=Path(os.environ['R8_DIAG']).resolve();R=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-r8-clean'
 git=lambda p,*a:sp.check_output(['git','-C',str(p),*a],text=True).strip()
 assert spec['bound'] is True and spec['officialGate']['mainCI']=={'run':52962772634,'success':19,'skipped':0,'failed':0} and spec['officialGate']['pages']=={'run':52962770952,'success':3} and spec['officialGate']['publicWeb']=={'byteGET':16,'HEADUnchanged':30,'audioRemoteGET':0}
 assert spec['officialCommit']=='a500437c3b6343ae4e69521eda26d26d03e46a72' and len(m)==413 and tree(m)==spec['officialTree']=='fbeb684a43ffb62b34cd773a55af82a7d105b7af'
 assert os.environ['R8_BASE_COMMIT']==spec['officialCommit'] and git(B,'rev-parse','HEAD')==spec['officialCommit'] and git(B,'rev-parse','HEAD^{tree}')==spec['officialTree']
 expected={n:(v['mode'],v['blob'])for n,v in m.items()};assert leaves(B)==expected and {n:meta(B/n)for n in m}==m
 assert git(Q,'rev-parse','HEAD')==os.environ['R8_HEAD'];diag=leaves(Q);prefix='diagnostics/raiko-r8-clean/'
 assert set(diag)-set(m)=={prefix+n for n in pin}|{prefix+'input-sha256.json','.github/workflows/raiko-r8-clean.yml'}
 assert all(diag.get(n)==v for n,v in expected.items()) and all(h((D/n).read_bytes())==v for n,v in pin.items())
 assert not R.exists() and shutil.disk_usage(R.parent).free>=2*1024**3
 P='src/pachinko_base.html';C='src/art/raiko103-ordinary-followup/asset-catalog.json'
 src=plan['proof']['sourceFiles'];assert set(src)=={P,'src/build.js','src/raiko_asset_catalog.js','scripts/raiko-asset-catalog.cjs',C} and C not in m
 for n,x in src.items():
  p=(D/'candidate'/n).read_bytes();assert h(p)==x.get('afterSHA',x.get('sha256')) and len(p)==x.get('afterBytes',x.get('bytes')) and h(p)==spec['sources'][n]['sha256'] and obj('blob',p)==spec['sources'][n]['blob']
  if n==C:continue
  b=(B/n).read_bytes();a=pairs(plan['anchors'][n]);assert h(b)==x['beforeSHA'] and apply(b,a)==p and revert(p,a)==b
 A=pairs(plan['anchors'][P]);g=plan['runtimeGeneratedGuardAnchor'];G=[(g['old'].encode(),g['new'].encode())]
 css=(D/'landscape-exact.css').read_bytes();p0=(B/P).read_bytes();p1=(D/'candidate'/P).read_bytes();assert h(css)==spec['landscapeSHA'] and p0.count(css)==p1.count(css)==1 and p0.index(css)==p1.index(css)
 R.mkdir();e=R/'evidence';e.mkdir();start=jst();results={};old_manifest,old_web=web(lambda n:(B/n).read_bytes());old_single,old_rt,old_runtime=inverse_web(lambda n:(B/n).read_bytes(),old_manifest)
 assert h(old_runtime)==spec['old']['on']['runtimeSHA'];assert h(apply(apply(old_runtime,A),G))==spec['projectedRuntime']['sha256']
 oldbank=bank(old_manifest);beforeLow=bankdata((B/oldbank).read_bytes())
 assert h((B/oldbank).read_bytes())==m[oldbank]['sha256'] and len(json.loads(beforeLow))==60
 for mode in ('on','off'):
  results[mode]={}
  for side in ('old','next'):
   c=R/(mode+'-'+side);w=c/'verified-web';c.mkdir()
   for n in m:cp(B/n,c/n)
   if side=='next':
    for n in src:cp(D/'candidate'/n,c/n)
   env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
   if mode=='off':env['JUN_FREE_FINANCE']='0'
   with (e/(mode+'-'+side+'-build.log')).open('w')as f:
    for cmd in [['node','src/build.js'],['node','scripts/verify.js'],['node','scripts/raiko-asset-catalog.cjs'],['node','scripts/cabinet-show-smoke.cjs'],['node','scripts/smart-ball-physical.cjs'],['node','docs/setouchi-legends/ledger.test.cjs'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]]:
     sp.run(cmd,cwd=c,env=env,stdout=f,stderr=sp.STDOUT,check=True,timeout=200)
   log=(e/(mode+'-'+side+'-build.log')).read_text();assert 'SMART_BALL_PHYSICAL_OK' in log and 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in log
   manifest,names=web(lambda n:(w/n).read_bytes());single,rt,rb=inverse_web(lambda n:(w/n).read_bytes(),manifest)
   assert single==(c/'index.html').read_bytes()==(c/'junsei-simulator.html').read_bytes() and len(rb)<8*1024**2
   for n,v in m.items():
    if n in ('index.html','junsei-simulator.html'):continue
    if side=='next' and n in src:assert meta(c/n)==spec['sources'][n]
    else:assert meta(c/n)==v,n
   if side=='next':assert meta(c/C)==spec['sources'][C]
   results[mode][side]={'runtimeSHA':h(rb),'runtimePath':rt,'runtimeBytes':len(rb),'standaloneSHA':h(single),'standaloneBytes':len(single),'manifestSHA':h((w/'web-manifest.json').read_bytes())}
   if side=='old':
    before=(manifest,names,single,rt,rb,w)
    for k in ('runtimeSHA','standaloneSHA','manifestSHA'):assert results[mode]['old'][k]==spec['old'][mode][k]
    if mode=='on':assert rt==old_rt and rb==old_runtime and single==old_single and manifest==old_manifest and all(meta(w/n)==m[n]for n in names)
    continue
   om,onames,osingle,ort,orb,ow=before
   nb,ob=bank(manifest),bank(om);nraw=(w/nb).read_bytes();oraw=(ow/ob).read_bytes();newlow=bankdata(nraw);oldlow=bankdata(oraw)
   od,nd=json.loads(oldlow),json.loads(newlow);keys=plan['proof']['newFollowupIds'];assert len(od)==60 and len(nd)==69 and list(nd)[:60]==list(od) and all(nd[k]==v for k,v in od.items()) and set(nd)-set(od)=={k+'-followup'for k in keys}
   assert h(nraw)==plan['proof']['projectedLowBankSHA'] and len(nraw)==plan['proof']['projectedLowBankBytes']
   L=[(oldlow,newlow)]
   assert apply(apply(orb,A),G)==rb==apply(apply(orb,G),A)
   assert revert(revert(rb,A),G)==orb and revert(revert(rb,G),A)==orb
   assert apply(apply(osingle,A),L)==single==apply(apply(osingle,L),A)
   assert revert(revert(single,L),A)==osingle and revert(revert(single,A),L)==osingle
   assert set(names)-{rt,nb}==set(onames)-{ort,ob} and manifest['staticFiles']==om['staticFiles'] and manifest['cardPack']==om['cardPack'] and permanent(manifest)==permanent(om)
   assert om['resourceCounts']['low']==60 and manifest['resourceCounts']=={**om['resourceCounts'],'low':69}
   assert {n for n in names&onames if (w/n).read_bytes()!=(ow/n).read_bytes()}=={'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'}
   results[mode]['inverse']={'runtimeExact':True,'standaloneExact':True,'bothOrderExact':True,'old60ExactNew9':True,'oldLowSHA':h(oraw),'newLowSHA':h(nraw),'oldLowPath':ob,'newLowPath':nb,'Web46Card29Stable':True}
   if mode=='on':
    k=spec['projectedRuntime'];assert h(rb)==k['sha256'] and len(rb)==k['bytes'] and obj('blob',rb)==k['blob']
    prod=dict(m);del prod[ort];del prod[ob]
    for n in names|set(src):prod[n]=meta((w if n in names else c)/n)
    changed={n for n in prod.keys()|m.keys()if prod.get(n)!=m.get(n)}
    assert changed==set(src)|{ort,rt,ob,nb,'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'} and len(prod)==414 and sum(prod.get(n)==v for n,v in m.items())==403
    assert {n:meta((w if n in names else c)/n)for n in prod}==prod
    paths={}
    for n in sorted(changed):
     if n not in prod:paths[n]={'status':'removed','oldBlob':m[n]['blob']}
     else:cp((w if n in names else c)/n,e/'product'/n);paths[n]={'status':'changed'if n in m else'added',**prod[n]}
    write(e/'candidate-all-blobs.json',prod)
 assert {n:meta(B/n)for n in m}==m
 rec={'scope':'R8 clean build only, no actual browser or release','startJST':start,'endJST':jst(),'baseCommit':spec['officialCommit'],'baseTree':spec['officialTree'],'productTree':tree(prod),'paths':paths,'all414':True,'unchanged403':True,'sourceFiveOnly':True,'modes':results,'allWeb46Exact':True,'originalLow60ExactNew9':True,'preservedFXPC2TideLandscapeSmartCard29R7':True,'actualRun':False}
 write(e/'base-all-blobs.json',m);write(e/'build-receipt.json',rec);write(e/'artifact-manifest.json',{p.relative_to(e).as_posix():{'bytes':p.stat().st_size,'sha256':h(p.read_bytes())}for p in e.rglob('*')if p.is_file()})
 print(json.dumps(rec,ensure_ascii=False))
if __name__=='__main__':main()
