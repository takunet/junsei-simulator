"""Lossless bounded output of display-only test. Preserve failed preflights separately."""
import hashlib,json,os,shutil
from pathlib import Path
from datetime import datetime,timezone
H=lambda b:hashlib.sha256(b).hexdigest();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r54-render-control';src=tmp/'r54-replay-source'/'actual-r66-render-profile';control.mkdir(exist_ok=True)
stills=control/'stills';records=control/'records';stills.mkdir();records.mkdir();files={};total=0;bad=[]
if src.is_dir():
 for p in sorted(src.iterdir()):
  if not p.is_file() or p.is_symlink():bad.append(p.name);continue
  n=p.name;group=stills if n.endswith('.png') else records;size=p.stat().st_size;total+=size
  if size>48*2**20 or total>128*2**20:bad.append(n);continue
  target=group/n;shutil.copyfile(p,target);h=H(p.read_bytes());assert target.stat().st_size==size and H(target.read_bytes())==h
  files[n]={'bytes':size,'sha256':h,'group':group.name}
manifest={'scope':'R66 H brass-role hybrid display only; no physical/game mutation','checkedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds'),'actualSourcePresent':src.is_dir(),'sourceTotalBytes':total,'bounded':not bad and total<=128*2**20,'excludedUnsafeOrOversize':bad,'files':files,'rootOriginalSourceSHA':'740ac9447ef7a88f6d522a901795e7569b8fabe90d25e6e8e1198a7e6821a7a3','priorR64SHA':'fc1c0f4b1a9ebbf8eb01a0ea153709934fd6b800d9cc8cf85fe4d31b7b28dc59','priorR65SHA':'1bd2756445563bf2119f746157d155082f2b8245f77c90e573a7c07854adc56a','sourceFreezeSHA':'e93073921519af084769fda97546b51ed1c209118966dd2492b8e295def220c3'}
(control/'raw-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
r=records/'receipt.json'
if r.exists():
 q=json.loads(r.read_bytes());assert not q['actualPhysicsExecuted'] and not q['productPass'] and not q['candidateAdopted']
 for n,v in q.get('artifacts',{}).items():assert n in files and files[n]['bytes']==v['bytes'] and files[n]['sha256']==v['sha256']
if bad:raise RuntimeError('invalid raw output, no fallback')
print(json.dumps(manifest))
