from pathlib import Path
import json,hashlib,sys
r=Path(sys.argv[1]);scope=sys.argv[2];r.mkdir(parents=True,exist_ok=True);p=r/'driver-exit.json';h=lambda b:hashlib.sha256(b).hexdigest()
if not p.exists():p.write_text(json.dumps({'scope':scope,'exitCode':2,'reason':'setup, build, or verifier terminal record absent; STOP','releaseApproved':False})+'\n')
s=json.loads(p.read_bytes());assert s['scope']==scope and s['releaseApproved'] is False;files={}
for f in r.rglob('*'):
 assert not f.is_symlink()
 if f.is_file():n=f.relative_to(r).as_posix();assert n!='artifact-manifest.json';files[n]={'bytes':f.stat().st_size,'sha256':h(f.read_bytes())}
(r/'artifact-manifest.json').write_text(json.dumps({'scope':scope,'driverExitCode':s['exitCode'],'files':files,'independentActualReviewPending':True,'releaseApproved':False},indent=2)+'\n')
assert all((r/n).stat().st_size==v['bytes']and h((r/n).read_bytes())==v['sha256']for n,v in files.items())
