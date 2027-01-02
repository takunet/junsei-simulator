"""Seal every scope artifact file, even failed/partial diagnostics. Never
declare PASS: only independent v3 raw review and separate visual review can."""
from pathlib import Path
import hashlib,json,sys
root=Path(sys.argv[1]);scope=sys.argv[2];root.mkdir(parents=True,exist_ok=True)
p=root/'driver-exit.json'
if not p.exists():p.write_text(json.dumps({'scope':scope,'base':'5468980c61c90644bd49199e1187ecce1850e228','exitCode':2,'reason':'missing terminal setup/driver receipt; STOP','releaseApproved':False})+'\n')
status=json.loads(p.read_text());assert status['scope']==scope
files={}
for f in root.rglob('*'):
 assert not f.is_symlink()
 if f.is_file():
  n=f.relative_to(root).as_posix();assert n!='artifact-manifest.json';x=f.read_bytes();files[n]={'bytes':len(x),'sha256':hashlib.sha256(x).hexdigest()}
m={'scope':scope,'driverExitCode':status['exitCode'],'files':files,'rawVerifierStatus':'PENDING_NOT_PASS','releaseApproved':False}
(root/'artifact-manifest.json').write_text(json.dumps(m,indent=2)+'\n')
for n,r in files.items():x=(root/n).read_bytes();assert len(x)==r['bytes']and hashlib.sha256(x).hexdigest()==r['sha256']
print(json.dumps({'scope':scope,'files':len(files),'nativeIndependentReviewPending':True,'driverExit':status['exitCode']}))
