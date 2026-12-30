#!/usr/bin/env python3
from pathlib import Path,PurePosixPath
import hashlib,json,os,subprocess,zipfile,stat
W=Path(os.environ['GITHUB_WORKSPACE'])
B=W/'base';H=W/'diagnostic';D=H/'diagnostics/shiogane-practical';O=Path(os.environ['RUNNER_TEMP'])/'shiogane-practical40';R=O/'runtime';E=O/'evidence'
E.mkdir(parents=True,exist_ok=True)
def gh(kind,b):return hashlib.sha1((kind+' '+str(len(b))+'\0').encode()+b).hexdigest()
def sha(b):return hashlib.sha256(b).hexdigest()
def git(p,*args):return subprocess.check_output(['git','-C',str(p),*args],text=True).strip()
def tree(p):
 rows={}
 for item in subprocess.check_output(['git','-C',str(p),'ls-tree','-rz','HEAD']).split(b'\0'):
  if not item:continue
  meta,n=item.split(b'\t',1);mode,kind,oid=meta.decode().split();n=n.decode();assert kind=='blob'
  q=p/n;assert q.is_file() and not q.is_symlink() and gh('blob',q.read_bytes())==oid,n
  rows[n]=(mode,oid)
 return rows
baseCommit='844bf162cf16869aca576084b0527086f80eb382';baseTree='759085947bd0e3eea302049ed1874b1d8bd1fb65'
extras={'.github/workflows/shiogane-practical40-diagnostic.yml','diagnostics/shiogane-practical/runtime-source.zip','diagnostics/shiogane-practical/verify-input.py','diagnostics/shiogane-practical/probe.cjs'}
assert git(B,'rev-parse','HEAD')==baseCommit and git(B,'rev-parse','HEAD^{tree}')==baseTree
old=tree(B);head=tree(H);assert len(old)==413 and set(head)==set(old)|extras
assert all(head[p]==v for p,v in old.items()) and all(head[p][0]=='100644' for p in extras)
runtime=D/'runtime-source.zip'
assert sha(runtime.read_bytes())=='cc2ec77ff1f4a299b2ab083da486447115b8b52e1a0c26071dbef37b68317ef0'
R.mkdir()
with zipfile.ZipFile(runtime) as z:
 assert not z.testzip() and len(z.namelist())==45 and len(set(z.namelist()))==45
 checks=dict((n,h) for h,n in (line.split('  ',1) for line in z.read('RUNTIME-SHA256SUMS').decode().splitlines()))
 assert len(checks)==44 and set(z.namelist())==set(checks)|{'RUNTIME-SHA256SUMS'}
 for i in z.infolist():
  p=PurePosixPath(i.filename);assert not p.is_absolute() and '..' not in p.parts and not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16)
  q=R/i.filename;q.parent.mkdir(parents=True,exist_ok=True);b=z.read(i)
  if i.filename!='RUNTIME-SHA256SUMS':assert checks[i.filename]==sha(b)
  q.write_bytes(b)
for p in ('static-tests.mjs','preload-stage.mjs','r31p-rest-reference.mjs','r29p-extension-prefix.mjs','r28-preload-prefix.mjs','r25-prepared-prefix.mjs','r24-opening-prefix.mjs','r19-2640-prefix.mjs','r18-2400-prefix.mjs','r17-147-prefix.mjs','r16-119-prefix.mjs','density159.mjs','lower-network.mjs','r14-prefix.mjs','support.mjs','maintenance.mjs','staged-fill.mjs','dense-stability.mjs','flow.mjs','looks.mjs','verify-static.mjs','experiment.mjs','geometry.mjs','core.mjs','preparation.mjs','inventory.mjs','display-account.mjs','ledger.mjs','renderer.mjs','bed-worker.mjs','main.mjs','jolt-backend.mjs'):
 subprocess.run(['node','--check',p],cwd=R,check=True,timeout=15)
p=subprocess.run(['node','static-tests.mjs'],cwd=R,check=True,timeout=20,text=True,stdout=subprocess.PIPE)
assert p.stdout.startswith('328 static '),p.stdout
v=subprocess.run(['node',str(D/'probe.cjs'),'--self-test-webm'],check=True,timeout=15,text=True,stdout=subprocess.PIPE)
assert v.stdout.startswith('6 pure WebM '),v.stdout
assert checks['renderer.mjs']=='9b52a605ca7af44ace9ed3777358a618b5dd0de62b0009489a8642f2e1421fa4' and checks['looks.mjs']=='119c6d1e36e7a6d7c13cfe6ddf8b999e129e44b5703aee154bc14b483c5e7ccd'
g=subprocess.run(['node','verify-static.mjs'],cwd=R,check=True,timeout=25,text=True,stdout=subprocess.PIPE);g=json.loads(g.stdout)
assert g['status']=='PASS_STATIC_ONLY' and g['fixtureMatricesCompared']==4434
(E/'renderer-static.json').write_text(json.dumps(g,indent=2))
(E/'static-tests.txt').write_text(p.stdout+v.stdout)
(E/'input-proof.json').write_text(json.dumps({'baseCommit':baseCommit,'baseTree':baseTree,'headCommit':git(H,'rev-parse','HEAD'),'headTree':git(H,'rev-parse','HEAD^{tree}'),'originalBlobsExact':413,'extras':sorted(extras),'runtimeSha':sha(runtime.read_bytes()),'runtimeFiles':checks,'staticTests':328,'rendererMatrixChecks':4434,'packetParserPureChecks':6,'noProductBuild':True,'noPhysicsRunYet':True},indent=2))
print('Verified 413 inherited product blobs and 44 exact isolated runtime files; 328 static conditions plus 6 WebM parser checks.')
