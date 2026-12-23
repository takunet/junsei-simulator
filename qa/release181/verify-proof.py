#!/usr/bin/env python3
"""Diagnostic only. Actual old public SHA evidence vs rebuilt Web; actual new HTTPS proof and public source."""
import hashlib, json, pathlib, re, sys, urllib.request
from datetime import datetime, timezone
P=pathlib.Path
def sha(b): return hashlib.sha256(b).hexdigest()
def read(p): return json.loads(p.read_bytes())
def safe(root,name):
    p=(root/name).resolve(); assert p.is_relative_to(root.resolve()) and p.is_file(),name
    return p.read_bytes()
def check(root, proof, version, manifest_sha, offline_sha, web_sha):
    raw=safe(root,'web-manifest.json'); assert sha(raw)==manifest_sha
    m=json.loads(raw);assert m['offlineSha256']==offline_sha==m['roundTripSha256']
    assert m['generated']['index.html']['sha256']==web_sha
    expected={**m['generated'],**m['staticFiles'],'web-manifest.json':{'bytes':len(raw),'sha256':sha(raw)},'(site root)':m['generated']['index.html']}
    assert len(expected)==45 and len(proof['resources'])==45 and proof['version']==version
    rows={row['path']:row for row in proof['resources']};assert set(rows)==set(expected)
    base='https://takunet.github.io/junsei-simulator/'
    for name,meta in expected.items():
        r=rows[name];path='' if name=='(site root)' else name
        assert r['url']==base+path+'?v='+version+'&mode=free' and r['status']==200,name
        assert r['bytes']==meta['bytes'] and r['sha256']==meta['sha256'],name
        b=safe(root,'index.html' if not path else path)
        assert len(b)==meta['bytes'] and sha(b)==meta['sha256'],name
    return {'version':version,'manifest':manifest_sha,'offline':offline_sha,'Web':web_sha,'checks':len(rows)}
old,new,old_proof,new_proof,source_root,evidence=map(P,sys.argv[1:]);assert evidence.is_dir()
report={'oldRebuiltVsPreviouslyRetrievedPublic45':check(old,read(old_proof),'442017f1','3398c350a6bd03c30eb34d6a40117e3a55aefe57dccc1c4fe42bcdcb5fe01537','220f78cae530d9e51a29a7210c514ef2b3e20ec8a36c89fac2519669a25fc2c0','b8add6a1a1e19b1a45e4b62adfa91f8337ef4827dc3ec952493a6544d450f58f'),'newPublic45':check(new,read(new_proof),'e8c7d966','86ef5440cfafb3b063f282be5416073096e90bc5077ad72cf98f5cab6869818c','30dab8f5a842b7e25f5ec8030803a95ccdc6875332dc4424f6d1fdfe2abdb602','2cb66a9f85dcff8394a87c018a60c6b5476e186a10580135d7740a5dea655534')}
# Verify unchanged public source byte, matching #181's direct source evidence; not executed in the client.
name='src/pachinko_base.html';url='https://takunet.github.io/junsei-simulator/'+name+'?v=e8c7d966&mode=free';req=urllib.request.Request(url,headers={'Accept-Encoding':'identity','User-Agent':'JunseiReleaseVerification'})
with urllib.request.urlopen(req,timeout=60) as resp:
    b=resp.read();status=resp.status
assert status==200 and len(b)==519657 and sha(b)=='c5b4365a9fa5df6545333da62187cec96fe18266b32a0d5ab9ed374317e16cc7' and b==safe(source_root,name)
report['publicSource']={'path':name,'url':url,'status':status,'bytes':len(b),'sha256':sha(b),'verifiedAtUtc':datetime.now(timezone.utc).isoformat()}
(evidence/'source-and-old-new-exact-proof.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
