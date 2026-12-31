"""Remote-only lossless R7 raw shards. Does not change the driver's evidence,
and does not make a partial report pass. Each compressed inner shard <=8,000,000
bytes, representing <=7,500,000 original bytes. All original paths, offsets
and per-file hashes survive, including failure evidence."""
from pathlib import Path
import hashlib,json,zipfile,sys,os
RAW=Path(sys.argv[1]).resolve();OUT=Path(sys.argv[2]).resolve()
PAYLOAD=7_500_000;LIMIT=8_000_000;NMAX=14;TOTAL=96*1024**2+2*1024**2
assert not OUT.exists();OUT.mkdir(parents=True)
def sha(b):return hashlib.sha256(b).hexdigest()
def digest_file(p):
 h=hashlib.sha256()
 with p.open('rb')as q:
  for x in iter(lambda:q.read(1<<20),b''):h.update(x)
 return h.hexdigest()
files=[];excluded=[]
for p in sorted(RAW.rglob('*')) if RAW.is_dir() else []:
 if p.is_file():
  assert not p.is_symlink()and p.resolve().is_relative_to(RAW)
  n=p.relative_to(RAW).as_posix()
  if n.startswith('actual/')or n in ('runner-proof.json','driver-exit.json','r7-reviewed-binding.json'):files.append((n,p))
  else:
   # The 80MB old/new single HTML inverse inputs and qa-config are
   # reproducible from exact product blobs and proof, not runtime output.
   # Never include unrelated large copies or silently omit an unknown raw.
   assert n in ('private-inverse-input/old.html','private-inverse-input/next.html','qa-config.json'),n
   excluded.append(n)
assert sum(p.stat().st_size for _,p in files)<=TOTAL,'unexpected driver evidence size; preserve original remote directory, do not delete'
parts=[];records={};part=None;used=0;pi=0;entry=0
def finish():
 global part,used
 if part is None:return
 part.close();f=OUT/f'part-{pi:02d}.zip';assert f.stat().st_size<=LIMIT
 with zipfile.ZipFile(f)as z:assert z.testzip()is None;members=len(z.namelist())
 parts.append(dict(index=pi,name=f.name,bytes=f.stat().st_size,sha256=digest_file(f),rawPayloadBytes=used,members=members))
 part=None;used=0
for name,p in files:
 h=hashlib.sha256();offset=0;segments=[];size=p.stat().st_size
 with p.open('rb')as f:
  while offset<size:
   if part is None:
    pi+=1;assert pi<=NMAX;part=zipfile.ZipFile(OUT/f'part-{pi:02d}.zip','x',compression=zipfile.ZIP_DEFLATED,compresslevel=6)
   take=min(PAYLOAD-used,size-offset);b=f.read(take);assert len(b)==take and take>0
   member=f'chunk-{entry:06d}.bin';entry+=1;part.writestr(member,b);h.update(b)
   segments.append(dict(part=pi,member=member,offset=offset,bytes=len(b),sha256=sha(b)));offset+=len(b);used+=len(b)
   if used==PAYLOAD:finish()
  assert not f.read(1)
 records[name]=dict(bytes=size,sha256=h.hexdigest(),segments=segments)
finish()
manifest=dict(schema='junsei-raiko-raw-shards-v1',scope='lossless split of entire R7 actual output and runner receipts; unchanged 96MiB driver cap',rawBytes=sum(v['bytes']for v in records.values()),rawFiles=len(records),maxShardPayloadBytes=PAYLOAD,maxShardZipBytes=LIMIT,maxShards=NMAX,actualShardCount=len(parts),excludedReproducibleInputs=excluded,driverReportPresent=('actual/report.json'in records or 'actual/paid/report.json'in records),runnerProofPresent='runner-proof.json'in records,driverExitPresent='driver-exit.json'in records,files=records,parts=parts)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
if os.environ.get('GITHUB_OUTPUT'):
 with open(os.environ['GITHUB_OUTPUT'],'a')as f:
  for p in parts:f.write(f"part_{p['index']:02d}=true\n")
print(json.dumps({k:v for k,v in manifest.items()if k!='files'}))

