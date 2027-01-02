"""Exact two-file R8 wrapper addition, inverse old source unchanged; no time or engine edits."""
import hashlib,stat
from pathlib import Path
from phase2_contract import need,load
from frozen_archive import meta
BASE=Path(__file__).resolve().parents[1]
def source_pins():
 x=load(BASE/'candidate-source-pins.json')
 need(x['onlyTwoWrapperLeaves'] and x['originalNativeSourceUnchanged']and x['CMakeUnchanged'] and set(x['changes'])=={'JoltJS.h','JoltJS.idl'} and x['nativeOrCompileExecuted'] is False,'exact R8 candidate source boundary')
 return x
def inverse(original,candidate,p):
 need(meta(original)==p['original'] and meta(candidate)==p['candidate'] and p['inverseExact'],'candidate/original byte pins')
 old=candidate
 for r in reversed(p['insertions']):
  i=r['newByteOffset'];n=r['insertBytes'];need(0<=i<i+n<=len(old)and hashlib.sha256(old[i:i+n]).hexdigest()==r['insertSHA256'],'exact insert bytes/offset')
  old=old[:i]+old[i+n:]
 need(old==original,'two-file candidate inverse exact')
 # Forward reconstruction from original offsets proves same order.
 rebuilt=original
 for r in p['insertions']:
  i=r['newByteOffset'];n=r['insertBytes'];rebuilt=rebuilt[:i]+candidate[i:i+n]+rebuilt[i:]
 need(rebuilt==candidate,'exact insert forward')
 return True
def apply(src):
 x=source_pins();before={};after={}
 for n,p in x['changes'].items():
  q=src/n;need(q.is_file()and not q.is_symlink()and q.resolve()==q and stat.S_IMODE(q.stat().st_mode)==p['originalMode'],'old wrapper source path/mode')
  old=q.read_bytes();new=(BASE/'candidate'/n).read_bytes();inverse(old,new,p)
  before[n]=meta(old);after[n]=meta(new)
 # Both old inputs validated before either write. No timestamp manipulation.
 for n in x['changes']:
  q=src/n;q.write_bytes((BASE/'candidate'/n).read_bytes());need(meta(q.read_bytes())==after[n]and stat.S_IMODE(q.stat().st_mode)==x['changes'][n]['originalMode'],'candidate source write byte proof')
 return {'onlyTwoLeavesChanged':True,'originalInverseExact':True,'before':before,'after':after,'nativeSourceChanged':False,'CMakeChanged':False}
def verify_after(src,native,prep,ctrl):
 from verify_source_cache import cache_map,source_leaves
 from safe_unpack import verify_realized
 x=source_pins();cm={'members':cache_map(load(ctrl/'sdk.members.json'))};verify_realized(Path(prep['sdkCache']),cm)
 oldwrap=load(ctrl/'wrapper.members.json');updated=load(ctrl/'wrapper.members.json')
 for n,p in x['changes'].items():
  q=updated['members'][src.name+'/'+n];need(q['bytes']==p['original']['bytes']and q['sha256']==p['original']['sha256']and q['mode']==p['originalMode'],'old realized wrapper pin')
  q.update(p['candidate'])
 source_leaves(native,load(ctrl/'native.members.json'),native.name);source_leaves(Path(prep['A']),oldwrap,Path(prep['A']).name);source_leaves(src,updated,src.name)
 return {'allOriginalNativeAndOtherWrapperLeavesExact':True,'onlyTwoCandidateWrapperLeavesExact':True,'originalSdkCacheExact':True,'nativeWorldExecuted':False}
