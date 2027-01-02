"""Formally bound CI-only composite phase2 admission. External exact head and remote GO still required."""
import argparse,hashlib,json,os,re,subprocess,tempfile
from pathlib import Path
def need(c,m):
 if not c:raise RuntimeError(m)
def git(p,*a):return subprocess.check_output(['git','-C',str(p),*a])
def tree(p):
 out={}
 for r in git(p,'ls-tree','-r','-z','--full-tree','HEAD').split(b'\0'):
  if not r:continue
  head,path=r.split(b'\t',1);mode,kind,h=head.decode().split();name=path.decode()
  need(kind=='blob' and name not in out,'unexpected official/diagnostic Git entry')
  out[name]={'mode':mode,'gitBlobSHA1':h}
 return out
def validate_fresh_stdout(expected,data):
 need(re.fullmatch(r'[0-9a-f]{40}',expected) is not None,'invalid bound official commit')
 need(data==(expected+'\trefs/heads/main\n').encode('ascii'),'official main no/multiple/mismatched rows; stop')
def fresh_official_main(expected):
 # A new empty HOME and cwd; no credentials, tokens, proxy or Git config inherited.
 with tempfile.TemporaryDirectory(prefix='r70s-fresh-guard-',dir=os.environ['RUNNER_TEMP']) as clean:
  env={'PATH':'/usr/bin:/bin','HOME':clean,'LC_ALL':'C','GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':'/dev/null','GIT_CONFIG_SYSTEM':'/dev/null','GIT_TERMINAL_PROMPT':'0'}
  r=subprocess.run(['/usr/bin/git','-c','credential.helper=','-c','http.extraHeader=','-c','http.followRedirects=false','ls-remote','--exit-code','https://github.com/takunet/junsei-simulator.git','refs/heads/main'],cwd=clean,env=env,capture_output=True,timeout=45,check=False)
  need(r.returncode==0,'official main read failed; stop before acquisition')
  validate_fresh_stdout(expected,r.stdout)
 return expected
def validate_context(a,ev,env,stage):
 pr=ev['pull_request']
 token={'pre-acquisition':'root-approved-r8-fixedlib-newwrapper-clean2-input-v1','pre-isolated':'root-approved-r8-fixedlib-newwrapper-clean2-isolated-v1'}.get(stage)
 need(token is not None and env.get('R70S_REMOTE_GO')==token and env.get('R8_BOUND_RELEASE')=='r8-fixedlib-newwrapper-clean2-input-and-isolated-v1' and a.get('authorizationScope')=='r8-fixedlib-newwrapper-clean2-input-and-isolated-v1' and a.get('acquisitionGO')is True and a.get('isolatedGO')is True and a.get('fixedLibAcquisitionGO')is True and a.get('oldBaselineAcquisitionGO')is True and a.get('newWrapperBuildGO')is True,'new R8 stage admission absent')
 repository='takunet/junsei-simulator';headref='diagnostic/r8-fixedlib-newwrapper-clean2';baseref=headref+'-base'
 need(env.get('GITHUB_REPOSITORY')==repository and env.get('GITHUB_EVENT_NAME')=='pull_request' and env.get('GITHUB_JOB')=='fixedlib_newwrapper_clean2','wrong event/repository/job')
 need(ev.get('action')=='opened' and pr.get('draft') is True,'only newly opened dedicated draft')
 need(pr['head']['repo']['full_name']==pr['base']['repo']['full_name']==repository and pr['head']['ref']==headref and pr['base']['ref']==baseref,'wrong PR ref/repo scope')
 need(a['repository']==repository and a['event']=='pull_request' and a['action']=='opened' and a['job']=='fixedlib_newwrapper_clean2' and a['headRef']==headref and a['baseRef']==baseref and a['singleWorkflowPath']=='.github/workflows/diagnostic-r8-fixedlib-newwrapper-clean2.yml','admission route mismatch')
 need(env.get('GITHUB_RUN_ATTEMPT')=='1' and env.get('R70S_EVENT_HEAD')==pr['head']['sha'],'wrong current run attempt/head')
 need(pr['base']['sha']==a['officialMain'] and re.fullmatch(r'[0-9a-f]{40}',pr['head']['sha']) is not None and pr['head']['sha']!=pr['base']['sha'],'event head/base pin mismatch')
 return pr
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--phase',choices=['phase2-r8-fixedlib-newwrapper-clean2'],required=True);ap.add_argument('--stage',choices=['pre-acquisition','pre-isolated'],required=True);ap.add_argument('--head',type=Path,required=True);ap.add_argument('--base',type=Path,required=True);z=ap.parse_args()
 need(os.environ.get('GITHUB_ACTIONS')=='true','actual admission CI-only')
 head=z.head.resolve();base=z.base.resolve();d=head/'diagnostics/r8-fixedlib-newwrapper-clean2';a=json.loads((d/'approved-admission.json').read_text())
 need(a.get('officialBound') is True and a.get('independentGO') is True and a.get('product') is False and a['phase']==z.phase and a.get('compositeApproval')is True and a.get('executionScope')=='fixedlib-newwrapper-clean2' and a.get('downloadedExecutablesApproved')is True and (d/'approved-sdk-layout.json').is_file(),'missing isolated build-pair approval')
 ev=validate_context(a,json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text()),os.environ,z.stage)
 need(git(head,'rev-parse','HEAD').decode().strip()==ev['head']['sha'],'wrong head')
 need(git(base,'rev-parse','HEAD').decode().strip()==a['officialMain']==ev['base']['sha'],'wrong base')
 need(git(base,'rev-parse','HEAD^{tree}').decode().strip()==a['officialTree'],'wrong official tree')
 bt,ht=tree(base),tree(head);need(len(bt)==a['officialLeafCount'] and all(ht.get(p)==v for p,v in bt.items()),'official product leaf changed')
 added=set(ht)-set(bt);expected=a['addedPayload']
 self_path='diagnostics/r8-fixedlib-newwrapper-clean2/approved-admission.json'
 need(added==set(expected)|{self_path},'unexpected added diagnostic leaf')
 need(all(p.startswith('diagnostics/r8-fixedlib-newwrapper-clean2/') or p==a['singleWorkflowPath'] for p in added),'diagnostic added outside isolated scope')
 for p,x in expected.items():
  need(ht[p]=={k:x[k]for k in ('mode','gitBlobSHA1')},'added Git leaf differs '+p)
  f=head/p;need(f.is_file() and f.stat().st_size==x['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==x['sha256'],'added file bytes/SHA differ '+p)
 live=fresh_official_main(a['officialMain']) # repeat immediately before next acquisition step
 print(json.dumps({'freshOfficialMain':live,'stage':z.stage,'phase':z.phase,'base':a['officialMain'],'officialTree':a['officialTree'],'officialLeafCount':len(bt),'addedOnly':len(added),'head':ev['head']['sha'],'allProductLeavesEqual':True,'selfHashExternallyBoundByExactHeadRequired':True,'product':False}))
if __name__=='__main__':main()
