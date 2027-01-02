"""R3c exact non-merge diagnostic event/head/base/workflow/attempt admission.
--self-test uses only modeled values, no remote or browser.
"""
from pathlib import Path
import json,os,re,sys,subprocess
MAIN='214b5829a455bee6fe786fda422f807f45c08986';TREE='7fd9168a2bd9bef29e769016bc5126ac4e4a9938';PROD='0e97e892d2319e31c762a740b5d0a44ec634e720'
REPO='takunet/junsei-simulator';BASE='diagnostic/guard-r3c-native28c-214b5829-base';HEAD='diagnostic/guard-r3c-native28c-214b5829-check';WF='.github/workflows/guard-r3c-native28c-214b5829.yml'
hex40=lambda s:isinstance(s,str)and re.fullmatch(r'[0-9a-f]{40}',s)is not None
def check(event,env,checkout_base,checkout_tree,checkout_head):
 p=event['pull_request'];n=event['number'];b=p['base'];h=p['head'];ref=f'refs/pull/{n}/merge'
 assert event['action']=='opened' and p['draft'] is True and p['number']==n
 assert b['ref']==BASE and b['sha']==MAIN and h['ref']==HEAD and h['repo']['full_name']==REPO and b['repo']['full_name']==REPO and hex40(h['sha'])
 assert env['GITHUB_EVENT_NAME']=='pull_request' and env['GITHUB_RUN_ATTEMPT']=='1' and env['GITHUB_REPOSITORY']==REPO and env['GITHUB_REF']==ref
 assert env['GITHUB_WORKFLOW_REF']==f'{REPO}/{WF}@{ref}' and env['GITHUB_WORKFLOW_SHA']==env['GITHUB_SHA'] and hex40(env['GITHUB_SHA'])
 assert env['GUARD_R3C_BASE_COMMIT']==MAIN and env['GUARD_R3C_NATIVE_GO']==MAIN+':0e97e892d2319e31c762a740b5d0a44ec634e720'
 assert checkout_base==MAIN and checkout_tree==TREE and checkout_head==h['sha']
 return {'repository':REPO,'pr':n,'base':b['sha'],'baseRef':b['ref'],'head':h['sha'],'headRef':h['ref'],'workflowRef':env['GITHUB_WORKFLOW_REF'],'workflowSHA':env['GITHUB_WORKFLOW_SHA'],'event':'opened','attempt':1,'draft':True,'product':PROD,'nonmerge':True}
def selftest():
 import copy
 hs='1'*40;merge='2'*40;n=500
 e={'action':'opened','number':n,'pull_request':{'number':n,'draft':True,'base':{'ref':BASE,'sha':MAIN,'repo':{'full_name':REPO}},'head':{'ref':HEAD,'sha':hs,'repo':{'full_name':REPO}}}}
 v={'GITHUB_EVENT_NAME':'pull_request','GITHUB_RUN_ATTEMPT':'1','GITHUB_REPOSITORY':REPO,'GITHUB_REF':f'refs/pull/{n}/merge','GITHUB_WORKFLOW_REF':f'{REPO}/{WF}@refs/pull/{n}/merge','GITHUB_WORKFLOW_SHA':merge,'GITHUB_SHA':merge,'GUARD_R3C_BASE_COMMIT':MAIN,'GUARD_R3C_NATIVE_GO':MAIN+':0e97e892d2319e31c762a740b5d0a44ec634e720'}
 assert check(e,v,MAIN,TREE,hs)['head']==hs
 rows=[]
 for k,x in [('GITHUB_EVENT_NAME','push'),('GITHUB_RUN_ATTEMPT','2'),('GITHUB_WORKFLOW_REF','wrong'),('GITHUB_WORKFLOW_SHA','3'*40),('GUARD_R3C_NATIVE_GO',''),('GITHUB_REF','refs/heads/main')]:
  y=copy.deepcopy(v);y[k]=x;rows.append((e,y,MAIN,TREE,hs))
 for k,x in [('action','synchronize'),('number',999)]:
  y=copy.deepcopy(e);y[k]=x;rows.append((y,v,MAIN,TREE,hs))
 for k,x in [('draft',False)]:
  y=copy.deepcopy(e);y['pull_request'][k]=x;rows.append((y,v,MAIN,TREE,hs))
 for part,k,x in [('base','sha','4'*40),('head','ref','wrong'),('head','sha','4'*40)]:
  y=copy.deepcopy(e);y['pull_request'][part][k]=x;rows.append((y,v,MAIN,TREE,hs))
 rows.append((e,v,MAIN,'4'*40,hs))
 for x in rows:
  try:check(*x)
  except (AssertionError,KeyError,TypeError):continue
  raise AssertionError('admission negative accepted')
 print('GUARD_R3C_ADMISSION_STATIC_1_VALID_'+str(len(rows))+'_NEGATIVE_REJECTED')
if sys.argv==[sys.argv[0],'--self-test']:selftest()
elif sys.argv==[sys.argv[0],'--verify']:
 assert os.environ.get('GITHUB_ACTIONS')=='true'
 root=Path(os.environ['GITHUB_WORKSPACE']);git=lambda folder,*a:subprocess.check_output(['git','-C',str(folder),*a]).decode().strip()
 event=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_bytes())
 print(json.dumps(check(event,os.environ,git(root/'base','rev-parse','HEAD'),git(root/'base','rev-parse','HEAD^{tree}'),git(root/'diagnostic','rev-parse','HEAD')),ensure_ascii=False))
else:raise SystemExit('explicit --self-test or --verify required')
