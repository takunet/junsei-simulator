"""Rebuild verified disposable test modes from the exact clean game, never in the checkout."""
from pathlib import Path
import hashlib, json, os, shutil, subprocess as sp, sys
q=Path(__file__).resolve().parent
def git(*args,cwd):return sp.check_output(['git',*args],cwd=cwd)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads((q/'digests.json').read_text());repo=Path(sys.argv[1]).resolve();tmp=Path(sys.argv[2]).resolve()
assert not tmp.exists() and not tmp.is_relative_to(repo) and not repo.is_relative_to(tmp)
assert git('rev-parse',d['commit']+'^{tree}',cwd=repo).decode().strip()==d['tree'];files=[row.split(b'\t',1) for row in git('ls-tree','-rz',d['commit'],cwd=repo).split(b'\0') if row]
assert len(files)==d['officialFiles']==413 and sha(q/'finance.patch')==d['patchSha256']
tmp.mkdir(parents=True)
if '--static-only' not in sys.argv:
 old=tmp/'legacy'/'web-verified';old.mkdir(parents=True); allowed=set(json.loads((repo/'web-manifest.json').read_text())['generated'])|set(json.loads((repo/'web-manifest.json').read_text())['staticFiles'])|{'web-manifest.json'}
 for row,bn in files:
  n=bn.decode()
  if n not in allowed:continue
  raw=(repo/n).read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==row.split()[2].decode()
  f=old/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(raw)
 assert len([f for f in old.rglob('*') if f.is_file()])==len(allowed)
 e=tmp/'legacy/src/jun-finance-lifecycle-engine.js';e.parent.mkdir(parents=True);n='src/jun-finance-lifecycle-engine.js';raw=(repo/n).read_bytes();record=next(m for m,fn in files if fn.decode()==n);assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==record.split()[2].decode();e.write_bytes(raw)


for mode in ('on','off'):
 p=tmp/mode;p.mkdir()
 for m,bn in files:
  n=bn.decode();assert not Path(n).is_absolute() and '..' not in Path(n).parts
  source=repo/n;raw=source.read_bytes();assert m.split()[2].decode()==hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
  out=p/n;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(raw)
 sp.run(['git','apply','--check',str(q/'finance.patch')],cwd=p,check=True)
 sp.run(['git','apply',str(q/'finance.patch')],cwd=p,check=True)
 expected=set(b.decode() for m,b in files)|set(d['overlay']);assert expected=={f.relative_to(p).as_posix() for f in p.rglob('*') if f.is_file()}
 for n in expected:
  if n in d['overlay']:assert sha(p/n)==d['overlay'][n],n
  else:assert (p/n).read_bytes()==(repo/n).read_bytes(),n
 if '--static-only' in sys.argv:continue
 env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None)
 env.pop('JUN_FREE_FINANCE',None)
 if mode=='off':env['JUN_FREE_FINANCE']='0'
 sp.run(['node','src/build.js'],cwd=p,env=env,check=True);sp.run(['node','src/build_web.js','--out',str(p/'web-verified')],cwd=p,env=env,check=True)
 keys=d['modes'][mode];web=p/'web-verified';manifest=json.loads((web/'web-manifest.json').read_text());assert sha(p/'index.html')==sha(p/'junsei-simulator.html')==manifest['offlineSha256']==manifest['roundTripSha256']==keys['singleSHA256']
 assert sha(web/keys['runtimePath'])==keys['runtimeSHA256'] and (web/keys['runtimePath']).stat().st_size==keys['runtimeBytes']<=8*1024**2
 for n,meta in {**manifest['generated'],**manifest['staticFiles']}.items():assert sha(web/n)==meta['sha256']
 assert set(keys['webSHA256'])==set(manifest['generated'])|set(manifest['staticFiles'])|{'web-manifest.json'} and len(keys['webSHA256'])==46
 for name,expected in keys['webSHA256'].items():assert sha(web/name)==expected,name
 sp.run(['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(web)],cwd=p,env=env,check=True)
 print(mode,keys)
