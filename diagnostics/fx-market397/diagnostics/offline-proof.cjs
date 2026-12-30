'use strict';
const crypto=require('node:crypto'),http=require('node:http'),net=require('node:net'),assert=require('node:assert/strict');


// Disconnect the loopback fixture itself. Browser network-emulation and the
// navigator flag remain separate observations, not evidence for host absence.
const HOST='127.0.0.1';
const stamp=()=>new Date().toISOString();
async function closeOrigin(server){
 const address=server.address();assert(address&&address.address===HOST&&address.port>0);
 await new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();});
 assert.equal(server.listening,false);
 return {host:HOST,port:address.port,closedAt:stamp()};
}
async function tcpReceipt(port){
 assert(Number.isInteger(port)&&port>0&&port<=65535);
 return new Promise(resolve=>{
  const socket=net.createConnection({host:HOST,port}),finish=code=>{
   socket.removeAllListeners();socket.destroy();resolve({host:HOST,port,at:stamp(),code});
  };
  socket.setTimeout(3000,()=>finish('TIMEOUT'));socket.once('connect',()=>finish('CONNECTED'));
  socket.once('error',e=>finish(e.code||'UNKNOWN_ERROR'));
 });
}
async function reopenOrigin(server,port){
 assert.equal(server.listening,false);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,HOST,()=>{server.off('error',reject);resolve();});});
 const address=server.address();assert.equal(address.address,HOST);assert.equal(address.port,port);
 return {host:HOST,port,openedAt:stamp()};
}
function originProof(n){
 const o=n?.originOff;if(!o)return false;
 let u;try{u=new URL(n.online.url);}catch{return false;}
 const p=Number(u.port),s=o.stopped,a=o.before,b=o.after,r=o.reopened;
 if(!(u.hostname===HOST&&p>0&&[s,a,b,r].every(t=>t?.host===HOST&&t.port===p)))return false;
 if(a.code!=='ECONNREFUSED'||b.code!=='ECONNREFUSED')return false;
 const times=[n.online.at,s.closedAt,a.at,n.beforeReload?.at,n.afterReload?.at,b.at,r.openedAt,n.health?.receivedAt].map(Date.parse);
 return times.every((t,i)=>Number.isFinite(t)&&(i===0||t>=times[i-1]));
}

function createNetworkProbe(scope){
 const nonce=crypto.randomUUID(),probePath=scope+'__qa_network_probe/'+nonce,body='library-diagnostic:'+nonce,hits=[];
 const observe=(req)=>hits.push({at:new Date().toISOString(),method:req.method,url:req.url});
 function handle(req,res){
  if(req.method!=='GET'||req.url!==probePath)return false;
  res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store, max-age=0','Pragma':'no-cache'});
  res.end(body);return true;
 }
 async function measure(page,origin,stage){
  const url=new URL(probePath,origin).href,from=hits.length,events=[];
  const request=r=>{if(r.url()===url)events.push({event:'request',resource:r.resourceType()});};
  const response=r=>{if(r.url()===url)events.push({event:'response',status:r.status(),fromSW:r.fromServiceWorker()});};
  const failed=r=>{if(r.url()===url)events.push({event:'requestfailed',failure:r.failure()});};
  page.on('request',request);page.on('response',response);page.on('requestfailed',failed);
  let pageResult;
  try{
   pageResult=await page.evaluate(async url=>{
    const cached=async()=>!!(await caches.match(url));
    const result={onlineAtStart:navigator.onLine,cacheBefore:await cached()};
    try{
     const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
     result.fetch={resolved:true,status:r.status,body:await r.text(),cacheControl:r.headers.get('cache-control')};
    }catch(e){result.fetch={resolved:false,name:e.name,message:String(e.message)};}
    result.cacheAfter=await cached();result.onlineAtEnd=navigator.onLine;return result;
   },url);
   await page.waitForTimeout(75); // allow passive requestfailed/response observations to settle
  }finally{page.off('request',request);page.off('response',response);page.off('requestfailed',failed);}
  return {stage,url,at:new Date().toISOString(),...pageResult,events,serverHits:hits.slice(from)};
 }
 function health(origin){
  const url=new URL(probePath,origin).href,from=hits.length;
  return new Promise((resolve,reject)=>{
   const req=http.get(url,{agent:false,headers:{'Cache-Control':'no-store'}},r=>{
    let data='';r.setEncoding('utf8');r.on('data',s=>data+=s);r.on('end',()=>resolve({status:r.statusCode,body:data,serverHits:hits.slice(from),receivedAt:stamp()}));r.on('error',reject);
   });req.setTimeout(5000,()=>req.destroy(Error('Node server health timeout')));req.on('error',reject);
  });
 }
 const proofOnline=x=>onlineProof(x,probePath,body);
 const proofOffline=offlineProof;
 const proofHealth=x=>healthProof(x,probePath,body);
 return {nonce,probePath,observe,handle,measure,health,proofOnline,proofOffline,proofHealth,allHits:()=>hits.slice(),hitCount:()=>hits.length};
}
function hitMatches(x,probePath){return x.method==='GET'&&x.url===probePath;}
function onlineProof(x,probePath,body){
 return !!x&&x.cacheBefore===false&&x.cacheAfter===false&&x.fetch?.resolved===true&&x.fetch.status===200&&x.fetch.body===body&&/no-store/.test(x.fetch.cacheControl??'')&&Array.isArray(x.serverHits)&&x.serverHits.filter(y=>hitMatches(y,probePath)).length===1&&Array.isArray(x.events)&&x.events.some(y=>y.event==='request'&&y.resource==='fetch')&&x.events.some(y=>y.event==='response'&&y.status===200&&y.fromSW===false)&&!x.events.some(y=>y.event==='requestfailed');
}
function offlineProof(x){
 return !!x&&x.cacheBefore===false&&x.cacheAfter===false&&x.fetch?.resolved===false&&x.fetch.name==='TypeError'&&Array.isArray(x.serverHits)&&x.serverHits.length===0&&Array.isArray(x.events)&&x.events.some(y=>y.event==='request'&&y.resource==='fetch')&&!x.events.some(y=>y.event==='response')&&x.events.some(y=>y.event==='requestfailed'&&/^net::ERR_(INTERNET_DISCONNECTED|NETWORK_CHANGED|ADDRESS_UNREACHABLE|CONNECTION_REFUSED|CONNECTION_RESET|FAILED)$/.test(y.failure?.errorText??''));
}
function healthProof(x,probePath,body){
 return !!x&&x.status===200&&x.body===body&&Array.isArray(x.serverHits)&&x.serverHits.filter(y=>hitMatches(y,probePath)).length===1;
}
// Exact current distribution inventory and concrete transport proof. No reliance
// on navigator.onLine alone; retain its observed value and original R4 miss.
const fs=require('node:fs'),A=assert;
async function cachedInventory(page,scope,expected){
 return page.evaluate(async({scope,expected})=>{const names=(await caches.keys()).filter(x=>x.startsWith('junsei-web:'+new URL(scope).pathname+':'));const reg=await navigator.serviceWorker.getRegistration(location.href);if(names.length!==1)return {names,urls:[],controller:navigator.serviceWorker.controller?.state,active:reg?.active?.state};const c=await caches.open(names[0]);return {names,urls:(await c.keys()).map(x=>x.url).sort(),controller:navigator.serviceWorker.controller?.state,active:reg?.active?.state,scope:reg?.scope}}, {scope,expected});
}
async function offlineMarket({p,ctx,url,origin,offline,saved,gameRoot,report,check}){
 const {server,probe}=offline,scope=origin+'/on/web/',s=fs.readFileSync(gameRoot+'/on/web-verified/service-worker.js','utf8'),files=JSON.parse(/^const FILES=(\[[^\n]+\]);$/m.exec(s)[1]),expected=files.map(x=>new URL(x,scope).href).sort(),port=Number(new URL(origin).port),receipts={priorR4NavigatorFlag:false,mechanism:'actual origin closed + TCP ECONNREFUSED before/after, ctx and CDP offline, uncached nonce actual failed network, SW offline reload',expectedFiles:expected.length};
 report.networkReceipts=receipts;
 const checkCache=inv=>{A.equal(inv.names.length,1);A.equal(inv.controller,'activated');A.equal(inv.active,'activated');A.equal(inv.scope,scope);A.deepEqual(inv.urls,expected)};
 receipts.cacheBefore=await cachedInventory(p,scope,expected);checkCache(receipts.cacheBefore);
 receipts.online=await probe.measure(p,origin,'online-control');A.ok(probe.proofOnline(receipts.online),'online nonce must be uncached, server 200 exactly once');
 let cd,closed=false,emulated=false;const responses=[];const onResponse=r=>{if(r.url()===url&&r.request().resourceType()==='document')responses.push({url:r.url(),status:r.status(),fromSW:r.fromServiceWorker()})};p.on('response',onResponse);
 try{
  receipts.stopped=await closeOrigin(server);closed=true;receipts.offlineStartIndex=probe.hitCount();
  receipts.beforeTCP=await tcpReceipt(port);A.equal(receipts.beforeTCP.code,'ECONNREFUSED');
  await ctx.setOffline(true);emulated=true;cd=await ctx.newCDPSession(p);await cd.send('Network.enable');await cd.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});receipts.offlineCommands={context:true,cdp:true};
  receipts.beforeReload=await probe.measure(p,origin,'actual-origin-stopped-before-reload');A.ok(probe.proofOffline(receipts.beforeReload),'uncached nonce must reject before actual offline reload');
  receipts.game=await check();A.ok(receipts.game.offlineLiveAdvance>=3&&receipts.game.offlineQuotesExact&&receipts.game.reloadedExactV5,'continued natural ticks and exact V5 reload');
  receipts.afterReload=await probe.measure(p,origin,'actual-origin-stopped-after-reload');A.ok(probe.proofOffline(receipts.afterReload),'uncached nonce must reject after SW reload');
  receipts.cacheAfter=await cachedInventory(p,scope,expected);checkCache(receipts.cacheAfter);
  receipts.navigation=responses.slice();A.ok(responses.some(x=>x.status===200&&x.fromSW),'actual offline document response must be SW 200');
  receipts.afterTCP=await tcpReceipt(port);A.equal(receipts.afterTCP.code,'ECONNREFUSED');receipts.offlineEndIndex=probe.hitCount();receipts.offlineServerRequests=probe.allHits().slice(receipts.offlineStartIndex,receipts.offlineEndIndex);A.equal(receipts.offlineServerRequests.length,0);
  receipts.navigatorFlagObserved=await p.evaluate(()=>navigator.onLine===false);receipts.navigatorFlagIndependentOfTransport=true;
 }finally{
  p.off('response',onResponse);
  if(closed){receipts.reopened=await reopenOrigin(server,port);closed=false}
  if(cd){await cd.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await cd.detach()}
  if(emulated)await ctx.setOffline(false);
 }
 receipts.health=await probe.health(origin);A.ok(probe.proofHealth(receipts.health),'reopened same origin nonce health');receipts.pass=true;
 return {...receipts.game,actualNavigatorOffline:receipts.navigatorFlagObserved,networkProof:receipts};
}
module.exports={createNetworkProbe,offlineMarket,closeOrigin,tcpReceipt,reopenOrigin,onlineProof,offlineProof,healthProof};
