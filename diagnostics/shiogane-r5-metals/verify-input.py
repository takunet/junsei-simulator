from pathlib import Path
import hashlib,json,zipfile,subprocess,os,stat
from pathlib import PurePosixPath
sha=lambda b:hashlib.sha256(b).hexdigest()
def git(p,*a):return subprocess.check_output(['git','-C',str(p),*a],text=True).strip()
def inherited(p):
 out={}
 raw=subprocess.check_output(['git','-C',str(p),'ls-tree','-rz','HEAD'])
 for row in raw.split(b'\0'):
  if not row:continue
  m,n=row.split(b'\t',1);mode,kind,h=m.decode().split();n=n.decode();assert kind=='blob'
  f=p/n;assert f.is_file() and not f.is_symlink();b=f.read_bytes()
  assert hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==h
  out[n]=(mode,h)
 return out
w=Path(os.environ['GITHUB_WORKSPACE']);base=w/'base';head=w/'diagnostic';dest=Path(os.environ['RUNNER_TEMP'])/'shiogane-metals';dest.mkdir(exist_ok=False);r=dest/'runtime';r.mkdir();e=dest/'integrity';e.mkdir()
bc='844bf162cf16869aca576084b0527086f80eb382';bt='759085947bd0e3eea302049ed1874b1d8bd1fb65'
assert git(base,'rev-parse','HEAD')==bc and git(base,'rev-parse','HEAD^{tree}')==bt
a,b=inherited(base),inherited(head);prefix='diagnostics/shiogane-r5-metals/'
added={'.github/workflows/shiogane-r5-metals-pose.yml',*(prefix+n for n in ['verify-input.py','official.cjs','fixed-native-pose.zip'])}
assert len(a)==413 and set(b)==set(a)|added and set(a).isdisjoint(added) and all(b[n]==v for n,v in a.items()) and all(b[n][0]=='100644' for n in added)
src=head/prefix/'fixed-native-pose.zip';assert sha(src.read_bytes())=='d927184d534ca10f11e252caa2e16530790036a8dc3b182b6e00a9e6a7c3ee56';v={}
with zipfile.ZipFile(src) as z:
 names=z.namelist();assert len(names)==len(set(names))==15 and z.testzip() is None
 sums={n:h for h,n in (line.split('  ',1) for line in z.read('SHA256SUMS').decode().splitlines())};assert set(sums)==set(names)-{'SHA256SUMS'}
 for i in z.infolist():
  p=PurePosixPath(i.filename);assert not p.is_absolute() and '..' not in p.parts and not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16)
  data=z.read(i);q=r/i.filename;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(data)
  if i.filename in sums:assert sha(data)==sums[i.filename];v[i.filename]=sums[i.filename]
def node(cmd):return subprocess.check_output(['node',*cmd],cwd=r,text=True,timeout=25)
for f in ['replay.cjs','freeze-pose.mjs','candidate/looks.mjs','candidate/renderer.mjs',str(head/prefix/'official.cjs')]:node(['--check',f])
tests=node(['meter-static.cjs','r5-authentic-dry-poses.json','archived-r5','candidate']);assert tests.count('expected rejection')==6
tests+=node([str(head/prefix/'official.cjs'),'r5-authentic-dry-poses.json','archived-r5','candidate','--static']);assert 'PASS: same two' in tests
(e/'static.txt').write_text(tests);(e/'input-proof.json').write_text(json.dumps({'base':bc,'baseTree':bt,'head':git(head,'rev-parse','HEAD'),'headTree':git(head,'rev-parse','HEAD^{tree}'),'unchanged':413,'extras':sorted(added),'fixedPayloadSHA256':sha(src.read_bytes()),'sources':v,'expectedImages':12,'runtimeContainsPhysicsLaunch':False},indent=2));print('413 inherited product blobs exact, 4 additions only; real-pose fixtures, source and tests verified.')

