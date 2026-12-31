"""Separate evidence re-read. Does not build or publish."""
from pathlib import Path
import os,hashlib,json,runpy
D=Path(__file__).resolve().parent
G=runpy.run_path(str(D/'build-only.py'));tree=G['tree'];meta=G['meta']
E=Path(os.environ['FX_CAL_BUILD'])/'evidence'
read=lambda n:json.loads((E/n).read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
a=read('artifact-manifest.json');p=read('product-proof.json');b=read('binding.json');old=read('verified-base-all-blobs.json');new=read('candidate-all-blobs.json');delta=read('proposed-release-tree.json')
assert set(a['files'])=={f.relative_to(E).as_posix() for f in E.rglob('*') if f.is_file()}-{'artifact-manifest.json'}
for n,v in a['files'].items():
 f=E/n;assert f.stat().st_size==v['bytes'] and sha(f.read_bytes())==v['sha256']
assert len(old)==len(new)==413 and tree(old)==b['officialTree'] and tree(new)==a['productTree']==p['productTree']==delta['proposedOnlyTree']
changed={n for n in set(old)|set(new) if old.get(n)!=new.get(n)}
assert changed==set(delta['paths'])==set(p['changedOnly']) and len(changed)==7 and sum(old.get(n)==new.get(n) for n in old)==407
assert p['sourceOnlyOne'] and p['onInverseExact'] and p['offExactReleasedAncestor'] and p['offExcludesConnectedCandidate'] and p['original413StillExact'] and p['nodeAssertionsExact']
for n,v in delta['paths'].items():
 if n in new:assert meta(E/v['artifactPath'],v['mode'])==new[n]
 else:assert v['oldBlob']==old[n]['blob']
v=p['modes']['on'];assert v['runtimeSHA256']==b['expectedRuntimeSHA256'] and v['runtimeBytes']==b['expectedRuntimeBytes'] and v['singleBytes']==b['expectedSingleBytes'] and v['webCount']==46
assert p['modes']['off-original']==p['modes']['off']
print(json.dumps({'artifactFiles':len(a['files']),'allExactSHA256':True,'productTree':tree(new),'unchangedPaths':407,'changedDelta':7,'buildOnly':True,'actualBrowser':False,'officialMap413':True,'web46OnOff':True,'onInverseExact':True,'offExact':True},indent=2))
