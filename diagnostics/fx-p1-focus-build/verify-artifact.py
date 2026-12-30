from pathlib import Path
import json,hashlib,os
D=Path(__file__).resolve().parent;E=Path(os.environ['FX_P1_BUILD'])/'evidence';h=lambda b:hashlib.sha256(b).hexdigest()
def f(n):return json.loads((E/n).read_text())
spec=json.loads((D/'source.json').read_text());proof=f('product-proof.json');a=f('artifact-manifest.json');old=f('verified-base-all-blobs.json');new=f('candidate-all-blobs.json');paths=f('proposed-release-tree.json')
assert len(old)==len(new)==413 and old==json.loads((D/'base-all-blobs.json').read_text())
assert proof['baseTree']==spec['officialTree'] and proof['officialBaseCommit']==spec['officialCommit'] and proof['fullBaseByteSHAAndBlobExact'] and proof['original413StillExact'] and proof['parentScopeInsertionExactInStubsAndSingle'] and proof['restoredBaselineRuntimeAndOffline'] and proof['offRestoredPriorExactRuntimeAndStandalone'] and proof['offRuntimeExactPrior']
def tree(rows):
 def obj(kind,b):return hashlib.sha1((kind+' '+str(len(b))+'\0').encode()+b).hexdigest()
 root={}
 for n,v in rows.items():
  d=root;keys=n.split('/')
  for k in keys[:-1]:d=d.setdefault(k,{})
  assert keys[-1] not in d;d[keys[-1]]=(v['mode'],v['blob'])
 def enc(d):
  a=[(k+'/','40000',k,enc(v)) if isinstance(v,dict) else (k,v[0],k,v[1]) for k,v in d.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(v) for _,m,k,v in sorted(a,key=lambda t:t[0].encode())))
 return enc(root)
assert tree(old)==spec['officialTree'] and tree(new)==proof['productTree']==paths['proposedOnlyTree']==a['productTree']
changed={n for n in old.keys()|new.keys() if old.get(n)!=new.get(n)};assert changed==set(paths['paths']) and {n for n in changed if n.startswith('src/')}==set(spec['candidate'])
assert len(changed)==8 and sum(old.get(n)==new.get(n) for n in old)==406
for n,row in paths['paths'].items():
 if row['status']=='removed':assert n not in new;continue
 b=(E/row['artifactPath']).read_bytes();assert len(b)==row['bytes'] and h(b)==row['sha256'] and hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==row['blob']
 if n in spec['candidate']:assert h(b)==spec['candidate'][n]
for n,v in a['files'].items():
 b=(E/n).read_bytes();assert h(b)==v['sha256'] and len(b)==v['bytes']
for mode,v in proof['modes'].items():assert len(v['webSHA256'])==46 and v['runtimeBytes']<8*1024**2 and v['sourceReverseExact'] and v['universityExactlyEmbedded']
print(json.dumps({'pass':True,'buildOnly':True,'productTree':proof['productTree'],'paths413':True,'unchanged406':True,'changedOnly':sorted(changed),'runtimeBytes':{k:v['runtimeBytes'] for k,v in proof['modes'].items()}},indent=2))
