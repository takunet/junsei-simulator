from pathlib import Path
import json,hashlib,os
D=Path(__file__).resolve().parent;W=Path(os.environ['FX_P1_BUILD'])/'evidence';P=Path(os.environ['RUNNER_TEMP'])/'fx-p1-evidence'
def f(q):return json.loads(q.read_text())
want=f(D/'expected-product-proof.json');actual=f(W/'product-proof.json');trees=f(D/'expected-product-all-blobs.json');a=f(W/'candidate-all-blobs.json')
assert len(trees)==len(a)==413 and a==trees
for k in ('officialBaseCommit','baseTree','officialFiles','fullBaseByteSHAAndBlobExact','patchSHA','modes','productTree','parentScopeInsertionExactInStubsAndSingle','restoredBaselineRuntimeAndOffline','offEnginePresentForExistingBuildContract','offContainsNoFinanceConnectedCandidate','offRestoredPriorExactRuntimeAndStandalone','offRuntimeExactPrior','original413StillExact','changedOnly'):assert actual[k]==want[k],k
assert actual['officialBaseCommit']=='7758fcbd6b49975c1b83acc51d6c89acce0336cd' and actual['productTree']=='76c456290be077caee6a3c07fa34df3f3d42f9ca'
print(json.dumps({'pass':True,'actualRemoteONOFFReproduced':True,'productTree':actual['productTree'],'base':actual['officialBaseCommit'],'all413Exact':True},indent=2))
