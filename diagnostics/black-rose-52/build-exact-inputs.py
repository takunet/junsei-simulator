#!/usr/bin/env python3
import hashlib,json,os,pathlib,shutil,subprocess,tarfile
W=pathlib.Path(os.environ['GITHUB_WORKSPACE']); R=pathlib.Path(os.environ['RUNNER_TEMP'])/'black-rose-52';R.mkdir(parents=True,exist_ok=True)
D=W/'diagnostic/diagnostics/black-rose-52';B=W/'base';C=W/'next';OW=W/'old-web';NW=W/'next-web'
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
baseTree='55f9b8d4afea0ce854eecca618e3c8a1f73802d2'
headTree='759085947bd0e3eea302049ed1874b1d8bd1fb65'
assert git(B,'rev-parse','HEAD^{tree}')==baseTree
raw=subprocess.check_output(['git','-C',str(B),'ls-tree','-rz','HEAD'])
old={}
for row in raw.split(b'\0'):
 if not row:continue
 header,n=row.split(b'\t',1);mode,kind,blob=header.decode().split();n=n.decode();assert kind=='blob'
 v=record(B/n,mode);assert v['blob']==blob;old[n]=v
assert tree(old)==baseTree and len(old)==413
diagRaw=subprocess.check_output(['git','-C',str(W/'diagnostic'),'ls-tree','-rz','HEAD'])
diag={}
for row in diagRaw.split(b'\0'):
 if not row:continue
 header,n=row.split(b'\t',1);mode,kind,blob=header.decode().split();n=n.decode();assert kind=='blob';diag[n]=(mode,blob)
extra={'.github/workflows/black-rose-52-diagnostic.yml','diagnostics/black-rose-52/build-exact-inputs.py','diagnostics/black-rose-52/game_gambling.candidate.txt','diagnostics/black-rose-52/baccarat-browser-probe.cjs','diagnostics/black-rose-52/observer.cjs','diagnostics/black-rose-52/round-contract.cjs'}
assert set(diag)==set(old)|extra
assert all(diag[n]==(v['mode'],v['blob']) for n,v in old.items())
sources={'src/game_gambling.js':('game_gambling.candidate.txt','2a6c9a94815cbf46c65de04ab354f96bdfac1d98','3e63b3be1b07cbfbdeb2077a5d9b1e5ca50e026b')}
for n,(candidateName,before,after) in sources.items():
 assert gh('blob',(D/candidateName).read_bytes())==after
 assert gh('blob',(B/n).read_bytes())==before
assert sha((D/'baccarat-browser-probe.cjs').read_bytes())=='dae630d0b10c5f422379145fbe446d48d7f9aa0883ecfffc995a58a05f53d7de'
assert sha((D/'observer.cjs').read_bytes())=='5749c5a1490693e1f275435e42f7768a02a2c5c95a40fb18716d56b55ab532f0'
assert sha((D/'round-contract.cjs').read_bytes())=='56dd95970b8136803bea3946a09fb6dfbbd4740dcf08a91f82ee413892e84f1c'
# Make a separate exact source checkout without Git metadata or credentials.
C.mkdir()
for n in old:
 target=C/n;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(B/n,target)
for n,(candidateName,_,_) in sources.items():(C/n).write_bytes((D/candidateName).read_bytes())
for p,web in [(B,OW),(C,NW)]:
 run(p,'node','src/build.js');run(p,'node','scripts/verify.js');run(p,'node','src/build_web.js','--out',str(web))
 run(p,'node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(web))
 assert (p/'index.html').read_bytes()==(p/'junsei-simulator.html').read_bytes()
checks=[
 (B,OW,'91c088fbafe01a593ef517c9946d19927566ef182f12303d797acf73895df7f8','da27e6f879d0dd283b9b2cbd5da5ddcb763704bb055a145067c12ce2de5e0492'),
 (C,NW,'cc84e9de1522534097a3e231c722f435285c34cbd605b965090d8e7de0146d8b','f327dad70a8ea9e2fb7c8c77f14f8612bd6b107e7d6adaea82d1e08ae9755dc3')]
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
for n in newNames|set(sources):new[n]=record((NW if n in newNames else C)/n,new.get(n,{'mode':'100644'})['mode'])
for n,r in new.items():assert record((NW if n in newNames else C)/n,r['mode'])==r,n
assert tree(new)==headTree and len(new)==413
cfg={k:{'single':str(p/'index.html'),'web':str(w),'manifestSHA':ms} for k,(p,w,_,ms) in zip(['old','next'],checks)}
cfg.update(out=str(R/'browser'),widths=[320,390,1365])
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n')
(R/'exact-tree-receipt.json').write_text(json.dumps({'baseTree':tree(old),'nextTree':tree(new),'baseCommit':git(B,'rev-parse','HEAD'),'diagnosticCommit':git(W/'diagnostic','rev-parse','HEAD'),'baseCount':len(old),'nextCount':len(new),'diagnosticExtra':sorted(extra),'offlineManifestReceipts':[[offline,ms] for _,_,offline,ms in checks]},indent=2)+'\n')
print('DIAGNOSTIC_EXACT_TREES_OK',baseTree,headTree,flush=True)
