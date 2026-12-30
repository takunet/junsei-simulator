"""Independent build artifact shape and content validation. No browser, no Git."""
import json,hashlib,sys,pathlib
e=pathlib.Path(sys.argv[1]);d=pathlib.Path(__file__).resolve().parent
read=lambda n:json.loads((e/n).read_text())
h=lambda b:hashlib.sha256(b).hexdigest()
def obj(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def tree(rows):
 root={}
 for n,r in rows.items():
  q=root;parts=n.split('/');assert all(x not in ('','.','..') for x in parts)
  for k in parts[:-1]:q=q.setdefault(k,{})
  q[parts[-1]]=(r['mode'],r['blob'])
 def rec(q):
  a=[(k+'/','40000',k,rec(v)) if isinstance(v,dict) else (k,v[0],k,v[1]) for k,v in q.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(s) for _,m,k,s in sorted(a,key=lambda t:t[0].encode())))
 return rec(root)
p=read('product-proof.json');s=read('source.json');b=read('verified-base-all-blobs.json');n=read('candidate-all-blobs.json');t=read('proposed-release-tree.json');manifest=read('artifact-manifest.json');fixed=json.loads((d/'source.json').read_text());prior=json.loads((d/'prior-p0-product-expected.json').read_text())
assert s==fixed and b==json.loads((d/'base-all-blobs.json').read_text())
assert p['officialBaseCommit']==s['officialCommit']==t['officialBase']==manifest['officialBase']
assert tree(b)==p['baseTree']==t['officialTree']==s['officialTree']
assert p['officialFiles']==len(b)==len(n)==413 and p['fullBaseByteSHAAndBlobExact'] and p['original413StillExact']
assert p['fixed500SourceArchive']==s['fixedSourceArchiveSHA'] and p['diagnosticR3Archive']==s['diagnosticR3ArchiveSHA']
assert p['productTree']==t['proposedOnlyTree']==manifest['productTree']==tree(n)
assert t['officialGitChanged'] is False and manifest['buildOnly'] is True
assert p['restoredBaselineRuntimeAndOffline'] and p['offRestoredPriorExactRuntimeAndStandalone'] and p['offContainsNoFinanceConnectedCandidate'] and p['offEnginePresentForExistingBuildContract']
assert set(p['modes'])=={'on','off'}
for name,m in p['modes'].items():
 assert m['runtimeBytes']<=8*1024**2 and m['runtimeSizeBelow8MiB'] and m['sourceReverseExact'] and m['webFiles46'] and len(m['webSHA256'])==46 and m['universityExactlyEmbedded']
 assert m['runtimeInverseSHA']==prior['modes'][name]['runtimeSHA256'] and m['standaloneInverseSHA']==prior['modes'][name]['singleSHA256']
 w=read(name+'-web-manifest.json');assert set(m['webSHA256'])==set(w['generated'])|set(w['staticFiles'])|{'web-manifest.json'}
 for k,r in {**w['generated'],**w['staticFiles']}.items():assert m['webSHA256'][k]==r['sha256']
 assert h((e/(name+'-web-manifest.json')).read_bytes())==m['webSHA256']['web-manifest.json']
 assert w['offlineSha256']==m['singleSHA256']==w['roundTripSha256']
assert {k for k in n if n[k]!=b.get(k)}|{k for k in b if k not in n}==set(t['paths'])==set(p['changedOnly']) and len(t['paths'])==9
for k,r in t['paths'].items():
 assert (r['status']=='removed')==(k not in n)
 if r['status']=='removed':assert b[k]['blob']==r['oldBlob'];continue
 data=(e/r['artifactPath']).read_bytes();assert len(data)==r['bytes']==n[k]['bytes'] and h(data)==r['sha256']==n[k]['sha256'] and obj('blob',data)==r['blob']==n[k]['blob']
assert all(n[k]['sha256']==v for k,v in s['candidate'].items())
assert n['src/onomichi_campus.js']==b['src/onomichi_campus.js'] and n['src/jun-finance-channel.js']==b['src/jun-finance-channel.js']
assert n['index.html']['blob']==n['junsei-simulator.html']['blob']
observed={f.relative_to(e).as_posix() for f in e.rglob('*') if f.is_file()}-{'artifact-manifest.json'}
assert observed==set(manifest['files'])
for k,r in manifest['files'].items():
 f=e/k;assert f.stat().st_size==r['bytes'] and h(f.read_bytes())==r['sha256'],k
print(json.dumps({'buildOnlyPass':True,'official413':len(b),'candidate413':len(n),'productTree':p['productTree'],'changedPaths':len(t['paths']),'onOff46':True,'runtimeBudget':True,'inverseBothModes':True,'artifactFiles':len(manifest['files']),'actualBrowser':False},indent=2))
