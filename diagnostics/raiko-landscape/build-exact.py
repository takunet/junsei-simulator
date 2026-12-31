"""Pinned Raiko-landscape R2 product build. Exact existing R6c source and all 413
blobs are required. Only a CSS insertion is permitted in an isolated copy.
"""
from pathlib import Path
import os,hashlib,json,shutil,subprocess as sp,datetime,base64
D=Path(__file__).resolve().parent;W=Path(os.environ['GITHUB_WORKSPACE']);B=W/'base';DR=W/'diagnostic';R=Path(os.environ['RUNNER_TEMP'])/'raiko-landscape-r2'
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
 spec=load(D/'binding.json');M=load(D/'base-all-blobs.json');S='src/pachinko_base.html';target='0cfffc607e56873ae5caad44ab921001918925be'
 assert spec['bound'] is True and spec['base']=='835afe194082e3be0c18b1daf7e528fade90fb58'
 assert len(M)==413 and tree(M)==target==spec['tree'] and h((D/'base-all-blobs.json').read_bytes())==spec['mapSHA']
 assert git(B,'rev-parse','HEAD')==spec['base'] and git(B,'rev-parse','HEAD^{tree}')==target and set(git(B,'ls-files').splitlines())==set(M)
 for n,v in M.items():assert rec(B/n,v['mode'])==v,n
 diag=git(DR,'ls-tree','-r','--name-only','HEAD').splitlines();assert set(diag)==set(M)|set(spec['extra'])
 for n,v in M.items():assert git(DR,'rev-parse','HEAD:'+n)==v['blob'],n
 for n,d in spec['payloadSHA'].items():assert h((DR/n).read_bytes())==d,n
 old=(B/S).read_bytes();delta=(D/'raiko-landscape.patch.css').read_bytes();new=(D/'pachinko_base.landscape-candidate.html').read_bytes();anchor=old.index(b'</style>')
 assert h(old)==spec['sourceBeforeSHA'] and old[:anchor]+delta+old[anchor:]==new and new.count(delta)==1 and new[:anchor]+new[anchor+len(delta):]==old and new[new.index(b'</style>'):]==old[anchor:]
 assert len(delta)==4242 and h(delta)==spec['patchSHA'] and h(new)==spec['sourceAfterSHA'] and obj('blob',new)==spec['candidateBlob']
 oldM,oldNames=web(B);R.mkdir();e=R/'evidence';e.mkdir();report={'startJST':jst(),'base':spec['base'],'tree':target,'sourceOnlyCss':True,'modes':{},'priorR6cBuildArtifact':18316342342};cfg={};stable=lambda m:{k:v for k,v in m['generated'].items()if k not in ('index.html','junsei-simulator.html','service-worker.js')}
 for mode in ['on','off']:
  pair={}
  for k in ['old','next']:
   c=R/(mode+'-'+k);w=c/'verified-web';c.mkdir()
   for n in M:cp(B/n,c/n)
   if k=='next':(c/S).write_bytes(new)
   env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
   if mode=='off':env['JUN_FREE_FINANCE']='0'
   with (e/(mode+'-'+k+'-build.log')).open('w')as log:
    commands=[['node','src/build.js'],['node','scripts/verify.js'],['node','docs/setouchi-legends/ledger.test.cjs'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]]
    for cmd in commands:sp.run(cmd,cwd=c,env=env,stdout=log,stderr=sp.STDOUT,check=True,timeout=200)
   assert 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in (e/(mode+'-'+k+'-build.log')).read_text()
   m,names=web(w);single=(c/'index.html').read_bytes();assert single==(c/'junsei-simulator.html').read_bytes() and len(single)==m['bytes'] and h(single)==m['offlineSha256']==m['roundTripSha256'] and obj('blob',single)==m['offlineGitBlobSha1']
   rt=[n for n in names if '/runtime-'in n];assert len(rt)==1 and len(names)==46;rt=rt[0];runtime=(w/rt).read_bytes();assert len(runtime)<8*1024**2
   for n,v in M.items():
    if n in ('index.html','junsei-simulator.html'):continue
    if n==S and k=='next':assert (c/n).read_bytes()==new
    else:assert rec(c/n,v['mode'])==v,n
   if mode=='on' and k=='old':
    assert names==oldNames and m==oldM and all(rec(w/n,M[n]['mode'])==M[n]for n in names)
    assert h(runtime)==spec['r6cRuntimeSHA'] and len(runtime)==7919797
   if k=='next':
    oc=R/(mode+'-old');ow=oc/'verified-web';om,onames=web(ow)
    assert names==onames and m['staticFiles']==om['staticFiles'] and m['cardPack']==om['cardPack'] and m['resourceCounts']==om['resourceCounts'] and stable(m)==stable(om)
    changed={n for n in names if (w/n).read_bytes()!=(ow/n).read_bytes()};assert changed=={'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'},changed
    assert runtime==(ow/rt).read_bytes()
    for curr,prior in [(single,(oc/'index.html').read_bytes())]+[((w/n).read_bytes(),(ow/n).read_bytes())for n in ('index.html','junsei-simulator.html')]:
     assert curr.count(delta)==1 and prior.count(delta)==0 and curr.replace(delta,b'',1)==prior
    if mode=='on':
     assert h((w/'index.html').read_bytes())==spec['projectedIndexSHA']
     updated=dict(M);pathmap={}
     for n in changed|{S}:
      f=(c if n==S else w)/n;updated[n]=rec(f,M[n]['mode']);cp(f,e/'product'/n);pathmap[n]={**updated[n],'member':'product/'+n}
     assert len(updated)==413 and sum(updated[n]==M[n]for n in M)==408
     report['productTree']=tree(updated);report['paths']=pathmap;write(e/'candidate-all-blobs.json',updated)
   pair[k]={'standaloneSHA':h(single),'standaloneBytes':len(single),'runtimePath':rt,'runtimeSHA':h(runtime),'runtimeBytes':len(runtime),'manifestSHA':h((w/'web-manifest.json').read_bytes())}
   if mode=='on':cfg[k]={'single':str(c/'index.html'),'web':str(w),'manifestSHA':pair[k]['manifestSHA'],'singleSHA':h(single),'sourcePath':str(c/'src'),'runtimeSHA':h(runtime),'mode':'untouched'}
  report['modes'][mode]=pair
 assert all(rec(B/n,v['mode'])==v for n,v in M.items())
 cfg.update(base=spec['base'],productTree=report['productTree'],out=str(R/'browser'));write(R/'qa-config.json',cfg);report['endJST']=jst();report['all46WebRuntimeAndReverseExact']=True;write(e/'source-proof.json',report);write(e/'base-all-blobs.json',M);print('BUILD_ONLY_OK',report['productTree'],flush=True)
if __name__=='__main__':main()
