from pathlib import Path
import json,os,zipfile,hashlib
W=Path(os.environ['RUNNER_TEMP']);R=W/'guard-r3c-mirror-fault-raw';O=W/'guard-r3c-mirror-fault-packed.zip'
files={p.relative_to(R).as_posix():p for p in R.rglob('*')if p.is_file()};assert files and 'summary.json'in files
h=lambda b:hashlib.sha256(b).hexdigest()
manifest={'files':{k:{'bytes':p.stat().st_size,'sha256':h(p.read_bytes())}for k,p in sorted(files.items())}}
manifest['allBytes']=sum(x['bytes']for x in manifest['files'].values());manifest['allFiles']=len(files)
assert manifest['allBytes']<96*1024**2
with zipfile.ZipFile(O,'w',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for k,p in sorted(files.items()):z.write(p,k)
 z.writestr('manifest.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile(O)as z:
 assert z.testzip()is None and len(z.namelist())==len(files)+1
 for k,v in manifest['files'].items():assert h(z.read(k))==v['sha256']and len(z.read(k))==v['bytes']
print(json.dumps({'zipSHA':h(O.read_bytes()),'zipBytes':O.stat().st_size,**{k:v for k,v in manifest.items()if k!='files'}}))
