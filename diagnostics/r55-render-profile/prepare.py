"""R54 remote diagnostics only: prove product tree unchanged and extract immutable original static replay."""
import hashlib,json,os,re,subprocess,sys,zipfile,stat,shutil
from pathlib import Path
from datetime import datetime,timezone
h=lambda b:hashlib.sha256(b).hexdigest()
D=Path(__file__).resolve().parent;repo=D.parents[1];base=Path(os.environ['R54_BASE_CHECKOUT']).resolve();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r54-render-control';control.mkdir(exist_ok=True)
utc=lambda:datetime.now(timezone.utc).isoformat(timespec='milliseconds')
expected=(D/'expected-main.txt').read_text().strip();assert re.fullmatch('[0-9a-f]{40}',expected)
git=lambda folder,*args:subprocess.check_output(['git','-C',str(folder),*args])
def tree(folder):
 out={}
 for raw in git(folder,'ls-tree','-r','-z','HEAD').split(b'\0'):
  if not raw:continue
  meta,name=raw.split(b'\t',1);mode,kind,oid=meta.decode().split();out[name.decode()]={'mode':mode,'type':kind,'sha':oid}
 return out
actualBase=git(base,'rev-parse','HEAD').decode().strip();actualHead=git(repo,'rev-parse','HEAD').decode().strip();parent=' '.join(line.split()[1] for line in git(repo,'cat-file','-p','HEAD').decode().split(chr(10)*2,1)[0].splitlines() if line.startswith('parent '))
assert expected==actualBase==os.environ['R54_EXPECTED_BASE'] and actualHead==os.environ['R54_EXPECTED_HEAD'] and parent==expected,'exact current official base and dedicated one-parent diagnostic commit required'
b,t=tree(base),tree(repo)
allowed={'.github/workflows/diagnostic-r55-render-profile.yml',*['diagnostics/r55-render-profile/'+n for n in ['binder.zip','expected-main.txt','prepare.py','pack-artifacts.py','font-environment.zip','font-preflight.py','environment-preflight.sh','profile.zip']]}
diff={k for k in set(b)|set(t) if b.get(k)!=t.get(k)}
assert diff==allowed and all(k not in b and t[k]['type']=='blob' and t[k]['mode']=='100644' for k in diff),'product or unexpected leaf differs'
archive=D/'binder.zip';assert archive.stat().st_size==1600475 and h(archive.read_bytes())=='bedb98c73dc0d4461f836331d569cc82437f08bb7752f8197328ce8eaa131e33'
dest=tmp/'r54-replay-source';assert not dest.exists()
for p in [tmp,Path('/tmp')]:assert shutil.disk_usage(p).free>1024**3+384*1024**2
with zipfile.ZipFile(archive) as z:
 assert len(z.namelist())==18 and z.testzip() is None and len(z.namelist())==len(set(z.namelist()))
 fraw=z.read('freeze-r54.json');assert h(fraw)=='a29d4fcbe06ec32122aabad56a39ff05471e74136823192d99fd914e472b64b7'
 files=json.loads(fraw)['files'];assert len(files)==17 and set(z.namelist())==set(files)|{'freeze-r54.json'}
 for i in z.infolist():
  assert not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and not Path(i.filename).is_absolute() and '..' not in Path(i.filename).parts
  if i.filename in files:
   v=files[i.filename];raw=z.read(i);assert len(raw)==v['bytes'] and h(raw)==v['sha256']
 z.extractall(dest)
# R54 exact archive remains independently verified; append disjoint derived replay-only files.
profile=D/'profile.zip';assert profile.stat().st_size==1177553 and h(profile.read_bytes())=='1571cde1602bac0f1e0633774ff76a4eb6a51b26d7d67e90ebe61f5790714bbd'
with zipfile.ZipFile(profile) as z:
 assert len(z.namelist())==7 and z.testzip() is None and len(set(z.namelist()))==7
 praw=z.read('freeze-r55-profile.json');assert h(praw)=='2e63127f25c11094953e2187f9562a82d3cf620c7075f909d448f34a5a1a243c'
 pm=json.loads(praw)['files'];assert len(pm)==6 and set(z.namelist())==set(pm)|{'freeze-r55-profile.json'}
 for i in z.infolist():
  assert not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and Path(i.filename).name==i.filename and not (dest/i.filename).exists()
  if i.filename in pm:
   v=pm[i.filename];raw=z.read(i);assert len(raw)==v['bytes'] and h(raw)==v['sha256']
 z.extractall(dest)
for n,v in files.items():
 b=(dest/n).read_bytes();assert len(b)==v['bytes'] and h(b)==v['sha256']
for n in ['profile-renderer.mjs','main-r55.mjs']:subprocess.check_call(['node','--check',str(dest/n)])
compile((dest/'run-r55-profile.py').read_text(),'run-r55-profile.py','exec')
verification=subprocess.check_output(['node',str(dest/'verify-r54-static.mjs')],cwd=dest,text=True)
report={'scope':'nonmerge R55 rendering profile; exact original R54 and disjoint profile source; product tree unchanged','base':expected,'head':actualHead,'baseTree':git(base,'rev-parse','HEAD^{tree}').decode().strip(),'headTree':git(repo,'rev-parse','HEAD^{tree}').decode().strip(),'baseLeaves':len(b),'headLeaves':len(t),'diagnosticOnlyLeaves':sorted(diff),'productDiffCount':0,'archiveSHA':h(archive.read_bytes()),'freezeSHA':h(fraw),'profileArchiveSHA':h(profile.read_bytes()),'profileFreezeSHA':h(praw),'staticVerification':json.loads(verification.strip()),'preparedUTC':utc()}
(control/'prepare-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
