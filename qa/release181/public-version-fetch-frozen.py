#!/usr/bin/env python3
import json,hashlib,urllib.request,concurrent.futures,sys,re,os
from pathlib import Path
expectedManifest=Path(sys.argv[1]).resolve();sha=sys.argv[2];assert re.fullmatch(r'[0-9a-f]{7,40}',sha)
out=Path(sys.argv[3]).resolve();assert not out.exists() or not list(out.iterdir());out.mkdir(parents=True,exist_ok=True)
prior=Path(sys.argv[4]).resolve() if len(sys.argv)>4 else None
if prior is not None: assert prior.is_dir() and prior!=out
from datetime import datetime, timezone
frozen=Path(sys.argv[5]).resolve() if len(sys.argv)>5 else None
if frozen is not None:
 assert frozen.is_dir() and frozen!=out and frozen!=prior
 assert (frozen/'web-manifest.json').read_bytes()==expectedManifest.read_bytes()
manifest=expectedManifest.read_bytes();m=json.loads(manifest);base='https://takunet.github.io/junsei-simulator/'
expected={**m['generated'],**m['staticFiles']}
expected['web-manifest.json']={'bytes':len(manifest),'sha256':hashlib.sha256(manifest).hexdigest()}
expected['']=m['generated']['index.html']
def check(item):
 path,meta=item;url=base+path+'?v='+sha+'&mode=free'
 req=urllib.request.Request(url,headers={'Accept-Encoding':'identity','User-Agent':'JunseiReleaseVerification'})
 with urllib.request.urlopen(req,timeout=60) as r:
  b=r.read();actual={'path':path or '(site root)','url':url,'status':r.status,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'contentType':r.headers.get('Content-Type')}
 assert actual['bytes']==meta['bytes'] and actual['sha256']==meta['sha256'],actual
 if path:
  p=out/path;assert p.resolve().is_relative_to(out);p.parent.mkdir(parents=True,exist_ok=True)
  old=prior/path if prior else None
  if old is not None and old.is_file() and not old.is_symlink() and old.stat().st_size==len(b) and old.read_bytes()==b:
   os.link(old,p);actual['locallyDeduplicatedAfterHTTPS']=True
  elif frozen is not None:
   src=frozen/path
   assert src.resolve().is_relative_to(frozen) and src.is_file() and not src.is_symlink()
   assert src.stat().st_size==len(b) and src.read_bytes()==b
   assert hashlib.sha256(src.read_bytes()).hexdigest()==actual['sha256']
   os.link(src,p)
   actual['locallyDeduplicatedAfterHTTPS']=True
   actual['frozenSourceType']='independentlyAcceptedAndArchivedCandidate'
   actual['frozenSourcePath']=str(src)
  else:p.write_bytes(b)
  assert p.read_bytes()==b
 actual["verifiedAtUtc"]=datetime.now(timezone.utc).isoformat()
 return actual
rows=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for item in pool.map(check,expected.items()):rows.append(item);print(item['path'],item['status'],item['bytes'],item['sha256'],flush=True)
print('PUBLIC_WEB_EXACT_OK',len(rows),'resources and site root; verified public bodies saved')
(out.parent/'public-version-bytes-proof.json').write_text(json.dumps({'version':sha,'resources':rows},indent=2)+'\n')
