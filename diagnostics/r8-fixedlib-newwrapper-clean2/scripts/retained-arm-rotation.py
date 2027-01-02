"""Rotate only this new diagnostic's fresh work/control directories; no deletion, no SDK execution."""
import argparse,hashlib,json,shutil,os
from pathlib import Path
from frozen_archive import all_frozen
from old_baseline import verify_baseline
RUNNER_TEMP=Path('/home/runner/work/_temp')
INPUT=RUNNER_TEMP/'r70s-input';WORK=RUNNER_TEMP/'r70s-build';HOME=RUNNER_TEMP/'r70s-build-home'
def need(x,m):
 if not x:raise RuntimeError(m)
def H(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def manifest(root):
 need(root.is_dir()and not root.is_symlink()and root.resolve()==root,'control path')
 out={}
 for p in sorted(root.rglob('*')):
  need(not p.is_symlink()and p.resolve().is_relative_to(root),'unsafe control child')
  if p.is_file():out[str(p.relative_to(root))]={'bytes':p.stat().st_size,'sha256':H(p)}
  else:need(p.is_dir(),'control type')
 return out
def dump(p,x):
 with p.open('x')as f:json.dump(x,f,sort_keys=True,indent=2);f.write('\n')
def verify_raw(input,ctrl):
 a=json.loads((ctrl/'acquisition-receipt.json').read_text())
 need(a['success']is True and a['strictAcceptedNow']==135 and a['downloadedCodeExecuted']is False and len(a['artifacts'])==135,'original acquisition receipt');
 need(set(x.name for x in (input/'bytes').iterdir())=={k+'.tar'for k in a['artifacts']},'raw input files differ')
 for k,q in a['artifacts'].items():
  p=input/'bytes'/(k+'.tar');need(p.is_file()and not p.is_symlink()and p.stat().st_size==q['archive']['bytes']and H(p)==q['archive']['sha256'],'immutable raw archive drift '+k)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--stage',choices=['snapshot-acquisition','rotate-after-one'],required=True);a=ap.parse_args()
 need(os.environ.get('GITHUB_ACTIONS')=='true'and os.environ.get('RUNNER_TEMP')==str(RUNNER_TEMP)and os.environ.get('GITHUB_RUN_ATTEMPT')=='1'and os.environ.get('R8_BOUND_RELEASE')=='r8-fixedlib-newwrapper-clean2-input-and-isolated-v1' and os.environ.get('GITHUB_JOB')=='fixedlib_newwrapper_clean2' and os.environ.get('GITHUB_REPOSITORY')=='takunet/junsei-simulator','new exact runner/approval only')
 control=INPUT/'control';snap=INPUT/'control-acquisition-original';evidence=INPUT/'control-acquisition-original-manifest.json'
 if a.stage=='snapshot-acquisition':
  need(not WORK.exists()and not HOME.exists()and not snap.exists()and not evidence.exists(),'dirty oldB path')
  all_frozen(INPUT);verify_baseline(INPUT);verify_raw(INPUT,control);x=manifest(control);shutil.copytree(control,snap,symlinks=False);need(manifest(snap)==x,'snapshot copy mismatch')
  dump(evidence,x)
 else:
  x=json.loads(evidence.read_text());need(manifest(snap)==x,'original control snapshot drift');verify_raw(INPUT,snap)
  need((control/'new-wrapper-arm-receipt.json').is_file()and json.loads((control/'new-wrapper-arm-receipt.json').read_text())['pass']is True and json.loads((control/'source-cache-after-new.json').read_text())['allOriginalNativeAndOtherWrapperLeavesExact'] is True,'new wrapper1 not complete')
  keepcontrol=INPUT/'control-new-wrapper1';keepwork=RUNNER_TEMP/'r70s-build-new-wrapper1-retained';keephome=RUNNER_TEMP/'r70s-build-new-wrapper1-home-retained'
  need(WORK.is_dir()and not WORK.is_symlink()and HOME.is_dir()and not HOME.is_symlink()and not keepwork.exists()and not keephome.exists()and not keepcontrol.exists(),'rotation destination occupied')
  need(shutil.disk_usage(INPUT).free>=3*1024**3,'before clean B2 disk floor')
  os.rename(control,keepcontrol);os.rename(WORK,keepwork);os.rename(HOME,keephome)
  # identical absolute compiler/SDK/source paths, new exact extraction/cache, no warmed work reuse
  shutil.copytree(snap,control,symlinks=False);need(manifest(control)==x and not WORK.exists()and not HOME.exists(),'clean B2 control/work mismatch')
  verify_raw(INPUT,control);all_frozen(INPUT);verify_baseline(INPUT)
if __name__=='__main__':main()
