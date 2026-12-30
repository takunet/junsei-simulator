"""Static projection only: reproduce exact Web metadata delta and byte inverse without executing build.js/build_web.js."""
from exact_common import *
import datetime,zipfile
D=Path(__file__).parent
def j(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def pretty(x):return (json.dumps(x,indent=2,ensure_ascii=False)+'\n').encode()
def data_meta(b,mode='100644'):return dict(mode=mode,blob=obj('blob',b),sha256=h(b),bytes=len(b))
def gen_meta(b):return dict(bytes=len(b),sha256=h(b),sri='sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode())
def makepack(doc):
 chunks=[];parts={}
 for i,s in enumerate(range(0,len(doc),1048576)):
  b=doc[s:s+1048576];n=f'assets/jun-web/cardpack-{i:03d}-{h(b)[:20]}.bin';chunks.append(dict(path=n,bytes=len(b),sha256=h(b)));parts[n]=b
 return dict(bytes=len(doc),sha256=h(doc),chunks=chunks),parts
def project(read,newdoc):
 m,names=web(read);oldsingle,oldrt,oldr=inverse_web(read,m);pack=m['cardPack']
 olddoc=b''.join(read(x['path'])for x in pack['chunks'])
 assert len(olddoc)==pack['bytes'] and h(olddoc)==pack['sha256']
 newpack,parts=makepack(newdoc);assert len(newpack['chunks'])==len(pack['chunks'])==2
 rt=one(oldr,b'const setouchiCardPack = '+j(pack)+b'; // @SETOUCHI_CARD_PACK',b'const setouchiCardPack = '+j(newpack)+b'; // @SETOUCHI_CARD_PACK')
 newrt='assets/jun-web/runtime-'+h(rt)[:20]+'.js'
 single=one(oldsingle,b"const setouchiCardDocument = '"+base64.b64encode(olddoc)+b"';",b"const setouchiCardDocument = '"+base64.b64encode(newdoc)+b"';")
 assert one(single,b"const setouchiCardDocument = '"+base64.b64encode(newdoc)+b"';",b"const setouchiCardDocument = '"+base64.b64encode(olddoc)+b"';")==oldsingle
 idx=one(read('index.html'),b'src="./'+oldrt.encode()+b'" integrity="'+m['generated'][oldrt]['sri'].encode()+b'"',b'src="./'+newrt.encode()+b'" integrity="'+gen_meta(rt)['sri'].encode()+b'"')
 rename={r['path']:s['path']for r,s in zip(pack['chunks'],newpack['chunks'])};rename[oldrt]=newrt
 blobs=dict(parts);blobs[newrt]=rt;blobs['index.html']=blobs['junsei-simulator.html']=idx
 gen={}
 for n,r in m['generated'].items():
  if n=='service-worker.js':continue
  k=rename.get(n,n);gen[k]=gen_meta(blobs[k])if k in blobs else r
 sw0=read('service-worker.js')
 oldfiles=json.loads(re.search(rb'^const FILES=(.*);$',sw0,re.M)[1])
 newfiles=[rename.get(n,n)for n in oldfiles]
 oldcard=json.loads(re.search(rb'^const CARD_FILES=(.*);$',sw0,re.M)[1])
 newcard={x['path']:{**x,'sri':gen[x['path']]['sri']}for x in newpack['chunks']}
 sw=one(sw0,b'const FILES='+j(oldfiles)+b';',b'const FILES='+j(newfiles)+b';')
 sw=one(sw,b'const CARD_FILES='+j(oldcard)+b';',b'const CARD_FILES='+j(newcard)+b';')
 oldgen={n:r for n,r in m['generated'].items()if n!='service-worker.js'}
 sw=one(sw,b"const CACHE=PREFIX+'"+h(j(oldgen))[:24].encode()+b"';",b"const CACHE=PREFIX+'"+h(j(gen))[:24].encode()+b"';")
 gen['service-worker.js']=gen_meta(sw);blobs['service-worker.js']=sw
 candidate={**m,'offlineSha256':h(single),'offlineGitBlobSha1':obj('blob',single),'bytes':len(single),'roundTripSha256':h(single),'cardPack':newpack,'generated':gen}
 blobs['web-manifest.json']=pretty(candidate)
 rm=set(rename)-set(rename.values())
 def newread(n):
  assert n not in rm
  return blobs[n]if n in blobs else read(n)
 m1,n1=web(newread);s1,rt1,r1=inverse_web(newread,m1)
 assert s1==single and rt1==newrt and r1==rt and m1==candidate
 assert m1['resourceCounts']==m['resourceCounts'] and m1['staticFiles']==m['staticFiles'] and len(n1)==len(names)==46
 return blobs,rm,candidate,single,rt
if __name__=='__main__':
 W=Path('/workspace/scratch/4984088a8017');A=Path('/tmp/card29-244-isolated');R=W/'raiko-red-gold-after500-preflight'
 old=json.loads((R/'market500-candidate-413.json').read_bytes());paths=json.loads((R/'retained-paths.json').read_bytes());files={n:W/p for n,p in paths.items()}
 assert len(old)==len(files)==413 and tree(old)=='c083083cbd3dc4f3912bff903db324c7e22d3b77'
 assert {n:meta(f)for n,f in files.items()}==old
 read=lambda n:files[n].read_bytes()
 olddoc=read('docs/setouchi-legends/index.html');newdoc=(A/'docs/setouchi-legends/index.html').read_bytes()
 assert h(olddoc)=='9ab7e0575e297d591839bc73da4569a37af3fd9bd312609069e5cce380c4ff22'
 assert h(newdoc)=='754132c6e799915deecc09defa1af9e498e932aa428120485b9de23a173e124a'
 # Baseline reproduction exact before projecting. No product files written.
 b0,rm0,m0,s0,rt0=project(read,olddoc);assert not rm0 and all(v==read(n)for n,v in b0.items())
 b1,rm1,m1,s1,rt1=project(read,newdoc)
 newread=lambda n:b1[n]if n in b1 else read(n)
 b2,rm2,m2,s2,rt2=project(newread,olddoc);assert all(v==read(n)for n,v in b2.items()) and m2==m0 and s2==s0 and rt2==rt0
 new=dict(old)
 for n in rm1:del new[n]
 for n,b in b1.items():new[n]=data_meta(b)
 for n in ['docs/setouchi-legends/index.html','docs/setouchi-legends/ledger.test.cjs']:
  new[n]=meta(A/n)
 delta={n:{'old':old.get(n),'new':new.get(n)}for n in sorted(old.keys()|new.keys())if old.get(n)!=new.get(n)}
 assert len(new)==413 and len(delta)==12 and sum(old.get(n)==new.get(n)for n in new)==404
 assert {n for n in delta if n.startswith('src/')}==set()
 # Known source archive and prior diagnostic archive are fixed and independently CRC checked.
 archives={str(A/'card29-azurewake-registration-candidate.zip'):'4a15005f1dc4b58e7c3a5c908143cdf1a9fcb264580c0af8149c9c3149746e5d','/tmp/card29-diagnostic-247/card29-247-diagnostic-only-plan.zip':'d0dc3ec127e36974908791cc328d28ed827f54f033c7a083d9b804c850570c43'}
 for f,x in archives.items():
  assert h(Path(f).read_bytes())==x
  with zipfile.ZipFile(f)as z:assert z.testzip()is None
 f=read('src/jun-trade-connected.html').decode()
 assert all(f'id="{k}"'in f for k in ['wallet','pair','pocket','amount','deposit','confirm','cancelOrder','last','ask','bid'])
 assert '<option value="wallet">'in f and 'amount=c.amount;set(\'detail\',yen(amount)'in f
 assert 'type="button" id="cancelOrder"'in f or 'id="cancelOrder" type="button"'in f
 assert "for(const id of ['deposit','withdraw'])"in f and "confirmCmd(c)"in f
 source=['docs/setouchi-legends/index.html','docs/setouchi-legends/ledger.test.cjs']
 loader=['src/setouchi_card_pack.js','src/build.js','src/build_web.js','scripts/verify-web-release.cjs']
 finance=['src/jun-trade-connected.html','src/jun-finance-lifecycle-engine.js','src/v5-finance-host.js','src/jun-finance-channel.js']
 proof=dict(scope='static in-memory projection only; no build, no Git, no browser',baseCommit='7758fcbd6b49975c1b83acc51d6c89acce0336cd',baseTree=tree(old),projectedTree=tree(new),all413Exact=True,officialBlobChecks={k:old[k]['blob']for k in source+loader+finance+['web-manifest.json']},oldSourceTwo={k:old[k]for k in source},newSourceTwo={k:new[k]for k in source},unchangedLoaderAndFinance={k:old[k]for k in loader+finance},allWeb46BaselineReproduced=True,allWeb46ProjectedAndInverse=True,standalone={'oldBytes':len(s0),'oldSHA':h(s0),'newBytes':len(s1),'newSHA':h(s1),'reverseExact':True},runtime={'oldBytes':len(rt0),'oldSHA':h(rt0),'newBytes':len(rt1),'newSHA':h(rt1),'reverseExact':True,'headroom':8*1024**2-len(rt1)},oldPack=m0['cardPack'],newPack=m1['cardPack'],sourceNoIntersection=True,financeCurrentCancelSelectors=True,changedPaths=delta,unchanged404=True,archives=archives,finishedJST=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat())
 for n,v in [('base-all-blobs.json',old),('projected-all-blobs.json',new),('projection-proof.json',proof),('projected-web-manifest.json',m1)]:(D/n).write_bytes(pretty(v))
 print(json.dumps({k:proof[k]for k in ['baseCommit','baseTree','projectedTree','standalone','runtime','oldPack','newPack','finishedJST']},ensure_ascii=False))
