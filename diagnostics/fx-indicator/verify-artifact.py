"""Independent artifact reader. Does not run builders or UI."""
from pathlib import Path
import hashlib,json,os,base64,runpy
D=Path(__file__).resolve().parent
E=Path(os.environ['FX_IND_BUILD'])/'evidence'
R=runpy.run_path(str(D/'build-only.py'));tree=R['tree'];sha=R['sha'];obj=R['obj'];SOURCE=R['SOURCE'];CHANNEL=R['CHANNEL'];SOURCES=R['SOURCES']
read=lambda p:json.loads(p.read_text());binding=read(D/'binding.json');old=read(E/'verified-base-all-blobs.json');new=read(E/'candidate-all-blobs.json');p=read(E/'product-proof.json');a=read(E/'artifact-manifest.json');paths=read(E/'proposed-release-tree.json')
assert binding['bound'] and len(old)==len(new)==binding['officialCount']==413 and old==read(D/'base-all-blobs.json')
assert tree(old)==p['baseTree']==binding['officialTree'] and tree(new)==p['productTree']==a['productTree']==paths['proposedOnlyTree']
assert p['officialBaseCommit']==binding['officialCommit']==a['officialBase']==paths['officialBase'] and p['fullBaseByteSHAAndBlobExact'] and p['sourceOnlyTwo'] and p['onInverseExact'] and p['offExactReleasedAncestor'] and p['offExcludesConnectedCandidate'] and p['original413StillExact']
assert p['sourceGuard']==read(E/'source-guard-proof.json') and p['sourceGuard']['exactForwardReverse17Plus10'] and p['sourceGuard']['candidateHTMLSHA256']==binding['candidateHTMLSHA256']
assert a['buildOnly'] and paths['officialGitChanged'] is False
changed={n for n in old.keys()|new.keys() if old.get(n)!=new.get(n)};assert changed==set(paths['paths'])==set(p['changedOnly']);assert len(changed)==8 and sum(old.get(n)==new.get(n) for n in old)==406
assert {n for n in changed if n.startswith('src/')}==SOURCES;assert new[SOURCE]['sha256']==binding['candidateHTMLSHA256'] and new[CHANNEL]['sha256']==binding['candidateChannelSHA256']
for n,x in paths['paths'].items():
 if x['status']=='removed':assert n in old and n not in new and x['oldBlob']==old[n]['blob'];continue
 assert n in new and x['status']==('changed' if n in old else 'added') and x['artifactPath']=='product/'+n
 b=(E/x['artifactPath']).read_bytes();assert x['blob']==obj('blob',b) and x['sha256']==sha(b) and x['bytes']==len(b) and new[n]=={k:x[k] for k in ('mode','blob','sha256','bytes')}
for n,v in a['files'].items():b=(E/n).read_bytes();assert sha(b)==v['sha256'] and len(b)==v['bytes']
assert set(a['files'])=={f.relative_to(E).as_posix() for f in E.rglob('*') if f.is_file() and f.name!='artifact-manifest.json'}
for mode,row in p['modes'].items():
 m=read(E/(mode+'-web-manifest.json'));assert len(row['webSHA256'])==row['webCount']==46 and row['runtimeBytes']<=8*1024**2 and row['runtimeSizeBelow8MiB']
 assert m['offlineSha256']==m['roundTripSha256']==row['singleSHA256'] and m['bytes']==row['singleBytes'] and m['generated'][row['runtimePath']]['sha256']==row['runtimeSHA256']
 assert row['webSHA256']=={**{n:v['sha256'] for n,v in {**m['generated'],**m['staticFiles']}.items()},'web-manifest.json':sha((E/(mode+'-web-manifest.json')).read_bytes())}
on=p['modes']['on'];off=p['modes']['off'];assert on['runtimeInverseSHA']==binding['onRuntimeSHA256'] and on['standaloneInverseSHA']==binding['onStandaloneSHA256']
assert on['runtimeBytes']==binding['onRuntimeBytes']+p['sourceGuard']['runtimeDelta'];assert on['singleBytes']==binding['onStandaloneBytes']+p['sourceGuard']['runtimeDelta']
if not binding.get('offEvidence'):assert 'off-original' in p['modes'] and p['modes']['off-original']==off
else:assert off==read(D/'base-off-expected.json')
print(json.dumps({'pass':True,'buildOnly':True,'officialBase':binding['officialCommit'],'productTree':p['productTree'],'new413':True,'unchanged406':True,'changedOnly':sorted(changed),'runtimeBytes':{k:v['runtimeBytes'] for k,v in p['modes'].items()},'onInverseExact':True,'offExactReleasedAncestor':True,'actualBrowser':False},indent=2))
