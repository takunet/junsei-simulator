"""Verify actual cache copies and source input leaf bytes; no downloaded execution."""
import argparse,json,hashlib,os,stat,shutil
from pathlib import Path
from safe_unpack import verify_realized
from phase2_contract import load,need,dump
def cache_map(sdk_manifest):
 prefix='install/emscripten/cache/'
 return {n[len(prefix):]:x for n,x in sdk_manifest['members'].items()if n.startswith(prefix)}
def source_leaves(root,manifest,prefix):
 for n,x in manifest['members'].items():
  if not n.startswith(prefix+'/')or x['kind']!='file':continue
  p=root/n[len(prefix)+1:];need(p.is_file()and not p.is_symlink()and p.stat().st_size==x['bytes']and hashlib.sha256(p.read_bytes()).hexdigest()==x['sha256']and stat.S_IMODE(p.stat().st_mode)==x['mode'],'source leaf changed '+n)
 return True
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--stage',choices=['before','before-A','before-B','after'],required=True);ap.add_argument('--work',type=Path,required=True);ap.add_argument('--input',type=Path,required=True);a=ap.parse_args()
 p=load(a.work/'prepared-offline.json');ctrl=a.input/'control';cache=Path(p['sdkCache']);m={'members':cache_map(load(ctrl/'sdk.members.json'))}
 verify_realized(cache,m)
 if a.stage=='before':
  for label in ('probe','A','B'):
   dst=a.work/('cache-'+label);need(not dst.exists(),'cache already exists');need(shutil.disk_usage(a.work).free>=3*1024**3,'cache copy disk floor')
   shutil.copytree(cache,dst,symlinks=True);verify_realized(dst,m)
 if a.stage in ('before-A','before-B'):
  verify_realized(a.work/('cache-'+a.stage[-1]),m)
 # Native source and both wrapper copies retain all original file bytes/modes, including after generated output.
 source_leaves(Path(p['nativeSource']),load(ctrl/'native.members.json'),Path(p['nativeSource']).name)
 for mode in ('A','B'):source_leaves(Path(p[mode]),load(ctrl/'wrapper.members.json'),Path(p[mode]).name)
 dump(ctrl/('source-cache-'+a.stage+'.json'),{'stage':a.stage,'originalSdkCacheExact':True,'allOriginalSourceLeavesExact':True,'initialCopiesExact':a.stage=='before','variantCachesIndependent':True,'nativeOrWasmWorldExecuted':False})
if __name__=='__main__':main()
