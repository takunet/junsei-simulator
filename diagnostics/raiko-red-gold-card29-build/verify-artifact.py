"""Read-only independent verification of the actual build-only artifact,
from its exact leaf map and official base. No rebuild or Git mutation."""
from exact_common import *
import argparse,os,stat
D=Path(__file__).resolve().parent
P=argparse.ArgumentParser();P.add_argument('evidence');q=P.add_mutually_exclusive_group(required=True);q.add_argument('--base-root');q.add_argument('--retained-json');P.add_argument('--workspace-root');a=P.parse_args()
E=Path(a.evidence).resolve();expected=json.loads((D/'card29-candidate-413.json').read_text());spec=json.loads((D/'approval.json').read_text());pre=json.loads((D/'read-only-proof.json').read_text())
assert spec['officialCommit']=='6b5dab715a332a49f5a0701e6aeb0707b7105a34' and spec['officialTree']=='0dc4dcb1abd5a7de4c6d3b0a3db6818b7870f0e9'
assert spec['sourceMapSHA']==h((D/'card29-candidate-413.json').read_bytes()) and spec['readOnlyProofSHA']==h((D/'read-only-proof.json').read_bytes())
assert spec['driverArchiveSHA']==pre['runnerDriverR4V2SHA']=='3994a0602353a0c341276ebe28cba7d06a742fc60dc04877e0333c19a191663f'
if a.base_root:
 A=Path(a.base_root).resolve();files={n:A/n for n in expected}
else:
 paths=json.loads(Path(a.retained_json).read_text());assert set(paths)==set(expected) and a.workspace_root
 A=Path(a.workspace_root).resolve();files={n:A/p for n,p in paths.items()}
 assert all(p.resolve().is_relative_to(A) for p in files.values())
assert {n:meta(p)for n,p in files.items()}==expected and tree(expected)==spec['officialTree']
old=json.loads((E/'base-all-blobs.json').read_text());new=json.loads((E/'candidate-all-blobs.json').read_text());receipt=json.loads((E/'build-receipt.json').read_text());am=json.loads((E/'artifact-manifest.json').read_text());assert old==expected and len(new)==413 and tree(new)==receipt['productTree']
assert receipt['baseCommit']==spec['officialCommit'] and receipt['baseTree']==spec['officialTree'] and receipt['driverSHA']==spec['driverArchiveSHA']
assert receipt['ancestorBuildArchiveSHA']==spec['ancestorBuildArchiveSHA']==pre['card29BuildArchiveSHA']
assert receipt['ancestorBuildReceiptSHA']==spec['ancestorBuildReceiptSHA']==pre['card29BuildReceiptSHA']
assert receipt['priorFixedR2ActualSHA']==spec['priorFixedR2ActualSHA']==pre['priorFixedR2ActualSHA'] and receipt['priorR3ActualSHA']==spec['priorR3ActualSHA']==pre['priorR3ActualSHA']
leaf={p.relative_to(E).as_posix():p for p in E.rglob('*')if p.is_file()and p.relative_to(E).as_posix()!='artifact-manifest.json'}
assert set(leaf)==set(am)
for n,p in leaf.items():
 assert not p.is_symlink()and p.stat().st_size==am[n]['bytes']and h(p.read_bytes())==am[n]['sha256'],n
changed={n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)}
rt0=receipt['oldRuntimePath'];rt1=receipt['runtimePath'];assert changed=={'src/pachinko_base.html','index.html','junsei-simulator.html','service-worker.js','web-manifest.json',rt0,rt1} and len(changed)==7
assert sum(old.get(n)==new.get(n)for n in new)==407 and set(receipt['paths'])==changed
assert receipt['paths'][rt0]=={'status':'removed','oldBlob':old[rt0]['blob']}
# The artifact contains actual bytes for exactly the six added/changed
# product files. No copied audio, single-file bundle, or QA product paths.
assert {n[len('product/'): ]for n in leaf if n.startswith('product/')}==changed-{rt0}
current=dict(files);current.pop(rt0)
for n in changed-{rt0}:
 v=receipt['paths'][n];p=E/'product'/n
 assert v['path']=='product/'+n and v['status']==('changed'if n in old else 'added')
 assert {k:v[k]for k in ('mode','blob','sha256','bytes')}==new[n] and meta(p)==new[n],n
 current[n]=p
assert {n:meta(p)for n,p in current.items()}==new
read0=lambda n:files[n].read_bytes();read1=lambda n:current[n].read_bytes()
b0=read0('src/pachinko_base.html');b1=read1('src/pachinko_base.html');assert h(b0)==pre['sourceBeforeSHA'] and h(b1)==pre['sourceAfterSHA'];ops=source_projection(b0,b1)
m0,n0=web(read0);m1,n1=web(read1)
s0,rtn0,r0=inverse_web(read0,m0);s1,rtn1,r1=inverse_web(read1,m1)
assert rtn0==rt0 and rtn1==rt1 and len(n0)==len(n1)==46
assert h(read0('web-manifest.json'))==receipt['oldManifestSHA'] and h(read1('web-manifest.json'))==receipt['newManifestSHA']
assert stable(m0)==stable(m1) and m0['staticFiles']==m1['staticFiles'] and m0['cardPack']==m1['cardPack'] and m0['resourceCounts']==m1['resourceCounts']
assert m0['cardPack']==pre['stableCard29Pack'] and receipt['card29PackExact'] and receipt['card29Ledger29']
assert receipt['card29AndP1ProtectedPaths']==pre['preservedPaths'] and all(old[n]==new[n]==v for n,v in pre['preservedPaths'].items())
assert set(changed)==set(pre['expectedChangedPaths']) and rt0==pre['oldRuntimePath'] and rt1==pre['projectedRuntimePath']
assert 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in (E/'next-card29-ledger.log').read_text()
assert apply(s0,ops)==s1 and revert(s1,ops)==s0 and apply(r0,ops)==r1 and revert(r1,ops)==r0
for name,oldbytes,newbytes in [('single',s0,s1),('runtime',r0,r1)]:
 p=pre['projection'][name];assert h(oldbytes)==p['beforeSHA'] and len(oldbytes)==p['beforeBytes'] and h(newbytes)==p['projectedSHA'] and len(newbytes)==p['projectedBytes']
assert len(r1)<=8*1024**2 and receipt['projection']==pre['projection']
assert old['src/onomichi_campus.js']==new['src/onomichi_campus.js']
for n in ['src/jun-finance-lifecycle-engine.js','src/jun-trade-connected.html','src/v5-finance-host.js','src/jun-finance-channel.js']:
 assert old[n]==new[n]
for n,hx in pre['officialScriptsSeven'].items():assert h(read0('scripts/'+n))==h(read1('scripts/'+n))==hx
assert {n:meta(p)for n,p in files.items()}==old
print(json.dumps({'status':'BUILD_ONLY_ARTIFACT_EXACT','tree':tree(new),'base':spec['officialCommit'],'all413':True,'same407':True,'changedPaths':sorted(changed),'allWeb46':True,'sourceReverseRuntimeStandaloneExact':True,'runtimeBytes':len(r1),'singleBytes':len(s1),'card29AndP1ProtectedPathsExact':True,'ledger29Pass':True,'rawLeafCount':len(leaf),'scope':'verification of real build artifact only, not browser/publication'}))
