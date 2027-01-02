"""Compare independently clean new wrapper outputs, old legacy ABI and source delta; no engine execution."""
import argparse,hashlib,json,os,shlex
from pathlib import Path
from phase2_contract import need,load
from frozen_archive import all_frozen,meta
from old_baseline import verify_baseline
from candidate_source import source_pins
from new_abi_gate import verify as verify_abi
BASE=Path(__file__).resolve().parents[1]
def filemeta(p):need(p.is_file()and not p.is_symlink()and p.resolve()==p,'missing raw file');return meta(p.read_bytes())
def norm(q):return {k:v for k,v in q.items()if k!='arm'}
def check_one(ctrl,arm,p,old,old4,oldg):
 r=load(ctrl/'new-wrapper-arm-receipt.json');need(r['complete']and r['pass']and r['arm']==arm and r['originalOverallNG']and r['oldWrapperOnlyPASSPreserved']and r['nativeCompiledOutputsAbsent']and r['newWrapper']and r['newFourExpectedDifferFromOld']and r['sourceCandidateIDLExact'] and not any(r[k]for k in ('nativeWorldExecuted','nativeEngineRecompiled','compiledPCHProduced','timestampNormalizationExecuted','product')),'new wrapper arm scope')
 s=load(ctrl/'source-cache-after-new.json');need(s==r['candidateSourceAfter']and s['allOriginalNativeAndOtherWrapperLeavesExact']and s['onlyTwoCandidateWrapperLeavesExact']and s['originalSdkCacheExact'],'exact two candidate leaves + original native/cache')
 cp=load(ctrl/'candidate-source-apply-proof.json');changes=source_pins()['changes']
 need(cp==r['candidateSourceProof']and cp['originalInverseExact']and cp['onlyTwoLeavesChanged']and not cp['nativeSourceChanged']and not cp['CMakeChanged']and cp['before']=={n:v['original']for n,v in changes.items()}and cp['after']=={n:v['candidate']for n,v in changes.items()},'two source delta proof')
 own=load(ctrl/'isolation-process-proof.json');net=load(ctrl/'build-net-links.json');need(own['ordinaryUID']>0 and own['noNewPrivileges']and own['allCapabilitiesZero']and len(net)==1 and net[0]['ifname']=='lo'and 'UP'not in net[0].get('flags',[])and not load(ctrl/'build-net-routes.json'),'isolation')
 raw=ctrl/'generated-raw';paths={q.relative_to(raw).as_posix():q for q in raw.rglob('*')if q.is_file()}
 need(set(paths)==set(r['generatedRaw'])and not any(n.endswith(('.pch','.a'))or(n.endswith('.o')and n!='build/glue.o')for n in paths),'candidate generated set')
 for n,q in paths.items():need(filemeta(q)==r['generatedRaw'][n],'generated raw mismatch '+n)
 g={n:q.read_bytes()for n,q in paths.items()};f={n:(ctrl/n).read_bytes()for n in old4}
 need({n:meta(b)for n,b in f.items()}==r['newFour']and all(b!=old4[n]for n,b in f.items()),'new4 expected changed raw')
 link=load(ctrl/'actual-link-input-closure.json');need(link==r['linkInputs']and r['frozenArchive']==p['frozenLib']and link['libJolt.a']==p['frozenLib']and link['glue.o']==meta(g['build/glue.o'])and link['glue.js']==meta(g['build/glue.js']),'new actual link inputs')
 srcmap=load(BASE/'locks/official-source-sha-map.json')['wrapper']['allLeaves']
 for n in ('front-matter.js','helpers.js'):need(link[n]=={k:srcmap[n][k]for k in ('bytes','sha256')},'unchanged link source')
 need(meta(g['build/jolt.idl'])==changes['JoltJS.idl']['candidate'],'new IDL bytes actual')
 abi=verify_abi(old4,oldg,f,g)
 receipt=ctrl/'new-wrapper-abi-proof.json';need(filemeta(receipt)['sha256']==r['abiProofSHA256']and abi==load(receipt),'new actual artifact ABI independent verification')
 commands=[json.loads(l)for l in (ctrl/'actual-wrapper-argv.jsonl').read_text().splitlines()]
 need(len(commands)==7 and commands[:6]==r['toolsAndArgv']and all(x['index']==i+1 and x['arm']==arm and x['cwd']==old['build']for i,x in enumerate(commands)),'new actual wrapper trace')
 expected=[shlex.split(l)for l in load(BASE/'locks/old-wrapper-six-lines.json')['lines']];expected[0]=expected[0][:2]
 need([x['logicalArgv']for x in commands[:6]]==expected and commands[0]['stdoutRedirect']==old['build']+'/jolt.idl'and all(x['stdoutRedirect']is None for x in commands[1:]),'new source but exact original command argv')
 need(commands[-1]['logicalArgv']==[commands[-1]['effectiveExe'],'/home/runner/work/_temp/r70s-input/control/B.wasm','-o','/home/runner/work/_temp/r70s-input/control/B.wat'],'disassembler argv')
 env=load(ctrl/'wrapper-env-proof.json');need(env['NPM_CONFIG_OFFLINE']=='true'and env['NPM_CONFIG_IGNORE_SCRIPTS']=='true','npm offline')
 return r,f,g,abi,[norm(c)for c in commands],env
def byte_diff(x,y):
 return sorted(n for n in set(x)|set(y)if n not in x or n not in y or x[n]!=y[n])
def compare(input):
 p=all_frozen(input);base,(old4,oldg)=verify_baseline(input);old=load(BASE/'oldb-original-pins.json')
 A,f1,g1,abi1,c1,e1=check_one((input/'control-new-wrapper1').resolve(),'1',p,old,old4,oldg)
 B,f2,g2,abi2,c2,e2=check_one((input/'control').resolve(),'2',p,old,old4,oldg)
 fd=byte_diff(f1,f2);gd=byte_diff(g1,g2)
 return {'pass':not fd and not gd and abi1==abi2 and A['linkInputs']==B['linkInputs']and c1==c2 and e1==e2,'oldFullNativeClean2NGPreserved':True,'oldFixedlibWrapperOnlyPASSOriginalPreserved':True,'newFourExpectedDifferFromOldAndBothRawExact':not fd,'firstNewOutputDifference':fd[0]if fd else None,'allGeneratedRawDeterministicBoth':not gd,'firstGeneratedDifference':gd[0]if gd else None,'new4':A['newFour'],'generatedRawCountOne':len(g1),'generatedRawCountTwo':len(g2),'newABIIndependentExactBoth':abi1==abi2,'newABIProofOne':abi1,'linkClosureExactBoth':A['linkInputs']==B['linkInputs'],'toolArgvExactBoth':c1==c2,'wrapperEnvironmentExactBoth':e1==e2,'nativeEngineRecompiled':False,'compiledPCHProduced':False,'nativeWorldExecuted':False,'timestampNormalizationExecuted':False,'product':False,'nextLowLevelActualNotAuthorized':True}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--input',type=Path,required=True);a=ap.parse_args();root=a.input.resolve()
 need(root==Path('/home/runner/work/_temp/r70s-input')and os.environ.get('R8_BOUND_RELEASE')=='r8-fixedlib-newwrapper-clean2-input-and-isolated-v1'and os.environ.get('GITHUB_RUN_ATTEMPT')=='1'and os.environ.get('GITHUB_JOB')=='fixedlib_newwrapper_clean2','new exact workflow only')
 out=root/'new-wrapper-clean2-result.json';data={'pass':False,'oldFullNativeClean2NGPreserved':True,'oldFixedlibWrapperOnlyPASSOriginalPreserved':True,'product':False}
 try:data=compare(root)
 except Exception as e:data['faultType']=type(e).__name__;data['fault']=str(e)[:500]
 with out.open('x')as f:json.dump(data,f,sort_keys=True,indent=2)
 if not data['pass']:raise SystemExit(1)
if __name__=='__main__':main()
