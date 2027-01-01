"""Preserve actual raw/failures in separate bounded, CRC/SHA-verified ZIP volumes; originals stay untouched."""
import os,json,pathlib,hashlib,zipfile,shutil
from datetime import datetime,timezone
t=pathlib.Path(os.environ['RUNNER_TEMP']);c=t/'r69-control';s=t/'r69-source';c.mkdir(exist_ok=True);vol=c/'raw-volumes';st=c/'stills';vol.mkdir();st.mkdir()
sha=lambda b:hashlib.sha256(b).hexdigest();meta={};items=[];total=0;bad=[];scopes=[]
for mode in ['off','on']:
 d=s/f'actual-r69-pc-high-w2-{mode}-run1';scopes.append({'mode':mode,'actualOutputPresent':d.exists()})
 if not d.exists():continue
 for p in sorted(d.iterdir()):
  if not p.is_file() or p.is_symlink():bad.append(str(p));continue
  n=f'{mode}/{p.name}';size=p.stat().st_size;total+=size
  if size>48*2**20 or total>296*2**20:bad.append(n);continue
  b=p.read_bytes();m={'bytes':size,'sha256':sha(b)}
  if p.suffix=='.png':
   out=st/n;out.parent.mkdir(exist_ok=True);shutil.copyfile(p,out);assert out.stat().st_size==size and sha(out.read_bytes())==m['sha256'];m['group']='stills'
  else:items.append((n,p,size));m['group']='raw'
  meta[n]=m
# First-fit decreasing leaves no unnecessary gaps; a single >32MiB original is preserved standalone.
bins=[]
for item in sorted(items,key=lambda x:(-x[2],x[0])):
 for group in bins:
  if sum(x[2] for x in group)+item[2]<=32*2**20:group.append(item);break
 else:bins.append([item])
volumes=[]
for i,group in enumerate(bins,1):
 o=vol/f'raw-volume-{i:02}.zip'
 with zipfile.ZipFile(o,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=1) as z:
  for n,p,size in sorted(group):z.write(p,n);meta[n]['volume']=o.name
 with zipfile.ZipFile(o) as z:
  assert z.testzip() is None and len(z.namelist())==len(group)
  for n,p,size in group:
   b=z.read(n);assert len(b)==meta[n]['bytes'] and sha(b)==meta[n]['sha256'],n
 v={'name':o.name,'bytes':o.stat().st_size,'sha256':sha(o.read_bytes()),'CRC':len(group),'members':sorted(x[0] for x in group)}
 volumes.append(v)
 if v['bytes']>32*2**20:bad.append('oversize compressed '+o.name)
manifest={'scope':'R69R2 actual fallback/PC B2 isolated browser diagnostic; paid source provenance only, old #382/#384 NG preserved; no product; original source records unchanged','checkedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds'),'sourceTotalBytes':total,'scopes':scopes,'bounded':not bad and len(volumes)<=12,'unsafeOrOversize':bad,'rawVolumeCount':len(volumes),'files':meta,'volumes':volumes,'sourceArchiveSHA':'d8819e6f954c9c45d5844ac2566bf4c0a2ed56a6897850784d55623e4eff30f3','sourceFreezeSHA':'9967b9fa6ba911aae20251daf8d40ac3cdac77a6a14e9322a79ce25f81a942c4','product':False}
(c/'raw-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
for x in scopes:
 d=s/f"actual-r69-pc-high-w2-{x['mode']}-run1";p=d/'collector-journal.jsonl'
 if p.exists():
  rows=[json.loads(line) for line in p.read_text().splitlines()];assert len({r['name'] for r in rows})==len(rows)
  for r in rows:assert meta[f"{x['mode']}/{r['name']}"]['sha256']==r['sha256'] and meta[f"{x['mode']}/{r['name']}"]['bytes']==r['bytes']
if bad or len(volumes)>12:raise RuntimeError('raw cap/packing NG; preserve original directories in emergency artifact')
print(json.dumps(manifest))
