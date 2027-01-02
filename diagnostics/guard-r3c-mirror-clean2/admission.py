"""Disabled two-clean-build binder; explicit approved same-repository attempt only."""
from pathlib import Path as P
import json,os,sys,subprocess
from exact_common import meta,tree
D=P(__file__).resolve().parent;ROOT=D.parent.parent;PREFIX='diagnostics/guard-r3c-mirror-clean2/';WF='.github/workflows/guard-r3c-mirror-clean2.yml';S='src/free-save-gate.js';T='scripts/home-life-entry.cjs'
load=lambda n:json.loads((D/n).read_text())
C=load('contract.json');MAIN=load('old-on-map.json');FORMAL=load('formal-before-map438.json');ACT={x:load('new-'+x+'-map.json')for x in ('on','off')};PRODUCT={x:load('projected-product-'+x+'.json')for x in ('on','off')};FINAL={x:load('projected-formal-'+x+'.json')for x in ('on','off')};GO=C['main']+':'+C['formalHead']+':'+C['projected']['on']['projectedFormalTree']+':'+C['projected']['off']['projectedFormalTree'];INPUT={**FORMAL,S:meta(D/'new-free-save-gate.js'),T:meta(D/'home-life-entry.cjs')}
def file_for(k):p=ROOT/k;return ROOT/(WF+'.disabled')if k==WF and not p.is_file()else p
def expected_diag():
 assert len(MAIN)==436 and tree(MAIN)==C['mainTree'];assert len(FORMAL)==438 and tree(FORMAL)==C['formalTree'];assert meta(D/'old-free-save-gate.js')==FORMAL[S]
 for mode in ('on','off'):
  assert len(ACT[mode])==len(PRODUCT[mode])==436 and tree(ACT[mode])==C['oldModePins'][mode]['tree'];assert len(FINAL[mode])==438 and tree(FINAL[mode])==C['projected'][mode]['projectedFormalTree'] and tree(PRODUCT[mode])==C['projected'][mode]['projectedProductTree'];assert FINAL[mode][S]==PRODUCT[mode][S]==INPUT[S] and FINAL[mode][T]==INPUT[T];assert FINAL[mode]['.github/workflows/quality.yml']==MAIN['.github/workflows/quality.yml']
 entries=load('payload-manifest.json');manifest=PREFIX+'payload-manifest.json';payload={**entries,manifest:meta(D/'payload-manifest.json')};assert WF in entries and set(payload).isdisjoint(MAIN);assert all(k==WF or k.startswith(PREFIX)for k in payload);assert set(entries)=={WF}|{PREFIX+str(p.relative_to(D))for p in D.rglob('*')if p.is_file()and p.name!='payload-manifest.json'and '__pycache__'not in p.parts};assert all(meta(file_for(k))==r for k,r in payload.items());return {**MAIN,**payload}
def git(p,*args):return subprocess.check_output(['git','-C',str(p),*args],text=True).strip()
def git_tree(p):
 out={}
 for row in subprocess.check_output(['git','-C',str(p),'ls-tree','-rz','HEAD']).split(b'\0'):
  if not row:continue
  h,n=row.split(b'\t',1);mode,kind,sha=h.decode().split();assert kind=='blob';out[n.decode()]={'mode':mode,'blob':sha}
 return out
def verify_tree(p,m):assert git_tree(p)=={n:{'mode':r['mode'],'blob':r['blob']}for n,r in m.items()} and git(p,'rev-parse','HEAD^{tree}')==tree(m)
def actual_files(p,m):assert all(meta(p/k)==r for k,r in m.items()),'actual file map mismatch'
def fresh_refs(p):
 rows=git(p,'ls-remote','origin','refs/heads/main','refs/heads/'+C['formalBranch']).splitlines();assert {r.split()[1]:r.split()[0]for r in rows}=={'refs/heads/main':C['main'],'refs/heads/'+C['formalBranch']:C['formalHead']},'official main/formal drift'
def approved():assert os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('GITHUB_EVENT_NAME')=='pull_request' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1' and os.environ.get('MIRROR_CLEAN2_GO')==GO

def actual():
 approved();e=json.loads(P(os.environ['GITHUB_EVENT_PATH']).read_text());pr=e['pull_request'];assert e['action']=='opened' and e['repository']['full_name']=='takunet/junsei-simulator' and pr['head']['repo']['full_name']==e['repository']['full_name'] and pr['draft'] and not pr['merged'] and pr['base']['ref']==C['baseRef'] and pr['head']['ref']==C['headRef'] and pr['base']['sha']==C['main']
 w=P(os.environ['GITHUB_WORKSPACE']);d=w/'diagnostic';base=w/'base';assert ROOT==d;exp=expected_diag();assert git(d,'rev-parse','HEAD')==pr['head']['sha'];verify_tree(d,exp);assert git(base,'rev-parse','HEAD')==C['main'];verify_tree(base,MAIN);actual_files(base,MAIN);fresh_refs(base)
 for mode in ('on','off'):
  p=w/('product-'+mode);assert git(p,'rev-parse','HEAD')==C['formalHead'];verify_tree(p,FORMAL);actual_files(p,FORMAL);assert not git(p,'status','--porcelain');assert (p/S).read_bytes()==(D/'old-free-save-gate.js').read_bytes()
  (p/S).write_bytes((D/'new-free-save-gate.js').read_bytes());(p/T).write_bytes((D/'home-life-entry.cjs').read_bytes());actual_files(p,INPUT);assert set(x.strip()for x in git(p,'status','--porcelain').splitlines())=={'M '+S,'M '+T}
 raw=P(os.environ['RUNNER_TEMP'])/'mirror-clean2-raw';raw.mkdir(exist_ok=True);j={'main':C['main'],'diagnosticHead':pr['head']['sha'],'diagnosticTree':tree(exp),'diagnosticLeaves':len(exp),'formalHead':C['formalHead'],'formalTree':C['formalTree'],'sourceInputTree':tree(INPUT),'sourceInputLeaves':len(INPUT),'independentDirectories':['product-on','product-off'],'exactOverlays':[S,T],'attempt':1,'noBrowserNoSave':True};(raw/'admission.json').write_text(json.dumps(j,indent=2)+'\n');print(json.dumps(j))
if __name__=='__main__':
 if sys.argv[1:]==['--self-test']:x=expected_diag();print('STATIC clean diagnostic',tree(x),len(x),'old436 unchanged+',len(x)-436,'formal input',tree(INPUT))
 elif sys.argv[1:]==['--verify']:actual()
 else:raise SystemExit('disabled without exact actual approval and event')
