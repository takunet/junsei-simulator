"""Read-only metadata and byte inverse of this project's exact Web distribution.
No Node build, browser, external asset acquisition, or Git write.
"""
import hashlib,json,re,base64,difflib
from pathlib import Path
h=lambda b:hashlib.sha256(b).hexdigest()
def obj(k,b):return hashlib.sha1((k+' '+str(len(b))+'\0').encode()+b).hexdigest()
def meta(p):
 b=p.read_bytes();return dict(mode='100755' if p.stat().st_mode&0o111 else '100644',blob=obj('blob',b),sha256=h(b),bytes=len(b))
def tree(rows):
 root={}
 for n,r in rows.items():
  d=root;parts=n.split('/');assert n and all(k not in ('','.','..')for k in parts)
  for k in parts[:-1]:d=d.setdefault(k,{})
  d[parts[-1]]=(r['mode'],r['blob'])
 def enc(d):
  children=[(k+'/','40000',k,enc(v))if isinstance(v,dict)else(k,v[0],k,v[1])for k,v in d.items()]
  return obj('tree',b''.join(m.encode()+b' '+k.encode()+b'\0'+bytes.fromhex(v)for _,m,k,v in sorted(children,key=lambda a:a[0].encode())))
 return enc(root)
def one(data,a,b):
 assert data.count(a)==1,(a[:100],data.count(a));return data.replace(a,b)
def stable(m):
 return {n:r for n,r in m['generated'].items()if '/runtime-' not in n and n not in ('index.html','junsei-simulator.html','service-worker.js')}
def web(read):
 raw=read('web-manifest.json');m=json.loads(raw);names=set(m['generated'])|set(m['staticFiles'])|{'web-manifest.json'}
 assert len(names)==46 and m['schemaVersion']==1
 for n,r in {**m['generated'],**m['staticFiles']}.items():
  b=read(n);assert len(b)==r['bytes'] and h(b)==r['sha256'],n
  if 'sri' in r:assert r['sri']=='sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode(),n
 assert max(r['bytes']for r in m['generated'].values())<=8*1024**2
 assert read('index.html')==read('junsei-simulator.html')
 return m,names
def inverse_web(read,m):
 # Assets already present in authorized exact product files. Parse raw JSON
 # assignments in existing tag order, never run scripts or fetch external data.
 page=read('index.html')
 start=page.index(b'<script>(function(){\n  window.__JUN_WEB_FAIL=')
 tagrx=rb'<script (?:data-jun-web-asset )?src="\./([^"]+)" integrity="([^"]+)"></script>'
 tags=list(re.finditer(tagrx,page[start:]))
 assert tags and b'offline-register-' in tags[-1].group(1)
 end=start+tags[-1].end();paths=[t.group(1).decode()for t in tags]
 assert len(paths)==len(set(paths))
 for t,n in zip(tags,paths):assert t.group(2).decode()==m['generated'][n]['sri']
 assert paths[0].startswith('assets/jun-web/data-init-')
 bank=[];stores={}
 for n in paths:
  b=read(n)
  if '/audio-' in n:
   q=re.fullmatch(rb'window\.__JUN_WEB_ASSETS\.bank\[(.+?)\]=(.*);\n',b,re.S)
   assert q and isinstance(json.loads(q[1]),str);json.loads(q[2]);bank.append(q[1]+b':'+q[2])
  for key in ('strong','low','voice'):
   if '/raiko-'+key+'-' in n:
    p=('window.__JUN_WEB_ASSETS.'+key+'=').encode();assert b.startswith(p)and b.endswith(b';\n')
    stores[key]=b[len(p):-2];json.loads(stores[key])
 stores['bank']=b'{'+b','.join(bank)+b'}'
 assert {k:len(json.loads(v))for k,v in stores.items()}==m['resourceCounts']
 rt=[n for n in paths if '/runtime-' in n];assert len(rt)==1
 runtime=read(rt[0]);lines=runtime.splitlines(keepends=True);assert lines[0]==b'// Validate all static game data before running the original runtime.\n'
 assert lines[1].startswith(b'if(!window.__JUN_WEB_ASSETS || !Object.entries(')and lines[1].endswith('再読み込みしてください。");}\n'.encode())
 restored=b''.join(lines[2:])
 for k,v in stores.items():restored=one(restored,('window.__JUN_WEB_ASSETS.'+k).encode(),v)
 pack=m['cardPack'];parts=[]
 for row in pack['chunks']:
  b=read(row['path']);assert len(b)==row['bytes']and h(b)==row['sha256'];parts.append(b)
 full=b''.join(parts);assert len(full)==pack['bytes']and h(full)==pack['sha256']
 restored=one(restored,b"const setouchiCardDocument = '';",b"const setouchiCardDocument = '"+base64.b64encode(full)+b"';")
 q=re.findall(rb'const setouchiCardPack = (.*?); // @SETOUCHI_CARD_PACK',restored);assert len(q)==1 and json.loads(q[0])==pack
 restored=one(restored,b'const setouchiCardPack = '+q[0]+b'; // @SETOUCHI_CARD_PACK',b'const setouchiCardPack = null; // @SETOUCHI_CARD_PACK')
 single=page[:start]+b'<script>'+restored+b'</script>'+page[end:]
 assert len(single)==m['bytes']and h(single)==m['offlineSha256']==m['roundTripSha256']and obj('blob',single)==m['offlineGitBlobSha1']
 return single,rt[0],runtime
def source_projection(old,new):
 # The accepted product change is strictly three insertions, never a
 # regex replacement of an approximate source. Each right anchor is unique
 # in old exact input and is verified when applying to a real generated file.
 a,b=old.splitlines(keepends=True),new.splitlines(keepends=True);ops=[]
 for tag,x1,x2,y1,y2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
  if tag=='equal':continue
  assert tag=='insert' and x1==x2
  anchor=a[x1];assert old.count(anchor)==1
  ins=b''.join(b[y1:y2]);assert ins and (ins+anchor)not in old
  ops.append((anchor,ins))
 assert len(ops)==3 and sum(len(i)for _,i in ops)==3381
 assert apply(old,ops)==new and revert(new,ops)==old
 return ops
def apply(b,ops):
 for a,x in ops:b=one(b,a,x+a)
 return b
def revert(b,ops):
 for a,x in reversed(ops):b=one(b,x+a,a)
 return b
