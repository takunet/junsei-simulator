"""In-memory source/asset projection only, no product checkout, build, Git write, browser."""
from exact_common import *
import zipfile,datetime,sys
D=Path(__file__).parent
W=Path('/workspace/scratch/4984088a8017')
P=W/'fx-p1-formal-261-r6-native-target'
A=Path('/tmp/shiogane-cabinet-material-r2-static-2122')
B=W/'raiko-red-gold-after500-preflight'
def j(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def pretty(x):return (json.dumps(x,indent=2,ensure_ascii=False)+'\n').encode()
def dm(b,mode='100644'):return dict(mode=mode,blob=obj('blob',b),sha256=h(b),bytes=len(b))
def gm(b):return dict(bytes=len(b),sha256=h(b),sri='sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode())
def project(read,old,new):
 m,ns=web(read);single0,oldrt,rt0=inverse_web(read,m)
 rt=one(rt0,old,new);single=one(single0,old,new)
 newrt='assets/jun-web/runtime-'+h(rt)[:20]+'.js'
 idx=one(read('index.html'),b'src="./'+oldrt.encode()+b'" integrity="'+m['generated'][oldrt]['sri'].encode()+b'"',b'src="./'+newrt.encode()+b'" integrity="'+gm(rt)['sri'].encode()+b'"')
 blobs={newrt:rt,'index.html':idx,'junsei-simulator.html':idx}
 gen={}
 for n,r in m['generated'].items():
  if n=='service-worker.js':continue
  k=newrt if n==oldrt else n
  gen[k]=gm(blobs[k])if k in blobs else r
 sw0=read('service-worker.js');oldfiles=json.loads(re.search(rb'^const FILES=(.*);$',sw0,re.M)[1])
 assert oldfiles.count(oldrt)==1
 newfiles=[newrt if n==oldrt else n for n in oldfiles]
 sw=one(sw0,b'const FILES='+j(oldfiles)+b';',b'const FILES='+j(newfiles)+b';')
 oldgen={n:r for n,r in m['generated'].items()if n!='service-worker.js'}
 sw=one(sw,b"const CACHE=PREFIX+'"+h(j(oldgen))[:24].encode()+b"';",b"const CACHE=PREFIX+'"+h(j(gen))[:24].encode()+b"';")
 gen['service-worker.js']=gm(sw);blobs['service-worker.js']=sw
 candidate={**m,'offlineSha256':h(single),'offlineGitBlobSha1':obj('blob',single),'bytes':len(single),'roundTripSha256':h(single),'generated':gen}
 blobs['web-manifest.json']=pretty(candidate)
 rm={oldrt}-{newrt}
 def newer(n):
  assert n not in rm
  return blobs[n]if n in blobs else read(n)
 m1,ns1=web(newer);s1,rt1,r1=inverse_web(newer,m1)
 assert s1==single and rt1==newrt and r1==rt and m1==candidate
 assert all(m1[k]==m[k]for k in ['resourceCounts','staticFiles','cardPack'])and len(ns1)==len(ns)==46
 return blobs,rm,candidate,single,rt
