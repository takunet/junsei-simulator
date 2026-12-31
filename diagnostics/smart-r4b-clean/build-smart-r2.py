"""Smart Ball R4b four exact isolated clean builds; no browser and no Git writes.
Only runner with independently reviewed bound receipt and parent GO may execute."""
from exact_common import *
import os,subprocess as sp,shutil,datetime,traceback
D=Path(__file__).resolve().parent
load=lambda p:json.loads(p.read_bytes())
write=lambda p,x:p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
def git(p,*a):return sp.check_output(['git','-C',str(p),*a],text=True).strip()
def leaves(B):
 rows={}
 for r in sp.check_output(['git','-C',str(B),'ls-tree','-rz','HEAD']).split(b'\0'):
  if r:
   k,n=r.decode().split('\t',1);mode,typ,blob=k.split();assert typ=='blob';rows[n]=(mode,blob)
 return rows
def ops(a):return [(v['old'].encode(),v['new'].encode())for v in a]
def space(*paths):
 xs={str(p):shutil.disk_usage(p).free for p in paths}
 assert min(xs.values())>=1024**3,xs
 return xs
def main(e):
 assert os.environ.get('SMART_R4B_BUILD_GO')=='parent-approved-smart-R4b-exact-build-only'
 pin=load(D/'binding.json');assert pin['bound'] is True and pin['status']=='BOUND_BY_PARENT_AFTER_PUBLIC_GATES' and pin['rootBuildGO'] is False
 go=load(D/'execution-go.json');assert go['rootBuildGO'] is True and go['bindingSHA']==h((D/'binding.json').read_bytes()) and go['officialMain']==pin['officialMain'] and go['scope']=='four clean builds only, no merge/browser'
 gate=load(D/'official-public-gates.json');assert h((D/'official-public-gates.json').read_bytes())==pin['publicGates']['sha256'] and gate['main']==pin['officialMain'] and gate['tree']==pin['officialTree'] and gate['allGatesPass'] is True
 b=load(D/'base-all-blobs.json');src_only=load(D/'source-only-map415.json');A=load(D/'source-anchors.json');R=load(D/'runtime-anchors.json')
 O=ops(R);assert len(O)==32 and R[0]['region']=='physical module + writer'and R[1]['region']=='configurePhysical'
 physical=R[1]['new'].split('\n\n')[0].encode();assert physical.startswith(b';globalThis.__JUN_FREE_WRITER_V1=')and physical.endswith(b';')
 # Finance-off omits the original configureFinance string, so insert
 # configurePhysical immediately after exact writer module, then reverse.
 OFF=[(O[0][0],O[0][1]+b'\n'+physical+b'\n')]+O[2:]
 S=set(A)|{'src/smart-physical-v1.js'}
 assert len(S)==7 and len(b)==414 and len(src_only)==415 and tree(b)==pin['officialTree'] and tree(src_only)==pin['sourceOnlyTree']
 B=Path(os.environ['SMART_R4B_BASE']).resolve();Q=Path(os.environ['SMART_R4B_DIAG']).resolve();W=e.parent
 assert os.environ['SMART_R4B_BASE_COMMIT']==pin['officialMain']==git(B,'rev-parse','HEAD')
 assert git(B,'rev-parse','HEAD^{tree}')==pin['officialTree'] and git(Q,'rev-parse','HEAD')==os.environ['SMART_R4B_HEAD']
 assert leaves(B)=={n:(m['mode'],m['blob'])for n,m in b.items()} and {n:meta(B/n)for n in b}==b
 for n in S:
  data=(D/'candidate'/n).read_bytes();assert meta(D/'candidate'/n)==src_only[n]==pin['sourceChanges'][n]['after']
  if n in b:
   a=(B/n).read_bytes();assert b[n]==pin['sourceChanges'][n]['before'] and a==(D/'original-source'/n).read_bytes()
   assert apply(a,ops(A[n]))==data and revert(data,ops(A[n]))==a,n
  else:assert not (B/n).exists() and pin['sourceChanges'][n]['before'] is None
 assert git(B,'status','--porcelain')=='';capacity=space(B,W)
 om,old_names=web(lambda n:(B/n).read_bytes());old_single,old_rt,old_rb=inverse_web(lambda n:(B/n).read_bytes(),om);assert len(old_names)==46 and om['resourceCounts']['low']==69
 assert h(old_rb)==pin['old']['on']['runtimeSHA'] and h(old_single)==pin['old']['on']['standaloneSHA'] and h(apply(old_rb,O))==pin['projectedRuntime']['sha256']
 assert meta(B/pin['oldLowBank']['name'])=={k:v for k,v in pin['oldLowBank'].items()if k!='name'}
 outcomes={};prod=None;start=jst()
 for mode in ('on','off'):
  outcomes[mode]={};active_ops=O if mode=='on'else OFF
  for side in ('old','next'):
   c=W/(mode+'-'+side);w=c/'verified-web';c.mkdir()
   for n in b:cp(B/n,c/n)
   if side=='next':
    for n in S:cp(D/'candidate'/n,c/n)
   env=os.environ.copy()
   env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
   if mode=='off':env['JUN_FREE_FINANCE']='0'
   cmds=[['node','src/build.js'],['node','scripts/verify.js'],['node','scripts/raiko-asset-catalog.cjs'],['node','--check','scripts/cabinet-show-smoke.cjs'],['node','scripts/smart-ball-physical.cjs'],['node','docs/setouchi-legends/ledger.test.cjs'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]]
   with (e/(mode+'-'+side+'-build.log')).open('w')as f:
    for cmd in cmds:sp.run(cmd,cwd=c,env=env,stdout=f,stderr=sp.STDOUT,check=True,timeout=200)
   log=(e/(mode+'-'+side+'-build.log')).read_text();assert 'SMART_BALL_PHYSICAL_OK' in log and 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in log
   manifest,names=web(lambda n:(w/n).read_bytes());single,rt,rb=inverse_web(lambda n:(w/n).read_bytes(),manifest)
   assert single==(c/'index.html').read_bytes()==(c/'junsei-simulator.html').read_bytes() and len(rb)<8*1024**2
   assert len(names)==46 and manifest['resourceCounts']['low']==69
   for n in b:
    if n in ('index.html','junsei-simulator.html'):continue
    assert meta(c/n)==(src_only[n]if side=='next'else b[n]),n
   if side=='next':assert meta(c/'src/smart-physical-v1.js')==src_only['src/smart-physical-v1.js']
   else:assert not (c/'src/smart-physical-v1.js').exists()
   sp.run(['node','--check',str(w/rt)],check=True,timeout=60)
   outcomes[mode][side]={'runtimeSHA':h(rb),'runtimePath':rt,'runtimeBytes':len(rb),'standaloneSHA':h(single),'standaloneBytes':len(single),'manifestSHA':h((w/'web-manifest.json').read_bytes())}
   if side=='old':
    before=(manifest,names,single,rt,rb,w)
    assert outcomes[mode]['old']==pin['old'][mode]
    if mode=='on':assert rt==old_rt and rb==old_rb and single==old_single and manifest==om and all(meta(w/n)==b[n]for n in names)
    continue
   old_m,old_n,old_s,old_r,old_b,old_w=before
   assert apply(old_b,active_ops)==rb and revert(rb,active_ops)==old_b
   assert apply(old_s,active_ops)==single and revert(single,active_ops)==old_s
   assert set(names)-{rt}==set(old_n)-{old_r} and manifest['staticFiles']==old_m['staticFiles'] and manifest['cardPack']==old_m['cardPack'] and manifest['resourceCounts']==old_m['resourceCounts'] and stable(manifest)==stable(old_m)
   changed_web={n for n in names&old_n if (w/n).read_bytes()!=(old_w/n).read_bytes()};assert changed_web=={'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'}
   assert (w/pin['oldLowBank']['name']).read_bytes()==(old_w/pin['oldLowBank']['name']).read_bytes()==(B/pin['oldLowBank']['name']).read_bytes()
   outcomes[mode]['inverse']={'runtimeExact':True,'standaloneExact':True,'allWeb46ExactExceptFourShellsRuntime':True,'R8All69LowExact':True,'cardPack29StaticAllExact':True,'PC2TideRaikoSlotLegacySmartFXPreserved':True}
   if mode=='on':
    k=pin['projectedRuntime'];assert h(rb)==k['sha256'] and len(rb)==k['bytes'] and obj('blob',rb)==k['blob']
    prod=dict(b);del prod[old_r]
    for n in names|S:prod[n]=meta((w if n in names else c)/n)
    changed={n for n in prod.keys()|b.keys()if prod.get(n)!=b.get(n)};expected=S|{old_r,rt,'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'}
    assert changed==expected and len(prod)==415 and len(changed)==13 and sum(prod.get(n)==v for n,v in b.items())==403
    assert {n:meta((w if n in names else c)/n)for n in prod}==prod
    changes={}
    for n in sorted(changed):
     if n not in prod:changes[n]={'status':'removed','old':b[n]}
     else:cp((w if n in names else c)/n,e/'product'/n);changes[n]={'status':'changed'if n in b else 'added',**prod[n]}
    write(e/'candidate-all-blobs.json',prod)
   # Retain essential build metadata, old honest gates and proof for future actual.
   write(e/'mode-results.json',outcomes)
   space(B,W)
 assert prod is not None and {n:meta(B/n)for n in b}==b and git(B,'status','--porcelain')==''
 rec={'scope':'Smart R4b exact clean build only; no actual/browser/publication','baseMain':pin['officialMain'],'baseTree':pin['officialTree'],'candidateTree':tree(prod),'all415':True,'unchanged403':True,'changed13Paths':changes,'modes':outcomes,'allWeb46Exact':True,'runtimeReverse':True,'standaloneReverse':True,'actualRun':False,'startJST':start,'endJST':jst(),'freeBefore':capacity,'freeAfter':space(B,W)}
 write(e/'base-all-blobs.json',b);write(e/'build-receipt.json',rec)
 print(json.dumps(rec,ensure_ascii=False))
if __name__=='__main__':
 W=Path(os.environ['RUNNER_TEMP']).resolve()/'smart-r4b-clean'
 W.mkdir();e=W/'evidence';e.mkdir()
 try:main(e)
 except Exception as exc:
  write(e/'failure.json',{'error':str(exc),'stack':traceback.format_exc(),'endJST':jst(),'status':'NG; original raw retained; no actual'})
  raise
 finally:
  write(e/'artifact-manifest.json',{p.relative_to(e).as_posix():{'bytes':p.stat().st_size,'sha256':h(p.read_bytes())}for p in e.rglob('*')if p.is_file()})
