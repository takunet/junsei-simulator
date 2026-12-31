"""Before actual runner: independently compare exact previously fixed product to rebuild.
A later authorized binding supplies expected-product.json from the build-only raw artifact.
"""
from pathlib import Path
import json,hashlib,os
D=Path(__file__).resolve().parent;E=Path(os.environ['FX_IND_BUILD'])/'evidence';read=lambda p:json.loads(p.read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
b=read(D/'binding.json');x=read(D/'expected-product.json');p=read(E/'product-proof.json');m=read(E/'candidate-all-blobs.json');t=read(E/'proposed-release-tree.json')
assert b['bound'] and x['fixed'] is True and x['officialBase']==b['officialCommit'] and x['officialTree']==b['officialTree'] and x['independentActualArchiveSHA256']==b['independentActualArchiveSHA256']
assert x['productTree']==p['productTree']==t['proposedOnlyTree'] and x['candidateMapSHA256']==sha(E/'candidate-all-blobs.json') and x['candidateMap']==m
assert x['paths']==t['paths'] and x['modes']==p['modes'] and p['onInverseExact'] and p['offExactReleasedAncestor'] and p['original413StillExact']
assert p['sourceGuard']['candidateHTMLSHA256']==b['candidateHTMLSHA256'] and p['sourceGuard']['exactForwardReverse18Plus10'] and p['sourceGuard']['candidateChannelSHA256']==b['candidateChannelSHA256']
assert x['productTree']=='0514d7ed98254ff25078d0eae7a9d6e6d468403a' and x['actualBuildOnlyRawZipSHA256']=='87f007aaf557663acce8a8cb7783d8cff11e5b4bd597accb944ba85d2b8da032'
assert x['preservedReceiptSHA256']=='2a72123c7866f54e444d0014423747560ea87d65774f5044b2244792300bceb7' and x['localIndependentStreamProofSHA256']=='483799006ccca699ae8e10f1d5b97a51407d4bd20d1f82f7dcb9f863c2cc4c08' and len(m)==413
# Ensure actual source-only test files themselves are byte fixed, not edited by remote builder.
q=read(D/'actual/qa-plan-proof.json');assert len(q['files'])==35 and len(q['plannedNewActual5'])==5 and q['actualExecuted']==0 and q['candidateHTMLSHA256']==b['candidateHTMLSHA256'] and q['candidateChannelSHA256']==b['candidateChannelSHA256']
assert sha(D/'actual/qa-plan-proof.json')==x['independentPlanProofSHA256'] and q['productTree']==x['productTree'] and q['officialBase']==x['officialBase'] and q['prior6Verified'] and q['prior6AndNew5SeparateRunOnly']
assert sha(D/'actual/prior-six-proof-map.json')==q['priorSixProofSHA256']==x['priorSixProofSHA256'] and q['priorRawInnerSHA256']==x['priorRawInnerSHA256']
prior=read(D/'actual/prior-six-proof-map.json');assert prior['productTree']==x['productTree'] and prior['candidateMapSHA256']==x['candidateMapSHA256'] and prior['priorFiveUncompleted']==q['plannedNewActual5']==x['newActualCases'] and prior['priorSixIndependent']['partialIndependentPass']==6 and not prior['priorSixIndependent']['overallPass']
assert q['activePeriodsAndCanonicalSegmentsStrict'] and q['extraInactiveStrokeAndPointRejected'] and q['nullIsolatedPure2'] and q['negativePaintPure9'] and q['old31OthersExact'] and q['sourceBindKeptExact'] and x['priorSixActualSourceOnlyNoReexecution']
assert b['actualProductMapFixed'] and p['sourceGuard']['R3OnlyCSSJumpPositionMinWidth44'] and p['sourceGuard']['R2SourceRetainedExact']
changed={'indicator-cases.cjs','indicator-smoke-plan.cjs','verify-indicator-receipts.cjs'}
for n,v in q['files'].items():f=D/('retained-r4' if n in changed else 'actual')/n;assert len(f.read_bytes())==v['bytes'] and sha(f)==v['sha256'],n
r=read(D/'actual/qa-r5-proof.json')
assert sha(D/'actual/qa-r5-proof.json')=='8a632dedc59637d434205daf8294b7ad1de5b0771376a5e58248c26e082d5938'
assert r['officialBase']==x['officialBase'] and r['productTree']==x['productTree'] and r['candidateHTMLSHA256']==b['candidateHTMLSHA256'] and r['candidateChannelSHA256']==b['candidateChannelSHA256']
assert r['actualExecuted']==0 and r['plannedNewActual1']==['portrait'] and len(r['files'])==40 and set(r['old35ChangedOnly'])==changed and r['old35OthersExact'] and r['paintCheckerUnchanged'] and r['allCallerSignaturePure'] and r['negativeArity3'] and r['stableDeniedScopeFourthArgument'] and r['deniedRawBeforeAssertionSameRev'] and r['allOldStrictGatesRetained'] and r['threeSeparateRunsOnly']
assert sha(D/'actual/prior-r4-plan-proof.json')==sha(D/'actual/qa-plan-proof.json')
for n,v in r['files'].items():
 f=D/'actual'/n;assert f.stat().st_size==v['bytes'] and sha(f)==v['sha256'],n
four=read(D/'actual/prior-four-proof-map.json')
assert sha(D/'actual/prior-six-proof-map.json')==r['priorSixProofSHA256']==four['priorSixProofSHA256'] and sha(D/'actual/prior-four-proof-map.json')==r['priorFourProofSHA256']
assert prior['rawInnerSHA256']==r['prior6RawInnerSHA256'] and four['rawInnerSHA256']==r['prior4RawInnerSHA256'] and four['productTree']==x['productTree'] and four['candidateMapSHA256']==x['candidateMapSHA256']
assert four['priorOneUncompleted']==['portrait'] and four['priorFourIndependent']['partialIndependentPass']==4 and four['priorFourIndependent']['histogramSignActualTotals']=={'positive':61,'negative':71} and not four['priorFourIndependent']['overallPass']
print(json.dumps({'pass':True,'exactProductTree':x['productTree'],'officialBase':x['officialBase'],'expectedAll413':True,'expectedONOFFModesAndWeb46':True,'independentActualFiles40':True,'actualConditionsPlanned':1,'prior6and4NotReexecuted':True,'browserStartAuthorizedSeparately':True},indent=2))
