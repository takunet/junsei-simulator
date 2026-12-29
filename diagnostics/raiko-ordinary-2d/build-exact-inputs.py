#!/usr/bin/env python3
import hashlib,json,os,pathlib,shutil,subprocess,tarfile
W=pathlib.Path(os.environ['GITHUB_WORKSPACE']); R=pathlib.Path(os.environ['RUNNER_TEMP'])/'raiko-ordinary-2d';R.mkdir(parents=True,exist_ok=True)
D=W/'diagnostic/diagnostics/raiko-ordinary-2d';B=W/'base';C=W/'next';OW=W/'old-web';NW=W/'next-web'
def sha(b):return hashlib.sha256(b).hexdigest()
def gh(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def git(p,*a):return subprocess.check_output(['git','-C',str(p),*a],text=True).strip()
def run(p,*a):subprocess.run(a,cwd=p,check=True,timeout=120)
def record(p,mode='100644'):
 b=p.read_bytes(); return dict(mode=mode,blob=gh('blob',b),sha256=sha(b),bytes=len(b))
def tree(rows):
 root={}
 for n,r in rows.items():
  d=root;parts=n.split('/')
  for bit in parts[:-1]:d=d.setdefault(bit,{})
  d[parts[-1]]=(r['mode'],r['blob'])
 def enc(d):
  arr=[(k+'/','40000',k,enc(v)) if isinstance(v,dict) else (k,v[0],k,v[1]) for k,v in d.items()]
  return gh('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(h) for _,m,k,h in sorted(arr,key=lambda x:x[0].encode())))
 return enc(root)
baseTree='85361bec35fed4e5591c4987276a5dc49a93dd06'
headTree='1156de41d3dd8e9e8c11b271dcc7af46f0d167f7'
assert git(B,'rev-parse','HEAD^{tree}')==baseTree
raw=subprocess.check_output(['git','-C',str(B),'ls-tree','-rz','HEAD'])
old={}
for row in raw.split(b'\0'):
 if not row:continue
 header,n=row.split(b'\t',1);mode,kind,blob=header.decode().split();n=n.decode();assert kind=='blob'
 v=record(B/n,mode);assert v['blob']==blob;old[n]=v
assert tree(old)==baseTree and len(old)==412
diagRaw=subprocess.check_output(['git','-C',str(W/'diagnostic'),'ls-tree','-rz','HEAD'])
diag={}
for row in diagRaw.split(b'\0'):
 if not row:continue
 header,n=row.split(b'\t',1);mode,kind,blob=header.decode().split();n=n.decode();assert kind=='blob';diag[n]=(mode,blob)
extra={'.github/workflows/raiko-ordinary-2d-diagnostic.yml','diagnostics/raiko-ordinary-2d/build-exact-inputs.py','diagnostics/raiko-ordinary-2d/cabinet_idle_2d.candidate.txt','diagnostics/raiko-ordinary-2d/raiko-candidate-browser-probe.cjs'}
assert set(diag)==set(old)|extra
assert all(diag[n]==(v['mode'],v['blob']) for n,v in old.items())
src='src/cabinet_idle_2d.js';candidate=(D/'cabinet_idle_2d.candidate.txt').read_bytes()
assert gh('blob',candidate)=='7da0a0ac9b8ffc3f42ceb2e08b70f355c73f4138'
assert gh('blob',(B/src).read_bytes())=='6db66ec23210e7826985dcf2c16563285e3fe02c'
assert sha((D/'raiko-candidate-browser-probe.cjs').read_bytes())=='ca6c01a9915cb0986909fe30cd22821b777d17d9a466b3300f2f77d476bf7190'
# Make a separate exact source checkout without Git metadata or credentials.
C.mkdir()
for n in old:
 target=C/n;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(B/n,target)
(C/src).write_bytes(candidate)
for p,web in [(B,OW),(C,NW)]:
 run(p,'node','src/build.js');run(p,'node','scripts/verify.js');run(p,'node','src/build_web.js','--out',str(web))
 run(p,'node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(web))
 assert (p/'index.html').read_bytes()==(p/'junsei-simulator.html').read_bytes()
checks=[
 (B,OW,'bc1c2884cb8c1ff54b2bb8babdcce05d236eac810b70b1ba12699024ec282338','1b8f1dbd7e0cda17089a1a802dc53f102558c44a01a83eea4c12e9ee720646db'),
 (C,NW,'ff2de70da307d29f827e0b3017249220221ca61e0d1227ac6d2a5519e64014f4','5183dcf998c1efe0317bf631565fbcf96d7d8dc516ae7f2a31575570905d86db')]
man=[]
for p,w,offline,ms in checks:
 assert sha((p/'index.html').read_bytes())==offline and sha((w/'web-manifest.json').read_bytes())==ms
 m=json.loads((w/'web-manifest.json').read_text());assert m['offlineSha256']==offline and m['roundTripSha256']==offline;man.append(m)
 for n,v in {**m['generated'],**m['staticFiles']}.items():
  b=(w/n).read_bytes();assert len(b)==v['bytes'] and sha(b)==v['sha256'],n
oldNames=set(man[0]['generated'])|set(man[0]['staticFiles'])|{'web-manifest.json'}
newNames=set(man[1]['generated'])|set(man[1]['staticFiles'])|{'web-manifest.json'}
for n in oldNames:assert record(OW/n,old[n]['mode'])==old[n],n
new=dict(old)
for n in oldNames-newNames:new.pop(n)
for n in newNames|{src}:new[n]=record((NW if n in newNames else C)/n,new.get(n,{'mode':'100644'})['mode'])
for n,r in new.items():assert record((NW if n in newNames else C)/n,r['mode'])==r,n
assert tree(new)==headTree and len(new)==412
cfg={k:{'single':str(p/'index.html'),'web':str(w),'manifestSHA':ms} for k,(p,w,_,ms) in zip(['old','next'],checks)}
cfg.update(out=str(R/'browser'),widths=[320,390,1365])
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n')
(R/'exact-tree-receipt.json').write_text(json.dumps({'baseTree':tree(old),'nextTree':tree(new),'baseCommit':git(B,'rev-parse','HEAD'),'diagnosticCommit':git(W/'diagnostic','rev-parse','HEAD'),'baseCount':len(old),'nextCount':len(new),'diagnosticExtra':sorted(extra),'offlineManifestReceipts':[[offline,ms] for _,_,offline,ms in checks]},indent=2)+'\n')
print('DIAGNOSTIC_EXACT_TREES_OK',baseTree,headTree,flush=True)
