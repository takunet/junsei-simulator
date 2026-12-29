#!/usr/bin/env python3
import hashlib,json,os,pathlib,shutil,subprocess,tarfile
W=pathlib.Path(os.environ['GITHUB_WORKSPACE']); R=pathlib.Path(os.environ['RUNNER_TEMP'])/'slot-stop-audio';R.mkdir(parents=True,exist_ok=True)
D=W/'diagnostic/diagnostics/slot-stop-audio';B=W/'base';C=W/'next';OW=W/'old-web';NW=W/'next-web'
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
baseTree='366307230e2a689ebe310b5a0d270cf9922c1dfa'
headTree='116b5e847c7ef79502844b81e8c1762a7f44e773'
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
extra={'.github/workflows/slot-stop-audio-diagnostic.yml','diagnostics/slot-stop-audio/build-exact-inputs.py','diagnostics/slot-stop-audio/audio_studio_v2.candidate.txt','diagnostics/slot-stop-audio/game_gambling.candidate.txt','diagnostics/slot-stop-audio/slot-stop-browser-probe.cjs','diagnostics/slot-stop-audio/slot-stop-probe-hooks.cjs'}
assert set(diag)==set(old)|extra
assert all(diag[n]==(v['mode'],v['blob']) for n,v in old.items())
sources={
 'src/audio_studio_v2.js':('audio_studio_v2.candidate.txt','76b78c8a9b4892502a9da34d52477d8c9d6811aa','e95d55fcebbd41f453d1865d675f5216dd82e2c2'),
 'src/game_gambling.js':('game_gambling.candidate.txt','f58896ba2f309e7348f88ce3c613d9bc3796e2c2','2a6c9a94815cbf46c65de04ab354f96bdfac1d98')}
for n,(candidateName,before,after) in sources.items():
 assert gh('blob',(D/candidateName).read_bytes())==after
 assert gh('blob',(B/n).read_bytes())==before
assert sha((D/'slot-stop-browser-probe.cjs').read_bytes())=='e3846107477785eb68a39e718e4adc9f188d4384e6c95dc5acac6162bf046285'
assert sha((D/'slot-stop-probe-hooks.cjs').read_bytes())=='d52c22017e16b9d174f20723262cf741ecce477b53745b87dc6bec463bc50207'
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
 (B,OW,'a8ca26e9d26422db1146a4d545791e8304f274ea12cf068f1a04fbcf7e21b48e','f182fd851ad3e316281f10e10ddd79de3752d4482c1c3666c70375bf4816dd1c'),
 (C,NW,'08cd13bf6cb3b7069f5fc3b57846545c7f0a05d72f2773662a5ec043536450c6','331f6234dba302860a93dd55dbcd6dc0b20cc0eb626b71d43f0ba4e513e395aa')]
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
cfg.update(out=str(R/'browser'),widths=[320,390,1365],naturalOnly=True)
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n')
(R/'exact-tree-receipt.json').write_text(json.dumps({'baseTree':tree(old),'nextTree':tree(new),'baseCommit':git(B,'rev-parse','HEAD'),'diagnosticCommit':git(W/'diagnostic','rev-parse','HEAD'),'baseCount':len(old),'nextCount':len(new),'diagnosticExtra':sorted(extra),'offlineManifestReceipts':[[offline,ms] for _,_,offline,ms in checks]},indent=2)+'\n')
print('DIAGNOSTIC_EXACT_TREES_OK',baseTree,headTree,flush=True)
