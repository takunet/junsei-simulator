"""Exact same-repo draft nonmerge clean4 admission; disabled until root and independent GO."""
from pathlib import Path
import hashlib,json,os,sys,subprocess,re,base64,copy
from exact_common import tree,meta,obj
D=Path(__file__).resolve().parent;R=D.parent.parent;J=lambda p:json.loads(Path(p).read_bytes());H=lambda b:hashlib.sha256(b).hexdigest()
MAIN='e0c94a65bb6ebafdc64db61f2ee6c6102585b194';OLD='e529d054ffb3c1f0bc7aa35321c96b38f9c53906';NEXT='86889758953393987e3192d5703a2d14d56e0d0c'
REPO='takunet/junsei-simulator';BASE='diagnostic/aim-207-e0c94a65-clean4-base';HEAD='diagnostic/aim-207-e0c94a65-clean4-check';BINDER='diagnostics/aim-207-e0c94a65-clean4';WF='.github/workflows/diagnostic-aim-207-e0c94a65-clean4.yml'
SCOPES=['old-on','old-off','next-on','next-off'];PROOF=J(D/'proof.json');OFFICIAL=J(D/'maps/old-on-input.json');SOURCE_NEXT=J(D/'maps/next-on-input.json');ANCHORS=J(D/'source-anchors.json')
SOURCES=sorted(ANCHORS);EXISTING=sorted(n for n in SOURCES if not ANCHORS[n]['newFile']);ADDED=sorted(set(SOURCES)-set(EXISTING))
def scope_proof(scope):
 mode=scope.split('-')[1];return next(x for x in PROOF['proofs'][mode]['scopes']if x['scope']==scope)
def maps(scope):
 return tuple(J(D/'maps'/(scope+'-'+name+'.json'))for name in ('root','web','formal'))
def normalize(raw,pin,enabled):
 for a,b in [(('APPROVAL_SHA: "'+pin+'"').encode(),b'APPROVAL_SHA: "__APPROVAL_SHA__"'),(('ROOT_GATE: "'+('true'if enabled else'false')+'"').encode(),b'ROOT_GATE: "__ROOT_GATE__"')]:
  assert raw.count(a)==1 and b not in raw;raw=raw.replace(a,b)
 return raw
def source_inverse(before,after,n):
 h=ANCHORS[n]['hunks'];v=before
 for row in h:
  a,b=base64.b64decode(row['old'],validate=True),base64.b64decode(row['new'],validate=True);assert H(a)==row['oldSHA256']and H(b)==row['newSHA256']and v.count(a)==1 and b not in v,n
  v=v.replace(a,b)
 assert v==after,n
 for row in h[::-1]:
  a,b=base64.b64decode(row['old']),base64.b64decode(row['new']);assert v.count(b)==1;v=v.replace(b,a)
 assert v==before,n
def verify_pins(ap,root=D):
 assert ap['version']=='AIM-207-E0C94A65-CLEAN4-V1'and ap['main']==MAIN and ap['mainTree']==OLD and ap['sourceOnlyTree']==NEXT and ap['scope']==SCOPES
 assert ap['buildOnly']is True and ap['releaseApproved']is False and ap['nativeApproved']is False and ap['priorBothActiveNGFrozen']is True and ap['clean4FreshAllRequired']is True
 assert PROOF['status']=='EXACT_STATIC_GENERATED_MAP_FORECAST_NOT_ACTUAL'and not PROOF['actualBuild']and PROOF['main']==MAIN
 assert tree(OFFICIAL)==OLD and tree(SOURCE_NEXT)==NEXT and len(OFFICIAL)==438 and len(SOURCE_NEXT)==445
 assert len(EXISTING)==5 and len(ADDED)==7 and sum(len(r['hunks'])for r in ANCHORS.values())==34
 assert set(SOURCES)=={n for n in set(OFFICIAL)|set(SOURCE_NEXT)if OFFICIAL.get(n)!=SOURCE_NEXT.get(n)}
 assert all(n in OFFICIAL for n in EXISTING) and all(n not in OFFICIAL for n in ADDED)
 for n in SOURCES:
  p=root/'source-after'/n;assert meta(p)==SOURCE_NEXT[n]and H(p.read_bytes())==ANCHORS[n]['candidateSHA256']
 names=ap['diagnosticExtraPaths'];assert len(names)==len(set(names))and set(names)=={WF,BINDER+'/approval.json'}|{BINDER+'/'+n for n in ap['pins']}
 for n,r in ap['pins'].items():
  p=root/n;assert p.is_file()and not p.is_symlink()and p.resolve().is_relative_to(root.resolve())and meta(p)['mode']=='100644'and p.stat().st_size==r['bytes']and H(p.read_bytes())==r['sha256'],n
 assert H((root/'workflow-template.yml').read_bytes())==ap['normalizedWorkflowSHA']
 for scope in SCOPES:
  rootm,webm,formal=maps(scope);m=scope_proof(scope);im=SOURCE_NEXT if scope.startswith('next')else OFFICIAL
  assert len(rootm)==len(formal)==len(im)and len(webm)==46 and tree(im)==m['expectedInputTree']and tree(rootm)==m['expectedRootTree']and tree(formal)==m['expectedFormalTree']
  assert all(rootm[n]==im[n]for n in rootm if n not in ('index.html','junsei-simulator.html'))
  assert {n:v for n,v in rootm.items()if not('/runtime-'in n and n not in webm)}|webm==formal
  for k,v in m['maps'].items():assert H((root/'maps'/v['path']).read_bytes())==v['sha256'],(scope,k)
  assert m['runtimeBytes']<=8388608
 assert maps('old-on')[2]==OFFICIAL
def validate(ap,event,env,scope,pin,root_gate,raw):
 assert re.fullmatch('[0-9a-f]{64}',pin)and H(raw)==pin and json.loads(raw)==ap and root_gate=='true'and env['GITHUB_ACTIONS']=='true'and env['GITHUB_RUN_ATTEMPT']=='1'and env['GITHUB_EVENT_NAME']=='pull_request'and env['GITHUB_BASE_REF']==BASE and env['GITHUB_HEAD_REF']==HEAD
 assert ap['rootActualGO']is True and ap['independentActivationGO']is True and ap['releaseApproved']is False and ap['nativeApproved']is False and ap['buildOnly']is True and ap['clean4FreshAllRequired']is True and ap['scope']==SCOPES and scope in SCOPES and ap['attempt']==1 and ap['main']==MAIN and ap['mainTree']==OLD
 p=event['pull_request'];assert event['action']=='opened'and event['repository']['full_name']==REPO and p['draft']is True and p.get('merged',False)is False and p['head']['repo']['full_name']==p['base']['repo']['full_name']==REPO and p['base']['ref']==BASE and p['head']['ref']==HEAD and p['base']['sha']==MAIN and re.fullmatch('[0-9a-f]{40}',p['head']['sha'])
def git(p,*a):return subprocess.check_output(['git','-C',str(p),*a],text=True).strip()
def git_tree(p):
 out={}
 for row in subprocess.check_output(['git','-C',str(p),'ls-tree','-rz','HEAD']).split(b'\0'):
  if not row:continue
  h,n=row.split(b'\t',1);mode,k,sha=h.decode().split();assert k=='blob';out[n.decode()]={'mode':mode,'blob':sha}
 return out
def verify_tree(p,rows):assert git_tree(p)=={n:{'mode':v['mode'],'blob':v['blob']}for n,v in rows.items()}and git(p,'rev-parse','HEAD^{tree}')==tree(rows)
def actual_files(p,rows):assert all(meta(p/n)==v for n,v in rows.items()),'root file metadata mismatch'
def live_main(p):assert git(p,'ls-remote','origin','refs/heads/main').split()==[MAIN,'refs/heads/main'],'official main drift STOP/rebind'
def expected_diag(ap,root=R):return {**OFFICIAL,**{n:meta(root/n)for n in ap['diagnosticExtraPaths']}}
def conditional_bytes(ap,root=R):
 active=copy.deepcopy(ap);active['rootActualGO']=active['independentActivationGO']=True;assert active['releaseApproved']is active['nativeApproved']is False
 b=(json.dumps(active,ensure_ascii=False,indent=2)+'\n').encode();pin=H(b)
 t=(root/BINDER/'workflow-template.yml').read_bytes();wf=t.replace(b'__APPROVAL_SHA__',pin.encode()).replace(b'__ROOT_GATE__',b'true');assert normalize(wf,pin,True)==t
 return b,wf
def conditional_tree(ap,root=R):
 b,wf=conditional_bytes(ap,root)
 def m(x):return {'mode':'100644','blob':obj('blob',x),'bytes':len(x),'sha256':H(x)}
 rows=expected_diag(ap,root);rows[BINDER+'/approval.json']=m(b);rows[WF]=m(wf);return tree(rows)
def admit(scope,product,diagnostic):
 raw=(D/'approval.json').read_bytes();ap=json.loads(raw);event=J(Path(os.environ['GITHUB_EVENT_PATH']));pin=os.environ['APPROVAL_SHA']
 validate(ap,event,os.environ,scope,pin,os.environ['ROOT_GATE'],raw);verify_pins(ap);live_main(product)
 expected=expected_diag(ap,diagnostic);verify_tree(diagnostic,expected);assert git(diagnostic,'rev-parse','HEAD')==event['pull_request']['head']['sha'];assert normalize((diagnostic/WF).read_bytes(),pin,True)==(D/'workflow-template.yml').read_bytes()
 verify_tree(product,OFFICIAL);assert git(product,'rev-parse','HEAD')==MAIN and not git(product,'status','--porcelain');actual_files(product,OFFICIAL)
 if scope.startswith('next'):
  for n in SOURCES:
   after=(D/'source-after'/n).read_bytes();p=product/n
   if n in EXISTING:source_inverse(p.read_bytes(),after,n)
   else:assert not p.exists()and n in ADDED
   p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(after)
  status=git(product,'status','--porcelain=v1','--untracked-files=all').splitlines()
  # git() trims outer whitespace, restoring the initial leading blank of the
  # first tracked line; all expected source paths and only those are present.
  actual={x.strip()for x in status};assert actual=={'M '+n for n in EXISTING}|{'?? '+n for n in ADDED},actual
  actual_files(product,SOURCE_NEXT)
 else:assert not git(product,'status','--porcelain');actual_files(product,OFFICIAL)
 return {'scope':scope,'main':MAIN,'diagnosticHead':event['pull_request']['head']['sha'],'diagnosticTree':tree(expected),'inputTree':tree(SOURCE_NEXT if scope.startswith('next-')else OFFICIAL),'inputLeaves':445 if scope.startswith('next-')else 438,'attempt':1,'buildOnly':True,'releaseApproved':False,'nativeApproved':False}
if __name__=='__main__':
 if sys.argv[1:]==['--static-check']:
  ap=J(D/'approval.json');verify_pins(ap);assert ap['rootActualGO']is ap['independentActivationGO']is ap['releaseApproved']is ap['nativeApproved']is False;print(json.dumps({'status':'STATIC_DISABLED','pins':len(ap['pins']),'conditionalTree':conditional_tree(ap)}))
 else:raise SystemExit('disabled except exact approved build_clean.py invocation')
