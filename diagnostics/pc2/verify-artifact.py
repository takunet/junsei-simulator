from pathlib import Path
import os,json
from utilities import *
e=Path(os.environ['PC2_BUILD'])/'evidence';j=lambda n:json.loads((e/n).read_text());a=j('artifact-manifest.json');p=j('product-proof.json');b=j('binding.json');old=j('verified-base-all-blobs.json');new=j('candidate-all-blobs.json');delta=j('proposed-release-tree.json');assert set(a['files'])=={f.relative_to(e).as_posix() for f in e.rglob('*') if f.is_file()}-{'artifact-manifest.json'}
for n,v in a['files'].items():f=e/n;assert f.stat().st_size==v['bytes'] and sha(f.read_bytes())==v['sha256']
assert len(old)==len(new)==413 and tree(old)==b['officialTree'] and tree(new)==a['productTree']==p['productTree']==delta['proposedOnlyTree'];changed={n for n in old.keys()|new.keys() if old.get(n)!=new.get(n)};assert len(changed)==8 and sum(new.get(n)==old[n] for n in old)==406 and changed==set(p['changedOnly'])==set(delta['paths'])
for n,v in delta['paths'].items():
 if n in new:assert meta(e/v['artifactPath'],v['mode'])==new[n]
 else:assert v['oldBlob']==old[n]['blob']
for k in ('sourceOnlyTwo','original413StillExact','bothInverseOrdersExact','onInverseExact','offExactReleasedAncestor','offExcludesBothConnectedSources','nodeAssertionsExact'):assert p[k]
assert p['modes']['off']==p['modes']['off-original'];assert p['modes']['on']['runtimeSHA256']==b['expectedRuntimeSHA256'] and p['modes']['on']['runtimeBytes']==b['expectedRuntimeBytes'] and p['modes']['on']['singleBytes']==b['expectedSingleBytes'];assert j('node-proof.json')['localContractsRepeatExact'];assert all(len(x['webSHA256'])==46 for x in p['modes'].values());print(json.dumps({'artifactFiles':len(a['files']),'allExactSHA256':True,'productTree':tree(new),'unchangedPaths':406,'changedDelta':8,'buildOnly':True,'actualBrowser':False,'officialMap413':True,'web46OnOff':True,'bothInverseOrdersExact':True,'offExactFresh':True,'allNodeContractsExact':True},indent=2))
