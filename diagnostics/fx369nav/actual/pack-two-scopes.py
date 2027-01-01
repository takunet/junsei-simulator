from pathlib import Path
import os,hashlib,json,zipfile,shutil
R=Path(os.environ['RUNNER_TEMP']);B=Path(os.environ['B16_BUILD']);P=R/'fx-packed'
assert not P.exists() and shutil.disk_usage(R).free>1024**3;P.mkdir();files={}
for root,prefix in ((B/'evidence','build'),(R/'fx-control','control'),(R/'fx-natural14','natural14'),(R/'fx-real-parent6','real-parent6')):
 if not root.is_dir():continue
 for f in sorted(root.rglob('*')):
  if not f.is_file() or f.is_symlink():continue
  rel=f.relative_to(root)
  if prefix=='build' and ('product' in rel.parts or rel.suffix not in ('.json','.log')):continue
  n=prefix+'/'+rel.as_posix();assert n not in files;files[n]=f
archive=P/'inner.zip'
sha=lambda b:hashlib.sha256(b).hexdigest()
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6,allowZip64=True)as z:
 for n,f in files.items():z.write(f,n)
with zipfile.ZipFile(archive)as z:
 assert z.testzip() is None and set(z.namelist())==set(files)
 info={n:{'bytes':z.getinfo(n).file_size,'sha256':sha(z.read(n))}for n in z.namelist()}
parts=[];whole=hashlib.sha256();cap=5*1024**2
with archive.open('rb')as f:
 for i in range(1,1000):
  b=f.read(cap)
  if not b:break
  whole.update(b);p=(P if i<=8 else P/'overflow')/f'part{i:02d}.bin';p.parent.mkdir(exist_ok=True);p.write_bytes(b)
  parts.append(dict(file=p.relative_to(P).as_posix(),bytes=len(b),sha256=sha(b)))
m=dict(archiveBytes=archive.stat().st_size,archiveSHA256=whole.hexdigest(),crcFiles=len(files),files=info,parts=parts,partsOverEight=len(parts)>8,naturalSummary=(R/'fx-natural14/summary.json').exists(),realParentSummary=(R/'fx-real-parent6/summary.json').exists(),productTree='e11402fc446db4dedd9d73c774835a838afc6fd7',githubRun=os.environ.get('GITHUB_RUN_ID'),attempt=os.environ.get('GITHUB_RUN_ATTEMPT'),scope='same run, separate natural14 and actual-parent controlled6; no Git write/publish')
(P/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
print(json.dumps(dict(parts=len(parts),archiveBytes=m['archiveBytes'],archiveSHA256=m['archiveSHA256'],naturalSummary=m['naturalSummary'],realParentSummary=m['realParentSummary'])))

