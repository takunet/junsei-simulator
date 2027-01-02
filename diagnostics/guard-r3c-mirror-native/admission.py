"""Exact conditional diagnostic admission. Nothing runs without separately authorized official event."""
from pathlib import Path as P
import json,os,sys,subprocess,re
sys.path.insert(0,str(P(__file__).resolve().parent/'native28'))
from exact_common import meta,tree
D=P(__file__).resolve().parent;ROOT=D.parents[1];PREFIX='diagnostics/guard-r3c-mirror-native/'
load=lambda n:json.loads((D/n).read_bytes())
C=load('pins.json');MAIN=load('official-map436.json');FORMAL=load('formal-map438.json');WF=C['workflow'];GO=C['officialMain']+':'+C['newProduct']
def file_for(k):
 p=ROOT/k
 return ROOT/(WF+'.disabled') if k==WF and not p.is_file() else p
def expected_diag():
 assert len(MAIN)==436 and tree(MAIN)==C['officialTree'];assert len(FORMAL)==438 and tree(FORMAL)==C['formalTree']
 entries=load('payload-manifest.json');manifest=PREFIX+'payload-manifest.json';payload={**entries,manifest:meta(D/'payload-manifest.json')}
 assert WF in entries and all(k==WF or k.startswith(PREFIX)for k in payload);assert set(payload).isdisjoint(MAIN)
 assert set(entries)=={WF}|{PREFIX+str(p.relative_to(D))for p in D.rglob('*')if p.is_file()and p.name!='payload-manifest.json'and '__pycache__'not in p.parts}
 assert all(meta(file_for(n))==v for n,v in payload.items());return {**MAIN,**payload}
git=lambda path,*a:subprocess.check_output(['git','-C',str(path),*a],text=True).strip()
def git_tree(path):
 result={}
 for row in subprocess.check_output(['git','-C',str(path),'ls-tree','-rz','HEAD']).split(b'\0'):
  if not row:continue
  m,k=row.split(b'\t',1);mode,kind,b=m.decode().split();assert kind=='blob';result[k.decode()]={'mode':mode,'blob':b}
 return result
def check_tree(path,m):
 assert git_tree(path)=={k:{'mode':v['mode'],'blob':v['blob']}for k,v in m.items()};assert git(path,'rev-parse','HEAD^{tree}')==tree(m)
def fresh(path):
 r=git(path,'ls-remote','origin','refs/heads/main','refs/heads/'+C['formalBranch'])
 assert dict((k,v)for v,k in (x.split()for x in r.splitlines()))=={'refs/heads/main':C['officialMain'],'refs/heads/'+C['formalBranch']:C['formalHead']},'official main/formal drift'
def check_event(e,env,head):
 p=e['pull_request'];n=e['number'];r='takunet/junsei-simulator';ref=f'refs/pull/{n}/merge'
 assert e['action']=='opened' and p['draft'] is True and p['number']==n and p['merged'] is False and p['base']['ref']==C['baseRef'] and p['base']['sha']==C['officialMain']
 assert p['head']['ref']==C['headRef'] and p['head']['sha']==head and p['head']['repo']['full_name']==p['base']['repo']['full_name']==r
 assert env['GITHUB_ACTIONS']=='true' and env['GITHUB_REPOSITORY']==r and env['GITHUB_EVENT_NAME']=='pull_request' and env['GITHUB_RUN_ATTEMPT']=='1' and env['GITHUB_REF']==ref
 assert env['GITHUB_WORKFLOW_REF']==r+'/'+WF+'@'+ref and env['GITHUB_WORKFLOW_SHA']==env['GITHUB_SHA'] and re.fullmatch('[0-9a-f]{40}',env['GITHUB_SHA'])
 assert env['GUARD_R3C_NATIVE_GO']==GO and env['GUARD_R3C_MIXED_GO']==GO
 return {'pr':n,'head':head,'main':C['officialMain'],'formalHead':C['formalHead'],'workflow':env['GITHUB_WORKFLOW_REF'],'attempt':1,'actualClean2Run':C['actualClean2Run'],'newProduct':C['newProduct']}
def actual(which):
 workspace=P(os.environ['GITHUB_WORKSPACE']);diag=workspace/'diagnostic';assert ROOT==diag
 e=json.loads(P(os.environ['GITHUB_EVENT_PATH']).read_bytes());head=git(diag,'rev-parse','HEAD');receipt=check_event(e,os.environ,head);expected=expected_diag();check_tree(diag,expected)
 base=workspace/('product'if which=='housing'else 'base');m=FORMAL if which=='housing'else MAIN;assert git(base,'rev-parse','HEAD')==(C['formalHead']if which=='housing'else C['officialMain']);check_tree(base,m);fresh(base)
 if which!='housing':assert all(meta(base/k)==v for k,v in MAIN.items())
 print(json.dumps({**receipt,'diagnosticTree':tree(expected),'diagnosticLeaves':len(expected),'beforeActual':True,'scope':which,'freshMainFormal':True}))
def selftest():
 import copy
 e={'action':'opened','number':999,'pull_request':{'draft':True,'number':999,'merged':False,'base':{'ref':C['baseRef'],'sha':C['officialMain'],'repo':{'full_name':'takunet/junsei-simulator'}},'head':{'ref':C['headRef'],'sha':'1'*40,'repo':{'full_name':'takunet/junsei-simulator'}}}}
 env={'GITHUB_ACTIONS':'true','GITHUB_REPOSITORY':'takunet/junsei-simulator','GITHUB_EVENT_NAME':'pull_request','GITHUB_RUN_ATTEMPT':'1','GITHUB_REF':'refs/pull/999/merge','GITHUB_WORKFLOW_REF':'takunet/junsei-simulator/'+WF+'@refs/pull/999/merge','GITHUB_WORKFLOW_SHA':'2'*40,'GITHUB_SHA':'2'*40,'GUARD_R3C_NATIVE_GO':GO,'GUARD_R3C_MIXED_GO':GO}
 assert check_event(e,env,'1'*40)['attempt']==1;neg=[]
 for k in ['GITHUB_ACTIONS','GITHUB_REPOSITORY','GITHUB_EVENT_NAME','GITHUB_RUN_ATTEMPT','GITHUB_REF','GITHUB_WORKFLOW_REF','GITHUB_WORKFLOW_SHA','GUARD_R3C_NATIVE_GO','GUARD_R3C_MIXED_GO']:
  x=dict(env);x[k]='bad';neg.append((e,x,'1'*40))
 for k,v in [('draft',False),('merged',True)]:
  x=copy.deepcopy(e);x['pull_request'][k]=v;neg.append((x,env,'1'*40))
 x=copy.deepcopy(e);x['pull_request']['base']['sha']='3'*40;neg.append((x,env,'1'*40))
 for row in neg:
  try:check_event(*row)
  except AssertionError:continue
  raise AssertionError('invalid event accepted')
 m=expected_diag();print('STATIC EVENT valid1 rejected'+str(len(neg))+' tree '+tree(m)+' leaves '+str(len(m)))
if __name__=='__main__':
 if sys.argv[1:]==['--self-test']:selftest()
 elif len(sys.argv)==3 and sys.argv[1]=='--verify' and sys.argv[2]in ['native28','mixed5','fault','housing']:actual(sys.argv[2])
 else:raise SystemExit('disabled without explicit exact authorized actual admission')
