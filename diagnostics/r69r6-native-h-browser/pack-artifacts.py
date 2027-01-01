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
manifest={'scope':'R69R6 actual fallback/PC B2 isolated browser diagnostic; exact source q native-interface/replay and outputs; original/R3/core f64 old #382/#384/#386/#389/#391/#395 NG preserved; no product; original source records unchanged','checkedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds'),'sourceTotalBytes':total,'scopes':scopes,'bounded':not bad and len(volumes)<=12,'unsafeOrOversize':bad,'rawVolumeCount':len(volumes),'files':meta,'volumes':volumes,'sourceArchiveSHA':'fe6a58d34bfb356ee75509fb9347be9527291fed3305c97c990beda80b853d15','sourceFreezeSHA':'029366005bc7b398d2d2ead366df970fe374dd745df977ce582ad58e5c8bd442','product':False}
(c/'raw-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
journalAudits=[]
for x in scopes:
 d=s/f"actual-r69-pc-high-w2-{x['mode']}-run1";p=d/'collector-journal.jsonl';a={'mode':x['mode'],'journalPresent':p.exists(),'serverDurableNotClientACK':True,'completeJournalLines':0,'tornTail':False,'fault':None}
 if p.exists():
  text=p.read_bytes();a['tornTail']=bool(text and not text.endswith(b'\n'));lines=text.split(b'\n');lines.pop();seen=set()
  try:
   for i,line in enumerate(lines,1):
    r=json.loads(line);assert r['sequence']==i and r['durable'] is True and r['name'] not in seen;seen.add(r['name'])
    assert meta[f"{x['mode']}/{r['name']}"]['sha256']==r['sha256'] and meta[f"{x['mode']}/{r['name']}"]['bytes']==r['bytes'];a['completeJournalLines']=i
  except Exception as e:a['fault']=str(e) or type(e).__name__
 journalAudits.append(a)
manifest['serverJournalAudits']=journalAudits;manifest['derivedResultIsOriginal']=False
(c/'raw-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
if bad or len(volumes)>12 or any(a['fault'] for a in journalAudits):raise RuntimeError('raw cap/packing NG; preserve original directories in emergency artifact')
print(json.dumps(manifest))
