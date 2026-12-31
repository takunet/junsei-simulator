"""Independent streaming reconstruction verifier: checks every file & part without concatenated output."""
import hashlib,json,re,zlib,contextlib,zipfile,sys
from pathlib import Path
SHA=re.compile(r'[0-9a-f]{64}\Z');CRC=re.compile(r'[0-9a-f]{8}\Z')
def digest_ok(x):return type(x)is str and bool(SHA.fullmatch(x))
def crc_ok(x):return type(x)is str and bool(CRC.fullmatch(x))
def valid_file(n):return type(n)is str and bool(re.fullmatch(r'(?:raw|summary)/[A-Za-z0-9._-]+',n)) and n.split('/')[1] not in ('.','..')
def part_name(i):return f'part-{i:03d}.bin'
def verify_stream(m,open_part):
 """open_part(entry) supplies a binary stream; supports disk, zip, or authorized remote Library stream."""
 assert m['schema']=='shiogane-ab12-raw-shards-v1' and m['packComplete'] is True
 fs=m['files'];ps=m['parts'];assert 0<m['totalLimit']<=160*1024**2 and 0<m['partPayloadLimit']<=7_000_000 and 0<m['maxFiles']<=256
 assert m['maxParts']==(m['totalLimit']+m['partPayloadLimit']-1)//m['partPayloadLimit']<=24 and m['artifactZipMaxBytes']==8_000_000
 assert len(fs)<=m['maxFiles'] and len(ps)<=m['maxParts']
 assert set(f['name']for f in fs)==set(sorted(f['name']for f in fs)) and len({f['name']for f in fs})==len(fs)
 assert [f['name']for f in fs]==sorted(f['name']for f in fs)
 offset=0
 for f in fs:
  assert valid_file(f['name']) and f['offset']==offset and type(f['bytes'])is int and f['bytes']>=0 and digest_ok(f['sha256'])and crc_ok(f['crc32'])
  offset+=f['bytes']
 assert offset==m['totalBytes'] and 0<=offset<=m['totalLimit'] and digest_ok(m['globalSHA256']) and crc_ok(m['globalCRC32'])
 po=0
 for i,p in enumerate(ps,1):
  assert p['name']==part_name(i)and p['index']==i and p['offset']==po and type(p['bytes'])is int and 0<p['bytes']<=m['partPayloadLimit']
  assert digest_ok(p['sha256']) and crc_ok(p['crc32'])
  if i<len(ps):assert p['bytes']==m['partPayloadLimit']
  po+=p['bytes']
 assert po==offset and len(ps)==(offset+m['partPayloadLimit']-1)//m['partPayloadLimit']
 gh=hashlib.sha256();gc=0;fileIndex=0;fileUsed=0;fh=hashlib.sha256();fc=0;reconstructed=[]
 def completed_file():
  nonlocal fileIndex,fileUsed,fh,fc
  f=fs[fileIndex];assert fileUsed==f['bytes']and fh.hexdigest()==f['sha256'] and f'{fc&0xffffffff:08x}'==f['crc32'],f['name']
  reconstructed.append(f['name']);fileIndex+=1;fileUsed=0;fh=hashlib.sha256();fc=0
 def flush_empty():
  while fileIndex<len(fs) and fs[fileIndex]['bytes']==0:completed_file()
 flush_empty()
 for p in ps:
  ph=hashlib.sha256();pc=0;seen=0
  with open_part(p)as stream:
   while chunk:=stream.read(1<<20):
    seen+=len(chunk);assert seen<=p['bytes'];ph.update(chunk);pc=zlib.crc32(chunk,pc);gh.update(chunk);gc=zlib.crc32(chunk,gc)
    v=memoryview(chunk);i=0
    while i<len(v):
     flush_empty();assert fileIndex<len(fs)
     n=min(len(v)-i,fs[fileIndex]['bytes']-fileUsed);assert n>0
     seg=v[i:i+n];fh.update(seg);fc=zlib.crc32(seg,fc);fileUsed+=n;i+=n
     if fileUsed==fs[fileIndex]['bytes']:completed_file()
  assert seen==p['bytes']and ph.hexdigest()==p['sha256']and f'{pc&0xffffffff:08x}'==p['crc32'],p['name']
 flush_empty();assert fileIndex==len(fs)and gh.hexdigest()==m['globalSHA256'] and f'{gc&0xffffffff:08x}'==m['globalCRC32']
 result={'allPartsExact':True,'allOriginalFilesExact':True,'files':len(reconstructed),'parts':len(ps),'totalBytes':offset,'globalSHA256':gh.hexdigest(),'globalCRC32':f'{gc&0xffffffff:08x}'}
 if 'roundTrip'in m:assert result==m['roundTrip'],'independent round-trip report discrepancy'
 return result
@contextlib.contextmanager
def archive_part(directory,entry):
 """One GitHub ZIP artifact at a time, no extraction, exact member name / raw payload."""
 p=Path(directory)/(entry['name'].replace('.bin','.zip'))
 assert p.stat().st_size<=8_000_000,'artifact archive exceeds 8MB'
 with zipfile.ZipFile(p)as z:
  assert z.namelist()==[entry['name']] and z.getinfo(entry['name']).file_size==entry['bytes']
  assert f'{z.getinfo(entry["name"]).CRC:08x}'==entry['crc32']
  with z.open(entry['name'])as f:yield f
if __name__=='__main__':
 assert len(sys.argv)==3
 m=json.loads(Path(sys.argv[1]).read_bytes());directory=Path(sys.argv[2])
 print(json.dumps(verify_stream(m,lambda p:archive_part(directory,p)),ensure_ascii=False))
