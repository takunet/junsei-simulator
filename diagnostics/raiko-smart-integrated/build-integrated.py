"""Isolated clean two-source exact build, no browser or publication in this stage.
Each ON/OFF old and next is independently built from the official tree.
Never copy a singleton generated runtime/index or mix its manifests.
"""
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
def main():
 assert os.environ.get('INTEGRATED_BUILD_GO')=='parent-approved-raiko-smart-exact-build-only'
 spec=load(D/'binding.json');m=load(D/'base-all-blobs.json');pin=load(D/'input-sha256.json')
 B=Path(os.environ['INTEGRATED_BASE']).resolve();Q=Path(os.environ['INTEGRATED_DIAG']).resolve();R=Path(os.environ['RUNNER_TEMP']).resolve()/'raiko-smart-integrated'
 git=lambda p,*a:sp.check_output(['git','-C',str(p),*a],text=True).strip()
 assert spec['officialCommit']=='23560faa69133fd7e8e375b1d21c047f5d395329' and len(m)==413 and tree(m)==spec['officialTree']=='ae4a6443a46f79a41d2f9a57ac95a1f6275c2866'
 assert os.environ['INTEGRATED_BASE_COMMIT']==spec['officialCommit'] and git(B,'rev-parse','HEAD')==spec['officialCommit'] and git(B,'rev-parse','HEAD^{tree}')==spec['officialTree']
 expected={n:(v['mode'],v['blob'])for n,v in m.items()};assert leaves(B)==expected and {n:meta(B/n)for n in m}==m
 assert git(Q,'rev-parse','HEAD')==os.environ['INTEGRATED_HEAD']
 diag=leaves(Q);prefix='diagnostics/raiko-smart-integrated/'
 extra=set(diag)-set(m);assert extra=={prefix+n for n in pin}|{prefix+'input-sha256.json','.github/workflows/raiko-smart-integrated-build.yml'}
 assert all(diag.get(n)==v for n,v in expected.items()) and all(h((D/n).read_bytes())==v for n,v in pin.items())
 assert not R.exists() and shutil.disk_usage(R.parent).free>=2*1024**3
 P='src/pachinko_base.html';S='src/game_center.js';p0=(B/P).read_bytes();p1=(D/'pachinko_base.candidate.txt').read_bytes();s0=(B/S).read_bytes();s1=(D/'game_center.candidate.js').read_bytes()
 A=source_projection(p0,p1,load(D/'source-plan.json'));C=[((D/a).read_bytes(),(D/b).read_bytes())for a,b in [('drawSmart.original.js.txt','drawSmart.candidate.js.txt'),('input-r1-original.txt','input-r3-candidate.txt')]]
 assert apply(s0,C)==s1 and revert(s1,C)==s0
 for k,a,b in [('sourceR7',p0,p1),('sourceSmart',s0,s1)]:assert h(a)==spec[k]['beforeSHA'] and h(b)==spec[k]['afterSHA'] and obj('blob',b)==spec[k]['afterBlob']
 css=(D/'landscape-exact.css').read_bytes();assert p0.count(css)==p1.count(css)==1 and p0.index(css)==p1.index(css) and h(css)==spec['landscapeSHA']
 tide=lambda t:t[t.index(b'    const drawMedal ='):t.index(b'    const drawSmart')];assert tide(s0)==tide(s1) and h(tide(s0))==spec['tideRegionSHA']
 R.mkdir();e=R/'evidence';e.mkdir();start=jst();results={};old_manifest,old_web=web(lambda n:(B/n).read_bytes());old_single,old_rt,old_runtime=inverse_web(lambda n:(B/n).read_bytes(),old_manifest)
 assert h(old_runtime)==spec['runtime']['old']['sha'] and apply(apply(old_runtime,A),C)==apply(apply(old_runtime,C),A)
 for mode in ('on','off'):
  results[mode]={}
  for side in ('old','next'):
   c=R/(mode+'-'+side);w=c/'verified-web';c.mkdir()
   for n in m:cp(B/n,c/n)
   if side=='next':(c/P).write_bytes(p1);(c/S).write_bytes(s1)
   env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
   if mode=='off':env['JUN_FREE_FINANCE']='0'
   with (e/(mode+'-'+side+'-build.log')).open('w')as f:
    for cmd in [['node','src/build.js'],['node','scripts/verify.js'],['node','scripts/smart-ball-physical.cjs'],['node','docs/setouchi-legends/ledger.test.cjs'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]]:
     sp.run(cmd,cwd=c,env=env,stdout=f,stderr=sp.STDOUT,check=True,timeout=200)
   log=(e/(mode+'-'+side+'-build.log')).read_text();assert 'SMART_BALL_PHYSICAL_OK' in log and 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in log
   manifest,names=web(lambda n:(w/n).read_bytes());single,rt,rb=inverse_web(lambda n:(w/n).read_bytes(),manifest)
   assert single==(c/'index.html').read_bytes()==(c/'junsei-simulator.html').read_bytes() and len(rb)<8*1024**2
   for n,v in m.items():
    if n in ('index.html','junsei-simulator.html'):continue
    if side=='next' and n in (P,S):assert (c/n).read_bytes()==(p1 if n==P else s1)
    else:assert meta(c/n)==v,n
   results[mode][side]={'runtimeSHA':h(rb),'runtimePath':rt,'runtimeBytes':len(rb),'standaloneSHA':h(single),'standaloneBytes':len(single),'manifestSHA':h((w/'web-manifest.json').read_bytes())}
   if side=='old':
    before=(manifest,names,single,rt,rb,w)
    if mode=='on':assert rt==old_rt and rb==old_runtime and single==old_single and manifest==old_manifest and all(meta(w/n)==m[n]for n in names)
    continue
   om,onames,osingle,ort,orb,ow=before
   for prior,changed in [(orb,rb),(osingle,single)]:
    assert apply(apply(prior,A),C)==changed==apply(apply(prior,C),A)
    assert revert(changed,C)==apply(prior,A) and revert(changed,A)==apply(prior,C)
    assert revert(revert(changed,A),C)==prior==revert(revert(changed,C),A)
   smart=spec['runtime']['smart'];oldS=load(D/'r3-source-proof.json')['modes'][mode]
   assert h(revert(rb,A))==oldS['next']['runtimeSHA'] and h(revert(single,A))==oldS['next']['standaloneSHA']
   assert set(names)-{rt}==set(onames)-{ort} and manifest['staticFiles']==om['staticFiles'] and manifest['cardPack']==om['cardPack'] and manifest['resourceCounts']==om['resourceCounts'] and stable(manifest)==stable(om)
   assert {n for n in names&onames if (w/n).read_bytes()!=(ow/n).read_bytes()}=={'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'}
   results[mode]['individualInverse']={'raikoRuntimeSHA':h(revert(rb,C)),'smartRuntimeSHA':h(revert(rb,A)),'raikoStandaloneSHA':h(revert(single,C)),'smartStandaloneSHA':h(revert(single,A)),'fullInverseExact':True,'bothOrderExact':True,'Web46Card29Stable':True}
   if mode=='on':
    k=spec['runtime']['combined'];assert rt==k['path'] and h(rb)==k['sha'] and len(rb)==k['bytes'] and obj('blob',rb)==k['blob']
    assert h(revert(rb,C))==spec['runtime']['raiko']['sha'] and h(revert(single,C))=='ab037e8b56abba821fa815ed03921bff7397562a25e186def127c0e685ad39ee'
    prod=dict(m);del prod[ort]
    for n in names|{P,S}:prod[n]=meta((w if n in names else c)/n)
    changed={n for n in prod.keys()|m.keys()if prod.get(n)!=m.get(n)};assert changed=={P,S,ort,rt,'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'} and len(prod)==413 and sum(prod.get(n)==v for n,v in m.items())==406
    assert {n:meta((w if n in names else c)/n)for n in prod}==prod
    paths={}
    for n in sorted(changed):
     if n not in prod:paths[n]={'status':'removed','oldBlob':m[n]['blob']}
     else:cp((w if n in names else c)/n,e/'product'/n);paths[n]={'status':'changed'if n in m else'added',**prod[n]}
    assert len({v['blob']for n,v in paths.items()if n in prod})==6
    write(e/'candidate-all-blobs.json',prod)
 assert {n:meta(B/n)for n in m}==m
 rec={'scope':'clean integrated build only, no actual browser or release','startJST':start,'endJST':jst(),'baseCommit':spec['officialCommit'],'baseTree':spec['officialTree'],'productTree':tree(prod),'paths':paths,'all413':True,'unchanged406':True,'sourceTwoOnly':True,'modes':results,'allWeb46Exact':True,'preservedFXCalendarTideLandscapeCard29':True,'previousSingletons':{'raiko':spec['raikoSingletonTree'],'smart':spec['smartSingletonTree']},'actualRun':False}
 write(e/'base-all-blobs.json',m);write(e/'build-receipt.json',rec);write(e/'artifact-manifest.json',{p.relative_to(e).as_posix():{'bytes':p.stat().st_size,'sha256':h(p.read_bytes())}for p in e.rglob('*')if p.is_file()})
 print(json.dumps(rec,ensure_ascii=False))
if __name__=='__main__':main()
