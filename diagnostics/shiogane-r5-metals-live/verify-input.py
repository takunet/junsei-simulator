#!/usr/bin/env python3
from pathlib import Path,PurePosixPath
import hashlib,json,os,subprocess,zipfile,stat
W=Path(os.environ['GITHUB_WORKSPACE'])
B=W/'base';H=W/'diagnostic';D=H/'diagnostics/shiogane-r5-metals-live';O=Path(os.environ['RUNNER_TEMP'])/'shiogane-r5-metals-live';R=O/'runtime';E=O/'evidence'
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
extras={'.github/workflows/shiogane-r5-metals-live-diagnostic.yml','diagnostics/shiogane-r5-metals-live/runtime-source.zip','diagnostics/shiogane-r5-metals-live/verify-input.py','diagnostics/shiogane-r5-metals-live/probe.cjs'}
assert git(B,'rev-parse','HEAD')==baseCommit and git(B,'rev-parse','HEAD^{tree}')==baseTree
old=tree(B);head=tree(H);assert len(old)==413 and set(head)==set(old)|extras
assert all(head[p]==v for p,v in old.items()) and all(head[p][0]=='100644' for p in extras)
runtime=D/'runtime-source.zip'
assert sha(runtime.read_bytes())=='62022c5a9571fc54b0299e388a92518aaaee5289f78402dd089862d74edc08a9'
R.mkdir()
with zipfile.ZipFile(runtime) as z:
 assert not z.testzip() and len(z.namelist())==28 and len(set(z.namelist()))==28
 checks=dict((n,h) for h,n in (line.split('  ',1) for line in z.read('RUNTIME-SHA256SUMS').decode().splitlines()))
 assert len(checks)==27 and set(z.namelist())==set(checks)|{'RUNTIME-SHA256SUMS'}
 for i in z.infolist():
  p=PurePosixPath(i.filename);assert not p.is_absolute() and '..' not in p.parts and not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16)
  q=R/i.filename;q.parent.mkdir(parents=True,exist_ok=True);b=z.read(i)
  if i.filename!='RUNTIME-SHA256SUMS':assert checks[i.filename]==sha(b)
  q.write_bytes(b)
for p in ('looks.mjs','clock-static.mjs','static-tests.mjs','geometry.mjs','core.mjs','preparation.mjs','inventory.mjs','display-account.mjs','ledger.mjs','renderer.mjs','bed-worker.mjs','main.mjs','jolt-backend.mjs'):
 subprocess.run(['node','--check',p],cwd=R,check=True,timeout=15)
p=subprocess.run(['node','static-tests.mjs'],cwd=R,check=True,timeout=20,text=True,stdout=subprocess.PIPE)
assert p.stdout.startswith('86 static '),p.stdout
clock=subprocess.check_output(['node','clock-static.mjs'],cwd=R,check=True,text=True,timeout=20)
assert clock.startswith('PASS original R5 byte')
parser=subprocess.check_output(['node',str(D/'probe.cjs'),'--self-test-webm'],check=True,text=True,timeout=15)
assert parser.startswith('6 pure WebM ')
(E/'static-tests.txt').write_text(p.stdout+clock+parser)
(E/'input-proof.json').write_text(json.dumps({'baseCommit':baseCommit,'baseTree':baseTree,'headCommit':git(H,'rev-parse','HEAD'),'headTree':git(H,'rev-parse','HEAD^{tree}'),'originalBlobsExact':413,'extras':sorted(extras),'runtimeSha':sha(runtime.read_bytes()),'runtimeFiles':checks,'staticTests':86,'noProductBuild':True,'noPhysicsRunYet':True},indent=2))
print('Verified 413 inherited product blobs and R5 physics original byte-for-byte; 86 static conditions, virtual 30-input 31s clock and six pure video PTS parser tests.')
