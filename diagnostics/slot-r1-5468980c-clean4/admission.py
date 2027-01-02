"""Exact single same-repo draft build-only admission; disabled until separate root/independent approvals."""
from pathlib import Path
import hashlib,json,os,sys,subprocess,re
from exact_common import tree,meta,obj
D=Path(__file__).resolve().parent; R=D.parent.parent; J=lambda p:json.loads(p.read_bytes()); H=lambda b:hashlib.sha256(b).hexdigest(); MAIN='5468980c61c90644bd49199e1187ecce1850e228'; OLD='fd96c4a2de6d4ef65903b716c8367a0b3fa8cd04'; REPO='takunet/junsei-simulator'; BASE='diagnostic/slot-r1-5468980c-clean4-base'; HEAD='diagnostic/slot-r1-5468980c-clean4-check'; BINDER='diagnostics/slot-r1-5468980c-clean4'; WF='.github/workflows/diagnostic-slot-r1-5468980c-clean4.yml'; SOURCE='src/game_gambling.js'; SCOPES=['old-on','old-off','next-on','next-off']; PROOF=J(D/'proof.json'); OFFICIAL=J(D/'on-old-formal.json'); SOURCE_NEXT=J(D/'fresh-source-only-map438.json');
def maps(scope):
 phase,mode=scope.split('-');return (J(D/f'{mode}-{phase}-root.json'),J(D/f'{mode}-{phase}-web.json'),J(D/f'{mode}-{phase}-formal.json'))
def normalize(raw,pin,enabled):
 for a,b in [(('APPROVAL_SHA: "'+pin+'"').encode(),b'APPROVAL_SHA: "__APPROVAL_SHA__"'),(('ROOT_GATE: "'+('true'if enabled else'false')+'"').encode(),b'ROOT_GATE: "__ROOT_GATE__"')]:
  assert raw.count(a)==1 and b not in raw;raw=raw.replace(a,b)
 return raw
def verify_pins(ap,root=D):
 assert ap['version']=='R1-5468980C-CLEAN4-V1' and ap['main']==MAIN and ap['mainTree']==OLD and ap['scope']==SCOPES and ap['buildOnly'] is True and ap['releaseApproved'] is False and ap['prior432NGFrozen'] is True and ap['native433PriorBaseOnly'] is True
 assert ap['clean4FreshAllRequired'] is True and ap['sourceOnlyTree']==tree(SOURCE_NEXT) and len(OFFICIAL)==len(SOURCE_NEXT)==438 and tree(OFFICIAL)==OLD and sum(OFFICIAL[n]!=SOURCE_NEXT[n]for n in OFFICIAL)==1
 assert meta(root/'source-after.js')==SOURCE_NEXT[SOURCE] and len((root/'source-after.js').read_bytes())==369072
 names=ap['diagnosticExtraPaths'];assert len(names)==len(set(names)) and set(names)=={WF,BINDER+'/approval.json'}|{BINDER+'/'+n for n in ap['pins']};assert {'source-after.js','proof.json','film-anchor.json','fresh-source-only-map438.json','verify_raw.py','build_clean.py','workflow-template.yml'}<=set(ap['pins'])
 for n,r in ap['pins'].items():
  p=root/n;assert p.is_file()and not p.is_symlink()and p.resolve().is_relative_to(root.resolve())and meta(p)['mode']=='100644'and p.stat().st_size==r['bytes']and H(p.read_bytes())==r['sha256'],n
 assert H((root/'workflow-template.yml').read_bytes())==ap['normalizedWorkflowSHA']
 for s in SCOPES:
  rootm,webm,formal=maps(s);phase,mode=s.split('-');m=PROOF['modes'][mode];assert len(rootm)==len(formal)==438 and len(webm)==46 and tree(rootm)==m[('oldExpectedFreshRootTree'if phase=='old'else'nextExpectedFreshRootTree')] and tree(formal)==m[('oldActualSaveFormalTree'if phase=='old'else'nextProjectedFormalTree')]
  assert all(rootm[n]==(OFFICIAL if phase=='old'else SOURCE_NEXT)[n]for n in rootm if n not in ('index.html','junsei-simulator.html')) and formal['src/free-save-gate.js']==OFFICIAL['src/free-save-gate.js'] and formal['scripts/save-exclusive-owner.cjs']==OFFICIAL['scripts/save-exclusive-owner.cjs']
  assert {n:v for n,v in rootm.items()if not('/runtime-'in n and n not in webm)}|webm==formal

def validate(ap,event,env,scope,pin,root_gate,raw):
 assert re.fullmatch('[0-9a-f]{64}',pin) and H(raw)==pin and json.loads(raw)==ap and root_gate=='true' and env['GITHUB_ACTIONS']=='true' and env['GITHUB_RUN_ATTEMPT']=='1' and env['GITHUB_EVENT_NAME']=='pull_request' and env['GITHUB_BASE_REF']==BASE and env['GITHUB_HEAD_REF']==HEAD
 assert ap['rootActualGO'] is True and ap['independentActivationGO'] is True and ap['releaseApproved'] is False and ap['buildOnly'] is True and ap['clean4FreshAllRequired'] is True and ap['scope']==SCOPES and scope in SCOPES and ap['attempt']==1 and ap['main']==MAIN and ap['mainTree']==OLD
 p=event['pull_request'];assert event['action']=='opened'and event['repository']['full_name']==REPO and p['draft']is True and p.get('merged',False)is False and p['head']['repo']['full_name']==p['base']['repo']['full_name']==REPO and p['base']['ref']==BASE and p['head']['ref']==HEAD and p['base']['sha']==MAIN and re.fullmatch('[0-9a-f]{40}',p['head']['sha'])
def git(p,*a):return subprocess.check_output(['git','-C',str(p),*a],text=True).strip()
def git_tree(p):
 out={}
 for row in subprocess.check_output(['git','-C',str(p),'ls-tree','-rz','HEAD']).split(b'\0'):
  if not row:continue
  h,n=row.split(b'\t',1);mode,k,sha=h.decode().split();assert k=='blob';out[n.decode()]={'mode':mode,'blob':sha}
 return out
def verify_tree(p,rows):assert git_tree(p)=={n:{'mode':v['mode'],'blob':v['blob']}for n,v in rows.items()} and git(p,'rev-parse','HEAD^{tree}')==tree(rows)
def actual_files(p,rows):assert all(meta(p/n)==v for n,v in rows.items()),'root file metadata mismatch'
def live_main(p):assert git(p,'ls-remote','origin','refs/heads/main').split()==[MAIN,'refs/heads/main'],'official main drift STOP/rebind'
def expected_diag(ap,root=R):return {**OFFICIAL,**{n:meta(root/n)for n in ap['diagnosticExtraPaths']}}
def conditional_tree(ap,root=R):
 # Forecast exact active bytes without writing them or enabling execution.
 import copy
 active=copy.deepcopy(ap);active['rootActualGO']=active['independentActivationGO']=True;assert active['releaseApproved']is False
 b=(json.dumps(active,ensure_ascii=False,indent=2)+'\n').encode();pin=H(b);t=(root/BINDER/'workflow-template.yml').read_bytes();wf=t.replace(b'__APPROVAL_SHA__',pin.encode()).replace(b'__ROOT_GATE__',b'true');assert normalize(wf,pin,True)==t
 def m(x):return {'mode':'100644','blob':obj('blob',x),'bytes':len(x),'sha256':H(x)}
 rows=expected_diag(ap,root);rows[BINDER+'/approval.json']=m(b);rows[WF]=m(wf);return tree(rows)

def admit(scope,product,diagnostic):
 raw=(D/'approval.json').read_bytes();ap=json.loads(raw);event=J(Path(os.environ['GITHUB_EVENT_PATH']));pin=os.environ['APPROVAL_SHA'];validate(ap,event,os.environ,scope,pin,os.environ['ROOT_GATE'],raw);verify_pins(ap);live_main(product)
 expected=expected_diag(ap,diagnostic);verify_tree(diagnostic,expected);assert git(diagnostic,'rev-parse','HEAD')==event['pull_request']['head']['sha'];assert normalize((diagnostic/WF).read_bytes(),pin,True)==(D/'workflow-template.yml').read_bytes();verify_tree(product,OFFICIAL);assert git(product,'rev-parse','HEAD')==MAIN and not git(product,'status','--porcelain');actual_files(product,OFFICIAL)
 # Fresh source checkout for each scope; old remains byte exact, new only visual source.
 if scope.startswith('next-'):
  before=(product/SOURCE).read_bytes();after=(D/'source-after.js').read_bytes();anchor=J(D/'film-anchor.json');a=anchor['old'].encode();b=anchor['new'].encode();assert before.count(a)==after.count(b)==1 and before.replace(a,b)==after and after.replace(b,a)==before and len(after)-len(before)==372;(product/SOURCE).write_bytes(after);assert git(product,'status','--porcelain').strip()=='M '+SOURCE;actual_files(product,SOURCE_NEXT)
 else:assert not git(product,'status','--porcelain');actual_files(product,OFFICIAL)
 return {'scope':scope,'main':MAIN,'diagnosticHead':event['pull_request']['head']['sha'],'diagnosticTree':tree(expected),'inputTree':tree(SOURCE_NEXT if scope.startswith('next-')else OFFICIAL),'inputLeaves':438,'attempt':1,'buildOnly':True,'releaseApproved':False}
if __name__=='__main__':
 if sys.argv[1:]==['--static-check']:
  ap=J(D/'approval.json');verify_pins(ap);assert ap['rootActualGO']is ap['independentActivationGO']is ap['releaseApproved']is False;print(json.dumps({'status':'STATIC_DISABLED','pins':len(ap['pins'])}))
 else:raise SystemExit('disabled except exact approved build_clean.py invocation')
