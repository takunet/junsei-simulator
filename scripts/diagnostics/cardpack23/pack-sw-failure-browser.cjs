'use strict';
// Real Service Worker cache, two distinct verified pack chunks, isolated synthetic player only.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const r=path.resolve(process.env.CARD_ROOT||''),qa=path.resolve(process.env.QA_DIR||''),key='junsei.setouchi-card-lab.v1',save='junchan_gamble_rpg_v7',base='/junsei-simulator/';
assert(process.env.CARD_ROOT&&process.env.QA_DIR);fs.mkdirSync(qa,{recursive:true});
const manifest=JSON.parse(fs.readFileSync(path.join(r,'web-manifest.json'),'utf8')),pack=manifest.cardPack;
assert.equal(pack.chunks.length,2);const parts=pack.chunks.map(x=>({...x,buf:fs.readFileSync(path.join(r,x.path))})),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const x of parts){assert.equal(x.buf.length,x.bytes);assert.equal(sha(x.buf),x.sha256)}
const doc=Buffer.concat(parts.map(x=>x.buf));assert.equal(doc.length,pack.bytes);assert.equal(sha(doc),pack.sha256);
const core=doc.toString('utf8').match(/<script data-setouchi-core>([\s\S]*?)<\/script>/)[1],lab=vm.runInNewContext(core+'\nCardLab',{crypto:crypto.webcrypto});
let old=lab.fresh();const p0=lab.buy(old,'tidelight');old=lab.reveal(p0,p0.pending.id,true).state;
const seeded=lab.serialize(old);assert.equal(JSON.parse(seeded).owned.length,13);const kinds=old.owned.filter(Boolean).length;
const refused=port=>new Promise((resolve,reject)=>{const s=net.connect(port,'127.0.0.1');s.on('connect',()=>{s.destroy();reject(Error('origin unexpectedly available'))});s.on('error',e=>e.code==='ECONNREFUSED'?resolve(e.code):reject(e));s.setTimeout(3000,()=>{s.destroy();reject(Error('origin refused proof timed out'))})});
const stop=server=>new Promise((ok,fail)=>{server.close(e=>e?fail(e):ok());server.closeAllConnections()});
const listen=(server,port=0)=>new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',fail);ok()})});
const faults=['missing-second-cache-part','same-length-corrupt-second-cache-part'],faultSelected=process.env.PACK_FAULT;assert(faults.includes(faultSelected));const rows=[];let b,server;const report={syntheticOnly:true,rows,cacheObservations:[],readinessTrace:[],legacyAsyncWaitTrace:[]};
const mkServer=probe=>{const hits=[];const s=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');hits.push(req.url);
 if(u.pathname===probe){res.writeHead(200,{'Cache-Control':'no-store'});res.end('probe');return}
 if(!u.pathname.startsWith(base)){res.writeHead(404);res.end();return}
 const f=path.resolve(r,u.pathname.slice(base.length)||'index.html');if(!f.startsWith(r+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 const mime={'.js':'application/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)});
 return{s,hits}
};
(async()=>{try{
 b=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 for(const fault of [faultSelected]){
  const probe=base+'__card_qa__/'+crypto.randomUUID(),srv=mkServer(probe);server=srv.s;await listen(server);const port=server.address().port,origin='http://127.0.0.1:'+port+base,probeURL='http://127.0.0.1:'+port+probe;
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'allow'}),p=await c.newPage();p.setDefaultTimeout(55000);const errors=[],foreign=[],responses=[],failed=[];
  p.on('pageerror',e=>errors.push(String(e)));p.on('crash',()=>errors.push('renderer crash'));c.on('request',q=>{if(/^https?:/.test(q.url())&&!q.url().startsWith(origin))foreign.push(q.url())});
  const urls=parts.map(x=>origin+x.path);p.on('response',x=>{if(urls.includes(x.url()))responses.push({url:x.url(),status:x.status(),sw:x.fromServiceWorker()})});p.on('requestfailed',x=>{if(urls.includes(x.url()))failed.push({url:x.url(),error:x.failure()?.errorText})});
  await p.addInitScript(({k,s,seeded})=>{if(top!==self)return;if(!localStorage.getItem(k))localStorage.setItem(k,seeded);const sk=s+'::free_life_v1';if(!localStorage.getItem(sk))localStorage.setItem(sk,JSON.stringify({version:5,gameMode:'free',day:365,walletYen:150000,lifeSavings:9500,rpg:{career:'student',credits:48,hp:93,timeSlot:0,prologueSeen:true},settings:{sound:false,bgm:false}}))},{k:key,s:save,seeded});
  await p.goto(origin+'?mode=free',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>__JUN_CORE?.mode==='free');
  const scripts=Object.keys(manifest.generated).filter(n=>n.startsWith('assets/jun-web/')&&n.endsWith('.js')),expectedURLs=['index.html','junsei-simulator.html','manifest.webmanifest','icon-192.png','icon-512.png',...scripts,...parts.map(x=>x.path)].map(x=>origin+x).sort();
  assert.equal(expectedURLs.length,42);
  // Measure the superseded gate once. In Playwright 1.62.1 the async predicate
  // returns a truthy Promise, so the wait can finish with resolved false.
  const legacy=await p.waitForFunction(async expected=>{const reg=await navigator.serviceWorker.getRegistration();if(reg?.active?.state!=='activated'||navigator.serviceWorker.controller?.state!=='activated')return false;for(const k of (await caches.keys()).filter(x=>x.startsWith('junsei-web:'))){const a=(await(await caches.open(k)).keys()).map(x=>x.url).sort();if(JSON.stringify(a)===JSON.stringify(expected))return true}return false},expectedURLs);
  const legacyValue=await legacy.jsonValue();await legacy.dispose();report.legacyAsyncWaitTrace.push({fault,at:new Date().toISOString(),resolvedValue:legacyValue});
  const exact=parts.map(x=>({bytes:x.bytes,sha:x.sha256}));
  // Awaited page.evaluate: controller, selected cache, all keys, the two exact
  // stored Requests and both full hashes are read together, never as a truthy Promise.
  const readCache=()=>p.evaluate(async({urls,expected})=>{
   const reg=await navigator.serviceWorker.getRegistration(),active=reg?.active?.state??null,controller=navigator.serviceWorker.controller?.state??null,cacheNames=(await caches.keys()).filter(x=>x.startsWith('junsei-web:'));
   if(cacheNames.length!==1)return{active,controller,cacheNames,cacheName:null,keys:[],exactURLs:false,obs:[]};
   const cacheName=cacheNames[0],cache=await caches.open(cacheName),stored=await cache.keys(),keys=stored.map(x=>x.url).sort(),options={ignoreVary:true,ignoreSearch:false,ignoreMethod:false};
   const obs=await Promise.all(urls.map(async u=>{const requests=stored.filter(x=>x.url===u);if(requests.length!==1)return{url:u,keyCount:requests.length};const req=requests[0],direct=await cache.match(u),storedDefault=await cache.match(req),h=await cache.match(req,options),lookup={urlDefault:!!direct,storedRequestDefault:!!storedDefault,storedRequestIgnoreVary:!!h},request={url:req.url,method:req.method,mode:req.mode,credentials:req.credentials,integrity:req.integrity};if(!h)return{url:u,keyCount:1,request,lookup,matchMissing:true};
    const data=await h.arrayBuffer(),sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');return{url:u,keyCount:1,request,lookup,vary:h.headers.get('vary'),bytes:data.byteLength,sha}}));
   return{active,controller,cacheNames,cacheName,keys,exactURLs:JSON.stringify(keys)===JSON.stringify(expected),obs};
  },{urls,expected:expectedURLs});
  const bytesOf=x=>x.obs.map(v=>v.keyCount===0?null:{bytes:v.bytes,sha:v.sha});
  const readSnapshot=async phase=>{const x=await readCache();report.cacheObservations.push({fault,phase,at:new Date().toISOString(),...x});assert.equal(x.cacheNames.length,1);for(const v of x.obs){assert(v.keyCount<=1,'cache URL keys must be unambiguous');assert(!v.matchMissing,'stored exact Request could not be read: '+v.url)}return x};
  const waitReady=async(phase,cacheName)=>{
   const start=Date.now();let last,previous;
   do{
    const x=await readCache();last=x;
    const brief={active:x.active,controller:x.controller,cacheNames:x.cacheNames,cacheName:x.cacheName,keys:x.keys.length,exactURLs:x.exactURLs,obs:x.obs};
    const snapshot=JSON.stringify(brief);if(snapshot!==previous){report.readinessTrace.push({fault,phase,at:new Date().toISOString(),elapsedMs:Date.now()-start,...brief});previous=snapshot}
    if(x.active==='activated'&&x.controller==='activated'&&x.cacheNames.length===1&&(!cacheName||x.cacheName===cacheName)&&x.exactURLs&&x.keys.length===42&&x.obs.length===2&&x.obs.every(o=>o.keyCount===1&&!o.matchMissing)&&JSON.stringify(bytesOf(x))===JSON.stringify(exact)){
     report.cacheObservations.push({fault,phase,at:new Date().toISOString(),elapsedMs:Date.now()-start,...x});return x;
    }
    await p.waitForTimeout(250);
   }while(Date.now()-start<55000);
   report.cacheObservations.push({fault,phase,at:new Date().toISOString(),elapsedMs:Date.now()-start,...last});throw Error('real SW and both exact cached parts not ready: '+phase);
  };
  const initial=await waitReady('initial'),cacheName=initial.cacheName;
  assert.deepEqual(bytesOf(initial),exact);
  const click=q=>p.locator(q).tap(),raw=()=>p.evaluate(k=>localStorage.getItem(k),key),funds=()=>p.evaluate(()=>[__JUN_CORE.getSave().walletYen,__JUN_CORE.getSave().lifeSavings]);
  await click('#titleContinueBtn');if(await p.locator('#wakeUpStartBtn').isVisible())await click('#wakeUpStartBtn');if(await p.locator('#rpgSubView.open').count())await click('#subViewBackBtn');if(!await p.locator('#leaveRoomToTownBtn').isVisible()){await click('#navWarpBtn');await click('#locHome');await p.locator('#leaveRoomToTownBtn').waitFor()}
  const before=await funds();assert.equal(await raw(),seeded);
  // Alter only the second real, installed cache item, before the first card entry.
  await p.evaluate(async({url,fault})=>{const cache=await caches.open((await caches.keys()).find(x=>x.startsWith('junsei-web:'))),entries=(await cache.keys()).filter(x=>x.url===url);if(entries.length!==1)throw Error('expected one exact second cache Request');const req=entries[0],options={ignoreVary:true,ignoreSearch:false,ignoreMethod:false};
   if(fault.startsWith('missing')){if(!await cache.delete(req,options))throw Error('not removed')}else{const res=await cache.match(req,options);if(!res)throw Error('exact second cached response unavailable');const b=new Uint8Array(await res.arrayBuffer());b[15]^=1;await cache.put(req,new Response(b,{status:200,headers:{'Content-Type':'application/octet-stream'}}))}},{url:urls[1],fault});
  const poisonState=await readSnapshot('fault-injected');assert.equal(poisonState.cacheName,cacheName);assert.equal(poisonState.active,'activated');assert.equal(poisonState.controller,'activated');const poisoned=bytesOf(poisonState);assert.deepEqual(poisoned[0],exact[0]);if(fault.startsWith('missing')){assert.equal(poisoned[1],null);assert.deepEqual(poisonState.keys,expectedURLs.filter(x=>x!==urls[1]));}else{assert.deepEqual(poisonState.keys,expectedURLs);assert.equal(poisoned[1].bytes,exact[1].bytes);assert.notEqual(poisoned[1].sha,exact[1].sha)}
  assert.equal(await p.evaluate(u=>fetch(u,{cache:'no-store'}).then(x=>x.text()),probeURL),'probe');
  await stop(server);const refusal=await refused(port),hitCount=srv.hits.length;await c.setOffline(true);
  const noncache=()=>p.evaluate(async u=>{try{await fetch(u,{cache:'no-store'});return false}catch(e){return e.name==='TypeError'}},probeURL);
  assert(await noncache());responses.length=0;failed.length=0;
  await click('#homeCardDisplayBtn');await p.getByRole('button',{name:'カード原画を再読み込み'}).waitFor({state:'visible'});
  assert.equal(await p.locator('#setouchiHomeFrame').count(),0);assert.equal(await raw(),seeded);assert.deepEqual(await funds(),before);
  assert(responses.some(x=>x.url===urls[0]&&x.sw&&x.status===200),'first valid chunk was actually supplied by SW');
  if(fault.startsWith('missing'))assert(failed.some(x=>x.url===urls[1]),'request for missing second chunk failed');else assert(responses.some(x=>x.url===urls[1]&&x.sw&&x.status===200),'corrupt second chunk was actually supplied by SW');
  const offlineResponses=responses.slice(),offlineFailures=failed.slice();
  await click('#subViewBackBtn');await p.locator('#homeCardDisplayBtn').waitFor({state:'visible'});assert.equal(await raw(),seeded);assert(await noncache());const refusalAfter=await refused(port);assert.equal(srv.hits.length,hitCount);
  // Re-enter while still offline; then restore origin and use the app's explicit retry.
  await click('#homeCardDisplayBtn');await p.getByRole('button',{name:'カード原画を再読み込み'}).waitFor();
  await listen(server,port);await c.setOffline(false);assert.equal(await p.evaluate(u=>fetch(u,{cache:'no-store'}).then(x=>x.text()),probeURL),'probe');const afterOnline=srv.hits.length;
  await p.getByRole('button',{name:'カード原画を再読み込み'}).tap();const frame=await(await p.locator('#setouchiHomeFrame').elementHandle()).contentFrame();
  await frame.getByText('所持 3枚 · '+kinds+'種類',{exact:true}).waitFor();assert.equal(await raw(),seeded);const restored=await waitReady('after-retry',cacheName);assert.deepEqual(bytesOf(restored),exact);
  assert(srv.hits.slice(afterOnline).some(x=>x.startsWith(base+parts[1].path)),'second chunk was reacquired from real origin on explicit retry');
  await click('#subViewBackBtn');assert.deepEqual(await funds(),before);assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
  rows.push({fault,expectedCacheEntries:expectedURLs.length,exact,poisoned,preRefused:refusal,afterRefused:refusalAfter,offlineResponses,offlineFailures,exactLegacy13RawUnchanged:true,gameStarted:true,iframeAbsentOnFailure:true,retryRecovered:true,restoredCacheBothExact:true,errors,foreign});console.log(fault,'pass');await c.close();await stop(server);server=null;
 }
 report.pass=true;
 }catch(e){report.pass=false;report.error=String(e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(path.join(qa,'pack-sw-'+faultSelected+'.json'),JSON.stringify(report,null,2));if(b)await b.close();if(server?.listening){server.closeAllConnections();server.close()}}})();
