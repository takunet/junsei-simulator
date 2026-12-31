from pathlib import Path
import os,sys,hashlib,json,shutil,subprocess as sp,datetime
D=Path(__file__).resolve().parent
TR=Path(os.environ['RUNNER_TEMP'])/'slot-display-status';W=Path(os.environ['GITHUB_WORKSPACE']); B=W/'base'; DR=W/'diagnostic'
def sha(b):return hashlib.sha256(b).hexdigest()
def obj(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def tree(rows):
 root={}
 for path,row in rows.items():
  pts=path.split('/');assert all(x not in ('','.','..') for x in pts);n=root
  for p in pts[:-1]:n=n.setdefault(p,{})
  n[pts[-1]]=(row['mode'],row['blob'])
 def enc(n):
  v=[(k+'/','40000',k,enc(q)) if isinstance(q,dict) else(k,q[0],k,q[1])for k,q in n.items()];return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(x)for _,m,k,x in sorted(v,key=lambda r:r[0].encode())))
 return enc(root)
def write(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=1)+'\n')
def rec(f,m):b=f.read_bytes();return {'mode':m,'blob':obj('blob',b),'bytes':len(b),'sha256':sha(b)}
def git(p,*a):return sp.check_output(['git','-C',str(p),*a],text=True).strip()
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
def jst():return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
def web(w):
 m=json.loads((w/'web-manifest.json').read_text());k={**m['generated'],**m['staticFiles']};assert len(k)==45 and not set(m['generated'])&set(m['staticFiles'])
 for n,v in k.items():b=(w/n).read_bytes();assert len(b)==v['bytes'] and sha(b)==v['sha256'],n
 return m,sorted(set(k)|{'web-manifest.json'})
def main():
 assert os.environ.get('GITHUB_ACTIONS')=='true' and not TR.exists() and shutil.disk_usage(TR.parent).free>=2*1024**3
 r=json.loads((D/'binding.json').read_text());old=json.loads((D/'base-all-blobs.json').read_text());S='src/rpg_styles.css'
 assert len(old)==413 and tree(old)==git(B,'rev-parse','HEAD^{tree}')==r['tree'] and git(B,'rev-parse','HEAD')==r['base']
 assert sha((D/'base-all-blobs.json').read_bytes())==r['mapSHA']
 actual=git(B,'ls-files').splitlines();assert set(actual)==set(old)
 for n,x in old.items():assert not (B/n).is_symlink() and rec(B/n,x['mode'])==x,n
 head=git(DR,'ls-tree','-r','--name-only','HEAD').splitlines()
 extra=set(head)-set(old);assert set(head)==set(old)|set(r['workflowFiles']) and extra==set(r['workflowFiles']);assert all(git(DR,'rev-parse','HEAD:'+n)==old[n]['blob'] for n in old)
 for n,x in r['payloadSHA'].items():assert sha((DR/n).read_bytes())==x,n
 assert old[S]['blob']==r['cssBefore'] and old['src/game_gambling.js']['blob']==r['gamblingBlob'] and old['src/design_system.css']['blob']==r['designBlob']
 original=(B/S).read_bytes();delta=(D/'slot-status.patch.css').read_bytes();candidate=original+delta
 assert obj('blob',candidate)==r['cssAfter'] and len(delta)==1078 and delta not in original
 TR.mkdir();e=TR/'evidence';e.mkdir();cfg={};report={'base':r['base'],'tree':r['tree'],'startJST':jst(),'modes':{}}
 base_manifest,old_names=web(B)
 for mode in ['on','off']:
  pair={}
  for k in ['old','next']:
   p=TR/(mode+'-'+k);w=p/'web-exact';p.mkdir()
   for n in old:cp(B/n,p/n)
   if k=='next':(p/S).write_bytes(candidate)
   env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
   if mode=='off':env['JUN_FREE_FINANCE']='0'
   with (e/(mode+'-'+k+'-build.txt')).open('w')as log:
    for cmd in (['node','src/build.js'],['node','scripts/verify.js'],['node','src/build_web.js','--out',str(w)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(w)]):
     sp.run(cmd,cwd=p,env=env,stdout=log,stderr=sp.STDOUT,check=True,timeout=200)
   m,names=web(w);single=(p/'index.html').read_bytes();assert single==(p/'junsei-simulator.html').read_bytes() and len(single)==m['bytes'] and sha(single)==m['offlineSha256']==m['roundTripSha256'] and obj('blob',single)==m['offlineGitBlobSha1']
   assert len(names)==46 and len([n for n in names if '/runtime-' in n])==1;rt=next(n for n in names if '/runtime-' in n);assert (w/rt).stat().st_size<8*1024**2
   for n,x in old.items():
    if n in ('index.html','junsei-simulator.html'):continue
    if n==S and k=='next':assert (p/n).read_bytes()==candidate
    else:assert rec(p/n,x['mode'])==x,n
   if mode=='on' and k=='old':
    assert names==old_names and all(rec(w/n,old[n]['mode'])==old[n]for n in names) and m==base_manifest
   if k=='next':
    op=TR/(mode+'-old');ow=op/'web-exact';om,onames=web(ow);assert names==onames and m['staticFiles']==om['staticFiles']
    changed={n for n in names if (w/n).read_bytes()!=(ow/n).read_bytes()};assert changed=={'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'},changed
    for new,prior in [(single,(op/'index.html').read_bytes()),*(( (w/n).read_bytes(),(ow/n).read_bytes())for n in ('index.html','junsei-simulator.html'))]:
     assert new.count(candidate)==prior.count(original)==1 and new.replace(candidate,original,1)==prior
    assert (w/rt).read_bytes()==(ow/rt).read_bytes()
    if mode=='on':
     maps=dict(old)
     for n in changed|{S}:
      source=(p if n==S else w)/n;maps[n]=rec(source,old[n]['mode']);cp(source,e/'product'/n)
     assert len(maps)==413 and sum(maps[n]==old[n]for n in old)==408
     report['productTree']=tree(maps);write(e/'candidate-all-blobs.json',maps); write(e/'proposed-tree.json',{'base':r['base'],'productTree':tree(maps),'paths':{n:maps[n]for n in sorted(changed|{S})}})
   pair[k]={'offlineBytes':len(single),'offlineSHA':sha(single),'runtime':rt,'runtimeBytes':(w/rt).stat().st_size,'manifestSHA':sha((w/'web-manifest.json').read_bytes())}
   if mode=='on':cfg[k]={'single':str(p/'index.html'),'web':str(w),'manifestSHA':pair[k]['manifestSHA']}
  report['modes'][mode]=pair
 cfg.update(out=str(TR/'browser'),widths=[320,360,390,1365],naturalOnly=True);write(TR/'qa-config.json',cfg);report['endJST']=jst();write(e/'source-proof.json',report);print('SOURCE_BUILD_OK',report['productTree'],flush=True)
if __name__=='__main__':main()
