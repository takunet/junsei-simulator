"""On official remote runner only: exact reversible parts, no source change and no truncation."""
from pathlib import Path
import hashlib,zlib,json,os,shutil,sys,importlib.util,re
D=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('verify_parts',D/'verify-parts.py');v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
TOTAL=160*1024**2;PART=7_000_000;MAXPARTS=(TOTAL+PART-1)//PART;MAXFILES=256;REMOTE_FLOOR=1342177280;MANIFEST_CAP=256*1024
def metadata(data):
 return {'sha256':hashlib.sha256(data).hexdigest(),'crc32':f'{zlib.crc32(data)&0xffffffff:08x}'}
def save(out,m):
 b=(json.dumps(m,indent=2,ensure_ascii=False)+'\n').encode();assert len(b)<=MANIFEST_CAP
 # Initial NG/pending remains if process is interrupted, final atomic replacement.
 q=out/'manifest.pending';q.write_bytes(b);q.replace(out/'manifest.json')
def pack(root,out,partLimit=PART,totalLimit=TOTAL,maxFiles=MAXFILES,floor=REMOTE_FLOOR):
 assert partLimit>0 and totalLimit>0
 maxParts=(totalLimit+partLimit-1)//partLimit
 assert not out.exists();out.mkdir(parents=True)
 m={'schema':'shiogane-ab12-raw-shards-v1','packComplete':False,'actualStatus':'NG-unconfirmed','partPayloadLimit':partLimit,'maxParts':maxParts,'maxFiles':maxFiles,'totalLimit':totalLimit,'artifactZipMaxBytes':8_000_000,'files':[],'parts':[],'totalBytes':0,'globalSHA256':None,'globalCRC32':None}
 save(out,m)
 try:
  source=[]
  for group in ['raw','summary']:
   sourceDir=root/group
   if sourceDir.exists():
    assert sourceDir.is_dir()and not sourceDir.is_symlink()
    for f in sorted(sourceDir.iterdir()):
     assert f.is_file()and not f.is_symlink()and v.valid_file(group+'/'+f.name)
     source.append((group+'/'+f.name,f,f.stat().st_size))
  source.sort(key=lambda p:p[0]);dataBytes=sum(q[2]for q in source)
  assert len(source)<=maxFiles and dataBytes<=totalLimit
  assert shutil.disk_usage(out).free>=floor+dataBytes+MANIFEST_CAP*2
  m['totalBytes']=dataBytes
  summary=root/'summary'/'actual-summary.json';receipt=root/'raw'/'receipt.json';emergency=root/'raw'/'emergency-ng.json'
  # Read only bounded status of actual run (raw receipts remain exact in the part stream).
  sr=json.loads(summary.read_bytes())if summary.is_file()and summary.stat().st_size<=32*1024 else {}
  rr=json.loads(receipt.read_bytes())if receipt.is_file()and receipt.stat().st_size<=2*1024**2 else {}
  m['actualStatus']='PASS'if sr.get('pass') is True and rr.get('stage')=='pass' and not emergency.exists()else 'NG'
  m['runSummary']={'pass':sr.get('pass')is True,'rawStage':str(rr.get('stage'))[:120],'emergencyNG':emergency.exists(),'paid':sr.get('paid'),'ordinary':sr.get('ordinary'),'pairs':sr.get('pairs'),'termination':str(sr.get('termination'))[:120],'candidateTree':sr.get('candidateTree')}
  gh=hashlib.sha256();gc=0;buf=bytearray();offset=0;partOffset=0
  def emit():
   nonlocal partOffset
   assert len(buf)>0 and len(buf)<=partLimit and len(m['parts'])<maxParts
   ix=len(m['parts'])+1;n=v.part_name(ix);b=bytes(buf)
   (out/n).write_bytes(b)
   m['parts'].append({'name':n,'index':ix,'offset':partOffset,'bytes':len(b),**metadata(b)})
   partOffset+=len(b);buf.clear();m['partialPackedBytes']=partOffset;save(out,m)
  for name,f,size in source:
   assert f.stat().st_size==size
   fh=hashlib.sha256();fc=0;seen=0
   with f.open('rb')as inF:
    while chunk:=inF.read(1<<20):
     fh.update(chunk);fc=zlib.crc32(chunk,fc);gh.update(chunk);gc=zlib.crc32(chunk,gc);seen+=len(chunk)
     i=0
     while i<len(chunk):
      n=min(partLimit-len(buf),len(chunk)-i);buf.extend(chunk[i:i+n]);i+=n
      if len(buf)==partLimit:emit()
   assert seen==size and f.stat().st_size==size
   m['files'].append({'name':name,'offset':offset,'bytes':size,'sha256':fh.hexdigest(),'crc32':f'{fc&0xffffffff:08x}'})
   offset+=size;save(out,m)
  if buf:emit()
  assert offset==partOffset==dataBytes
  m['globalSHA256']=gh.hexdigest();m['globalCRC32']=f'{gc&0xffffffff:08x}';m['packComplete']=True
  # Independent restore verifier reads every emitted part, streams each original file boundary.
  m['roundTrip']=v.verify_stream(m,lambda p:(out/p['name']).open('rb'))
  # Check every original source again, no mutation/late record after packing.
  for f,(name,p,size) in zip(m['files'],source):
   with p.open('rb')as inF:assert hashlib.file_digest(inF,'sha256').hexdigest()==f['sha256']
   assert p.stat().st_size==size
  assert shutil.disk_usage(out).free>=floor
  save(out,m);return m
 except BaseException as e:
  m['packComplete']=False;m['actualStatus']='NG-pack';m['error']=str(e)[:600]
  # If any parts were created, they remain on the remote runner and are uploaded,
  # with manifest explicitly incomplete; no pretending a truncated prefix is full.
  save(out,m);raise
if __name__=='__main__':
 assert os.environ.get('SHIOGANE_ACTUAL_GO')=='root-approved-cabinet-r2-exact-ab12'
 root=Path(os.environ['RUNNER_TEMP']).resolve()/'shiogane-r2-actual'
 root.mkdir(exist_ok=True);out=root/'parts';print(json.dumps(pack(root,out),ensure_ascii=False))
