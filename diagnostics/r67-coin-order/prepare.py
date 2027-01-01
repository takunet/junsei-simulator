"""Guard exact official base and isolated 11-leaf diagnostic delta; unpack frozen replay only."""
import hashlib,json,os,subprocess,zipfile,stat,shutil
from pathlib import Path
from datetime import datetime,timezone
H=lambda b:hashlib.sha256(b).hexdigest();D=Path(__file__).resolve().parent;repo=D.parents[1];base=Path(os.environ['R54_BASE_CHECKOUT']).resolve();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r54-render-control';control.mkdir(exist_ok=True)
expected=(D/'expected-main.txt').read_text().strip();assert expected=='78024da74aea5f40ab760c1ab421b2ca00e4e8bf'
git=lambda folder,*args:subprocess.check_output(['git','-C',str(folder),*args])
def tree(folder):
 out={}
 for raw in git(folder,'ls-tree','-r','-z','HEAD').split(b'\0'):
  if raw:
   meta,name=raw.split(b'\t',1);mode,kind,oid=meta.decode().split();out[name.decode()]={'mode':mode,'type':kind,'sha':oid}
 return out
actualBase=git(base,'rev-parse','HEAD').decode().strip();actualHead=git(repo,'rev-parse','HEAD').decode().strip();baseTree=git(base,'rev-parse','HEAD^{tree}').decode().strip();parent=' '.join(line.split()[1] for line in git(repo,'cat-file','-p','HEAD').decode().split(chr(10)*2,1)[0].splitlines() if line.startswith('parent '))
assert actualBase==expected==os.environ['R54_EXPECTED_BASE'] and actualHead==os.environ['R54_EXPECTED_HEAD'] and parent==expected and baseTree=='e11402fc446db4dedd9d73c774835a838afc6fd7'
b,t=tree(base),tree(repo);assert len(b)==436
allowed={'.github/workflows/diagnostic-r67-coin-order.yml',*['diagnostics/r67-coin-order/'+n for n in ['binder.zip','prior-r64-r65.zip','prior-r66.zip','main-ci-admission.json','expected-main.txt','prepare.py','pack-artifacts.py','font-environment.zip','font-preflight.py','environment-preflight.sh']]}
diff={k for k in set(b)|set(t) if b.get(k)!=t.get(k)}
assert diff==allowed and len(t)==447 and all(k not in b and t[k]['type']=='blob' and t[k]['mode']=='100644' for k in diff),'436 product leaves identical; 11 new diagnostic leaves only'
ad=json.loads((D/'main-ci-admission.json').read_bytes());ci=ad.get('mainCI') or {}
assert ad.get('bound') is True and ad.get('expectedHead')==expected and ad.get('expectedTree')==baseTree and ad.get('expectedLeaves')==436 and ci.get('headSha')==expected and ci.get('passed')==19 and ci.get('total')==19 and ci.get('conclusion')=='success' and isinstance(ci.get('workflowRunId'),int) and ci.get('proofSHA')=='3e52a0755e06b49076b663330b2bf406606e8bb19cfbf4550ab1a43d92c8fd05' and ci.get('workflowRunId')==53115323078 and ci.get('verifiedJST'),'UNBOUND: final main19/19 receipt required; do not run preflight'
archive=D/'binder.zip';r64=D/'prior-r64-r65.zip';r65=D/'prior-r66.zip'
assert archive.stat().st_size==13061162 and H(archive.read_bytes())=='995a934cf4c33e261c68c735d5e9751884648dacc2707c27655bf5ad114ba8da'
assert r64.stat().st_size==11954879 and H(r64.read_bytes())=='bf212cb2c2b3f4b1ac6fe02cbe282e4f42885c1f40601b872ad93ddfde951d4e'
assert r65.stat().st_size==8057526 and H(r65.read_bytes())=='5d4e233d044e1b9f063b75a5c5bcee486acdcf8ee700499ebeceea778c771ebf'
dest=tmp/'r54-replay-source';assert not dest.exists()
for p in (tmp,Path('/tmp')):assert shutil.disk_usage(p).free>2**30+384*2**20
with zipfile.ZipFile(archive) as z,zipfile.ZipFile(r64) as p,zipfile.ZipFile(r65) as q:
 za,zb,zc=[set(v.namelist()) for v in (z,p,q)]
 assert len(za)==len(z.namelist())==95 and len(zb)==len(p.namelist())==4 and len(zc)==len(q.namelist())==2 and all(v.testzip() is None for v in (z,p,q))
 assert not (za&zb or za&zc or zb&zc) and zb=={'r64-370-original-stills.zip','r64-370-original-records.zip','r65-372-original-stills.zip','r65-372-original-records.zip'} and zc=={'r66-374-original-stills.zip','r66-374-original-records.zip'}
 raw=z.read('freeze-r67.json');assert H(raw)=='080b6737a886000e148ae9084a4cb271b3902d338cc3a7ff7aab53280183b6cb'
 f=json.loads(raw)['files'];assert len(f)==100 and za|zb|zc==set(f)|{'freeze-r67.json'}
 for source in (z,p,q):
  for i in source.infolist():
   assert not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and not Path(i.filename).is_absolute() and '..' not in Path(i.filename).parts
   if i.filename in f:
    v=f[i.filename];r=source.read(i);assert len(r)==v['bytes'] and H(r)==v['sha256']
  source.extractall(dest)
verification=subprocess.check_output(['node',str(dest/'verify-r67.mjs')],cwd=dest,text=True);compile((dest/'run-r67-render.py').read_text(),'run-r67-render.py','exec')
report={'scope':'R67 I coin depth-order replay nonmerge only','base':expected,'head':actualHead,'baseTree':baseTree,'headTree':git(repo,'rev-parse','HEAD^{tree}').decode().strip(),'baseLeaves':len(b),'headLeaves':len(t),'diagnosticOnlyLeaves':sorted(diff),'productDiffCount':0,'archiveSHA':H(archive.read_bytes()),'priorR64R65SHA':H(r64.read_bytes()),'priorR66SHA':H(r65.read_bytes()),'freezeSHA':H(raw),'mainCIAdmission':ad,'staticVerification':verification,'preparedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds')}
(control/'prepare-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
