from pathlib import Path
import os,hashlib,json,runpy
D=Path(__file__).resolve().parent;G=runpy.run_path(str(D/'build-only.py'));tree=G['tree'];meta=G['meta'];sha=G['sha']
e=Path(os.environ['FX_CAL_BUILD'])/'evidence';j=lambda n:json.loads((e/n).read_text());a=j('artifact-manifest.json');p=j('product-proof.json');b=j('binding.json');old=j('verified-base-all-blobs.json');new=j('candidate-all-blobs.json');delta=j('proposed-release-tree.json')
assert set(a['files'])=={f.relative_to(e).as_posix() for f in e.rglob('*') if f.is_file()}-{'artifact-manifest.json'}
for n,v in a['files'].items():f=e/n;assert f.stat().st_size==v['bytes'] and sha(f.read_bytes())==v['sha256']
assert len(old)==len(new)==413 and tree(old)==b['officialTree'] and tree(new)==a['productTree']==p['productTree']==delta['proposedOnlyTree']
changed={n for n in set(old)|set(new) if old.get(n)!=new.get(n)};assert len(changed)==9 and sum(old.get(n)==new.get(n) for n in old)==405 and changed==set(p['changedOnly'])==set(delta['paths'])
for n,v in delta['paths'].items():
 if n in new:assert meta(e/v['artifactPath'],v['mode'])==new[n]
 else:assert v['oldBlob']==old[n]['blob']
for k in ('sourceOnlyThree','original413StillExact','commutativeInverseExact','individualInverseExact','onInverseExact','offTideHorizontalInverseOriginalExact','offExactTideHorizontalReference','offExcludesConnectedCandidate','nodeAssertionsExact','allSixInversePermutationsExact'):assert p[k],k
assert p['modes']['off']==p['modes']['off-tide-horizontal']
assert p['modes']['on']['runtimeSHA256']==b['expectedRuntimeSHA256'] and p['modes']['on']['runtimeBytes']==b['expectedRuntimeBytes'] and p['modes']['on']['singleBytes']==b['expectedSingleBytes']
assert all(p[k+'RuntimeInverseSHA']==b[k+'RuntimeSHA256'] and p[k+'StandaloneInverseSHA']==b[k+'StandaloneSHA256'] for k in ('fxOnly','tideOnly','landscapeOnly'))
print(json.dumps({'artifactFiles':len(a['files']),'allExactSHA256':True,'productTree':tree(new),'unchangedPaths':405,'changedDelta':9,'buildOnly':True,'actualBrowser':False,'officialMap413':True,'web46OnOff':True,'individualInverseExact':True,'commutativeInverseExact':True,'offTideHorizontalReferenceExact':True,'allSixInversePermutationsExact':True},indent=2))
