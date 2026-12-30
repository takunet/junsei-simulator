"""Always run. Cap outbound raw artifact; preserve SHA index and never manufacture missing files."""
import os,hashlib,json
from pathlib import Path
R=Path(os.environ['RUNNER_TEMP']).resolve()/'card29-actual';Q=R/'raw';S=R/'summary';S.mkdir(exist_ok=True,parents=True)
rows={}
if Q.exists():
 for f in Q.rglob('*'):
  if f.is_file():
   H=hashlib.sha256()
   with f.open('rb')as h:
    for b in iter(lambda:h.read(1048576),b''):H.update(b)
   rows[str(f.relative_to(Q))]={'bytes':f.stat().st_size,'sha256':H.hexdigest()}
total=sum(v['bytes']for v in rows.values());largest=max((v['bytes']for v in rows.values()),default=0)
allowed=0<total<=32*1024**2 and largest<=8*1024**2
(S/'raw-manifest.json').write_text(json.dumps({'rawUploadAllowed':allowed,'rawBytes':total,'largest':largest,'files':rows,'notTruncated':True,'rawMissingOrOverCap':not allowed},indent=2)+'\n')
with open(os.environ['GITHUB_OUTPUT'],'a')as f:f.write('raw_ok='+str(allowed).lower()+'\n')
if not allowed:raise SystemExit(1)
