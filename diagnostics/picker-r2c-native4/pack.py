"""Pack every actual raw diagnostic byte (including failures) into bounded
ZIP parts with CRC and independent reconstruction. No product source/bytes.
"""
from pathlib import Path
import hashlib,json,os,zlib,zipfile,datetime
R=Path(os.environ['RUNNER_TEMP']).resolve();A=R/'picker-r2c-raw';O=R/'picker-r2c-packed';O.mkdir()
def h(b):return hashlib.sha256(b).hexdigest()
files={}
for p in sorted(A.rglob('*')) if A.exists() else []:
 if p.is_file():files['actual/'+str(p.relative_to(A))]=p
for key,p in [('verified.json',R/'picker-r2c-verified.json'),('product-reconstruction.json',R/'picker-r2c-products/evidence/actual-reconstruction.json')]:
 if p.is_file():files[key]=p
assert files and sum(p.stat().st_size for p in files.values())<=128*1024**2,'raw scope exceeds cap; preserve fallback'
manifest={'scope':'Picker R2c real native hidden supplement originals, including any failure; no product private input','allRawFiles':len(files),'allRawBytes':sum(p.stat().st_size for p in files.values()),'files':{},'parts':[]}
groups=[];items=[];used=0
def flush():
 global items,used
 if items:groups.append(items)
 items=[];used=0
for i,(n,p) in enumerate(files.items()):
 data=p.read_bytes();entry={'bytes':len(data),'sha256':h(data),'segments':[]}
 # Split raw into <=5MB independently compressed pieces. Do not truncate.
 step=5_000_000
 for k,off in enumerate(range(0,max(1,len(data)),step)):
  seg=data[off:off+step];name=f'{i:03d}-{k:04d}.bin';cost=len(zlib.compress(seg,6))+256
  if used+cost>6_800_000:flush()
  assert cost<=6_800_000
  items.append((name,seg));used+=cost
  entry['segments'].append({'name':name,'part':len(groups)+1,'offset':off,'bytes':len(seg),'sha256':h(seg)})
 manifest['files'][n]=entry
flush();assert len(groups)<=8,'packed scope exceeds eight parts; preserve raw fallback'
for k,g in enumerate(groups,1):
 p=O/f'part{k:02d}.zip'
 with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
  for n,b in g:z.writestr(n,b)
 assert p.stat().st_size<7_500_000
 with zipfile.ZipFile(p)as z:assert z.testzip() is None and len(z.infolist())==len(g)
 manifest['parts'].append({'part':k,'name':p.name,'bytes':p.stat().st_size,'sha256':h(p.read_bytes()),'CRCcount':len(g)})
stored=[zipfile.ZipFile(O/x['name'])for x in manifest['parts']]
try:
 total=0
 for n,v in manifest['files'].items():
  out=b''
  for x in v['segments']:
   s=stored[x['part']-1].read(x['name']);assert len(s)==x['bytes']and h(s)==x['sha256']and len(out)==x['offset'];out+=s
  assert len(out)==v['bytes']and h(out)==v['sha256']and out==files[n].read_bytes();total+=len(out)
finally:
 for z in stored:z.close()
assert total==manifest['allRawBytes']
manifest['rawCRCReconstructed']=True;manifest['checkedUTC']=datetime.datetime.now(datetime.timezone.utc).isoformat()
(O/'manifest.json').write_text(json.dumps(manifest,indent=2));print(json.dumps({k:v for k,v in manifest.items()if k!='files'}))
