from pathlib import Path
import os,hashlib,json,zipfile,shutil
R=Path(os.environ['RUNNER_TEMP']);B=Path(os.environ['PC2_BUILD']); P=R/'pc2-packed'
assert not P.exists();assert shutil.disk_usage(R).free>1024**3;P.mkdir()
files={}
for root,prefix in ((B/'evidence','build'),(R/'pc2-control','control'),(R/'pc2-actual-evidence','actual')):
 if not root.is_dir():continue
 for f in sorted(root.rglob('*')):
  if not f.is_file() or f.is_symlink():continue
  rel=f.relative_to(root)
  if prefix=='build' and ('product' in rel.parts or rel.suffix not in ('.json','.log')):continue
  n=prefix+'/'+rel.as_posix();assert n not in files
  files[n]=f
archive=P/'inner.zip'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6,allowZip64=True) as z:
 for n,f in files.items():z.write(f,n)
sha=lambda b:hashlib.sha256(b).hexdigest()
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None and set(z.namelist())==set(files)
 info={n:{'bytes':z.getinfo(n).file_size,'sha256':sha(z.read(n))} for n in z.namelist()}
parts=[];whole=hashlib.sha256();cap=5*1024**2
with archive.open('rb') as f:
 for i in range(1,1000):
  b=f.read(cap)
  if not b:break
  whole.update(b)
  path=(P if i<=4 else P/'overflow')/f'part{i:02d}.bin';path.parent.mkdir(exist_ok=True);path.write_bytes(b)
  parts.append({'file':path.relative_to(P).as_posix(),'bytes':len(b),'sha256':sha(b)})
summary=R/'pc2-actual-evidence/summary.json'
manifest={'archiveBytes':archive.stat().st_size,'archiveSHA256':whole.hexdigest(),'crcFiles':len(files),'files':info,'parts':parts,'partsOverFour':len(parts)>4,'summaryExists':summary.exists(),'scope':'PC2 six-width R1c diagnostic raw; old R1b related scope separate; build product bytes retained separately in matching build-only artifact; no Git write'}
(P/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'parts':len(parts),'archiveBytes':manifest['archiveBytes'],'archiveSHA256':manifest['archiveSHA256'],'summaryExists':manifest['summaryExists']}))
