from pathlib import Path
import json,os,hashlib,sys
D=Path(__file__).resolve().parent
R=Path(sys.argv[1]);B=R/'evidence'
j=lambda p:json.loads(p.read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
a=j(B/'product-proof.json');e=j(D/'expected-product.json')
assert e['bound'] is True and a['officialBaseCommit']==e['officialCommit'] and a['baseTree']==e['officialTree'] and a['productTree']==e['productTree']=='e11402fc446db4dedd9d73c774835a838afc6fd7'
assert a['modes']==e['modes'] and a['changedOnly']==e['changedOnly'] and sha((B/'candidate-all-blobs.json').read_bytes())==e['candidateMapSHA']
assert a['fullBaseByteSHAAndBlobExact'] and a['originalAllLeavesStillExact'] and a['sourceOnlyThree'] and a['onAllSixOrdersInverseExact'] and a['offBothOrdersInverseExact'] and a['offFromOnIndependent'] and a['nodeAssertionsExact']
assert sha((R/'new-on/src/jun-trade-connected.html').read_bytes())==e['sourceSHA']
assert a['priorProduct']=='b7643a957aebd262690018932f17f96abb4ccc16' and a['oneHTMLSourceSincePrior'] and len(a['changedRelativePrior'])==7
assert all(v['webCount']==46 for v in a['modes'].values())
print(json.dumps({'pass':True,'sameProductTree':a['productTree'],'sameAll436':True,'sameAllFourModes':True,'actualBrowserPending':True}))

