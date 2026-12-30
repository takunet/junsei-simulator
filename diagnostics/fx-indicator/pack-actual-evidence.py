"""Pack actual raw evidence once on remote runner; split reversibly if large.
No product data written. The uploader sends manifest + each bounded part separately;
raw fallback if this operation fails. Never discard overflow or failed receipts.
"""
from pathlib import Path
import zipfile,hashlib,json,os,sys,datetime,shutil
PART=4_000_000;NORMAL_PARTS=3

def sha_file(f):
 h=hashlib.sha256()
 with f.open('rb') as s:
  while b:=s.read(262144):h.update(b)
 return h.hexdigest()
def pack(sources,out,part_bytes=PART,normal_parts=NORMAL_PARTS):
 assert part_bytes>=64 and normal_parts>=1 and not out.exists();out.mkdir(parents=True)
 index={}
 for prefix,root,small in sources:
  if not root.is_dir():continue
  for f in sorted(root.rglob('*')):
   if not f.is_file() or f.is_symlink():continue
   if small and (f.parent!=root or f.suffix not in ('.json','.log','.txt')):continue
   n=prefix+'/'+f.relative_to(root).as_posix();assert n not in index
   index[n]=f
 whole=out/'evidence-complete.zip';files={n:{'bytes':f.stat().st_size,'sha256':sha_file(f)} for n,f in index.items()}
 with zipfile.ZipFile(whole,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as z:
  for n,f in index.items():z.write(f,n)
 with zipfile.ZipFile(whole) as z:assert z.testzip() is None and set(z.namelist())==set(index)
 total=whole.stat().st_size;wholeSha=sha_file(whole);parts=[];off=0
 # One output file named part01..part06 (or overflow/*) per upload; no raw
 # evidence dropped, exact SHA/offset receipts let the consumer recombine
 # in memory without unpacking the large product to the shared cloud disk.
 with whole.open('rb') as src:
  i=1
  while data:=src.read(part_bytes):
   path=out/(f'part{i:02}.bin' if i<=normal_parts else f'overflow/part{i:02}.bin');path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
   assert path.stat().st_size==len(data)<=part_bytes
   parts.append({'path':path.relative_to(out).as_posix(),'offset':off,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()});off+=len(data);i+=1
 assert off==total
 # Verify split reconstruction by streaming and then remove only redundant
 # runner-local whole archive copy. Original evidence directories stay intact.
 h=hashlib.sha256()
 for x in parts:
  f=out/x['path'];assert sha_file(f)==x['sha256'];h.update(f.read_bytes())
 assert h.hexdigest()==wholeSha
 manifest={'schema':1,'fixedJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'scope':'raw actual receipts + remote build diagnostics excluding duplicate product payloads; all files retained','files':files,'zipBytes':total,'zipSHA256':wholeSha,'parts':parts,'partLimitBytes':part_bytes,'normalPartCountLimit':normal_parts,'normalTotalLimitBytes':part_bytes*normal_parts,'requiresOverflowRetention':len(parts)>normal_parts,'diagnosticsOnly':True}
 (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');whole.unlink();return manifest
if __name__=='__main__':
 assert os.environ.get('GITHUB_ACTIONS')=='true','remote pack only'
 B=Path(os.environ['FX_IND_BUILD']);T=Path(os.environ['RUNNER_TEMP']);out=T/'fx-indicator-packed';sources=[('build',B/'evidence',True),('control',T/'fx-indicator-control',False),('actual',T/'fx-indicator-evidence',False)]
 m=pack(sources,out);print(json.dumps({k:v for k,v in m.items() if k!='files'},ensure_ascii=False,indent=2));print('raw input files',len(m['files']))
