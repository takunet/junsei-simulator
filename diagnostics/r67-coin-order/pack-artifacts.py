"""Lossless bounded output of display-only test. Preserve failed preflights separately."""
import hashlib,json,os,shutil
from pathlib import Path
from datetime import datetime,timezone
H=lambda b:hashlib.sha256(b).hexdigest();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r54-render-control';src=tmp/'r54-replay-source'/'actual-r67-render-profile';control.mkdir(exist_ok=True)
stills=control/'stills';records=control/'records';stills.mkdir();records.mkdir();files={};total=0;bad=[]
if src.is_dir():
 for p in sorted(src.iterdir()):
  if not p.is_file() or p.is_symlink():bad.append(p.name);continue
  n=p.name;group=stills if n.endswith('.png') else records;size=p.stat().st_size;total+=size
  if size>48*2**20 or total>128*2**20:bad.append(n);continue
  target=group/n;shutil.copyfile(p,target);h=H(p.read_bytes());assert target.stat().st_size==size and H(target.read_bytes())==h
  files[n]={'bytes':size,'sha256':h,'group':group.name}
manifest={'scope':'R67 I coin depth-order display only; no physical/game mutation','checkedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds'),'actualSourcePresent':src.is_dir(),'sourceTotalBytes':total,'bounded':not bad and total<=128*2**20,'excludedUnsafeOrOversize':bad,'files':files,'rootOriginalSourceSHA':'995a934cf4c33e261c68c735d5e9751884648dacc2707c27655bf5ad114ba8da','priorR64R65SHA':'bf212cb2c2b3f4b1ac6fe02cbe282e4f42885c1f40601b872ad93ddfde951d4e','priorR66SHA':'5d4e233d044e1b9f063b75a5c5bcee486acdcf8ee700499ebeceea778c771ebf','sourceFreezeSHA':'080b6737a886000e148ae9084a4cb271b3902d338cc3a7ff7aab53280183b6cb'}
(control/'raw-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
r=records/'receipt.json'
if r.exists():
 q=json.loads(r.read_bytes());assert not q['actualPhysicsExecuted'] and not q['productPass'] and not q['candidateAdopted']
 for n,v in q.get('artifacts',{}).items():assert n in files and files[n]['bytes']==v['bytes'] and files[n]['sha256']==v['sha256']
if bad:raise RuntimeError('invalid raw output, no fallback')
print(json.dumps(manifest))
