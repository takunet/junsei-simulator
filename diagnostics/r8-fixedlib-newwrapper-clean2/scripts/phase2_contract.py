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
def check_contract(a,expected,candidate,approved,prior,env,token):
 need(env.get('GITHUB_ACTIONS')=='true'and env.get('RUNNER_OS')=='Linux' and env.get('R70S_REMOTE_GO')==token,'explicit CI phase GO required')
 need(env.get('R8_BOUND_RELEASE')=='r8-fixedlib-newwrapper-clean2-input-and-isolated-v1' and env.get('GITHUB_JOB')=='fixedlib_newwrapper_clean2' and env.get('GITHUB_REPOSITORY')=='takunet/junsei-simulator' and token in ('root-approved-r8-fixedlib-newwrapper-clean2-input-v1','root-approved-r8-fixedlib-newwrapper-clean2-isolated-v1') and a.get('authorizationScope')=='r8-fixedlib-newwrapper-clean2-input-and-isolated-v1' and a.get('acquisitionGO') is True and a.get('isolatedGO') is True and a.get('fixedLibAcquisitionGO') is True and a.get('oldBaselineAcquisitionGO') is True and a.get('newWrapperBuildGO') is True,'R8 exact new dual-stage approval required')
 need(a.get('officialBound')is True and a.get('independentGO')is True and a.get('product')is False and a.get('phase')=='phase2-r8-fixedlib-newwrapper-clean2' and a.get('compositeApproval')is True,'missing independent composite admission')
 scope=a.get('executionScope');need(scope=='fixedlib-newwrapper-clean2','build-pair research scope only')
 need(a.get('officialMain')and re.fullmatch(r'[0-9a-f]{40}',a['officialMain']) and a.get('officialTree')and re.fullmatch(r'[0-9a-f]{40}',a['officialTree']),'unbound official main/tree')
 need(a.get('officialLeafCount')and env.get('GITHUB_RUN_ID','').isdigit() and env.get('GITHUB_RUN_ATTEMPT')=='1' and env.get('R70S_EVENT_HEAD','') and re.fullmatch(r'[0-9a-f]{40}',env['R70S_EVENT_HEAD']),'same runner attempt/head pin missing')
 # Composite must remain original UNAPPROVED evidence; actual approval is a separate exact-bind object.
 need(expected.get('approved')is False and expected.get('oldCombinedAcquireSuccess')is False and expected.get('newActualReacquisitionComplete')is False and expected.get('buildReady')is False,'composite evidence altered or synthetic success')
 need(len(expected['sourceSDKNodeActualPrior'])==4 and len(expected['npm'])==131 and expected['npmActualStrictAccepted']==129 and expected['npmActualStrictRejected']==2 and expected['newExactOfflineProxyProposalCount']==2 and expected['expectedAllInputCount']==135 and expected['npmExpectedLockPaths']==134,'composite closure counts')
 need(sum(q['oldStrictAccepted']for q in expected['npm'].values())==129 and sum(q['proposedNewAcceptance']for q in expected['npm'].values())==2 and {q['package']['name']for q in expected['npm'].values()if q['proposedNewAcceptance']}=={'http-proxy-agent','https-proxy-agent'},'proposal scope drift')
 need(a.get('approvedHostClosureSHA256')==expected['hostToolAndImageClosureSHA256'] and a.get('approvedHostPython')==expected['priorHostTools']['python3']['path']and a.get('approvedHostCMake')==expected['priorHostTools']['cmake']['path'],'host approval differs from prior closure')
 need(candidate.get('approved')is False and candidate.get('executionAllowed')is False,'candidate layout must remain unapproved')
 need(a.get('downloadedExecutablesApproved')is True and approved is not None and approved.get('approved')is True and approved.get('layoutIndependentGO')is True and approved.get('cacheIndependentGO')is True and approved.get('configurationIndependentGO')is True and approved.get('executionScope')=='fixedlib-newwrapper-clean2'and approved.get('product')is False,'no independent layout/config/cache/execution approval')
 need(prior['scope']=='layout-only'and prior['actualInput135']is True and prior['strictSelectedInputObjects']==135 and prior['allRealizedArchiveFilesVerified']is True and prior['canonicalNpmInstallPaths']==134 and prior['downloadedExecutableInvoked']is False and prior['downloadedExecutablesApproved']is False and prior['buildPrepared']is False and prior['configurationApproved']is False and prior['runIdentity']['runID']=='53147705255'and prior['runIdentity']['runAttempt']=='1','actual #404 layout evidence not valid')
 for k in ('sdkPrefix','nodePrefix','sdkEmcc','sdkEmpp','sdkWasmDis','sdkBinder','sdkCMakeToolchain','nodeExec','sdkCacheRel','cachePolicy','pinnedLayoutMembers'):
  need(approved.get(k)==candidate[k],'approved layout differs from known actual manifest '+k)
 need(approved.get('cachePolicy')=='same-verified-sdk-initial-cache-copy-per-variant','cache policy')
 need(approved.get('approvedActualLayoutRun')==53147705255 and approved.get('approvedActualLayoutJob')==164579609581 and approved.get('approvedActualLayoutAttempt')==1 and approved.get('approvedActualLayoutArtifact')==18403904242 and approved.get('approvedActualLayoutHead')==prior['runIdentity']['head'],'wrong actual layout provenance')
 need(approved.get('approvedActualLayoutArtifactSHA256')=='48a21c4684b592639e56d575acd7d85ba89a1d81893f68fcce6816867a941ec5'and approved.get('approvedActualLayoutReceiptSHA256')==a.get('approvedActualLayoutReceiptSHA256')=='d813b6d3f7eeed739a7c95f4cf45827ab61b4936429e62502169a58025a1709e','wrong exact actual layout receipt pin')
 vals=approved.get('emConfigAssignments');need(isinstance(vals,dict)and vals==candidate['emConfigAssignmentsCandidate']==prior['literalConfigCandidate'],'literal config differs from actual validated layout')
 field_pairs={'expectedNormalizedLiteralTextSHA256':'normalizedCandidateLiteralTextSHA256','expectedResolvedLiteralTextSHA256':'resolvedCandidateLiteralTextSHA256','expectedActualSDKExecHashes':'sdkExecHashes','expectedActualSdkManifestSHA256':'sdkVerifiedMemberManifestSHA256','expectedActualNodeManifestSHA256':'nodeVerifiedMemberManifestSHA256','expectedHostClosureSHA256':'hostClosure','expectedActualSdkCacheSHA256':'sdkCacheManifestSHA256','expectedActualSdkCacheMemberCount':'sdkCacheMemberCount','expectedActualInstalledLockPaths':'canonicalNpmInstallPaths'}
 need(all(approved[k]==prior[v]for k,v in field_pairs.items()),'approved layout derived field differs from actual #404')
 need(approved['expectedHostClosureSHA256']==expected['hostToolAndImageClosureSHA256'] and approved['expectedActualSdkCacheSHA256']==candidate['pinnedLayoutMembers']['cacheCanonicalManifestSHA256'] and approved['expectedActualSdkCacheMemberCount']==2175,'approved host/cache closure differs')
 return scope
def contract(admission,token):
 a=load(admission);fixed=BASE/'locks/composite-build-input-expectations-UNAPPROVED.json';candidate=BASE/'locks/sdk-layout-unapproved-candidate.json'
 for path,field in [(fixed,'approvedCompositeSHA256'),(candidate,'approvedLayoutCandidateSHA256'),(BASE/'scripts/strict_three_exact.py','approvedStrictPolicySHA256'),(BASE/'scripts/npmraw.py','approvedNpmRawSHA256'),(BASE/'locks/npm-inventory-pins.json','approvedRawPinsSHA256')]:
  need(a.get(field)==sha_file(path),'unapproved exact input '+str(path.name))
 for path,field in [(BASE/'fixedlib-input-pins.json','fixedLibInputPinsSHA256'),(BASE/'locks/frozen-424-raw-members.json','frozenRawManifestSHA256'),(BASE/'locks/old-wrapper-six-lines.json','oldWrapperSixLinesSHA256'),(BASE/'oldwrapper-baseline-pins.json','oldBaselinePinsSHA256'),(BASE/'locks/oldwrapper-426-raw-members.json','oldBaselineManifestSHA256'),(BASE/'candidate-source-pins.json','candidateSourcePinsSHA256')]:
  need(a.get(field)==sha_file(path),'unapproved fixed lib or wrapper argv pin '+path.name)
 exp=load(fixed);cand=load(candidate);need(exp['exactThreeStrictPolicySHA256']==sha_file(BASE/'scripts/strict_three_exact.py')and exp['sdkLayoutCandidateSHA256']==sha_file(candidate),'composite embedded pins mismatch')
 need(exp['exactThreeCanonicalManifestSetSHA256']==sha_file(BASE/'locks/exact-three-canonical-manifests.json'),'canonical manifest set differs')
 prev=BASE/'locks/actual-404-layout-receipt-original.json';need(a.get('approvedActualLayoutReceiptSHA256')==sha_file(prev)=='d813b6d3f7eeed739a7c95f4cf45827ab61b4936429e62502169a58025a1709e','actual original layout receipt missing/different')
 prior=load(prev)
 p=BASE/'approved-sdk-layout.json'
 need(p.is_file()and a.get('approvedSDKLayoutSHA256')==sha_file(p),'formal approved layout missing/different')
 approved=load(p);need(approved.get('approvedCandidateSHA256')==sha_file(candidate),'approved layout candidate pin mismatch')
 scope=check_contract(a,exp,cand,approved,prior,os.environ,token)
 return a,exp,approved,scope
def run_identity(a):
 return {'runID':os.environ['GITHUB_RUN_ID'],'runAttempt':os.environ['GITHUB_RUN_ATTEMPT'],'head':os.environ['R70S_EVENT_HEAD'],'officialMain':a['officialMain'],'executionScope':a['executionScope'],'approvedCompositeSHA256':a['approvedCompositeSHA256']}
