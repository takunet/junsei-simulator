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
function evaluateNetworkProof(n){
 return !!n&&originProof(n)&&n.onlineProof===true&&n.beforeReloadProof===true&&n.afterReloadProof===true&&n.healthProof===true&&Number.isInteger(n.offlineServerHits)&&n.offlineServerHits===0&&n.reloadStatus===200&&n.reloadFromSW===true&&n.cache40Before===true&&n.cache40After===true;
}
// Recompute from raw receipts instead of trusting summary booleans.
function verifyNetworkEvidence(n,hits){
 if(!n||!Array.isArray(hits)||!evaluateNetworkProof(n))return false;
 const match=/^\/junsei-simulator\/__qa_network_probe\/([a-f0-9-]{36})$/.exec(n.probePath??'');if(!match)return false;
 const body='library-diagnostic:'+match[1],url=n.online?.url;
 if(!url||n.beforeReload?.url!==url||n.afterReload?.url!==url)return false;
 try{const u=new URL(url);if(u.pathname!==n.probePath||u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.search)return false;}catch(_){return false;}
 if(!onlineProof(n.online,n.probePath,body)||!offlineProof(n.beforeReload)||!offlineProof(n.afterReload)||!healthProof(n.health,n.probePath,body))return false;
 if(!Number.isInteger(n.offlineStartIndex)||!Number.isInteger(n.offlineEndIndex)||n.offlineStartIndex<1||n.offlineEndIndex!==n.offlineStartIndex||n.offlineEndIndex>=hits.length||n.offlineServerRequests?.length!==0)return false;
 const before=hits.slice(0,n.offlineStartIndex),after=hits.slice(n.offlineEndIndex);
 if(before.filter(x=>hitMatches(x,n.probePath)).length!==1||after.length!==1||after.filter(x=>hitMatches(x,n.probePath)).length!==1)return false;
 if(n.cacheAfterReload?.controller!=='activated'||n.cacheAfterReload?.active!=='activated'||n.cacheAfterReload?.count!==40)return false;
 return true;
}
module.exports={closeOrigin,tcpReceipt,reopenOrigin,originProof,createNetworkProbe,evaluateNetworkProof,verifyNetworkEvidence};
