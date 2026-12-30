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
assert p['sourceGuard']['candidateHTMLSHA256']==b['candidateHTMLSHA256'] and p['sourceGuard']['exactForwardReverse17Plus10'] and p['sourceGuard']['candidateChannelSHA256']==b['candidateChannelSHA256']
assert x['productTree']=='373c2a5f9b7e73f99c0e413a529ac0e897976b98' and x['actualBuildOnlyRawZipSHA256']=='137db04d1d457abecdd819962f3f88f6ea77a46b365ff6bb22922fd148cf4fe6'
assert x['preservedReceiptSHA256']=='5809f413db6094361add7d7463ffbb91c21b15de9f069fa4008bdaae71504353' and x['localIndependentStreamProofSHA256']=='83b0a1993b0e9e4b8dcec9953a46b8fe0c7dff82265de228bdc211b1480f5842' and len(m)==413
# Ensure actual source-only test files themselves are byte fixed, not edited by remote builder.
q=read(D/'actual/qa-plan-proof.json');assert len(q['files'])==31 and q['actualPlanned']==11 and q['actualExecuted']==0 and q['candidateSourceBind']['candidateHTMLSHA256']==b['candidateHTMLSHA256'] and q['candidateSourceBind']['candidateChannelSHA256']==b['candidateChannelSHA256']
assert sha(D/'actual/qa-plan-proof.json')==x['independentPlanProofSHA256']
for n,v in q['files'].items():f=D/'actual'/n;assert len(f.read_bytes())==v['bytes'] and sha(f)==v['sha256'],n
print(json.dumps({'pass':True,'exactProductTree':x['productTree'],'officialBase':x['officialBase'],'expectedAll413':True,'expectedONOFFModesAndWeb46':True,'independentActualFiles31':True,'actualConditionsPlanned':11,'browserStartAuthorizedSeparately':True},indent=2))
