from pathlib import Path
import os,json
from utilities import *
e=Path(os.environ['B16_BUILD'])/'evidence';j=lambda n:json.loads((e/n).read_text());a=j('artifact-manifest.json');p=j('product-proof.json');b=j('binding.json');old=j('verified-base-all-blobs.json');new=j('candidate-all-blobs.json');delta=j('proposed-release-tree.json')
assert set(a['files'])=={f.relative_to(e).as_posix() for f in e.rglob('*') if f.is_file()}-{'artifact-manifest.json'}
for n,v in a['files'].items():f=e/n;assert f.stat().st_size==v['bytes'] and sha(f.read_bytes())==v['sha256']
assert len(old)==len(new)==b['officialLeaves'] and tree(old)==b['officialTree'] and tree(new)==a['productTree']==p['productTree']==delta['proposedOnlyTree'];changed={n for n in old.keys()|new.keys() if old.get(n)!=new.get(n)};assert len(changed)==9 and sum(new.get(n)==old[n] for n in old)==len(old)-8 and changed==set(p['changedOnly'])==set(delta['paths'])
assert {x for x in changed if x.startswith('src/')}=={'src/jun-trade-connected.html','src/jun-finance-lifecycle-engine.js','src/v5-finance-host.js'}
for n,v in delta['paths'].items():
 if n in new:assert meta(e/v['artifactPath'],v['mode'])==new[n]
 else:assert v['oldBlob']==old[n]['blob']
for k in ('sourceOnlyThree','originalAllLeavesStillExact','onAllSixOrdersInverseExact','offBothOrdersInverseExact','offExcludesConnectedUIChannelActivation','nodeAssertionsExact'):assert p[k]
assert p['cabinetShowSmokeExecuted'] is False and p['cabinetShowSyntaxOnly'] is True
assert set(p['modes'])=={'old-on','old-off','new-on','new-off'};assert p['modes']['old-on']['runtimeSHA256']==b['baseRuntimeSHA256'] and p['modes']['new-on']['runtimeSHA256']==b['expectedRuntimeSHA256'] and p['modes']['new-on']['runtimeBytes']==b['expectedRuntimeBytes'] and p['modes']['new-on']['singleBytes']==b['expectedSingleBytes']
q=j('node-proof.json');assert q['test-b16.cjs']['allPass'] and q['test-ui-b16.cjs']['pass'] and q['oldR1Negative'] and q['test-ui-b16.cjs']['asyncCloseFocusDoesNotOverwriteExplicitPair'];assert all(len(x['webSHA256'])==46 for x in p['modes'].values());print(json.dumps({'artifactFiles':len(a['files']),'allExactSHA256':True,'productTree':tree(new),'unchangedPaths':len(old)-8,'changedDelta':9,'buildOnly':True,'actualBrowser':False,'officialMapLeaves':len(old),'web46AllFourModes':True,'onAllSixOrdersInverseExact':True,'offBothOrdersInverseExact':True,'allNodeContractsExact':True},indent=2))
