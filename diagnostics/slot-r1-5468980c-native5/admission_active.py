"""Future R1 nonmerge admission. Disabled by default. Git read-only calls are
only CLI after explicit separately approved hash/root flags, never static test."""
from pathlib import Path
import hashlib,json,sys,re,subprocess,os
from exact_common import tree,meta,obj
D=Path(__file__).resolve().parent
MAIN='5468980c61c90644bd49199e1187ecce1850e228'
OLD='fd96c4a2de6d4ef65903b716c8367a0b3fa8cd04';NEW='e529d054ffb3c1f0bc7aa35321c96b38f9c53906'
REPO='takunet/junsei-simulator';BASE='diagnostic/slot-r1-5468980c-native5-base';HEAD='diagnostic/slot-r1-5468980c-native5'
BINDER='diagnostics/slot-r1-5468980c-native5';WF='.github/workflows/diagnostic-slot-r1-5468980c-native5.yml'
SCOPES=['native320','native390','native667','native1365','fixed']
H=lambda x:hashlib.sha256(x).hexdigest();J=lambda p:json.loads(p.read_bytes())
def hexv(x,n):return isinstance(x,str)and re.fullmatch('[0-9a-f]{'+str(n)+'}',x) is not None
def normalize(data,pin,enabled):
 for a,b in [(('APPROVAL_SHA: "'+pin+'"').encode(),b'APPROVAL_SHA: "__SLOT_APPROVAL_SHA__"'),(('ROOT_GATE: "'+('true'if enabled else'false')+'"').encode(),b'ROOT_GATE: "__SLOT_ROOT_GATE__"')]:
  assert data.count(a)==1 and b not in data;data=data.replace(a,b)
 return data
def verify_pins(ap,root=D):
 assert ap['binderVersion']=='SLOT-R1-5468980C-NATIVE5-V1' and ap['base']==MAIN and ap['oldTree']==OLD and ap['newTree']==NEW
 assert ap['fixtureStandardRpg47Required'] is True and ap['priorRun432NaturalNGFrozen'] is True and ap['priorFixed16Separate'] is True
 assert ap['priorRun432']==53307792330 and {'seed-standard-rpg.json','original-evidence/pr432-seed-QA-static-proof.json','original-evidence/pr432-raw-receipts.json'} <= set(ap['pins'])
 assert ap['fresh437IndependentClean4'] is True and ap['fresh437Run']==53322952202 and ap['saveOwnerReadouts48Required'] is True and {'qa/save-admission-ready.cjs','qa/save-owner-readout.cjs','original-evidence/pr437-independent-clean4-actual-receipts.json','original-evidence/pr433-prior-base-native-actual-receipts.json'} <= set(ap['pins'])
 extra=ap['diagnosticExtraPaths'];assert len(extra)==len(set(extra))
 assert set(extra)=={WF,BINDER+'/approval.json'}|{BINDER+'/'+n for n in ap['pins']}
 for n,v in ap['pins'].items():
  p=root/n;assert p.is_file()and not p.is_symlink() and p.resolve().is_relative_to(root.resolve()) and len(p.read_bytes())==v['bytes'] and H(p.read_bytes())==v['sha256'] and meta(p)['mode']=='100644',n
 assert H((root/'workflow-template.yml').read_bytes())==ap['normalizedWorkflowSHA']
 assert H((root/'qa/save-admission-ready.cjs').read_bytes())=='3a928723ceb30868e93a1873bbdf62316e165121d89d987ba8fa7065c56f216e'
 rpg=J(root/'seed-standard-rpg.json');assert len(rpg)==47 and type(rpg['slotSpins']) is int and type(rpg['slotProfit']) is int and rpg['slotSpins']==rpg['slotProfit']==0
 proof=J(root/'original-evidence/pr432-seed-QA-static-proof.json');assert proof['oldRun53307792330FailedNatural16Retained'] is True and proof['noGameSourceChanges'] is True
 clean=J(root/'original-evidence/pr437-independent-clean4-actual-receipts.json');assert clean['run']==53322952202 and clean['mainAfter']==MAIN and clean['all4LibraryReadbackExact'] is True and clean['all4StrictRawVerifierPass'] is True and len(clean['records'])==4
 receipts=J(root/'original-evidence/pr432-raw-receipts.json');assert receipts['pr']==432 and receipts['run']==53307792330 and len(receipts['records'])==5 and sum(v['naturalRows'] for v in receipts['records'])==16 and sum(v['naturalPass'] for v in receipts['records'])==0
def validate(ap,event,env,scope,pin,root_gate,actual_bytes):
 assert hexv(pin,64) and H(actual_bytes)==pin and json.loads(actual_bytes)==ap
 assert root_gate=='true' and env['GITHUB_RUN_ATTEMPT']=='1' and env['GITHUB_EVENT_NAME']=='pull_request' and env['GITHUB_BASE_REF']==BASE and env['GITHUB_HEAD_REF']==HEAD
 assert ap['rootActualGO'] is True and ap['independentActivationGO'] is True and ap['actualClean4EvidenceVerified'] is True and ap['releaseApproved'] is False and ap['diagnosticOnly'] is True and ap['strictLocalVerifierRequired'] is True
 assert ap['scope']==SCOPES and ap['authorizedRunAttempt']==1 and scope in SCOPES and ap['base']==MAIN and ap['oldTree']==OLD and ap['newTree']==NEW
 assert ap['fixtureStandardRpg47Required'] is True and ap['priorRun432NaturalNGFrozen'] is True and ap['priorFixed16Separate'] is True and ap['priorRun432']==53307792330 and ap['fresh437IndependentClean4'] is True and ap['fresh437Run']==53322952202 and ap['saveOwnerReadouts48Required'] is True
 p=event['pull_request'];assert event['action']=='opened' and p['draft'] is True and event['repository']['full_name']==REPO and p['head']['repo']['full_name']==p['base']['repo']['full_name']==REPO
 assert p['base']['ref']==BASE and p['head']['ref']==HEAD and p['base']['sha']==MAIN and hexv(p['head']['sha'],40)
def git(root,args):return subprocess.run(['git',*args],cwd=root,check=True,capture_output=True,text=True).stdout
def live_main():
 r=subprocess.run(['git','ls-remote','--exit-code','https://github.com/'+REPO+'.git','refs/heads/main'],check=True,capture_output=True,text=True);assert r.stdout.split()==[MAIN,'refs/heads/main'],'official main changed; stop and rebind'
def verify_workspace(ap,event,pin,base,diag):
 assert git(base,['rev-parse','HEAD','HEAD^{tree}']).splitlines()==[MAIN,OLD] and git(diag,['rev-parse','HEAD']).strip()==event['pull_request']['head']['sha']
 root=diag/BINDER;verify_pins(ap,root);assert H((root/'approval.json').read_bytes())==pin
 old=J(root/'maps/old-on.json')['actualProductMap'];new=J(root/'maps/next-on.json')['actualProductMap'];assert len(old)==len(new)==438 and tree(old)==OLD and tree(new)==NEW
 extra=set(ap['diagnosticExtraPaths'])
 for d,m,x in [(base,old,set()),(diag,new,extra)]:
  assert set(git(d,['ls-files']).splitlines())==set(m)|x
  for n,v in m.items():p=d/n;assert p.is_file()and not p.is_symlink()and meta(p)==v,n
 staged={**new,**{n:meta(diag/n)for n in extra}}
 assert tree(staged)==git(diag,['rev-parse','HEAD^{tree}']).strip()
 assert normalize((diag/WF).read_bytes(),pin,True)==(root/'workflow-template.yml').read_bytes()
 return tree(staged)
def conditional_tree(ap,stage_root=D.parent.parent):
 import copy
 active=copy.deepcopy(ap);active['rootActualGO']=active['independentActivationGO']=True;assert active['releaseApproved']is False
 b=(json.dumps(active,ensure_ascii=False,indent=2)+'\n').encode();pin=H(b);t=(stage_root/BINDER/'workflow-template.yml').read_bytes();wf=t.replace(b'__SLOT_APPROVAL_SHA__',pin.encode()).replace(b'__SLOT_ROOT_GATE__',b'true');assert normalize(wf,pin,True)==t
 m=lambda x:{'mode':'100644','blob':obj('blob',x),'sha256':H(x),'bytes':len(x)}
 rows={**J(stage_root/BINDER/'maps/next-on.json')['actualProductMap'],**{n:meta(stage_root/n)for n in ap['diagnosticExtraPaths']}};rows[BINDER+'/approval.json']=m(b);rows[WF]=m(wf);return tree(rows)
def admit(scope,pin,base,diag):
 p=D/'approval.json';raw=p.read_bytes();ap=json.loads(raw);event=J(Path(os.environ['GITHUB_EVENT_PATH']))
 validate(ap,event,os.environ,scope,pin,os.environ['ROOT_GATE'],raw);verify_pins(ap);live_main()
 return ap,verify_workspace(ap,event,pin,base,diag)
if __name__=='__main__':
 if sys.argv[1:]==['--static-check']:
  a=J(D/'approval.json');verify_pins(a);assert a['rootActualGO'] is False and a['independentActivationGO'] is False and a['releaseApproved'] is False
  print(json.dumps({'pins':len(a['pins']),'staticOnly':True,'actualApproved':False}));sys.exit(0)
 assert len(sys.argv)==5 and sys.argv[1]=='--active-check'
 ap,t=admit(sys.argv[2],os.environ['APPROVAL_SHA'],Path(sys.argv[3]),Path(sys.argv[4]));print(json.dumps({'scope':sys.argv[2],'officialMain':MAIN,'diagnosticTree':t,'diagnosticOnly':True}))
