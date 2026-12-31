"""Independent read-only verification of actual isolated build outputs."""
from exact_common import *
import importlib.util,argparse
D=Path(__file__).resolve().parent;imported=importlib.util.spec_from_file_location('once',D/'build-once.py');b=importlib.util.module_from_spec(imported);imported.loader.exec_module(b)
p=argparse.ArgumentParser();p.add_argument('evidence');p.add_argument('--base-root',required=True);a=p.parse_args()
spec,expected,plan,proj=b.inputs();E=Path(a.evidence).resolve();A=Path(a.base_root).resolve();b.check_base(A,spec,expected)
old=json.loads((E/'base-all-blobs.json').read_text());new=json.loads((E/'candidate-all-blobs.json').read_text());rec=json.loads((E/'build-receipt.json').read_text());am=json.loads((E/'artifact-manifest.json').read_text())
assert old==expected and len(new)==413 and tree(new)==rec['productTree']
assert rec['baseCommit']==spec['officialCommit'] and rec['baseTree']==spec['officialTree'] and rec['reviewedSourceArchiveSHA']==spec['reviewedSourceArchiveSHA'] and rec['priorNG']==spec['oldActualNG']
leaf={f.relative_to(E).as_posix():f for f in E.rglob('*')if f.is_file()and f.relative_to(E).as_posix()!='artifact-manifest.json'}
assert set(leaf)==set(am)
for n,f in leaf.items():assert not f.is_symlink() and f.stat().st_size==am[n]['bytes'] and h(f.read_bytes())==am[n]['sha256']
rt0=proj['old']['path'];rt1=proj['new']['path'];changed={n for n in old.keys()|new.keys()if old.get(n)!=new.get(n)}
assert changed=={'src/pachinko_base.html','index.html','junsei-simulator.html','service-worker.js','web-manifest.json',rt0,rt1}
assert sum(old.get(n)==new.get(n)for n in new)==407 and set(rec['paths'])==changed
assert rec['paths'][rt0]=={'status':'removed','oldBlob':old[rt0]['blob']}
assert {n[len('product/'): ]for n in leaf if n.startswith('product/')}==changed-{rt0}
files={n:A/n for n in expected};now=dict(files);now.pop(rt0)
for n in changed-{rt0}:
    v=rec['paths'][n];f=E/'product'/n
    assert v['path']=='product/'+n and v['status']==('changed'if n in old else 'added')
    assert {k:v[k]for k in ('mode','blob','sha256','bytes')}==new[n] and meta(f)==new[n];now[n]=f
assert {n:meta(f)for n,f in now.items()}==new
read0=lambda n:files[n].read_bytes();read1=lambda n:now[n].read_bytes()
m0,n0=web(read0);m1,n1=web(read1);s0,rt0,r0=inverse_web(read0,m0);s1,rt1,r1=inverse_web(read1,m1)
b.project(read0('src/pachinko_base.html'),read1('src/pachinko_base.html'),m0,m1,s0,s1,rt0,rt1,r0,r1,plan,proj,spec)
assert rec['projection']==proj and rec['standalone']=={'oldSHA':h(s0),'newSHA':h(s1),'oldBytes':len(s0),'newBytes':len(s1)}
assert h(read0('web-manifest.json'))==rec['oldManifestSHA'] and h(read1('web-manifest.json'))==rec['newManifestSHA']
assert h(read1('index.html'))==spec['projectedCombinedIndexSHA'] and all(old[n]==new[n] for n in ['src/rpg_styles.css','src/game_center.js','src/jun-trade-connected.html','src/cabinet_show_director.js','src/reveal_voice.js']) and rec['landscapeBytesExact']==4242
assert 'SETOUCHI_AZUREWAKE_OK: 29 catalog types' in (E/'next-card29-ledger.log').read_text()
assert {n:meta(f)for n,f in files.items()}==expected
print(json.dumps({'status':'BUILD_ONLY_ARTIFACT_EXACT','base':spec['officialCommit'],'tree':tree(new),'all413':True,'same407':True,'changedPaths':sorted(changed),'allWeb46':True,'standaloneRuntimeSourceInverseExact':True,'runtimeBytes':len(r1),'singleBytes':len(s1),'card29FXCalendarTideLandscapeSlotExact':True,'ledger29Pass':True,'scope':'build-only, no browser/publication'}))
