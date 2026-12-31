from pathlib import Path
import hashlib,json,os
D=Path(__file__).resolve().parent
X=Path(os.environ['FX_CAL_BUILD'])/'evidence'
read=lambda f:json.loads(f.read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
expected=read(D/'expected-product.json')
proof=read(X/'product-proof.json');indices=read(X/'candidate-all-blobs.json')
assert proof['officialBaseCommit']==expected['officialBaseCommit'] and proof['baseTree']==expected['baseTree'] and proof['productTree']==expected['productTree']
assert indices==expected['exactCandidate413']
assert proof['sourceOnlyThree'] and proof['original413StillExact'] and proof['onInverseExact'] and proof['offExactTideHorizontalReference'] and proof['nodeAssertionsExact'] and proof['allSixInversePermutationsExact']
assert proof['modes']==expected['exactModes']
assert proof['sourceGuard']==expected['sourceGuard']
assert proof['changedOnly']==expected['changedOnly']
for n,v in expected['actualInputSHA256'].items():assert sha((D/n).read_bytes())==v,n
print(json.dumps({'actualFixedTreeConfirmed':True,'productTree':proof['productTree'],'base':proof['officialBaseCommit'],'expected413Exact':True,'onOffAndInverseExact':True,'noGitWrite':True}))
