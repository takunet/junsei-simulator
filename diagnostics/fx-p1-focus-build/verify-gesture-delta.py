from pathlib import Path
import os,base64,json,hashlib
D=Path(__file__).resolve().parent;R=Path(os.environ['FX_P1_BUILD']);E=R/'evidence'
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_text())
old=read(D/'prior-266-product-all-blobs.json');new=read(E/'candidate-all-blobs.json');prior=read(D/'prior-266-product-proof.json');cur=read(E/'product-proof.json');spec=read(D/'source.json')
assert len(old)==len(new)==413 and prior['productTree']=='4d4e74654a54abce03f7b831dac8f98806373846'
assert old['src/design_system.css']==new['src/design_system.css'] and new['src/design_system.css']['sha256']==spec['candidate']['src/design_system.css']
r0=prior['modes']['on']['runtimePath'];r1=cur['modes']['on']['runtimePath'];assert r0!=r1
changed={k for k in old.keys()|new.keys() if old.get(k)!=new.get(k)}
assert changed=={'src/jun-trade-connected.html','index.html','junsei-simulator.html','web-manifest.json','service-worker.js',r0,r1}
assert cur['modes']['off']==prior['modes']['off'],'OFF product must remain fully byte exact'
oc=(D/'prior-266-connected.html').read_bytes();nc=(R/'on/src/jun-trade-connected.html').read_bytes()
assert sha(oc)==old['src/jun-trade-connected.html']['sha256'] and sha(nc)==spec['candidate']['src/jun-trade-connected.html']
for name,oldSHA in [(R/'on/web-verified'/r1,prior['modes']['on']['runtimeSHA256']),(R/'on/index.html',prior['modes']['on']['singleSHA256'])]:
 b=name.read_bytes();a=base64.b64encode(nc);assert b.count(a)==1 and sha(b.replace(a,base64.b64encode(oc),1))==oldSHA,name
m=cur['modes']['on'];om=prior['modes']['on'];assert len(m['webSHA256'])==len(om['webSHA256'])==46
for k,v in om['webSHA256'].items():
 if k not in {r0,'index.html','junsei-simulator.html','service-worker.js','web-manifest.json'}:assert m['webSHA256'][k]==v,k
S=lambda ph:'sha256-'+base64.b64encode(bytes.fromhex(ph)).decode()
for k in ['index.html','junsei-simulator.html']:
 b=(R/'on/web-verified'/k).read_bytes();assert b.count(r1.encode())==1 and b.count(S(m['runtimeSHA256']).encode())==1
 assert sha(b.replace(r1.encode(),r0.encode(),1).replace(S(m['runtimeSHA256']).encode(),S(om['runtimeSHA256']).encode(),1))==om['webSHA256'][k]
print(json.dumps({'pass':True,'previousTree':prior['productTree'],'newTree':cur['productTree'],'changedOnlyVersusR4':sorted(changed),'r4ParentUnchanged':True,'offAll46AndStandaloneByteExact':True,'onRuntimeStandaloneAndStubsInverseExactR4':True},indent=2))
