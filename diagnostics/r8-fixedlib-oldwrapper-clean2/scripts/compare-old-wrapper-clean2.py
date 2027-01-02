"""New independent fixed archive old wrapper comparison only; original #424 PCH NG remains NG."""
import argparse,hashlib,json,os,shlex,zipfile
from pathlib import Path
from phase2_contract import need,load
from frozen_archive import all_frozen,regular,pins,meta
BASE=Path(__file__).resolve().parents[1]
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def filemeta(p):need(p.is_file() and not p.is_symlink()and p.resolve()==p,'missing raw file');return {'bytes':p.stat().st_size,'sha256':H(p)}
def normalize_cmd(q):return {k:v for k,v in q.items()if k!='arm'}
def check_one(ctrl,arm,p,source_zip,old):
 r=load(ctrl/'old-wrapper-arm-receipt.json');need(r['complete'] and r['pass'] and r['arm']==arm and r['originalOverallNG'] and r['nativeCompiledOutputsAbsent'] and not any(r[k]for k in ('newWrapper','nativeWorldExecuted','nativeEngineRecompiled','compiledPCHProduced','timestampNormalizationExecuted','product')),'old wrapper arm scope')
 src=load(ctrl/'source-cache-after.json');need(src['allOriginalSourceLeavesExact'] and src['originalSdkCacheExact'],'original source/cache post build')
 own=load(ctrl/'isolation-process-proof.json');net=load(ctrl/'build-net-links.json');need(own['ordinaryUID']>0 and own['noNewPrivileges'] and own['allCapabilitiesZero'] and len(net)==1 and net[0]['ifname']=='lo' and 'UP'not in net[0].get('flags',[]) and not load(ctrl/'build-net-routes.json'),'isolation')
 expected={'build/jolt.idl','build/glue.cpp','build/glue.js','build/glue.o','build/glue.cpp.bak','dist/jolt-physics.wasm-compat.js','dist/types.d.ts'}
 raw=ctrl/'generated-raw';paths={x.relative_to(raw).as_posix():x for x in raw.rglob('*')if x.is_file()}
 need(set(paths)==set(r['generatedRaw']) and expected<=set(paths)and not any(x.endswith(('.pch','.a'))or (x.endswith('.o')and x!='build/glue.o')for x in paths),'generated file set')
 for n,q in paths.items():need(filemeta(q)==r['generatedRaw'][n],'generated raw mismatch '+n)
 need(r['frozenArchive']==p['frozenLib']and r['linkInputs']==load(ctrl/'actual-link-input-closure.json')and r['linkInputs']['libJolt.a']==p['frozenLib'] and r['linkInputs']['glue.o']==filemeta(paths['build/glue.o']) and r['linkInputs']['glue.js']==filemeta(paths['build/glue.js']),'actual link inputs')
 srcmap=load(BASE/'locks/official-source-sha-map.json')['wrapper']['allLeaves']
 for n in ('front-matter.js','helpers.js'):
  need(r['linkInputs'][n]=={k:srcmap[n][k]for k in ('bytes','sha256')},'original link source '+n)
 need(filemeta(paths['build/jolt.idl'])=={k:srcmap['JoltJS.idl'][k]for k in ('bytes','sha256')},'original jolt.idl')
 prefix='control-oldB1'if arm=='1'else 'control'
 with zipfile.ZipFile(source_zip)as z:
  for n,v in p['oldFiles4'].items():need(filemeta(ctrl/n)==r['oldFourRawExact'][n]==v and (ctrl/n).read_bytes()==z.read(prefix+'/'+n),'original old4 raw '+n)
 # Verify generated JS/types are the actual old-four copied results.
 for n,rawpath in [('B.wasm-compat.js','dist/jolt-physics.wasm-compat.js'),('B.types.d.ts','dist/types.d.ts')]:need((ctrl/n).read_bytes()==paths[rawpath].read_bytes(),'detached result file')
 commands=[json.loads(l)for l in (ctrl/'actual-wrapper-argv.jsonl').read_text().splitlines()]
 need(len(commands)==7 and commands[:6]==r['toolsAndArgv'] and all(x['index']==i+1 and x['arm']==arm and x['cwd']==old['build']for i,x in enumerate(commands)),'actual replay trace')
 expected_argv=[shlex.split(l)for l in load(BASE/'locks/old-wrapper-six-lines.json')['lines']]
 expected_argv[0]=expected_argv[0][:2]
 need([x['logicalArgv']for x in commands[:6]]==expected_argv and commands[0]['stdoutRedirect']==old['build']+'/jolt.idl'and all(x['stdoutRedirect']is None for x in commands[1:]),'actual replay argv exact')
 need(commands[-1]['logicalArgv']==[commands[-1]['effectiveExe'],str(Path('/home/runner/work/_temp/r70s-input/control/B.wasm')),'-o','/home/runner/work/_temp/r70s-input/control/B.wat'],'wasm disassembler argv')
 env=load(ctrl/'wrapper-env-proof.json');need(env['NPM_CONFIG_OFFLINE']=='true' and env['NPM_CONFIG_IGNORE_SCRIPTS']=='true','npm offline')
 return r,paths,[normalize_cmd(x)for x in commands],env
def generated_diff(paths1,paths2):
 return sorted(n for n in set(paths1)|set(paths2)if n not in paths1 or n not in paths2 or paths1[n].read_bytes()!=paths2[n].read_bytes())
def compare(input):
 p=all_frozen(input);old=load(BASE/'oldb-original-pins.json');z=input/'fixedlib-original/raw-original.zip'
 A,paths1,c1,e1=check_one((input/'control-old-wrapper1').resolve(),'1',p,z,old);B,paths2,c2,e2=check_one((input/'control').resolve(),'2',p,z,old)
 diff=generated_diff(paths1,paths2)
 need(A['oldFourRawExact']==B['oldFourRawExact']==p['oldFiles4']and A['frozenArchive']==B['frozenArchive']==p['frozenLib'],'old4/engine fixed')
 return {'pass':not diff and c1==c2 and e1==e2 and A['linkInputs']==B['linkInputs'],'originalFullNativeClean2NGPreserved':True,'oldFourActualBothExact':True,'frozenNativeArchiveExactBoth':True,'generatedRawByteExact':not diff,'firstGeneratedDifference':diff[0]if diff else None,'generatedRawCountOne':len(paths1),'generatedRawCountTwo':len(paths2),'toolArgvExact':c1==c2,'linkInputClosureExact':A['linkInputs']==B['linkInputs'],'wrapperEnvironmentExact':e1==e2,'nativeEngineRecompiled':False,'compiledPCHProduced':False,'timestampNormalizationExecuted':False,'newWrapper':False,'nativeWorldExecuted':False,'product':False}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--input',type=Path,required=True);a=ap.parse_args();root=a.input.resolve();need(root==Path('/home/runner/work/_temp/r70s-input')and os.environ.get('R8_BOUND_RELEASE')=='r8-fixedlib-oldwrapper-clean2-input-and-isolated-v1'and os.environ.get('GITHUB_RUN_ATTEMPT')=='1'and os.environ.get('GITHUB_JOB')=='fixedlib_oldwrapper_clean2','new exact workflow only')
 out=root/'old-wrapper-clean2-result.json';data={'pass':False,'originalFullNativeClean2NGPreserved':True,'product':False}
 try:data=compare(root)
 except Exception as e:data['faultType']=type(e).__name__;data['fault']=str(e)[:500]
 with out.open('x')as f:json.dump(data,f,indent=2,sort_keys=True)
 if not data['pass']:raise SystemExit(1)
if __name__=='__main__':main()
