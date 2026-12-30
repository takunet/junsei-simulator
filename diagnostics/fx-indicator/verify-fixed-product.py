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
assert p['sourceGuard']['candidateHTMLSHA256']==b['candidateHTMLSHA256'] and p['sourceGuard']['exactForwardReverse10']
assert x['productTree']=='f56f4e8d78890dcd3e0de62415c0413b77690698' and x['actualBuildOnlyRawZipSHA256']=='8ea37664c2d971c430b68414c910c0f3913b76c93a9b555e3f98eef28c6c14fe'
assert x['preservedReceiptSHA256']=='b0f430680b654c66786f0275d82bb1234558efd2d5c3d1fb62d3196415ae9d47' and x['localIndependentStreamProofSHA256']=='47af2576fc786a0ada2563584dae5bc731c344b9d8f86b01295e97ef123b96f6' and len(m)==413
# Ensure actual source-only test files themselves are byte fixed, not edited by remote builder.
q=read(D/'actual/qa-plan-proof.json');assert len(q['files'])==25 and q['actualPlanned']==10 and q['actualExecuted']==0 and q['candidateSourceBind']['candidateHTMLSHA256']==b['candidateHTMLSHA256']
assert sha(D/'actual/qa-plan-proof.json')==x['independentPlanProofSHA256']
for n,v in q['files'].items():f=D/'actual'/n;assert len(f.read_bytes())==v['bytes'] and sha(f)==v['sha256'],n
print(json.dumps({'pass':True,'exactProductTree':x['productTree'],'officialBase':x['officialBase'],'expectedAll413':True,'expectedONOFFModesAndWeb46':True,'independentActualFiles25':True,'actualConditionsPlanned':10,'browserStartAuthorizedSeparately':True},indent=2))
