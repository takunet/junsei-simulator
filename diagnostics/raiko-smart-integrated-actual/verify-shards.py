"""Independently read every inner ZIP and reconstruct every raw file hash
from its contiguous ordered segments. No file is extracted or rewritten.
Remote: compare against original raw directory before publishing manifest.
"""
from pathlib import Path,PurePosixPath
import hashlib,json,zipfile,sys
OUT=Path(sys.argv[1]);RAW=Path(sys.argv[2]) if len(sys.argv)>2 else None
M=json.loads((OUT/'manifest.json').read_text())
assert M['schema']=='junsei-raiko-raw-shards-v1' and M['maxShardPayloadBytes']==7_500_000 and M['maxShardZipBytes']==8_000_000 and M['maxShards']==14
assert M['actualShardCount']==len(M['parts'])<=14 and M['rawFiles']==len(M['files'])and M['rawBytes']==sum(v['bytes']for v in M['files'].values())<=98*1024**2
def hd(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  for b in iter(lambda:f.read(65536),b''):h.update(b)
 return h.hexdigest()
def bytehash(b):return hashlib.sha256(b).hexdigest()
by_part={};used=set();original_count=0
for i,p in enumerate(M['parts'],1):
 assert p['index']==i and p['name']==f'part-{i:02d}.zip'
 q=OUT/p['name'];assert q.stat().st_size==p['bytes']<=8_000_000 and hd(q)==p['sha256']
 with zipfile.ZipFile(q)as z:
  names=z.namelist();assert z.testzip()is None and len(names)==len(set(names))==p['members']
  assert sum(x.file_size for x in z.infolist())==p['rawPayloadBytes']<=7_500_000
  by_part[i]=set(names)
receipt={}
for n,v in M['files'].items():
 path=PurePosixPath(n);assert not path.is_absolute()and '..' not in path.parts and (n.startswith('actual/')or n in ('runner-proof.json','driver-exit.json','r7-reviewed-binding.json'))
 hash_=hashlib.sha256();count=0
 for seg in v['segments']:
  i=seg['part'];k=seg['member'];assert seg['offset']==count and k in by_part[i]and (i,k)not in used
  used.add((i,k))
  with zipfile.ZipFile(OUT/f'part-{i:02d}.zip')as z:
   with z.open(k)as q:
    sh=hashlib.sha256();num=0
    for b in iter(lambda:q.read(65536),b''):sh.update(b);hash_.update(b);num+=len(b)
  assert num==seg['bytes']>0 and sh.hexdigest()==seg['sha256']
  count+=num
 assert count==v['bytes'] and hash_.hexdigest()==v['sha256']
 if RAW is not None:
  p=RAW/n;assert p.is_file()and not p.is_symlink()and p.stat().st_size==count and hd(p)==v['sha256'];original_count+=1
 receipt[n]={'bytes':count,'sha256':hash_.hexdigest()}
assert used=={(i,n)for i,names in by_part.items()for n in names}
if RAW is not None:
 names={p.relative_to(RAW).as_posix()for p in RAW.rglob('*')if p.is_file()}
 excluded=set(M['excludedReproducibleInputs'])
 assert excluded<={'private-inverse-input/old.html','private-inverse-input/next.html','qa-config.json'} and names-set(receipt)==excluded and names-excluded==set(receipt)
summary={'scope':'lossless original raw SHA reconstruction from all verified ZIP shard CRCs; no extracted file', 'manifestSHA256':hd(OUT/'manifest.json'),'allPartsVerified':len(M['parts']),'allRawFilesReconstructed':len(receipt),'allRawBytesReconstructed':sum(v['bytes']for v in receipt.values()),'allOriginalFilesCompared':original_count,'reportPresent':M['driverReportPresent'],'reportSHA256':(receipt.get('actual/report.json') or receipt.get('actual/paid/report.json',{})).get('sha256'),'runnerProofSHA256':receipt.get('runner-proof.json',{}).get('sha256'),'driverExitSHA256':receipt.get('driver-exit.json',{}).get('sha256'),'files':receipt}
(OUT/'recovery-proof.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items()if k!='files'}))

