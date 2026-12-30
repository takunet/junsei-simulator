'use strict';
// Future official release gate. Isolated synthetic player only; never personal save or public profile.
// CARD_ROOT: exact generated Web tree OR exact reconstructed standalone directory with index.html.
// FORMAT=web|single, CARD_WIDTH=390|320|1365, CHROME_PATH optional, QA_DIR required.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),net=require('node:net'),crypto=require('node:crypto');
const root=path.resolve(process.env.CARD_ROOT||''),qa=path.resolve(process.env.QA_DIR||''),format=process.env.FORMAT||'web',w=Number(process.env.CARD_WIDTH||390),base='/junsei-simulator/',key='junsei.setouchi-card-lab.v1',save='junchan_gamble_rpg_v7';
const draw=process.env.CARD_DRAW;assert(['fixed','natural'].includes(draw));assert(process.env.CARD_ROOT&&process.env.QA_DIR&&['single','web'].includes(format));fs.mkdirSync(qa,{recursive:true});
const expected=fs.readFileSync(path.join(root,'index.html')),webManifest=format==='web'?JSON.parse(fs.readFileSync(path.join(root,'web-manifest.json'),'utf8')):null,report={format,w,draw,syntheticOnly:true,stages:[],errors:[],foreign:[]},stamp=x=>{report.stages.push({step:x,at:new Date().toISOString()});console.log(x)};
const expectedSHA=crypto.createHash('sha256').update(expected).digest('hex');assert.equal(expectedSHA,process.env.CARD_EXPECTED_DOCUMENT_SHA);if(format==='web'){assert.equal(webManifest.cardPack.sha256,'754132c6e799915deecc09defa1af9e498e932aa428120485b9de23a173e124a');assert.equal(webManifest.cardPack.bytes,1978211)}
const onlineDocuments=[],offlineDocuments=[];let hitCount=0;const nonce=crypto.randomUUID(),probe=base+'__card_qa__/'+nonce;
const server=http.createServer((req,res)=>{hitCount++;const u=new URL(req.url,'http://127.0.0.1');if(u.pathname===probe){res.writeHead(200,{'Cache-Control':'no-store'});res.end(nonce);return}
 if(!u.pathname.startsWith(base)){res.writeHead(404);res.end();return}
 const f=path.resolve(root,u.pathname.slice(base.length)||'index.html');if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 if(f===path.join(root,'index.html')&&format==='single'){
  const receipt={url:req.url,bytes:expected.length,sha256:expectedSHA,finished:false};onlineDocuments.push(receipt);
  res.on('finish',()=>{receipt.finished=true});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':expected.length,'Cache-Control':'no-store'});res.end(expected);return;
 }
 const mime={'.js':'application/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)});
const refused=port=>new Promise((resolve,reject)=>{const s=net.connect(port,'127.0.0.1');s.on('connect',()=>{s.destroy();reject(Error('origin unexpectedly available'))});s.on('error',e=>e.code==='ECONNREFUSED'?resolve(e.code):reject(e));s.setTimeout(3000,()=>{s.destroy();reject(Error('origin refused proof timed out'))})});
let b,ctx;
(async()=>{try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port,origin='http://127.0.0.1:'+port+base;
 b=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});ctx=await b.newContext({viewport:{width:w,height:w<600?844:920},hasTouch:w<600,reducedMotion:'no-preference'});
 const p=await ctx.newPage();p.setDefaultTimeout(55000);p.on('pageerror',e=>report.errors.push(String(e)));ctx.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))report.foreign.push(r.url())});
 await p.addInitScript(({save})=>{if(top!==self)return;const k=save+'::free_life_v1';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:5,gameMode:'free',day:365,walletYen:150000,lifeSavings:9500,rpg:{career:'student',credits:48,hp:93,timeSlot:0,prologueSeen:true},settings:{sound:false,bgm:false}}))},{save});
 const hit=async(f,s)=>w<600?f.locator(s).tap():f.locator(s).click(),raw=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),rawBytes=()=>p.evaluate(k=>localStorage.getItem(k),key),parent=()=>p.evaluate(()=>{const a=structuredClone(__JUN_CORE.getSave());delete a.lastSavedAt;return {walletYen:a.walletYen,lifeSavings:a.lifeSavings,day:a.day,clockMin:a.clockMin}});
 async function initial(){await p.waitForFunction(()=>window.__JUN_CORE?.mode==='free');await hit(p,'#titleContinueBtn');if(await p.locator('#wakeUpStartBtn').isVisible())await hit(p,'#wakeUpStartBtn');if(await p.locator('#rpgSubView.open').count())await hit(p,'#subViewBackBtn');}
 const home=async()=>{if(!await p.locator('#leaveRoomToTownBtn').isVisible()){await hit(p,'#navWarpBtn');await hit(p,'#locHome');await p.locator('#leaveRoomToTownBtn').waitFor()}};
 const enterHome=async()=>{await home();await hit(p,'#homeCardDisplayBtn');const f=await(await p.locator('#setouchiHomeFrame').elementHandle()).contentFrame();await f.locator('#homeOwnedCount').waitFor();return f};
 const shop=async()=>{await hit(p,'#subViewBackBtn');await hit(p,'#navWarpBtn');await hit(p,'.town-filters button:nth-child(3)');await hit(p,'#locSetouchiCards');const f=await(await p.locator('#setouchiCardFrame').elementHandle()).contentFrame();await f.locator('#cash').waitFor();return f};
 const assertHome=async(expected)=>{const f=await enterHome(),before=await rawBytes(),cnt=expected.owned.reduce((a,b)=>a+b,0);await f.getByText('所持 '+cnt+'枚 · '+expected.owned.filter(Boolean).length+'種類',{exact:true}).waitFor();for(let i=0;i<22;i++)assert.equal(await f.locator('[data-key="pack-'+i+'"]').count(),expected.owned[i]?1:0);assert.equal(await rawBytes(),before);await hit(p,'#subViewBackBtn');return true};
 async function selectPack(f){if(await f.locator('.craft').getAttribute('open')===null)await hit(f,'.craft>summary');await hit(f,'#product-azurewake');assert.match(await f.locator('#collection').textContent(),/図鑑登録 29\/150種/);assert.match(await f.locator('#quote').textContent(),/210.*R 60%.*SR 30%.*SAR 10%/);await hit(f,'#buy');await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='azurewake',key)}
 async function reveal(f){for(let i=0;i<15&&(await raw()).pending;i++){for(const s of ['#all','#tear','#next'])if(await f.locator(s).isVisible()&&await f.locator(s).isEnabled()){await hit(f,s);break}await f.waitForTimeout(180)}assert.equal((await raw()).pending,null)}
 stamp('launch own isolated save');let response=await p.goto(origin+'?mode=free',{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);
 if(format==='web')assert((await response.body()).equals(expected));
 else {
  // The 38MB single HTML may be evicted from Chromium's inspector cache.
  // Verify delivered server bytes and length, then exercise the actual Document.
  assert.equal(Number(response.headers()['content-length']),expected.length);
  assert(onlineDocuments.some(x=>x.finished&&x.bytes===expected.length&&x.sha256===expectedSHA&&x.url===base+'?mode=free'));
  report.singleOnlineExact={sha256:expectedSHA,bytes:expected.length,serverReceipts:onlineDocuments};
 }
 await initial();await home();assert.equal(await raw(),null);let f=await enterHome();await f.getByText('所持 0枚 · 0種類',{exact:true}).waitFor();assert.equal(await raw(),null);await hit(p,'#subViewBackBtn');
 stamp(draw==='fixed'?'fixed branch via controlled RNG only; not natural':'native RNG with no override');f=await shop();const beforePurchase=await parent();
 if(draw==='fixed')await f.evaluate(()=>{const native=crypto.getRandomValues.bind(crypto);const xs=[0,6,9];crypto.getRandomValues=a=>{if(xs.length){a[0]=xs.shift();return a}return native(a)}});
 await selectPack(f);assert.deepEqual(await parent(),beforePurchase);const pending=await raw(),ids=pending.pending.ids;
 assert.equal(ids.length,3);assert(ids.every(i=>i>=19&&i<=21));if(draw==='fixed')assert.deepEqual(ids,[19,20,21]);report.purchasePending=pending;
 assert.equal(pending.cash,2790);assert.equal(pending.owned.length,22);assert.equal(pending.owned.slice(0,19).reduce((a,b)=>a+b,0),0);await hit(p,'#subViewBackBtn');await home();f=await shop();assert.deepEqual(await raw(),pending);const beforeReveal=await parent();await reveal(f);assert.deepEqual(await parent(),beforeReveal);const owned=await raw(),counts=[19,20,21].map(i=>ids.filter(a=>a===i).length);assert.deepEqual(owned.owned.slice(19),counts);assert.equal(owned.appraisal.items.length,3);assert.equal(new Set(owned.appraisal.items.map(x=>x.id)).size,3);assert.deepEqual(owned.appraisal.items.map(x=>x.card),ids);await hit(p,'#subViewBackBtn');await assertHome(owned);report.homeBeforeSale={count:3,kinds:counts.filter(Boolean).length,items:owned.appraisal.items};
 stamp('actual artwork view, enlargement, and appraisal sale');f=await enterHome();for(const i of new Set(ids)){await hit(f,'[data-key="pack-'+i+'"]');assert(await f.locator('#front svg image').evaluate(async im=>{const img=new Image();img.src=im.getAttribute('href');await img.decode();return img.naturalWidth>=620&&img.naturalHeight>=670}));await hit(f,'#zoomCurrent');assert(await f.locator('#artDialog').evaluate(d=>d.open));if(w===390)await p.screenshot({path:path.join(qa,'new-card-'+draw+'-'+format+'-'+i+'.png')});await hit(f,'#artClose')}await hit(p,'#subViewBackBtn');
 f=await shop();const beforeSale=await parent();await hit(f,'#hop-appraise');const soldItem=draw==='fixed'?owned.appraisal.items.find(x=>x.card===21):owned.appraisal.items[0],sold=soldItem.id;await f.locator('#salesSelect').selectOption(sold);await hit(f,'#salesQuote');await hit(f,'#salesConfirm');await f.waitForFunction(({k,id})=>!JSON.parse(localStorage.getItem(k)).appraisal.items.some(x=>x.id===id),{k:key,id:sold});const remaining=await raw();assert.deepEqual(await parent(),beforeSale);assert.deepEqual(remaining.appraisal.items,owned.appraisal.items.filter(x=>x.id!==sold));const wanted=counts.slice();wanted[soldItem.card-19]--;assert.deepEqual(remaining.owned.slice(19),wanted);assert.equal(remaining.cash,2790+[30,46,54][soldItem.card-19]);assert.equal(remaining.owned.reduce((a,b)=>a+b,0),2);assert.equal(await f.locator('#salesSelect').locator('option').evaluateAll((xs,id)=>xs.some(x=>x.value===id),sold),false);await hit(p,'#subViewBackBtn');await assertHome(remaining);report.homeAfterSale={count:2,kinds:wanted.filter(Boolean).length,items:remaining.appraisal.items};report.sold=soldItem;report.ownBeforeAfter=[owned,remaining];
 stamp('true disconnected origin, offline restoration');const beforeParent=await parent(),beforeRaw=await rawBytes(),prior=await p.evaluate(url=>fetch(url,{cache:'no-store'}).then(x=>x.text()),'http://127.0.0.1:'+port+probe);assert.equal(prior,nonce);
 if(format==='web'){
  const scripts=Object.keys(webManifest.generated).filter(n=>n.startsWith('assets/jun-web/')&&n.endsWith('.js')),parts=webManifest.cardPack.chunks.map(x=>x.path),expectedURLs=['index.html','junsei-simulator.html','manifest.webmanifest','icon-192.png','icon-512.png',...scripts,...parts].map(x=>new URL(origin+x).href).sort();
  assert.equal(parts.length,2);assert(expectedURLs.length===5+scripts.length+2);report.expectedCacheEntries=expectedURLs.length;report.expectedScriptCount=scripts.length;
  const exact=webManifest.cardPack.chunks.map(x=>({url:origin+x.path,bytes:x.bytes,sha:x.sha256}));
  const read=()=>p.evaluate(async({expectedURLs,exact})=>{
   const reg=await navigator.serviceWorker.getRegistration(),active=reg?.active?.state??null,controller=navigator.serviceWorker.controller?.state??null,names=(await caches.keys()).filter(x=>x.startsWith('junsei-web:'));
   if(names.length!==1)return {active,controller,names,cacheName:null,keys:0,exactURLs:false,parts:[]};
   const cache=await caches.open(names[0]),stored=await cache.keys(),keys=stored.map(x=>x.url).sort(),parts=await Promise.all(exact.map(async x=>{
    const requests=stored.filter(r=>r.url===x.url);if(requests.length!==1)return {url:x.url,keyCount:requests.length};
    const response=await cache.match(requests[0],{ignoreVary:true,ignoreSearch:false,ignoreMethod:false});if(!response)return {url:x.url,keyCount:1,missing:true};
    const data=await response.arrayBuffer(),sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
    return {url:x.url,keyCount:1,bytes:data.byteLength,sha};
   }));
   return {active,controller,names,cacheName:names[0],keys:keys.length,exactURLs:JSON.stringify(keys)===JSON.stringify(expectedURLs),parts};
  },{expectedURLs,exact});
  report.cacheReadyTrace=[];let ready=false,last,prev;const t0=Date.now();
  do{
   last=await read();const text=JSON.stringify(last);
   if(text!==prev){report.cacheReadyTrace.push({at:new Date().toISOString(),elapsedMs:Date.now()-t0,...last});prev=text;}
   ready=last.active==='activated'&&last.controller==='activated'&&last.names.length===1&&last.exactURLs&&last.keys===expectedURLs.length&&last.parts.length===exact.length&&last.parts.every((v,i)=>v.keyCount===1&&v.url===exact[i].url&&v.bytes===exact[i].bytes&&v.sha===exact[i].sha);
   if(ready)break;await p.waitForTimeout(250);
  }while(Date.now()-t0<55000);
  assert(ready,'installed exact SW two-part cache did not settle');report.cacheReady=last;
 }
 else await ctx.route(origin+'?mode=free',async r=>{
  const receipt={url:r.request().url(),bytes:expected.length,sha256:expectedSHA,finished:false};offlineDocuments.push(receipt);
  await r.fulfill({body:expected,contentType:'text/html',headers:{'content-length':String(expected.length),'cache-control':'no-store'}});receipt.finished=true;
 });
 await new Promise((res,rej)=>{server.close(e=>e?rej(e):res());server.closeAllConnections()});report.preRefused=await refused(port);const offlineHits=hitCount;await ctx.setOffline(true);
 const noncached=()=>p.evaluate(async url=>{try{await fetch(url,{cache:'no-store'});return false}catch(e){return e.name==='TypeError'}},'http://127.0.0.1:'+port+probe);assert(await noncached());const responses=[];p.on('response',r=>responses.push({url:r.url(),type:r.request().resourceType(),status:r.status(),sw:r.fromServiceWorker()}));response=await p.goto(origin+'?mode=free',{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);
 if(format==='web'){assert((await response.body()).equals(expected));assert(response.fromServiceWorker())}
 else{assert(!response.fromServiceWorker());assert.equal(Number(response.headers()['content-length']),expected.length);
  assert.equal(offlineDocuments.length,1);assert(offlineDocuments[0].finished&&offlineDocuments[0].bytes===expected.length&&offlineDocuments[0].sha256===expectedSHA);
  report.singleOfflineExact={sha256:expectedSHA,bytes:expected.length,routeReceipts:offlineDocuments};
 }
 await initial();await assertHome(remaining);assert.deepEqual(await raw(),remaining);assert.equal(await rawBytes(),beforeRaw);f=await shop();await f.locator('#cash').waitFor();assert.deepEqual(await raw(),remaining);assert.equal(await rawBytes(),beforeRaw);await hit(p,'#subViewBackBtn');assert.equal((await parent()).walletYen,beforeParent.walletYen);assert.equal((await parent()).lifeSavings,beforeParent.lifeSavings);assert(await noncached());report.afterRefused=await refused(port);assert.equal(hitCount,offlineHits);
 const scripts=responses.filter(x=>x.type==='script');assert.equal(scripts.length,format==='web'?report.expectedScriptCount:0);if(format==='web'){assert(scripts.every(x=>x.sw&&x.status===200));const partURLs=webManifest.cardPack.chunks.map(x=>origin+x.path);const delivered=responses.filter(x=>partURLs.includes(x.url));assert.equal(partURLs.length,2);assert(delivered.every(x=>x.sw&&x.status===200));for(const url of partURLs)assert(delivered.filter(x=>x.url===url).length>=2,'each distinct card part must be supplied by SW twice');report.offlinePartResponses=delivered.length;report.offlinePartByURL=Object.fromEntries(partURLs.map(url=>[url,delivered.filter(x=>x.url===url).length]));}report.navigatorOnline=await p.evaluate(()=>navigator.onLine);report.responses=responses;report.owned=remaining.owned;assert.deepEqual(report.errors,[]);assert.deepEqual(report.foreign,[]);report.pass=true;
 }catch(e){report.pass=false;report.failure=String(e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(path.join(qa,'expansion-'+draw+'-'+format+'-'+w+'.json'),JSON.stringify(report,null,2));if(ctx)await ctx.close();if(b)await b.close();if(server.listening){server.closeAllConnections();server.close()}}})();
