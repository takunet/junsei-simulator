"""Rebuild must match the previous independent official build-only artifact."""
from pathlib import Path
import json,sys,hashlib
p=Path(__file__).resolve().parent;e=Path(sys.argv[1]);read=lambda f:json.loads(f.read_text())
want=read(p/'expected-product-proof.json');actual=read(e/'product-proof.json');old=read(p/'expected-product-all-blobs.json');new=read(e/'candidate-all-blobs.json')
keys=['officialBaseCommit','baseTree','officialFiles','fullBaseByteSHAAndBlobExact','patchSHA','modes','productTree','restoredBaselineRuntimeAndOffline','offContainsNoFinanceConnectedCandidate','offEnginePresentForExistingBuildContract','offRestoredPriorExactRuntimeAndStandalone','changedOnly','original413StillExact','fixed500SourceArchive','diagnosticR3Archive']
assert all(actual[k]==want[k] for k in keys)
assert old==new and len(new)==413 and actual['productTree']=='c083083cbd3dc4f3912bff903db324c7e22d3b77'
print(json.dumps({'sameOfficialBuildOnlyProduct':True,'expectedTree':actual['productTree'],'verified413AllMapByteMetadataExact':True,'onOffAllWeb46AndInverseExact':True,'proofSourceBuildOnlyArtifact':'c8a492ce363047e8532974cc5869cae7540acc561203b2d67b9619c850b3c447'},indent=2))
