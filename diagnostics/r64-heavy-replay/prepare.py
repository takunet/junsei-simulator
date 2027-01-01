"""Guard exact official base and isolated 8-leaf diagnostic delta; unpack frozen replay only."""
import hashlib,json,os,subprocess,zipfile,stat,shutil
from pathlib import Path
from datetime import datetime,timezone
H=lambda b:hashlib.sha256(b).hexdigest();D=Path(__file__).resolve().parent;repo=D.parents[1];base=Path(os.environ['R54_BASE_CHECKOUT']).resolve();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r54-render-control';control.mkdir(exist_ok=True)
expected=(D/'expected-main.txt').read_text().strip();assert expected=='bea1034995aba3757af7536ba0ca4979b4f42c41'
git=lambda folder,*args:subprocess.check_output(['git','-C',str(folder),*args])
def tree(folder):
 out={}
 for raw in git(folder,'ls-tree','-r','-z','HEAD').split(b'\0'):
  if raw:
   meta,name=raw.split(b'\t',1);mode,kind,oid=meta.decode().split();out[name.decode()]={'mode':mode,'type':kind,'sha':oid}
 return out
actualBase=git(base,'rev-parse','HEAD').decode().strip();actualHead=git(repo,'rev-parse','HEAD').decode().strip();baseTree=git(base,'rev-parse','HEAD^{tree}').decode().strip();parent=' '.join(line.split()[1] for line in git(repo,'cat-file','-p','HEAD').decode().split(chr(10)*2,1)[0].splitlines() if line.startswith('parent '))
assert actualBase==expected==os.environ['R54_EXPECTED_BASE'] and actualHead==os.environ['R54_EXPECTED_HEAD'] and parent==expected and baseTree=='40add353ffc00660754cd8fb185ef9ec5b392fd8'
b,t=tree(base),tree(repo);assert len(b)==436
allowed={'.github/workflows/diagnostic-r64-heavy-replay.yml',*['diagnostics/r64-heavy-replay/'+n for n in ['binder.zip','expected-main.txt','prepare.py','pack-artifacts.py','font-environment.zip','font-preflight.py','environment-preflight.sh']]}
diff={k for k in set(b)|set(t) if b.get(k)!=t.get(k)}
assert diff==allowed and len(t)==444 and all(k not in b and t[k]['type']=='blob' and t[k]['mode']=='100644' for k in diff),'436 product leaves identical; 8 new diagnostic leaves only'
archive=D/'binder.zip';assert archive.stat().st_size==12943868 and H(archive.read_bytes())=='8ff132f7f0e67c5a4a11bcee4340136b6202a7ef6cf8e08152a296fad4258982'
dest=tmp/'r54-replay-source';assert not dest.exists()
for p in (tmp,Path('/tmp')):assert shutil.disk_usage(p).free>2**30+384*2**20
with zipfile.ZipFile(archive) as z:
 assert len(z.namelist())==47 and len(set(z.namelist()))==47 and z.testzip() is None
 raw=z.read('freeze-r64.json');assert H(raw)=='4df92877d3ef155a1bd2c39d841a902f85d4ee3b2402ebcf79d5d3c9ae2b6272'
 f=json.loads(raw)['files'];assert len(f)==46 and set(z.namelist())==set(f)|{'freeze-r64.json'}
 for i in z.infolist():
  assert not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and not Path(i.filename).is_absolute() and '..' not in Path(i.filename).parts
  if i.filename in f:
   q=f[i.filename];r=z.read(i);assert len(r)==q['bytes'] and H(r)==q['sha256']
 z.extractall(dest)
verification=subprocess.check_output(['node',str(dest/'verify-r64.mjs')],cwd=dest,text=True);compile((dest/'run-r64-render.py').read_text(),'run-r64-render.py','exec')
report={'scope':'R64 R1 heavy replay nonmerge only','base':expected,'head':actualHead,'baseTree':baseTree,'headTree':git(repo,'rev-parse','HEAD^{tree}').decode().strip(),'baseLeaves':len(b),'headLeaves':len(t),'diagnosticOnlyLeaves':sorted(diff),'productDiffCount':0,'archiveSHA':H(archive.read_bytes()),'freezeSHA':H(raw),'staticVerification':verification,'preparedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds')}
(control/'prepare-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
