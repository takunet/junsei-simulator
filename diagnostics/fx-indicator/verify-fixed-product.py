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
q=read(D/'actual/qa-plan-proof.json');assert len(q['files'])==31 and q['actualPlanned']==11 and q['actualExecuted']==0 and q['candidateSourceBind']['candidateHTMLSHA256']==b['candidateHTMLSHA256'] and q['candidateSourceBind']['candidateChannelSHA256']==b['candidateChannelSHA256']
assert sha(D/'actual/qa-plan-proof.json')==x['independentPlanProofSHA256']
assert read(D/'actual/source-bind.json')==q['candidateSourceBind'] and q['candidateSourceBind']['expectedProductTree'] is None and x['sourceBindKeptExactPendingProductMap'] is True
assert q['risingStrokeRectAndFallingFillRectBothStrict'] and q['calibrationStoredBeforeAssert'] and q['currentVisibilityRawStoredBeforeAssert'] and q['allR2Actual11Retained'] and q['histogramActualPositiveNegativeColorGeometryRequired']
assert b['actualProductMapFixed'] and p['sourceGuard']['R3OnlyCSSJumpPositionMinWidth44'] and p['sourceGuard']['R2SourceRetainedExact']
for n,v in q['files'].items():f=D/'actual'/n;assert len(f.read_bytes())==v['bytes'] and sha(f)==v['sha256'],n
print(json.dumps({'pass':True,'exactProductTree':x['productTree'],'officialBase':x['officialBase'],'expectedAll413':True,'expectedONOFFModesAndWeb46':True,'independentActualFiles31':True,'actualConditionsPlanned':11,'browserStartAuthorizedSeparately':True},indent=2))
