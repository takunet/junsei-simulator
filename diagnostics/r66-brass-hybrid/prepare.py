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
allowed={'.github/workflows/diagnostic-r66-brass-hybrid.yml',*['diagnostics/r66-brass-hybrid/'+n for n in ['binder.zip','prior-r64.zip','prior-r65.zip','main-ci-admission.json','expected-main.txt','prepare.py','pack-artifacts.py','font-environment.zip','font-preflight.py','environment-preflight.sh']]}
diff={k for k in set(b)|set(t) if b.get(k)!=t.get(k)}
assert diff==allowed and len(t)==447 and all(k not in b and t[k]['type']=='blob' and t[k]['mode']=='100644' for k in diff),'436 product leaves identical; 11 new diagnostic leaves only'
ad=json.loads((D/'main-ci-admission.json').read_bytes());ci=ad.get('mainCI') or {}
assert ad.get('bound') is True and ad.get('expectedHead')==expected and ad.get('expectedTree')==baseTree and ad.get('expectedLeaves')==436 and ci.get('headSha')==expected and ci.get('passed')==19 and ci.get('total')==19 and ci.get('conclusion')=='success' and isinstance(ci.get('workflowRunId'),int) and len(ci.get('proofSHA',''))==64 and ci.get('verifiedJST'),'UNBOUND: final main19/19 receipt required; do not run preflight'
archive=D/'binder.zip';r64=D/'prior-r64.zip';r65=D/'prior-r65.zip'
assert archive.stat().st_size==13011366 and H(archive.read_bytes())=='740ac9447ef7a88f6d522a901795e7569b8fabe90d25e6e8e1198a7e6821a7a3'
assert r64.stat().st_size==4054494 and H(r64.read_bytes())=='fc1c0f4b1a9ebbf8eb01a0ea153709934fd6b800d9cc8cf85fe4d31b7b28dc59'
assert r65.stat().st_size==7900407 and H(r65.read_bytes())=='1bd2756445563bf2119f746157d155082f2b8245f77c90e573a7c07854adc56a'
dest=tmp/'r54-replay-source';assert not dest.exists()
for p in (tmp,Path('/tmp')):assert shutil.disk_usage(p).free>2**30+384*2**20
with zipfile.ZipFile(archive) as z,zipfile.ZipFile(r64) as p,zipfile.ZipFile(r65) as q:
 za,zb,zc=[set(v.namelist()) for v in (z,p,q)]
 assert len(za)==len(z.namelist())==78 and len(zb)==len(p.namelist())==2 and len(zc)==len(q.namelist())==2 and all(v.testzip() is None for v in (z,p,q))
 assert not (za&zb or za&zc or zb&zc) and zb=={'r64-370-original-stills.zip','r64-370-original-records.zip'} and zc=={'r65-372-original-stills.zip','r65-372-original-records.zip'}
 raw=z.read('freeze-r66.json');assert H(raw)=='e93073921519af084769fda97546b51ed1c209118966dd2492b8e295def220c3'
 f=json.loads(raw)['files'];assert len(f)==81 and za|zb|zc==set(f)|{'freeze-r66.json'}
 for source in (z,p,q):
  for i in source.infolist():
   assert not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and not Path(i.filename).is_absolute() and '..' not in Path(i.filename).parts
   if i.filename in f:
    v=f[i.filename];r=source.read(i);assert len(r)==v['bytes'] and H(r)==v['sha256']
  source.extractall(dest)
verification=subprocess.check_output(['node',str(dest/'verify-r66.mjs')],cwd=dest,text=True);compile((dest/'run-r66-render.py').read_text(),'run-r66-render.py','exec')
report={'scope':'R66 H brass-role hybrid replay nonmerge only','base':expected,'head':actualHead,'baseTree':baseTree,'headTree':git(repo,'rev-parse','HEAD^{tree}').decode().strip(),'baseLeaves':len(b),'headLeaves':len(t),'diagnosticOnlyLeaves':sorted(diff),'productDiffCount':0,'archiveSHA':H(archive.read_bytes()),'priorR64SHA':H(r64.read_bytes()),'priorR65SHA':H(r65.read_bytes()),'freezeSHA':H(raw),'mainCIAdmission':ad,'staticVerification':verification,'preparedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds')}
(control/'prepare-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
