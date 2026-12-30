from pathlib import Path
import os, json, hashlib
D=Path(__file__).resolve().parent;R=Path(os.environ['FX_P1_BUILD']);E=R/'evidence'
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_text())
old=read(D/'prior-263-product-all-blobs.json');new=read(E/'candidate-all-blobs.json');prior=read(D/'prior-263-product-proof.json');cur=read(E/'product-proof.json')
assert len(old)==len(new)==413 and prior['productTree']=='76c456290be077caee6a3c07fa34df3f3d42f9ca'
assert old.keys()==new.keys()
changed={k for k in old if old[k]!=new[k]}
must={'src/design_system.css','index.html','junsei-simulator.html','web-manifest.json'}
assert must<=changed<=must|{'service-worker.js'},changed
newInsert=(D/'parent-insert.css').read_bytes();oldInsert=(D/'prior-263-parent-insert.css').read_bytes()
fix=b'  #rpgSubView.open:has(> #subViewBody > #junTradeFrame){max-width:100%}\n'
assert newInsert.count(fix)==1 and newInsert.replace(fix,b'',1)==oldInsert
for mode,p in prior['modes'].items():
 m=cur['modes'][mode];assert m['runtimeSHA256']==p['runtimeSHA256'] and m['runtimeBytes']==p['runtimeBytes'] and m['runtimePath']==p['runtimePath']
 assert set(m['webSHA256'])==set(p['webSHA256'])
 for k,oldHash in p['webSHA256'].items():
  if k in ('index.html','junsei-simulator.html'):continue
  if k not in ('service-worker.js','web-manifest.json'):assert m['webSHA256'][k]==oldHash,(mode,k)
 for path,oldHash in [(R/mode/'index.html',p['singleSHA256']),*( (R/mode/'web-verified'/k,p['webSHA256'][k]) for k in ('index.html','junsei-simulator.html'))]:
  b=path.read_bytes();assert b.count(newInsert)==1 and sha(b.replace(newInsert,oldInsert,1))==oldHash,(mode,path)
print(json.dumps({'pass':True,'previousTree':prior['productTree'],'newTree':cur['productTree'],'changedVersusPrevious':sorted(changed),'bothModesRuntimeByteExactPrior':True,'bothModesStubsAndSingleReverseToPrior':True},indent=2))
