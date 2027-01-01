"""Archive original actual A/B PNG/mask/JSON bytes only; preserve failure prefixes, never re-encode."""
import os,json,pathlib,hashlib,zipfile
from datetime import datetime,timezone
tmp=pathlib.Path(os.environ['RUNNER_TEMP']);c=tmp/'front24-control';c.mkdir(exist_ok=True);d=tmp/'front24-harness'/'actual-run1';vol=c/'raw-volumes';vol.mkdir()
H=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest();meta={};items=[];bad=[];total=0
if d.exists():
 for p in sorted(d.iterdir()):
  if not p.is_file() or p.is_symlink():bad.append(str(p.name));continue
  size=p.stat().st_size;total+=size
  if size>48*2**20 or total>192*2**20:bad.append(p.name);continue
  meta[p.name]={'bytes':size,'sha256':H(p)};items.append((p,size))
bins=[]
for v in sorted(items,key=lambda x:(-x[1],x[0].name)):
 for b in bins:
  if sum(x[1] for x in b)+v[1]<=32*2**20:b.append(v);break
 else:bins.append([v])
volumes=[]
for i,b in enumerate(bins,1):
 p=vol/f'raw-volume-{i:02}.zip'
 with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED,compresslevel=1) as z:
  for f,size in sorted(b):z.write(f,f.name);meta[f.name]['volume']=p.name
 with zipfile.ZipFile(p) as z:
  assert z.testzip() is None and len(z.namelist())==len(b)
  for name in z.namelist():x=z.read(name);assert len(x)==meta[name]['bytes'] and hashlib.sha256(x).hexdigest()==meta[name]['sha256']
 volumes.append({'name':p.name,'bytes':p.stat().st_size,'sha256':H(p),'CRC':len(b),'members':sorted(x[0].name for x in b)})
 if p.stat().st_size>32*2**20:bad.append('oversize compressed '+p.name)
m={'scope':'front24 actual original framebuffer PNG, lossless masks and timing/raw receipts; exact recorded anchor display-only; no source replay render fabricated, no native physics or product','actualOutputPresent':d.exists(),'actualReceiptPresent':(d/'receipt.json').exists(),'sourceHarnessSHA':'2f0b0e44a3c8ab1cd2870543f610c0e65433eed9d4feffca8e913d17209f0f1e','sourceHarnessFreezeSHA':'d41ff4594bfca19d6d8fb3a3338c7ddb7f7b8cb2c331dcc613d1cddf27b52d6e','sourceReplaySHA':'f78e8d37b81abd7eb18861e1d0ad73c11ab3f69182fa077d8f1f8237c85a8847','checkedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds'),'sourceTotalBytes':total,'bounded':not bad and len(volumes)<=12,'unsafeOrOversize':bad,'rawVolumeCount':len(volumes),'files':meta,'volumes':volumes,'product':False}
(c/'raw-manifest.json').write_text(json.dumps(m,indent=2)+'\n');print(json.dumps({k:v for k,v in m.items() if k!='files'}))
if bad or len(volumes)>12:raise RuntimeError('raw cap/packing NG; emergency original directory retained')
