from pathlib import Path
import os,json,hashlib,zipfile,datetime
root=Path(os.environ['RUNNER_TEMP'])/'raiko-landscape-r2';root.mkdir(exist_ok=True);out=root/'receipt';out.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
manifest={'createdJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'scope':'isolated evidence, check geometry28 and natural8 separately before release','files':{},'packStatus':'started','fallback':['evidence/','browser/'],'downloadPolicy':'Inspect GitHub artifact metadata and capacity before any download; do not assume fallback is small.'}
mf=out/'receipt-manifest.json'
def write():
 temp=out/'receipt-manifest.pending'
 temp.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 temp.replace(mf)
try:
 # Preserve the source leaves in-place on every outcome and do not copy large
 # payloads into the receipt. Record exact names/lengths before the size gate.
 files=sorted([*list((root/'evidence').rglob('*')),*list((root/'browser').rglob('*'))])
 files=[p for p in files if p.is_file() and not p.is_symlink()]
 for f in files:
  manifest['files'][f.relative_to(root).as_posix()]={'size':f.stat().st_size}
 manifest['totalSourceBytes']=sum(x['size'] for x in manifest['files'].values())
 write()
 if not files:raise ValueError('No original evidence/browser leaves; runner stopped before evidence creation')
 if manifest['totalSourceBytes']>=64*1024**2:raise ValueError('Original raw evidence >=64 MiB; retain source leaves using fallback artifact')
 partial=out/'raiko-landscape-raw.pending'
 with zipfile.ZipFile(partial,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for f in files:
   data=f.read_bytes();n=f.relative_to(root).as_posix()
   assert len(data)==manifest['files'][n]['size']
   z.writestr(n,data);manifest['files'][n]['sha256']=sha(data)
 with zipfile.ZipFile(partial) as z:assert z.testzip() is None
 raw=partial.read_bytes();manifest['archive']={'size':len(raw),'sha256':sha(raw)}
 partial.replace(out/'raiko-landscape-raw.zip')
 manifest['packStatus']='success';write()
 print('RAW_SAVED',len(files),manifest['archive'])
except BaseException as e:
 # This status is advisory: the Actions fallback also branches on the actual
 # step outcome, including process kill before this handler can execute.
 manifest['packStatus']='failed';manifest['error']=type(e).__name__+': '+str(e)
 write();print('RAW_PACK_FAILED_PRESERVE_SOURCE',manifest.get('totalSourceBytes'),manifest['error'],flush=True)
 raise
