"""Static candidate runtime contract. No actual approval files in this bundle."""
import json,hashlib,os,re
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
def need(c,m):
 if not c:raise RuntimeError(m)
def load(p):return json.loads(Path(p).read_bytes())
def sha_file(p):
 h=hashlib.sha256()
 with open(p,'rb')as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def digest(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
def check_contract(a,expected,candidate,approved,env,token):
 need(env.get('GITHUB_ACTIONS')=='true'and env.get('RUNNER_OS')=='Linux' and env.get('R70S_REMOTE_GO')==token,'explicit CI phase GO required')
 need(a.get('officialBound')is True and a.get('independentGO')is True and a.get('product')is False and a.get('phase')=='phase2-layout-only' and a.get('compositeApproval')is True,'missing independent composite admission')
 scope=a.get('executionScope');need(scope=='layout-only','layout-only scope; build-pair forbidden')
 need(a.get('officialMain')and re.fullmatch(r'[0-9a-f]{40}',a['officialMain']) and a.get('officialTree')and re.fullmatch(r'[0-9a-f]{40}',a['officialTree']),'unbound official main/tree')
 need(a.get('officialLeafCount')and env.get('GITHUB_RUN_ID','').isdigit() and env.get('GITHUB_RUN_ATTEMPT')=='1' and env.get('R70S_EVENT_HEAD','') and re.fullmatch(r'[0-9a-f]{40}',env['R70S_EVENT_HEAD']),'same runner attempt/head pin missing')
 # Composite must remain original UNAPPROVED evidence; actual approval is a separate exact-bind object.
 need(expected.get('approved')is False and expected.get('oldCombinedAcquireSuccess')is False and expected.get('newActualReacquisitionComplete')is False and expected.get('buildReady')is False,'composite evidence altered or synthetic success')
 need(len(expected['sourceSDKNodeActualPrior'])==4 and len(expected['npm'])==131 and expected['npmActualStrictAccepted']==129 and expected['npmActualStrictRejected']==2 and expected['newExactOfflineProxyProposalCount']==2 and expected['expectedAllInputCount']==135 and expected['npmExpectedLockPaths']==134,'composite closure counts')
 need(sum(q['oldStrictAccepted']for q in expected['npm'].values())==129 and sum(q['proposedNewAcceptance']for q in expected['npm'].values())==2 and {q['package']['name']for q in expected['npm'].values()if q['proposedNewAcceptance']}=={'http-proxy-agent','https-proxy-agent'},'proposal scope drift')
 need(a.get('approvedHostClosureSHA256')==expected['hostToolAndImageClosureSHA256'] and a.get('approvedHostPython')==expected['priorHostTools']['python3']['path']and a.get('approvedHostCMake')==expected['priorHostTools']['cmake']['path'],'host approval differs from prior closure')
 need(candidate.get('approved')is False and candidate.get('executionAllowed')is False,'candidate layout must remain unapproved')
 need(a.get('downloadedExecutablesApproved')is False and approved is None and 'approvedSDKLayoutSHA256'not in a,'layout-only requires no executable approval or approved layout')
 return scope
def contract(admission,token):
 a=load(admission);fixed=BASE/'locks/composite-build-input-expectations-UNAPPROVED.json';candidate=BASE/'locks/sdk-layout-unapproved-candidate.json'
 for path,field in [(fixed,'approvedCompositeSHA256'),(candidate,'approvedLayoutCandidateSHA256'),(BASE/'scripts/strict_three_exact.py','approvedStrictPolicySHA256'),(BASE/'scripts/npmraw.py','approvedNpmRawSHA256'),(BASE/'locks/npm-inventory-pins.json','approvedRawPinsSHA256')]:
  need(a.get(field)==sha_file(path),'unapproved exact input '+str(path.name))
 exp=load(fixed);cand=load(candidate);need(exp['exactThreeStrictPolicySHA256']==sha_file(BASE/'scripts/strict_three_exact.py')and exp['sdkLayoutCandidateSHA256']==sha_file(candidate),'composite embedded pins mismatch')
 need(exp['exactThreeCanonicalManifestSetSHA256']==sha_file(BASE/'locks/exact-three-canonical-manifests.json'),'canonical manifest set differs')
 approved=None
 need(not (BASE/'approved-sdk-layout.json').exists(),'layout-only must not carry executable approval')
 scope=check_contract(a,exp,cand,approved,os.environ,token)
 return a,exp,(approved if approved is not None else cand),scope
def run_identity(a):
 return {'runID':os.environ['GITHUB_RUN_ID'],'runAttempt':os.environ['GITHUB_RUN_ATTEMPT'],'head':os.environ['R70S_EVENT_HEAD'],'officialMain':a['officialMain'],'executionScope':a['executionScope'],'approvedCompositeSHA256':a['approvedCompositeSHA256']}
