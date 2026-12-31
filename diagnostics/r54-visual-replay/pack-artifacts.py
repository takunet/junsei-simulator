"""Lossless local staging and separate bounded artifacts; actual source files remain temporary."""
import hashlib,json,os,shutil,sys
from pathlib import Path
from datetime import datetime,timezone
h=lambda b:hashlib.sha256(b).hexdigest();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r54-render-control';src=tmp/'r54-replay-source'/'actual-r54-render-remote-r1';control.mkdir(exist_ok=True)
media=control/'media';stills=control/'stills';records=control/'records';media.mkdir();stills.mkdir();records.mkdir()
files={};total=0;bad=[]
if src.is_dir():
 for p in sorted(src.iterdir()):
  if not p.is_file() or p.is_symlink():bad.append(p.name);continue
  n=p.name;dest=media if n.endswith('.mp4') else stills if n.endswith('.png') else records
  size=p.stat().st_size;total+=size
  if size>80*1024**2 or total>100*1024**2:bad.append(n);continue
  target=dest/n;shutil.copyfile(p,target);digest=h(p.read_bytes());assert target.stat().st_size==size and h(target.read_bytes())==digest
  files[n]={'bytes':size,'sha256':digest,'group':dest.name}
manifest={'scope':'R54 separate bounded diagnostic-only output; no product or account mutation','checkedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds'),'actualSourcePresent':src.is_dir(),'sourceTotalBytes':total,'bounded':total<=100*1024**2 and not bad,'excludedUnsafeOrOversize':bad,'files':files,'rootOriginalSourceSHA':'bedb98c73dc0d4461f836331d569cc82437f08bb7752f8197328ce8eaa131e33'}
(control/'raw-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
# If a bounded actual receipt is available, verify every output referenced there against copied files.
r=records/'receipt.json'
if r.exists():
 a=json.loads(r.read_bytes())
 for n,v in a.get('artifacts',{}).items():assert n in files and files[n]['bytes']==v['bytes'] and files[n]['sha256']==v['sha256'],n
 assert a['actualPhysicsExecuted'] is False and a['productPass'] is False
if bad:raise RuntimeError('unsafe or oversized output; do not fetch fallback without separate authorization')
print(json.dumps(manifest))
