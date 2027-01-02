"""New independently gated new R8 wrapper-only replay, no native engine compile/PCH/mtime/flags changes."""
import argparse,hashlib,json,os,shlex,shutil,stat,subprocess,zipfile
from pathlib import Path
from phase2_contract import contract,need,load,sha_file
from frozen_archive import all_frozen,regular,meta,pins
from inspect_wasm import embedded
from old_baseline import verify_baseline
from candidate_source import apply,verify_after
from new_abi_gate import verify as verify_new_abi
BASE=Path(__file__).resolve().parents[1];MAX_RAW=256*1024**2
def newjson(path,data):
 with path.open('x')as f:json.dump(data,f,sort_keys=True,indent=2);f.write('\n')
def filemeta(p):
 need(p.is_file()and not p.is_symlink()and p.resolve()==p and stat.S_ISREG(p.stat().st_mode),'unexpected generated file type/path')
 return {'bytes':p.stat().st_size,'sha256':sha_file(p)}
def replay_argv(lines,old):
 need(len(lines)==6 and hashlib.sha256(json.dumps(lines,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()=='a1394ef0e85adb394a539721e3431e54211d7f642994f914ebedb0bf13536629','wrapper six exact historical actual commands')
 parsed=[shlex.split(l)for l in lines]
 src=old['source'];bd=old['build'];work=old['work']
 need(parsed[0]==['cat',src+'/JoltJS.idl','>','jolt.idl'] and parsed[1]==['/usr/bin/python3.12',work+'/emsdk/upstream/emscripten/tools/webidl_binder.py','jolt.idl','glue'] and parsed[2]==['sed','-i.bak','-e','s:thread_local::g','glue.cpp'],'old binder/IDL/sed argv')
 need(parsed[3][0:3]==['em++','glue.cpp','-c']and parsed[3][-2:]==['-o','glue.o'] and '-include' in parsed[3]and src+'/JoltJS.h'in parsed[3],'old glue argv')
 need(parsed[4][:7]==['npx','webidl-dts-gen','-e','-d','-i','jolt.idl','-o'] and parsed[4][7]==src+'/dist//types.d.ts'and parsed[4][-2:]==['-n','Jolt'],'old types argv')
 need(parsed[5][:3]==['em++','glue.o',bd+'/_deps/joltphysics-build/libJolt.a']and parsed[5][-2:]==['-o',src+'/dist/jolt-physics.wasm-compat.js'] and 'EXPORT_NAME="Jolt"'in parsed[5],'old link argv')
 want_pre=src+'/front-matter.js';want_post=src+'/helpers.js'
 need(parsed[5][parsed[5].index('--extern-pre-js')+1]==want_pre and [parsed[5][i+1]for i,t in enumerate(parsed[5])if t=='--post-js']==['glue.js',want_post],'link input closure')
 need(all(not any(x in v for x in ('-include-pch','-emit-pch','.pch','-ffp-contract=off','JPH_DOUBLE_PRECISION','SHARED_MEMORY','-pthread','ALLOW_MEMORY_GROWTH'))for a in parsed[3:]for v in a),'new compiler/precision/PCH flags')
 return parsed
def capture(build,dist,ctrl,frozen,partial=False):
 root=ctrl/('partial-generated-raw'if partial else 'generated-raw');root.mkdir(exist_ok=False)
 rows={};total=0
 for prefix,p in [('build',build),('dist',dist)]:
  if not p.exists():continue
  need(p.is_dir()and not p.is_symlink()and p.resolve()==p,'unsafe generated root')
  for f in sorted(p.rglob('*')):
   need(not f.is_symlink() and f.resolve().is_relative_to(p),'unsafe generated child')
   if f.is_dir():continue
   if f==frozen:continue
   q=filemeta(f);rel=prefix+'/'+f.relative_to(p).as_posix()
   if not partial:need(q['bytes']>0 or rel.endswith('parser.out'),'unexpected empty generated artifact')
   total+=q['bytes'];need(total<=MAX_RAW and shutil.disk_usage(ctrl).free>=3*1024**3+q['bytes'],'generated evidence size/disk floor')
   dst=root/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,dst);need(filemeta(dst)==q,'generated raw copy mismatch');rows[rel]=q
 return rows
def audit_new_outputs(build,dist,native,frozen):
 actual=[]
 for p in (build,dist):
  for q in p.rglob('*'):
   need(not q.is_symlink()and q.resolve().is_relative_to(p),'unsafe new file')
   if q.is_file()and q.suffix in ('.o','.pch','.a'):actual.append(q)
 need(set(actual)=={build/'glue.o',frozen},'unexpected native build/PCH/archive/objects')
 need(not any(q.is_file()and q.suffix in ('.o','.pch','.a')for q in native.rglob('*')),'native source root has compiled artifacts')
def execute_one(argv,expected_exe,cwd,out,cmdlog,arm,index,redirect=None):
 # Logical original argv plus explicit stdout file for cat. Preserve exact effective executable hash.
 exe=Path(shutil.which(argv[0])or argv[0]).resolve();need(exe==expected_exe.resolve() and exe.is_file(),'unexpected tool resolution')
 proof={'index':index,'arm':arm,'cwd':str(cwd),'logicalArgv':argv,'effectiveExe':str(exe),'tool':filemeta(exe),'stdoutRedirect':str(redirect)if redirect else None}
 cmdlog.write(json.dumps(proof,sort_keys=True)+'\n');cmdlog.flush();os.fsync(cmdlog.fileno())
 with out.open('xb')as log:
  if redirect:
   with redirect.open('xb')as data:r=subprocess.run(argv,cwd=cwd,stdin=subprocess.DEVNULL,stdout=data,stderr=log,timeout=180,check=False)
  else:r=subprocess.run(argv,cwd=cwd,stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,timeout=240,check=False)
 need(r.returncode==0,'historical wrapper command failed '+str(index))
 return proof
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--input',type=Path,required=True);ap.add_argument('--work',type=Path,required=True);ap.add_argument('--admission',type=Path,required=True);a=ap.parse_args()
 auth,_,_,scope=contract(a.admission,'root-approved-r8-fixedlib-newwrapper-clean2-isolated-v1')
 input=a.input.resolve();work=a.work.resolve();ctrl=input/'control';arm=os.environ.get('R8_FIXEDLIB_ARM')
 need(scope=='fixedlib-newwrapper-clean2' and arm in ('1','2') and input==Path('/home/runner/work/_temp/r70s-input')and work==Path('/home/runner/work/_temp/r70s-build'),'fixed wrapper-only scope/paths')
 own=load(ctrl/'isolation-process-proof.json');net=load(ctrl/'build-net-links.json');need(own['ordinaryUID']==os.getuid()!=0 and own['noNewPrivileges'] and own['allCapabilitiesZero']and len(net)==1 and net[0]['ifname']=='lo'and 'UP'not in net[0].get('flags',[])and not load(ctrl/'build-net-routes.json') and not any('TOKEN'in n or 'AUTHORIZATION'in n for n in os.environ),'non-root/cap/network/credential guard')
 p=all_frozen(input);baseline,(old4,oldg)=verify_baseline(input);old=load(BASE/'oldb-original-pins.json');prep=load(work/'prepared-offline.json')
 src=Path(prep['B']);build=src/'Build/R70S';dist=src/'dist';native=Path(prep['nativeSource'])
 need(str(src)==old['source']and str(build)==old['build']and str(native)==old['native'] and not build.exists()and not dist.exists(),'dirty/same absolute wrapper paths')
 need(sha_file(src/'CMakeLists.txt')==p['wrapperSourceCMakeSHA256']and sha_file(native/'Jolt/Jolt.cmake')==p['nativeJoltCMakeSHA256'],'old CMake dependency source')
 for n in ('emcc','empp','wasmDis','binder','toolchain','node','cli','python','cmake','emconfig'):regular(Path(prep[n]),{'bytes':Path(prep[n]).stat().st_size,'sha256':prep[n+'SHA256']})
 lines=load(BASE/'locks/old-wrapper-six-lines.json');need(lines['actualOriginalThreeWayExact'] is True,'historical argv provenance')
 argv=replay_argv(lines['lines'],old)
 need(Path(argv[1][1]).resolve()==Path(prep['binder'])and Path(argv[1][0]).resolve()==Path(prep['python']).resolve(),'binder/Python historical resolution')
 need(Path(prep['shim'],'npx').is_file()and not Path(prep['shim'],'npx').is_symlink(),'pinned exact npx shim')

 frozen=build/'_deps/joltphysics-build/libJolt.a';source=input/f'fixedlib-original/oldB{arm}-libJolt.a'
 receipt=ctrl/'new-wrapper-arm-receipt.json';result={'pass':False,'complete':False,'arm':arm,'originalOverallNG':True,'newWrapper':True,'oldWrapperOnlyPASSPreserved':True,'nativeWorldExecuted':False,'nativeEngineRecompiled':False,'compiledPCHProduced':False,'timestampNormalizationExecuted':False,'product':False}
 try:
  candidate=apply(src);newjson(ctrl/'candidate-source-apply-proof.json',candidate)
  build.mkdir(parents=True,exist_ok=False);dist.mkdir(exist_ok=False);frozen.parent.mkdir(parents=True,exist_ok=False)
  with frozen.open('xb')as f:f.write(source.read_bytes())
  frozen.chmod(0o444);regular(frozen,p['frozenLib'],0o444)
  need(shutil.disk_usage(work).free>=3*1024**3+MAX_RAW,'wrapper raw disk floor')
  env_proof={n:os.environ.get(n)for n in ('EMSDK','EM_CONFIG','EMSDK_NODE','R70_NODE','R70_SOURCE','R70_CLI','EM_CACHE','PATH','NPM_CONFIG_OFFLINE','NPM_CONFIG_IGNORE_SCRIPTS','NPM_CONFIG_YES','NPM_CONFIG_UPDATE_NOTIFIER','TMPDIR')}
  need(env_proof['EM_CACHE']==str(work/'cache-B')and env_proof['R70_SOURCE']==str(src)and env_proof['EM_CONFIG']==prep['emconfig']and env_proof['EMSDK']==prep['emsdk']and env_proof['EMSDK_NODE']==prep['node']and env_proof['R70_NODE']==prep['node']and env_proof['R70_CLI']==prep['cli']and env_proof['NPM_CONFIG_OFFLINE']=='true'and env_proof['NPM_CONFIG_IGNORE_SCRIPTS']=='true','exact wrapper env')
  newjson(ctrl/'wrapper-env-proof.json',env_proof)
  tools=[Path('/usr/bin/cat'),Path(prep['python']),Path('/usr/bin/sed'),Path(prep['empp']),Path(prep['shim'])/'npx',Path(prep['empp'])]
  commands=[];link=None
  with (ctrl/'actual-wrapper-argv.jsonl').open('x')as cmdlog:
   for i,cmd in enumerate(argv):
    if i==5:
     regular(frozen,p['frozenLib'],0o444)
     link={'glue.o':filemeta(build/'glue.o'),'glue.js':filemeta(build/'glue.js'),'libJolt.a':filemeta(frozen),'front-matter.js':filemeta(src/'front-matter.js'),'helpers.js':filemeta(src/'helpers.js')}
     newjson(ctrl/'actual-link-input-closure.json',link)
    cmd=cmd[:2]if i==0 else cmd
    commands.append(execute_one(cmd,tools[i],build,ctrl/f'wrapper-command-{i+1:02d}.log',cmdlog,arm,i+1,build/'jolt.idl'if i==0 else None))
   need((build/'jolt.idl').read_bytes()==(src/'JoltJS.idl').read_bytes(),'actual candidate IDL output')
   regular(frozen,p['frozenLib'],0o444);regular(source,p['frozenLib'],0o444)
   need(link is not None and filemeta(build/'glue.o')==link['glue.o']and filemeta(build/'glue.js')==link['glue.js']and filemeta(src/'front-matter.js')==link['front-matter.js']and filemeta(src/'helpers.js')==link['helpers.js'],'link input changed')
   js=dist/'jolt-physics.wasm-compat.js';types=dist/'types.d.ts'
   # No native execution; exact embedded Wasm parser + pinned disassembler.
   w=ctrl/'B.wasm';wat=ctrl/'B.wat'
   with w.open('xb')as f:f.write(embedded(js.read_bytes()))
   dis=[prep['wasmDis'],str(w),'-o',str(wat)]
   execute_one(dis,Path(prep['wasmDis']),build,ctrl/'wrapper-disassemble.log',cmdlog,arm,7)
  for srcfile,name in ((js,'B.wasm-compat.js'),(types,'B.types.d.ts')):
   dst=ctrl/name;need(not dst.exists(),'duplicate output');shutil.copyfile(srcfile,dst)
  audit_new_outputs(build,dist,native,frozen)
  # Immutable source closure: no generated files outside observed fresh build/dist paths.
  m=load(BASE/'locks/official-source-sha-map.json')
  for root,label in ((src,'wrapper'),(native,'native')):
   original=set(m[label]['allLeaves'])
   current={q.relative_to(root).as_posix()for q in root.rglob('*')if q.is_file() and (label!='wrapper' or not q.is_relative_to(build) and not q.is_relative_to(dist))}
   need(current==original,'new untracked engine/source files outside wrapper build/dist')

  raw=capture(build,dist,ctrl,frozen)
  expected={'build/jolt.idl','build/glue.cpp','build/glue.js','build/glue.o','build/glue.cpp.bak','dist/jolt-physics.wasm-compat.js','dist/types.d.ts'}
  need(expected<=set(raw),'required generated raw missing')
  new4={name:(ctrl/name).read_bytes()for name in baseline['oldFour']}
  newg={n:(ctrl/'generated-raw'/n).read_bytes()for n in raw}
  try:
   abi=verify_new_abi(old4,oldg,new4,newg)
  except Exception as e:
   result['abiFaultType']=type(e).__name__;result['abiFault']=str(e)[:500];raise
  newjson(ctrl/'new-wrapper-abi-proof.json',abi)
  source_after=verify_after(src,native,prep,ctrl);newjson(ctrl/'source-cache-after-new.json',source_after)
  result.update({'pass':True,'complete':True,'newFour':{n:meta(v)for n,v in new4.items()},'newFourExpectedDifferFromOld':True,'generatedRaw':raw,'linkInputs':link,'frozenArchive':filemeta(frozen),'toolsAndArgv':commands,'nativeCompiledOutputsAbsent':True,'sourceCandidateIDLExact':True,'candidateSourceProof':candidate,'candidateSourceAfter':source_after,'abiProofSHA256':sha_file(ctrl/'new-wrapper-abi-proof.json')})
 finally:
  if not result['pass']:
   try:result['partialRaw']=capture(build,dist,ctrl,frozen,True)
   except Exception:result['partialCaptureFault']=True
  newjson(receipt,result)
if __name__=='__main__':main()
