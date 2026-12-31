from pathlib import Path
import hashlib,base64,json,shutil
CAP=8*1024**2
sha=lambda b:hashlib.sha256(b).hexdigest()
def obj(kind,b):return hashlib.sha1((kind+' '+str(len(b))+'\x00').encode()+b).hexdigest()
def meta(file,mode):
 b=file.read_bytes();return {'mode':mode,'blob':obj('blob',b),'sha256':sha(b),'bytes':len(b)}
def tree(rows):
 root={}
 for path,row in rows.items():
  parts=path.split('/');assert all(x not in ['','.','..'] for x in parts) and parts[0]!='.git';d=root
  for p in parts[:-1]:d=d.setdefault(p,{})
  assert parts[-1] not in d;d[parts[-1]]=(row['mode'],row['blob'])
 def enc(d):
  a=[(k+'/','40000',k,enc(v)) if isinstance(v,dict) else (k,v[0],k,v[1]) for k,v in d.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\x00'+bytes.fromhex(s) for _,m,k,s in sorted(a,key=lambda r:r[0].encode())))
 return enc(root)
def cp(f,d):d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(f,d)
def write(f,v):f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def read(f):return json.loads(f.read_text())
def web(w):
 m=read(w/'web-manifest.json');names=set(m['generated'])|set(m['staticFiles'])|{'web-manifest.json'}
 assert len(names)==46 and not(set(m['generated'])&set(m['staticFiles']))
 return m,names
def runtime_path(w):
 m,names=web(w);r=[n for n in names if '/runtime-' in n and n.endswith('.js')];assert len(r)==1;return r[0]
def verify_web(w,m,names):
 hashes={}
 for n,v in {**m['generated'],**m['staticFiles']}.items():
  b=(w/n).read_bytes();assert len(b)==v['bytes'] and sha(b)==v['sha256'] and ('sri' not in v or v['sri']=='sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()),n;hashes[n]=sha(b)
 hashes['web-manifest.json']=sha((w/'web-manifest.json').read_bytes());assert set(hashes)==names;return dict(sorted(hashes.items()))
def mode_report(b,w):
 m,names=web(w);hashes=verify_web(w,m,names);t=runtime_path(w);runtime=(w/t).read_bytes();single=(b/'index.html').read_bytes()
 assert len(runtime)<=CAP and single==(b/'junsei-simulator.html').read_bytes()
 assert len(single)==m['bytes'] and sha(single)==m['offlineSha256']==m['roundTripSha256'] and obj('blob',single)==m['offlineGitBlobSha1']
 return dict(runtimePath=t,runtimeBytes=len(runtime),runtimeSHA256=sha(runtime),singleBytes=len(single),singleSHA256=sha(single),webSHA256=hashes,runtimeSizeBelow8MiB=True,webCount=len(names)),runtime,single,m
