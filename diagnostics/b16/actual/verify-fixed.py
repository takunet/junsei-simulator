from pathlib import Path
import os,json,hashlib
B=Path(os.environ['B16_BUILD'])/'evidence';D=Path(__file__).resolve().parent
j=lambda p:json.loads(p.read_text())
expected=j(D/'expected-product.json');actual=j(B/'product-proof.json')
assert expected['bound'] and actual['officialBaseCommit']==expected['officialCommit'] and actual['baseTree']==expected['officialTree'] and actual['productTree']==expected['productTree']
assert actual['modes']==expected['modes'] and actual['changedOnly']==expected['changedOnly']
assert hashlib.sha256((B/'candidate-all-blobs.json').read_bytes()).hexdigest()==expected['candidateMapSHA']
print(json.dumps({'pass':True,'sameExactProduct':actual['productTree'],'sameAllFourModes':True,'actualBrowserPending':True},indent=2))
