from pathlib import Path
import base64,datetime,hashlib,json,os,shutil,subprocess as sp
D=Path(__file__).resolve().parent
A=Path(os.environ['CAMPUS_BASE']).resolve()
R=Path(os.environ['RUNNER_TEMP']).resolve()/'campus-build'
E=Path(os.environ['RUNNER_TEMP']).resolve()/'campus-evidence'
E.mkdir();R.mkdir()
sha=lambda b:hashlib.sha256(b).hexdigest()
def obj(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def meta(f,m):
 b=f.read_bytes();return dict(mode=m,blob=obj('blob',b),sha256=sha(b),bytes=len(b))
def tree(rows):
 root={}
 for n,r in rows.items():
  d=root; parts=n.split('/')
  assert all(k not in ('','.','..') for k in parts)
  for k in parts[:-1]:d=d.setdefault(k,{})
  d[parts[-1]]=(r['mode'],r['blob'])
 def enc(d):
  a=[(k+'/','40000',k,enc(v)) if isinstance(v,dict) else (k,v[0],k,v[1]) for k,v in d.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(h) for _,m,k,h in sorted(a,key=lambda t:t[0].encode())))
 return enc(root)
def web(w):
 m=json.loads((w/'web-manifest.json').read_bytes());return m,set(m['generated'])|set(m['staticFiles'])|{'web-manifest.json'}
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
def write(name,v):(E/name).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def run(c,cmd,ln):
 env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 with (E/ln).open('w') as f:sp.run(cmd,cwd=c,env=env,stdout=f,stderr=sp.STDOUT,timeout=145,check=True)
git=lambda *a:sp.check_output(['git','-C',str(A),*a]).decode().strip()
now=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
base='a83f3faa846c63f6344163c4035e823474f32e8d'
bt='40375a19fab045994f8503c787abaa24fb63e122';nt='4b47fed3da88621796ab206ce9dbc54354c56d87'
begin=now()
assert os.environ['CAMPUS_BASE_COMMIT']==base and git('rev-parse','HEAD')==base and git('rev-parse','HEAD^{tree}')==bt
old=json.loads((D/'base-all-blobs.json').read_text());expected=json.loads((D/'candidate-all-blobs.json').read_text());proof=json.loads((D/'build-receipt.json').read_text())
assert tree(old)==bt and tree(expected)==nt and len(old)==len(expected)==413
assert proof['proposedTree']==nt and proof['officialBaseCommit']==base
bom={};raw=sp.check_output(['git','-C',str(A),'ls-tree','-rz','HEAD'])
for x in raw.split(b'\0'):
 if not x:continue
 m,n=x.decode().split('\t',1);mode,kind,h=m.split();assert kind=='blob'
 bom[n]=(mode,h)
assert bom=={n:(r['mode'],r['blob']) for n,r in old.items()}
assert {n:meta(A/n,r['mode']) for n,r in old.items()}==old
assert sha((A/'scripts/onomichi-campus-entry.cjs').read_bytes())==proof['legacyOfficialScriptSHA']=='904347e2bb80a29f0c5a9e54214eb22aaede0101727765652ae80b80bb560ca7'
m0,web0=web(A);assert len(web0)==46
assert sha((A/'web-manifest.json').read_bytes())==proof['oldManifestSHA']
assert {n:sha((A/n).read_bytes()) for n in web0}==proof['oldWebBytes']
focus='src/onomichi_campus.js';before=(A/focus).read_bytes();after=(D/'onomichi_campus.candidate.txt').read_bytes()
assert sha(before)==proof['sourceOriginalSHA'] and sha(after)==proof['sourceCandidateSHA'] and len(after)-len(before)==5324
B=R/'legacy-offline';C=R/'candidate-offline';W=R/'candidate-web'
assert shutil.disk_usage(R).free>500*1024**2
for n,v in old.items():
 cp(A/n,B/n);cp(A/n,C/n)
(C/focus).write_bytes(after)
run(B,['node','src/build.js'],'old-build.log')
oldSingle=(B/'index.html').read_bytes()
assert oldSingle==(B/'junsei-simulator.html').read_bytes()
assert sha(oldSingle)==m0['offlineSha256']==m0['roundTripSha256']==proof['standaloneBeforeSHA']
run(C,['node','src/build.js'],'next-build.log')
run(C,['node','scripts/verify.js'],'next-verify.log')
run(C,['node','src/build_web.js','--out',str(W)],'next-web.log')
run(C,['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(W)],'next-web-verify.log')
newSingle=(C/'index.html').read_bytes();assert newSingle==(C/'junsei-simulator.html').read_bytes()
assert len(newSingle)==proof['standaloneBytes'] and sha(newSingle)==proof['standaloneNextSHA']
def exchange(d,a,b):assert d.count(a)==1;return d.replace(a,b)
assert newSingle==exchange(oldSingle,before,after) and oldSingle==exchange(newSingle,after,before)
m,wn=web(W);assert len(wn)==46 and m['staticFiles']==m0['staticFiles']
assert sha((W/'web-manifest.json').read_bytes())==proof['nextManifestSHA']
assert {n:sha((W/n).read_bytes()) for n in wn}==proof['nextWebBytes']
assert m['offlineSha256']==m['roundTripSha256']==sha(newSingle) and m['offlineGitBlobSha1']==obj('blob',newSingle) and len(newSingle)==m['bytes']
for n,v in {**m['generated'],**m['staticFiles']}.items():
 b=(W/n).read_bytes();assert len(b)==v['bytes'] and sha(b)==v['sha256'],n
 if 'sri' in v:assert v['sri']=='sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()
ro=[n for n in web0-wn if '/runtime-' in n];rn=[n for n in wn-web0 if '/runtime-' in n];assert len(ro)==len(rn)==1
a=(A/ro[0]).read_bytes();b=(W/rn[0]).read_bytes()
assert sha(a)==proof['runtimeBeforeSHA'] and sha(b)==proof['runtimeNextSHA']
assert len(b)==proof['runtimeBytes'] and len(b)<=8*1024**2
assert exchange(a,before,after)==b and exchange(b,after,before)==a
candidate=dict(old)
for n in web0-wn:candidate.pop(n)
for n in wn|{focus}:candidate[n]=meta((W if n in wn else C)/n,old.get(n,{'mode':'100644'})['mode'])
assert candidate==expected and tree(candidate)==nt
assert {n:meta((W if n in wn else C)/n,r['mode']) for n,r in candidate.items()}==expected
assert {n:meta(A/n,r['mode']) for n,r in old.items()}==old
cfg={'old':{'single':str(B/'index.html'),'web':str(A),'manifestSHA':proof['oldManifestSHA']},'next':{'single':str(C/'index.html'),'web':str(W),'manifestSHA':proof['nextManifestSHA']},'out':str(E/'actual')}
(R/'qa-config.json').write_text(json.dumps(cfg,indent=2)+'\n')
(R/'qa-related-config.json').write_text(json.dumps({**cfg,'out':str(E/'related')},indent=2)+'\n')
write('runner-proof.json',dict(startJST=begin,endJST=now(),baseCommit=base,baseTree=bt,candidateTree=nt,official413Verified=True,completeProduct413Verified=True,unchanged407=True,reconstructedOldSingle=True,standaloneReverseExact=True,runtimeReverseExact=True,runtimeBytes=len(b),standaloneBytes=len(newSingle),sourceSHA=sha(after),oldManifestSHA=proof['oldManifestSHA'],nextManifestSHA=proof['nextManifestSHA'],gateBrowsers=12,relatedFXBrowsers=2,legacyOfficialActual=1,legacyOfficialScriptSHA=proof["legacyOfficialScriptSHA"]))
print('EXACT_PRODUCT_413',nt,len(b),flush=True)
