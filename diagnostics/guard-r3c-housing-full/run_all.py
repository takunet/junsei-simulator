"""Original housing command sequence plus isolated coverage, one lane each, preserving every NG."""
from pathlib import Path as P
import os,sys,subprocess,json,hashlib,time,traceback
from admission import C,CAND,GO,actual_files,fresh_main
D=P(__file__).resolve().parent
CONTROLLED=['HOME_CASES','HOME_BASELINE','HOME_WEBGL','HOME_CHECK_ANCHOR','HOME_WIDTH','HOME_HTML','HOME_SHOTS','HOUSING_HTML','HOUSING_SHOTS','HOUSING_WIDTH','KITCHEN_HTML','KITCHEN_SHOTS','KITCHEN_WIDTH']
def self_test():
 assert len(C['cases'])==9 and len({x['id']for x in C['cases']})==9
 expect=['housing-isolated','storage-isolated','furniture-isolated','recipes-isolated','story-isolated','combined-original','webgl-original','housing-entry-original','kitchen-original'];assert [x['id']for x in C['cases']]==expect
 combined=C['cases'][5];assert combined['argv']==['node','scripts/home-life-entry.cjs'] and combined['env']=={'HOME_BASELINE':'$RUNNER_TEMP/pre-housing.html','HOME_CASES':'housing,furniture,recipes,storage,story'}
 assert C['cases'][6]['env']=={'HOME_CASES':'housing','HOME_WEBGL':'1','HOME_CHECK_ANCHOR':'1','HOME_WIDTH':'390'};assert [x['argv']for x in C['cases'][7:]]==[['node','scripts/onomichi-housing-entry.cjs'],['node','scripts/onomichi-kitchen-smoke.cjs']]
 print('STATIC plan exact 5 isolated + combined + WebGL + 9-variant housing + kitchen; original fixtures/commands preserved')
def seal(raw):
 assert raw.is_dir();sums={str(x.relative_to(raw)):hashlib.sha256(x.read_bytes()).hexdigest()for x in raw.rglob('*')if x.is_file()and x.name!='SHA256SUMS.json'};(raw/'SHA256SUMS.json').write_text(json.dumps(sums,sort_keys=True,indent=2)+'\n')
def approved():
 assert os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1' and os.environ.get('HOUSING_FULL_GO')==GO

def run(phase):
 approved();root=P(os.environ['GITHUB_WORKSPACE'])/'product';temp=P(os.environ['RUNNER_TEMP']);raw=temp/'housing-full-raw';raw.mkdir(exist_ok=True);baseline=temp/'pre-housing.html';receipt=json.loads((raw/'admission.json').read_text());assert receipt['candidateTree']==C['candidateTree'] and receipt['formalHead']==C['formalHead'] and receipt['attempt']==1
 fresh_main(root);env={k:v for k,v in os.environ.items()if k not in CONTROLLED};fatal=None
 prereqs=['build-original','contracts-original','baseline-fetch','baseline-show','baseline-hash']
 if phase=='prepare':
  actual_files(root,CAND);assert not (raw/'results.json').exists();results=[]
 else:
  assert phase=='cases';previous=json.loads((raw/'results.json').read_text());results=previous['results'];assert previous.get('phase')=='prepared' and previous['fatal'] is None and [r['id']for r in results]==prereqs and all(r['returncode']==0 for r in results if r['id']!='contracts-original')
  actual_files(root,{k:v for k,v in CAND.items()if k not in ('index.html','junsei-simulator.html')})
  for name in ('index.html','junsei-simulator.html'):
   bb=(root/name).read_bytes();assert len(bb)==C['standaloneBytes'] and hashlib.sha256(bb).hexdigest()==C['recordedR3cStandaloneSHA256'],name
  assert (raw/'baseline-hash.log').read_text().strip()==C['baselineIndexBlob'] and hashlib.sha256(baseline.read_bytes()).hexdigest()==json.loads((raw/'baseline.json').read_text())['sha256']
 def execute(name,argv,extra=None,timeout=900,stdout=None):
  assert not any(x['id']==name for x in results),'duplicate lane prohibited';start=time.time();dest=raw/(name+'.log');effective=dict(env);effective.update(extra or {});display_env=extra or {};code=127;error=None
  try:
   with dest.open('wb')as f:
    if stdout is not None:
     with stdout.open('wb')as target:code=subprocess.run(argv,cwd=root,env=effective,stdout=target,stderr=f,timeout=timeout,check=False).returncode
    else:code=subprocess.run(argv,cwd=root,env=effective,stdout=f,stderr=subprocess.STDOUT,timeout=timeout,check=False).returncode
  except subprocess.TimeoutExpired as e:code=124;error=str(e)
  except Exception as e:code=125;error=str(e)
  res={'id':name,'argv':argv,'env':display_env,'startUnixMs':round(start*1000),'endUnixMs':round(time.time()*1000),'returncode':code,'log':dest.name,'bytes':dest.stat().st_size if dest.exists()else 0,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest()if dest.exists()else None,'error':error};results.append(res);(raw/'results.json').write_text(json.dumps({'phase':phase,'results':results,'fatal':None,'allOriginalAndIsolatedPassed':False},indent=2)+'\n');print('LANE',name,code,flush=True);return code
 try:
  if phase=='prepare':
   if execute('build-original',['node','src/build.js']):raise RuntimeError('original build failed')
   for name in ('index.html','junsei-simulator.html'):
    bb=(root/name).read_bytes();assert len(bb)==C['standaloneBytes'] and hashlib.sha256(bb).hexdigest()==C['recordedR3cStandaloneSHA256'],name+' actual standalone mismatch'
   (raw/'actual-build.json').write_text(json.dumps({'bytes':C['standaloneBytes'],'sha256':C['recordedR3cStandaloneSHA256'],'aliasesExact':True},indent=2)+'\n')
   execute('contracts-original',['node','scripts/home-life-contracts.cjs'])
   if execute('baseline-fetch',['git','fetch','--no-tags','--depth=1','origin',C['baselineCommit']]):raise RuntimeError('old baseline fetch failed')
   if execute('baseline-show',['git','show','FETCH_HEAD:index.html'],stdout=baseline):raise RuntimeError('old baseline show failed')
   if execute('baseline-hash',['git','hash-object',str(baseline)]):raise RuntimeError('old baseline hash failed')
   assert (raw/'baseline-hash.log').read_text().strip()==C['baselineIndexBlob'],'old source fixture drift'
   (raw/'baseline.json').write_text(json.dumps({'commit':C['baselineCommit'],'blob':C['baselineIndexBlob'],'bytes':baseline.stat().st_size,'sha256':hashlib.sha256(baseline.read_bytes()).hexdigest()},indent=2)+'\n')
  else:
   for case in C['cases']:
    # Each original command/isolated test runs once irrespective of other case NG.
    e={k:v.replace('$RUNNER_TEMP',str(temp))for k,v in case['env'].items()};execute(case['id'],case['argv'],e)
 except Exception as exc:fatal=str(exc);(raw/'fatal.log').write_text(traceback.format_exc())
 finally:
  overall=phase=='cases' and fatal is None and len(results)==14 and all(r['returncode']==0 for r in results)
  status='prepared'if phase=='prepare'and fatal is None else 'complete'if phase=='cases'and fatal is None else 'fatal'
  (raw/'results.json').write_text(json.dumps({'phase':status,'results':results,'fatal':fatal,'allOriginalAndIsolatedPassed':overall},indent=2)+'\n');seal(raw);print('HOUSING_PHASE',json.dumps({'phase':status,'overall':overall,'lanes':len(results),'failures':[r['id']for r in results if r['returncode']!=0],'fatal':fatal}));return 0 if (phase=='prepare'and fatal is None)or overall else 1
if __name__=='__main__':
 if sys.argv[1:]==['--self-test']:self_test()
 elif sys.argv[1:]==['--prepare-approved']:raise SystemExit(run('prepare'))
 elif sys.argv[1:]==['--run-approved']:raise SystemExit(run('cases'))
 elif sys.argv[1:]==['--seal-existing']:
  approved();seal(P(os.environ['RUNNER_TEMP'])/'housing-full-raw')
 else:raise SystemExit('disabled; exact official actual approval required')
