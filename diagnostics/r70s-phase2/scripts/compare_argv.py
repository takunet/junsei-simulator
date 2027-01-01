"""Strict controlled pair build argv comparison. Actual compiler output only after separate GO."""
import argparse,collections,json,shlex
from pathlib import Path
FLAGS={'-msimd128','-msse4.2'}
FORBIDDEN=('pthread','SHARED_MEMORY','PTHREAD_POOL_SIZE','-matomics','USE_PTHREADS')
def normal(t,src,build,cache=""):
 # Only variant source/build and independently verified initial-cache copy paths.
 v=t.replace(build,'@BUILD@').replace(src,'@SOURCE@');return v.replace(cache,'@CACHE@') if cache else v
def row(x,src,build,cache=""):
 a=x.get('arguments') or shlex.split(x['command'])
 return {'file':normal(x['file'],src,build,cache),'dir':normal(x['directory'],src,build,cache),'argv':[normal(t,src,build,cache) for t in a]}
def permit_pair(a,b):
 assert not any(any(x in v for x in FORBIDDEN) for v in a+b),'thread flag'
 assert not any(v in FLAGS for v in a),'A has SIMD flag'
 assert [v for v in b if v not in FLAGS]==a,'unexpected argv alteration'
 added=[v for v in b if v in FLAGS];assert (not added or (len(added)==2 and set(added)==FLAGS)),'partial/repeated/unexpected SIMD flag group'
 return added
def compare(a,b,sa,sb,ba,bb,ca="",cb=""):
 aa=sorted([row(x,sa,ba,ca) for x in a],key=lambda r:(r['file'],r['dir'],r['argv']))
 bb_=sorted([row(x,sb,bb,cb) for x in b],key=lambda r:(r['file'],r['dir'],[v for v in r['argv'] if v not in FLAGS]))
 assert len(aa)==len(bb_) and len(aa)>0
 changes=[]
 for x,y in zip(aa,bb_):
  assert x['file']==y['file'] and x['dir']==y['dir']
  add=permit_pair(x['argv'],y['argv']);changes.append({'file':x['file'],'B_added':add})
 assert any(v['B_added'] for v in changes),'no native SIMD compiler change'
 return changes
def find_custom(log,src,build,cache=""):
 # CMake verbose lines are commands; allow only actual custom glue compilation/linking.
 out={}
 for text in log.splitlines():
  try:tokens=shlex.split(text)
  except ValueError:continue
  positions=[i for i,t in enumerate(tokens) if t.endswith('/em++') or t=='em++']
  for i in positions:
   arr=tokens[i:];kind=None
   if len(arr)>1 and arr[1]=='glue.cpp' and '-c' in arr:kind='glue'
   if len(arr)>1 and arr[1]=='glue.o' and any(t.endswith('jolt-physics.wasm-compat.js') for t in arr):kind='link'
   if kind:
    assert kind not in out,'custom command repeated'
    out[kind]=[normal(t,src,build,cache) for t in arr]
 assert set(out)=={'glue','link'},'actual custom command missing'
 return out
def output_arg(argv):
 assert argv.count('-o')==1 and argv.index('-o')+1<len(argv),'native compile must have one exact output object'
 return argv[argv.index('-o')+1]
def is_jolt_target(output):
 # CMake emits relative or absolute output paths; match an exact target-directory component, not another target.
 parts=output.split('/')
 return any(parts[i]=='CMakeFiles'and parts[i+1]=='Jolt.dir'and i+2<len(parts)for i in range(len(parts)-1))
PCH_DIR='@BUILD@/_deps/joltphysics-build'
PCH_SOURCE=PCH_DIR+'/CMakeFiles/Jolt.dir/cmake_pch.hxx.cxx'
PCH_HEADER=PCH_DIR+'/CMakeFiles/Jolt.dir/cmake_pch.hxx'
PCH_OUTPUT='CMakeFiles/Jolt.dir/cmake_pch.hxx.pch'
DEP_PREFIX='_deps/joltphysics-build/'
def jolt_identity(r,native_root):
 a=r['argv'];o=output_arg(a)
 assert is_jolt_target(o)and o.startswith('CMakeFiles/Jolt.dir/') and r['dir']==PCH_DIR,'actual Jolt target outside exact build cwd/object path'
 assert a.count('-c')==1 and a.index('-c')+1<len(a)and a[a.index('-c')+1]==r['file'],'native command source identity differs'
 assert all(x not in ('','..','.','')for x in o.split('/')),'unsafe target object path'
 f=r['file']
 if f==PCH_SOURCE:
  assert o==PCH_OUTPUT and a.count('-emit-pch')==1 and a.count('-x')==1 and a[a.index('-x')+1]=='c++-header','generated PCH source/output/type differs'
  i=a.index('-emit-pch');assert i>0 and a[i-1]=='-Xclang','generated PCH emit flag differs'
  assert a.count('-include')==1 and a[a.index('-include')+1:a.index('-include')+3]==['-Xclang',PCH_HEADER],'generated PCH header path differs'
  assert '-include-pch'not in a,'PCH cannot include itself'
 else:
  assert f.startswith(native_root+'/Jolt/') and f.endswith('.cpp') and o=='CMakeFiles/Jolt.dir'+f+'.o','native source/object identity differs'
  assert '-emit-pch'not in a and '-x'not in a,'native row cannot generate PCH'
  assert a.count('-include-pch')==1 and a[a.index('-include-pch')+1:a.index('-include-pch')+3]==['-Xclang',PCH_DIR+'/'+PCH_OUTPUT],'native compiled PCH reference differs'
  assert a.count('-include')==1 and a[a.index('-include')+1:a.index('-include')+3]==['-Xclang',PCH_HEADER],'native PCH header reference differs'
 return f,(r['dir'],o)
def unique_jolt_rows(rows,native_root):
 ids=[jolt_identity(r,native_root)for r in rows]
 assert len(ids)==136 and len(set(ids))==136,'expected all 135 native + one generated PCH row'
 assert len({x[0]for x in ids})==len({x[1]for x in ids})==136,'nonunique Jolt target source/object'
 assert sum(x[0]==PCH_SOURCE for x in ids)==1,'exactly one generated PCH required'
 return ids
def expected_jolt_rows(db,native_root,src,build,cache):
 result=[]
 for d in db:
  r=row(d,src,build,cache);a=r['argv'];inside=r['file'].startswith(native_root+'/')
  if '-o'not in a:
   assert not inside,'generated native row lacks output object'
   continue
  o=output_arg(a)
  if is_jolt_target(o):
   jolt_identity(r,native_root)
   assert d.get('output')==DEP_PREFIX+o,'generated DB output identity differs'
   assert not set(a)&{'-MD','-MT','-MF'},'dependency instrumentation unexpectedly in generated DB'
   result.append(r)
  elif inside:
   assert a.count('-c')==1 and a.index('-c')+1<len(a)and a[a.index('-c')+1]==r['file'],'generated native compile source identity differs'
 unique_jolt_rows(result,native_root)
 return result
def actual_dep_tokens(a):
 # Exact five Make dependency output tokens observed in all 136 real #406 A rows.
 # Keep original raw command and check position/values before removing only these five for DB equality.
 assert all(a.count(x)==1 for x in ('-MD','-MT','-MF')),'missing/repeated Make dependency token'
 i=a.index('-MD');o=output_arg(a)
 assert a[i:i+6]==['-MD','-MT',DEP_PREFIX+o,'-MF',o+'.d','-o'],'Make dependency output path/order differs'
 assert not any(t in ('-M','-MM','-MMD','-MP','-MG','-MQ')or t.startswith(('-Wp,-M','-MF=','-MT=','-MD=','-MMD='))for t in a),'unexpected dependency option'
 return a[:i]+a[i+5:],a[i:i+5]
def actual_native(log,native_root,src,build,cache):
 result=[]
 for line in log.splitlines():
  try:tokens=shlex.split(line)
  except ValueError:continue
  for i,t in enumerate(tokens):
   if not(t in ('em++','emcc')or t.endswith('/em++')or t.endswith('/emcc')):continue
   arr=tokens[i:]
   if '-c'not in arr:continue
   j=arr.index('-c')
   assert j+1<len(arr),'missing actual compile source argument'
   native=arr[j+1].startswith(native_root+'/');o=output_arg(arr) if '-o'in arr else ''
   target=bool(o and is_jolt_target(o))
   if not(native or target):
    assert not any(x.startswith(native_root+'/')and x.endswith(('.cpp','.c','.cc','.cxx'))for x in arr),'actual native source argument not after -c'
    continue
   assert native or normal(arr[j+1],src,build,cache)==PCH_SOURCE,'unexpected generated Jolt source'
   assert not any(x in ('&&','||',';','|','>','<')for x in arr),'unexpected actual compiler shell tail'
   assert i>=3 and tokens[i-3]=='cd'and tokens[i-1]=='&&'and tokens[i-2].startswith('/'),'actual native working directory not explicit in verbose command'
   clean,dep=actual_dep_tokens(arr)
   r={'file':normal(arr[j+1],src,build,cache),'dir':normal(tokens[i-2],src,build,cache),'argv':[normal(x,src,build,cache)for x in clean],'rawArgv':[normal(x,src,build,cache)for x in arr],'makeDependencyOutputs':[normal(x,src,build,cache)for x in dep],'originalVerboseLine':line}
   jolt_identity(r,native_root);result.append(r)
 unique_jolt_rows(result,native_root)
 assert len({(r['file'],r['dir'],tuple(r['argv']))for r in result})==len(result),'repeated actual native compile argv'
 return result
def match_actual_native(db,actual,native_root,src,build,cache):
 expected=expected_jolt_rows(db,native_root,src,build,cache)
 unique_jolt_rows(actual,native_root)
 want=collections.Counter((x['file'],x['dir'],tuple(x['argv']))for x in expected)
 got=collections.Counter((x['file'],x['dir'],tuple(x['argv']))for x in actual)
 assert all(n==1 and want[key]==1 for key,n in got.items()),'actual native compile argv missing/differs from pinned Jolt compile_commands'
 assert got==want,'actual native compile argv set incomplete/extra vs full pinned Jolt target rows'
 return len(expected)
def compare_actual_native(a,b,native_root):
 unique_jolt_rows(a,native_root);unique_jolt_rows(b,native_root)
 aa=sorted(a,key=lambda r:(r['file'],r['argv']))
 bb=sorted(b,key=lambda r:(r['file'],[v for v in r['argv']if v not in FLAGS]))
 assert len(aa)==len(bb)==136
 proof=[]
 for x,y in zip(aa,bb):
  assert jolt_identity(x,native_root)==jolt_identity(y,native_root),'actual native source/object target set differs'
  added=permit_pair(x['argv'],y['argv']);rawadded=permit_pair(x['rawArgv'],y['rawArgv'])
  assert set(added)==set(rawadded)==FLAGS and x['makeDependencyOutputs']==y['makeDependencyOutputs'],'actual native/PCH SIMD or dependency output differs'
  proof.append({'file':x['file'],'dir':x['dir'],'object':output_arg(x['argv']),'B_added':added,'role':'generated-pch'if x['file']==PCH_SOURCE else 'native-source','makeDependencyOutputs':x['makeDependencyOutputs'],'A_rawArgv':x['rawArgv'],'B_rawArgv':y['rawArgv']})
 return proof
def compare_pch_input(a_source,a_header,b_source,b_header,sa,sb,a_post=None,b_post=None):
 # Bounded generated inputs captured immediately after configure and compared again after real build.
 # Replace only proven absolute A/B source root prefix followed by "/" (not other substrings).
 import hashlib,re
 H=lambda b:hashlib.sha256(b).hexdigest()
 def norm(raw,root):
  root=root.encode();assert root.startswith(b'/')and b'@SOURCE@'not in raw,'invalid PCH root/placeholder'
  return re.sub(b'(?<![A-Za-z0-9_./-])'+re.escape(root)+b'(?=/)',b'@SOURCE@',raw)
 result={}
 for kind,x,y in [('source',a_source,b_source),('header',a_header,b_header)]:
  a,b=Path(x).read_bytes(),Path(y).read_bytes()
  assert 0<len(a)<=1048576 and 0<len(b)<=1048576 and b'\x00'not in a+b,'invalid generated PCH input bytes'
  na,nb=norm(a,sa),norm(b,sb)
  assert na==nb,'generated PCH input differs beyond exact variant root'
  result[kind]={'A_bytes':len(a),'B_bytes':len(b),'A_SHA256':H(a),'B_SHA256':H(b),'normalizedSHA256':H(na),'exactExceptVariantSourceRoot':True}
 # Every actual run must include both pinned post-build receipts; tests use local mock captures only.
 assert (a_post is None)==(b_post is None),'missing one generated PCH post receipt'
 if a_post is not None:
  for mode,root,paths,post in [('A',sa,(a_source,a_header),a_post),('B',sb,(b_source,b_header),b_post)]:
   z=json.loads(Path(post).read_text());assert z['mode']==mode and z['generatedInputStableBeforeAfterBuild'] is True
   expected={}
   for suffix,path in zip(('hxx.cxx','hxx'),paths):
    raw=Path(path).read_bytes();expected[suffix]={'path':root+'/Build/R70S/_deps/joltphysics-build/CMakeFiles/Jolt.dir/cmake_pch.'+suffix,'artifact':mode+'.cmake_pch.'+suffix,'bytes':len(raw),'sha256':H(raw)}
   assert z['files']==expected,'actual PCH post receipt/input/source path differs'
  result['postBuildExactAandB']=True
 return result
def cmake_options(path,src,build,cache=""):
 # User-visible cache keys only. Record all; allow only ENABLE_SIMD plus proven path normalization.
 d={}
 for s in Path(path).read_text().splitlines():
  if not s or s.startswith(('#','//')) or '=' not in s:continue
  k,v=s.split('=',1)
  if ':'not in k:continue
  name,t=k.split(':',1)
  if t in ('INTERNAL','STATIC'):continue
  d[name]={'type':t,'value':normal(v,src,build,cache)}
 return d
def main():
 ap=argparse.ArgumentParser()
 for k in ('a-compile','b-compile','a-log','b-log','a-cache','b-cache','a-src','b-src','a-build','b-build','a-cache-root','b-cache-root','native-root','a-pch-source','a-pch-header','b-pch-source','b-pch-header','a-pch-post','b-pch-post','out'):ap.add_argument('--'+k,required=True)
 z=ap.parse_args();a=json.loads(Path(z.a_compile).read_bytes());b=json.loads(Path(z.b_compile).read_bytes())
 r=compare(a,b,z.a_src,z.b_src,z.a_build,z.b_build,z.a_cache_root,z.b_cache_root)
 x=find_custom(Path(z.a_log).read_text(),z.a_src,z.a_build,z.a_cache_root);y=find_custom(Path(z.b_log).read_text(),z.b_src,z.b_build,z.b_cache_root)
 custom={k:permit_pair(x[k],y[k])for k in x};assert all(set(custom[k])==FLAGS for k in custom)
 xa=actual_native(Path(z.a_log).read_text(),z.native_root,z.a_src,z.a_build,z.a_cache_root);xb=actual_native(Path(z.b_log).read_text(),z.native_root,z.b_src,z.b_build,z.b_cache_root)
 expectedA=match_actual_native(a,xa,z.native_root,z.a_src,z.a_build,z.a_cache_root);expectedB=match_actual_native(b,xb,z.native_root,z.b_src,z.b_build,z.b_cache_root)
 assert expectedA==expectedB==len(xa)==len(xb)==136,'pinned Jolt full target counts differ'
 observed=compare_actual_native(xa,xb,z.native_root)
 pch=compare_pch_input(z.a_pch_source,z.a_pch_header,z.b_pch_source,z.b_pch_header,z.a_src,z.b_src,z.a_pch_post,z.b_pch_post)

 ca=cmake_options(z.a_cache,z.a_src,z.a_build,z.a_cache_root);cb=cmake_options(z.b_cache,z.b_src,z.b_build,z.b_cache_root)
 assert ca['ENABLE_MULTI_THREADING']['value']==cb['ENABLE_MULTI_THREADING']['value']=='OFF'
 assert ca.pop('ENABLE_SIMD')['value']=='OFF' and cb.pop('ENABLE_SIMD')['value']=='ON'
 if 'USE_WASM_SIMD' in ca or 'USE_WASM_SIMD' in cb:
  assert ca.pop('USE_WASM_SIMD')['value']=='OFF' and cb.pop('USE_WASM_SIMD')['value']=='ON' # proven sole derived option
 assert ca==cb,'unexplained public CMake cache difference'
 Path(z.out).write_text(json.dumps({'scope':'actual build argv proof only','generatedCompileDBCount':len(r),'generatedCompileDB':r,'actualNativeCompileCount':135,'actualGeneratedPCHCount':1,'actualFullTargetCompileCount':len(observed),'generatedPCHInputs':pch,'actualNativeCompile':observed,'actualNativeMatchesCompileDB':True,'expectedJoltTargetRowsA':expectedA,'expectedJoltTargetRowsB':expectedB,'actualFullPinnedJoltTargetCoverageAandB':True,'uniqueNativeTargetSourceAndObject':True,'custom':custom,'samePublicCacheExceptSIMD':True,'normalizedExactVariantCachePaths':[z.a_cache_root,z.b_cache_root],'pass':True,'physicsExecuted':False,'product':False},indent=2)+'\n')
if __name__=='__main__':main()
