"""Smart Ball R1 rendering only, official integrated main, four exact isolated builds."""
from pathlib import Path
import os,hashlib,json,shutil,subprocess as sp,datetime,base64
D=Path(__file__).resolve().parent;W=Path(os.environ['GITHUB_WORKSPACE']);B=W/'base';DR=W/'diagnostic';R=Path(os.environ['RUNNER_TEMP'])/'smart-paid-r1'
def h(b):return hashlib.sha256(b).hexdigest()
def obj(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def tree(rows):
 d={}
 for n,x in rows.items():
  p=n.split('/');assert all(k not in ('','.','..')for k in p);q=d
  for k in p[:-1]:q=q.setdefault(k,{})
  assert p[-1] not in q;q[p[-1]]=(x['mode'],x['blob'])
 def enc(q):
  a=[(k+'/','40000',k,enc(v))if isinstance(v,dict)else(k,v[0],k,v[1])for k,v in q.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(s)for _,m,k,s in sorted(a,key=lambda z:z[0].encode())))
 return enc(d)
def jst():return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
def git(p,*a):return sp.check_output(['git','-C',str(p),*a],text=True).strip()
def rec(f,mode):
 assert f.is_file() and not f.is_symlink();b=f.read_bytes();assert bool(f.stat().st_mode&0o111)==(mode=='100755')
 return {'mode':mode,'bytes':len(b),'sha256':h(b),'blob':obj('blob',b)}
def cp(p,q):q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q)
def write(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=1)+'\n')
def load(p):return json.loads(p.read_text())
def web(w):
 m=load(w/'web-manifest.json');k={**m['generated'],**m['staticFiles']};assert len(k)==45 and not set(m['generated'])&set(m['staticFiles'])
 for n,v in k.items():
  b=(w/n).read_bytes();assert len(b)==v['bytes'] and h(b)==v['sha256'],n
  if 'sri'in v:assert v['sri']=='sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()
 return m,sorted(set(k)|{'web-manifest.json'})
def main():
 assert os.environ.get('GITHUB_ACTIONS')=='true' and not R.exists() and shutil.disk_usage(R.parent).free>=2*1024**3
 spec=load(D/'binding.json');M=load(D/'base-all-blobs.json');S='src/game_center.js'
 assert spec['bound'] and spec['base']=='23560faa69133fd7e8e375b1d21c047f5d395329'
 assert len(M)==413 and tree(M)==spec['tree']=='ae4a6443a46f79a41d2f9a57ac95a1f6275c2866' and h((D/'base-all-blobs.json').read_bytes())==spec['mapSHA']
 assert git(B,'rev-parse','HEAD')==spec['base'] and git(B,'rev-parse','HEAD^{tree}')==spec['tree'] and set(git(B,'ls-files').splitlines())==set(M)
 for n,v in M.items():assert rec(B/n,v['mode'])==v,n
 diag=git(DR,'ls-tree','-r','--name-only','HEAD').splitlines();assert set(diag)==set(M)|set(spec['extra'])
 for n,v in M.items():assert git(DR,'rev-parse','HEAD:'+n)==v['blob'],n
 for n,d in spec['payloadSHA'].items():assert h((DR/n).read_bytes())==d,n
 old=(B/S).read_bytes();o=(D/'drawSmart.original.js.txt').read_bytes();n=(D/'drawSmart.candidate.js.txt').read_bytes();io=(D/'input-r1-original.txt').read_bytes();inn=(D/'input-r3-candidate.txt').read_bytes();new=(D/'game_center.candidate.js').read_bytes()
 r1=old.replace(o,n,1)
 assert old.count(o)==1 and r1.count(io)==1 and r1.replace(io,inn,1)==new and new.count(n)==1 and new.count(inn)==1 and new.replace(inn,io,1)==r1 and r1.replace(n,o,1)==old
 assert old.index(o)==spec['replaceOffset'] and len(o)==spec['oldBytes'] and len(n)==spec['newBytes'] and r1.index(io)==spec['inputOffset']
 assert h(old)==spec['sourceBeforeSHA'] and h(r1)==spec['R1SourceSHA'] and h(new)==spec['sourceAfterSHA'] and h(o)==spec['oldSHA'] and h(n)==spec['newSHA'] and h(io)==spec['inputBeforeSHA'] and h(inn)==spec['inputAfterSHA'] and obj('blob',new)==spec['sourceAfterBlob']
 sp.run(['node',str(D/'input-contract.cjs')],check=True,timeout=20);sp.run(['node',str(D/'exit-contract.test.cjs')],check=True,timeout=20)
 tide=lambda a:a[a.index(b'    const drawMedal ='):a.index(b'    const drawSmart')]
 assert tide(old)==tide(new) and h(tide(old))==spec['tideDrawMedalSHA']
 oldM,oldNames=web(B);R.mkdir();e=R/'evidence';e.mkdir()
 report={'startJST':jst(),'base':spec['base'],'tree':spec['tree'],'sourceOnlyDrawSmartAndNativeInput':True,'modes':{},'preserved':spec['preserved'],'tideDrawMedalSHA':h(tide(new))};cfg={}
 for mode in ['on','off']:
  pair={}
  for k in ['old','next']:
   c=R/(mode+'-'+k);w=c/'verified-web';c.mkdir()
   for path in M:cp(B/path,c/path)
   if k=='next':(c/S).write_bytes(new)
   env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
   if mode=='off':env['JUN_FREE_FINANCE']='0'
   with (e/(mode+'-'+k+'-build.log')).open('w')as log:
    commands=[['node','src/build.js'],['node','scripts/verify.js'],['node','scripts/smart-ball-physical.cjs'],['node','docs/setouchi-legends/ledger.test.cjs'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]]
    for cmd in commands:sp.run(cmd,cwd=c,env=env,stdout=log,stderr=sp.STDOUT,check=True,timeout=200)
   log=(e/(mode+'-'+k+'-build.log')).read_text();assert 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in log and 'SMART_BALL_PHYSICAL_OK' in log
   m,names=web(w);single=(c/'index.html').read_bytes();assert single==(c/'junsei-simulator.html').read_bytes() and len(single)==m['bytes'] and h(single)==m['offlineSha256']==m['roundTripSha256'] and obj('blob',single)==m['offlineGitBlobSha1']
   rt=[path for path in names if '/runtime-'in path];assert len(rt)==1 and len(names)==46;rt=rt[0];runtime=(w/rt).read_bytes();assert len(runtime)<8*1024**2
   for path,v in M.items():
    if path in ('index.html','junsei-simulator.html'):continue
    if path==S and k=='next':assert (c/path).read_bytes()==new
    else:assert rec(c/path,v['mode'])==v,path
   if mode=='on' and k=='old':
    assert names==oldNames and m==oldM and all(rec(w/path,M[path]['mode'])==M[path]for path in names)
    assert rt==spec['oldRuntimePath'] and h(runtime)==spec['oldRuntimeSHA'] and len(runtime)==spec['oldRuntimeBytes']
   if k=='next':
    oc=R/(mode+'-old');ow=oc/'verified-web';om,onames=web(ow);ort=[path for path in onames if '/runtime-'in path][0]
    assert set(names)-{rt}==set(onames)-{ort} and ort!=rt
    assert m['staticFiles']==om['staticFiles'] and m['cardPack']==om['cardPack'] and m['resourceCounts']==om['resourceCounts']
    stable=lambda m:{path:v for path,v in m['generated'].items()if path not in ('index.html','junsei-simulator.html','service-worker.js') and '/runtime-'not in path}
    assert stable(m)==stable(om)
    changed={path for path in set(names)&set(onames) if (w/path).read_bytes()!=(ow/path).read_bytes()};assert changed=={'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'},changed
    assert runtime.count(n)==1 and runtime.count(inn)==1;prior_runtime=runtime.replace(inn,io,1);assert prior_runtime.replace(n,o,1)==(ow/ort).read_bytes()
    prior=(oc/'index.html').read_bytes();assert single.count(n)==1 and single.count(inn)==1 and prior.count(o)==1 and single.replace(inn,io,1).replace(n,o,1)==prior
    if mode=='on':
     assert rt==spec['newRuntimePath'] and h(runtime)==spec['newRuntimeSHA'] and len(runtime)==spec['newRuntimeBytes'] and obj('blob',runtime)==spec['newRuntimeBlob']
     updated=dict(M);del updated[ort];pathmap={}
     for path in changed|{S,rt}:
      f=(c if path==S else w)/path;updated[path]=rec(f,M[path]['mode']if path in M else '100644');cp(f,e/'product'/path);pathmap[path]={**updated[path],'member':'product/'+path}
     assert len(updated)==413 and sum(updated[path]==M[path]for path in set(updated)&set(M))==407
     prior_map=load(D/'prior-product-all-blobs.json');assert h((D/'prior-product-all-blobs.json').read_bytes())==spec['priorProductMapSHA'] and h((D/'prior-source-proof.json').read_bytes())==spec['priorSourceProofSHA'];assert tree(prior_map)==spec['priorProductTree'] and h(prior_runtime)==spec['R1RuntimeSHA'] and prior_map[spec['R1RuntimePath']]['sha256']==h(prior_runtime) and prior_map[S]['sha256']==h(r1)
     for path in set(prior_map)&set(updated)-changed-{S}:assert prior_map[path]==updated[path],path
     r3_map=load(D/'r3-product-all-blobs.json');assert h((D/'r3-product-all-blobs.json').read_bytes())==spec['R3ProductMapSHA'] and h((D/'r3-source-proof.json').read_bytes())==spec['R3SourceProofSHA'];assert updated==r3_map and tree(updated)==spec['R3ProductTree'];report['productTree']=tree(updated);report['R1ExactReverse']=True;report['R3ProductExact']=True;report['paths']=pathmap;report['removed']=[ort];write(e/'candidate-all-blobs.json',updated)
   pair[k]={'standaloneSHA':h(single),'standaloneBytes':len(single),'runtimePath':rt,'runtimeSHA':h(runtime),'runtimeBytes':len(runtime),'manifestSHA':h((w/'web-manifest.json').read_bytes())}
   if mode=='on':cfg[k]={'single':str(c/'index.html'),'web':str(w),'manifestSHA':pair[k]['manifestSHA'],'singleSHA':h(single),'sourcePath':str(c/'src'),'runtimeSHA':h(runtime),'mode':'untouched'}
  report['modes'][mode]=pair
 assert all(rec(B/path,v['mode'])==v for path,v in M.items())
 cfg.update(base=spec['base'],productTree=report['productTree'],out=str(R/'browser'));write(R/'qa-config.json',cfg);report['endJST']=jst();report['all46WebRuntimeAndReverseExact']=True;write(e/'source-proof.json',report);write(e/'base-all-blobs.json',M);print('SMART_BUILD_ONLY_OK',report['productTree'],flush=True)
if __name__=='__main__':main()
