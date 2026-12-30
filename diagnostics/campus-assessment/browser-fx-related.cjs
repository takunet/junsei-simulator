'use strict';
// Proposed diagnostic only; no runner was started in this task.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright');
const cfg=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=path.resolve(cfg.out);
fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),builds={};
for(const key of ['old','next']){
 const p=cfg[key],single=fs.readFileSync(p.single),dir=path.resolve(p.web),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),manifest=JSON.parse(raw);
 assert.equal(sha(single),manifest.offlineSha256);assert.equal(sha(raw),p.manifestSHA);
 const allow=new Map(Object.entries({...manifest.generated,...manifest.staticFiles}));allow.set('web-manifest.json',{sha256:sha(raw),bytes:raw.length});
 for(const [n,e] of allow){const f=path.resolve(dir,n);assert(f.startsWith(dir+path.sep));const b=fs.readFileSync(f);assert.equal(b.length,e.bytes,n);assert.equal(sha(b),e.sha256,n);}
 builds[key]={single,dir,allow,manifest};
}
const mime=n=>({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json','.bin':'application/octet-stream'}[path.extname(n)]||'application/octet-stream');
// Chromium sends every non-excluded network request, including SW requests,
// to the same self-owned local HTTP server as a rejecting proxy. No forwarding.
const denied=[];
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,origin||'http://127.0.0.1');
 if(url.origin!==origin){denied.push({method:req.method,url:!url.username&&!url.password?url.origin:'foreign'});res.writeHead(403);res.end('diagnostic proxy denied');return;}
 const p=url.pathname;
 if(p==='/__qa-seed/'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><title>Isolated test fixture only</title>');return;}
 if(p==='/__qa-network-fence/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Network fence diagnostic</title>');return;}
 if(p==='/__qa-network-fence/sw.js'){
  res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});
  res.end("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('message',e=>{e.waitUntil(fetch(e.data.url,{mode:'no-cors',cache:'no-store'}).then(r=>e.ports[0].postMessage({type:r.type,status:r.status}),err=>e.ports[0].postMessage({error:String(err)})))});");
  return;
 }
 const m=p.match(/^\/(old|next)\/(single|web)\/junsei-simulator\/(.*)$/);
 if(!m){res.writeHead(404);res.end();return;}
 const [_,key,kind,name0]=m,b=builds[key],name=name0||'index.html';
 if(kind!=='web'){
  if(name!=='index.html'){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});res.end(b.single);return;
 }
 if(!b.allow.has(name)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});fs.createReadStream(path.join(b.dir,name)).pipe(res);
});
server.on('connect',(req,socket)=>{denied.push({method:'CONNECT',url:'foreign tunnel'});socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');});
let origin='';
const isLocalUrl=u=>{const t=new URL(u);return t.origin===origin||t.protocol==='data:'||t.protocol==='blob:'&&t.origin===origin;};
// A self-owned second local origin proves both page-route denial and SW
// proxy denial. No public host, account, or user data participates.
async function proveFence(browser){
 let decoyHits=0;const decoy=http.createServer((req,res)=>{decoyHits++;res.writeHead(200,{'Access-Control-Allow-Origin':'*'});res.end('should never reach decoy');});
 await new Promise(resolve=>decoy.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+decoy.address().port;
 const context=await browser.newContext({serviceWorkers:'allow'});let pageBlocked=0;
 try{
  await context.route('**/*',async route=>{const req=route.request();if(isLocalUrl(req.url())||req.serviceWorker?.())await route.continue();else{pageBlocked++;await route.abort('blockedbyclient');}});
  const page=await context.newPage();await page.goto(origin+'/__qa-network-fence/');
  const direct=await page.evaluate(u=>fetch(u+'/page',{cache:'no-store'}).then(()=>false,()=>true),url);
  assert.equal(direct,true);assert(pageBlocked>=1);assert.equal(decoyHits,0);
  const since=denied.length;
  const worker=await page.evaluate(async u=>{
   const reg=await navigator.serviceWorker.register('/__qa-network-fence/sw.js');
   await navigator.serviceWorker.ready;
   if(!reg.active)throw Error('SW preflight did not activate');
   return new Promise((resolve,reject)=>{const ch=new MessageChannel(),timer=setTimeout(()=>{ch.port1.close();reject(Error('SW probe timed out'));},8000);
    ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data);};
    reg.active.postMessage({url:u+'/sw-probe'},[ch.port2]);
   });
  },url);
  const swProxyDenials=denied.slice(since).filter(e=>e.url===url).length;
  assert(swProxyDenials>=1,'SW probe must be denied by local proxy');assert.equal(decoyHits,0,'decoy received external network access');
  return {pageBlocked,swProxyDenials,decoyHits,worker};
 }finally{await context.close();await new Promise(resolve=>{decoy.close(resolve);decoy.closeAllConnections?.();});}
}
async function persisted(p) {
 return p.evaluate(async()=>{
  const k='junchan_gamble_rpg_v7::free_life_v1',a=k+'::backup';
  const local=localStorage.getItem(k),backup=localStorage.getItem(a),session=sessionStorage.getItem(k),sessionBackup=sessionStorage.getItem(a);
  const idb=await new Promise((resolve,reject)=>{const req=indexedDB.open('JunchanAutoSaveDB',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readonly'),st=tx.objectStore('saves'),x=st.get(k),y=st.get(a);tx.oncomplete=()=>{const v={head:x.result??null,backup:y.result??null};db.close();resolve(v);};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('IDB read failed'));};};});
  let profile=null;if(window.name.startsWith('__JUN_PROFILES_V1__:'))profile=JSON.parse(window.name.slice('__JUN_PROFILES_V1__:'.length)).free||null;
  return {local,backup,session,sessionBackup,profile,idb};
 });
}
// Only the canonical V5 root's lastSavedAt is excluded. Every other field,
// including nested timestamps, is preserved in the canonical digest.
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
function bodyWithoutStamp(raw){if(!raw)return null;const x=JSON.parse(raw);assert.equal(x.version,5);delete x.lastSavedAt;return x;}
function normalizedDigest(raw){return sha(Buffer.from(canonical(bodyWithoutStamp(raw))));}
function backupGeneration(raw){
 if(raw===null||raw===undefined)return null;
 assert.equal(typeof raw,'string');
 const outer=JSON.parse(raw);
 let priorRaw=raw;
 if(outer.version===6&&outer.format==='junsei:linked-free:previous-v5:1'){
  assert.deepEqual(Object.keys(outer).sort(),['format','previousFreeV5','version']);
  priorRaw=outer.previousFreeV5;
 }
 if(priorRaw===null)return {generation:null,rawSHA:sha(Buffer.from(raw)),priorSHA:null,normalizedPriorSHA:null};
 assert.equal(typeof priorRaw,'string');const prior=JSON.parse(priorRaw);
 assert.equal(prior.version,5);assert(Number.isSafeInteger(prior.lastSavedAt)&&prior.lastSavedAt>0);
 return {generation:prior.lastSavedAt,rawSHA:sha(Buffer.from(raw)),priorSHA:sha(Buffer.from(priorRaw)),normalizedPriorSHA:normalizedDigest(priorRaw)};
}
function checkBackupMirrors(s){
 const raw={local:s.backup,session:s.sessionBackup,profile:s.profile?.backup??null,idb:s.idb.backup};
 const records=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,backupGeneration(v)]));
 const copies=Object.entries(records).filter(([_k,v])=>v!==null),seen=new Map();
 const head=JSON.parse(s.local);
 for(const [name,v] of copies){
  if(v.generation!==null)assert(v.generation<head.lastSavedAt,'backup is not a prior generation '+name);
  if(seen.has(v.generation))assert.deepEqual(v,seen.get(v.generation),'same-generation backup copies differ '+name);
  else seen.set(v.generation,v);
 }
 const local=records.local;
 // A fresh isolated game has a previous save after purchase. Existing mirrors
 // may catch up asynchronously; do not silently pass a different generation.
 assert(local?.generation!==null&&local!==null,'missing previous V5 local backup');
 const ready=copies.every(([_k,v])=>v.generation===local.generation);
 return {ready,localGeneration:local.generation,existingCopies:copies.length,records};
}
async function awaitHead(p){
 for(let i=0;i<30;i++){
  const s=await persisted(p);
  if(s.local&&s.idb.head===s.local&&(!s.session||s.session===s.local)&&(!s.profile?.latest||s.profile.latest===s.local)){
   assert.equal(JSON.parse(s.local).version,5);
   const backups=checkBackupMirrors(s);if(backups.ready)return {...s,backups};
  }
  await p.waitForTimeout(200);
 }
 throw Error('V5 canonical head/backup mirrors did not settle');
}
function cardSeedGenerationReady(){
 const k='junchan_gamble_rpg_v7::free_life_v1',b=k+'::backup',local=localStorage.getItem(k),backup=localStorage.getItem(b);
 if(!local||!backup)return false;
 const generation=raw=>{const x=JSON.parse(raw);return x.version===6&&x.format==='junsei:linked-free:previous-v5:1'?(x.previousFreeV5?JSON.parse(x.previousFreeV5).lastSavedAt:null):x.lastSavedAt;};
 const h=generation(local),p=generation(backup);
 if(!Number.isSafeInteger(h)||h<=1||!Number.isSafeInteger(p)||p<=0||p>=h)return false;
 let profile=null;if(window.name.startsWith('__JUN_PROFILES_V1__:'))profile=JSON.parse(window.name.slice('__JUN_PROFILES_V1__:'.length)).free||null;
 return sessionStorage.getItem(k)===local&&sessionStorage.getItem(b)===backup&&profile?.latest===local&&profile?.backup===backup;
}
const {runRoute,snap}=require('./route.cjs');
const {pairs:allPairs}=JSON.parse(fs.readFileSync(path.join(__dirname,'cases.json'),'utf8'));const pairs=allPairs.filter(r=>r.width===390&&r.form==='web');assert.equal(pairs.length,1);const E=require(path.resolve(process.env.CAMPUS_FINANCE_ENGINE));const related=require('./finance-related.cjs');
const norm=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const testStart=()=>new Date().toISOString();
const fk='junchan_gamble_rpg_v7::free_life_v1',sk='junchan_gamble_rpg_v7';
async function inactive(p){return p.evaluate(k=>({story:localStorage.getItem(k),storyBackup:localStorage.getItem(k+'::backup'),card:localStorage.getItem('junsei.setouchi-card-lab.v1')}),sk);}
async function scenario(browser,side,spec){
 const tag=[side,spec.form,spec.width,spec.courseId,spec.score].join('-'),start=testStart(),since=denied.length;
 const ctx=await browser.newContext({viewport:{width:spec.width,height:spec.width===320?568:spec.width===390?844:920},hasTouch:spec.width<600,isMobile:spec.width<600,locale:'ja-JP',serviceWorkers:'allow'});
 const p=await ctx.newPage();p.setDefaultTimeout(15000);const errors=[],foreign=[];let inert;
 p.on('pageerror',e=>errors.push(String(e)));p.on('crash',()=>errors.push('renderer crash'));ctx.on('request',r=>{if(!isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin);});
 await ctx.route('**/*',async route=>{const r=route.request();if(isLocalUrl(r.url())||r.serviceWorker?.())await route.continue();else await route.abort('blockedbyclient');});
 try{
  await p.goto(origin+'/__qa-seed/');await p.evaluate(async({fk,sk,head,prev})=>{
   // Synthetic isolated records only. Never read player saves to make fixtures.
   const a=JSON.stringify(head),b=JSON.stringify(prev),old=JSON.stringify({version:5,gameMode:'story',walletYen:45678,lastSavedAt:1});
   localStorage.setItem(fk,a);localStorage.setItem(fk+'::backup',b);localStorage.setItem(sk,old);localStorage.setItem(sk+'::backup',old);
   await new Promise((resolve,reject)=>{const req=indexedDB.open('JunchanAutoSaveDB',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{const db=req.result,t=db.transaction('saves','readwrite'),s=t.objectStore('saves');for(const [k,v] of [[fk,a],[fk+'::backup',b],[sk,old],[sk+'::backup',old]])s.put(v,k);t.onerror=t.onabort=()=>reject(t.error);t.oncomplete=()=>{db.close();resolve()};};});
  },{fk,sk,head:spec.initial,prev:spec.prior});inert=await inactive(p);
  await p.goto(origin+'/'+side+'/'+spec.form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  const click=async id=>{const l=p.locator('#'+id);await l.waitFor({state:'visible'});await(spec.width<600?l.tap():l.click());};
  const enterTitle=async()=>{await click('titleContinueBtn');for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await p.locator('#'+id).isVisible())await click(id);if(await p.locator('#rpgSubView.open').isVisible())await click('subViewBackBtn');};
  await enterTitle();
  async function strictSave(_p,label,expected){
   // Phase guard: wait for real autosave/mirrors; never force a save or alter seed once the user route begins.
   await p.waitForFunction(cardSeedGenerationReady,null,{timeout:10000,polling:100});
   const deadline=Date.now()+10000;let head,body;
   while(Date.now()<=deadline){
    head=await awaitHead(p);body=bodyWithoutStamp(head.local);
    if(norm(body)===norm(expected))break;await p.waitForTimeout(150);
   }
   assert.equal(norm(body),norm(expected),label+' entire persisted body vs live V5');assert.equal(head.local,head.idb.head);assert(head.backups.ready);
   const raw={ls:head.local,ss:head.session,window:head.profile?.latest,idb:head.idb.head,lsBackup:head.backup,ssBackup:head.sessionBackup,windowBackup:head.profile?.backup,idbBackup:head.idb.backup};
   for(const [k,v]of Object.entries(raw))assert.equal(typeof v,'string',label+' '+k+' absent');
   assert.equal(raw.ls,raw.ss);assert.equal(raw.ls,raw.window);assert.equal(raw.lsBackup,raw.ssBackup);assert.equal(raw.lsBackup,raw.windowBackup);assert.equal(raw.lsBackup,raw.idbBackup);
   const other=await p.evaluate(async k=>{return new Promise((res,rej)=>{const db=indexedDB.open('JunchanAutoSaveDB',1);db.onerror=()=>rej(db.error);db.onsuccess=()=>{const d=db.result,t=d.transaction('saves'),s=t.objectStore('saves'),x=s.get(k),y=s.get(k+'::backup');t.oncomplete=()=>{d.close();res([x.result,y.result]);};t.onerror=()=>rej(t.error);};});},sk);
   assert.deepEqual(await inactive(p),inert);assert.equal(other[0],inert.story);assert.equal(other[1],inert.storyBackup);
   return {label,canonicalV5:normalizedDigest(raw.ls),fullMirrorSHA:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,sha(Buffer.from(v))])),backupGenerations:head.backups,otherStoryAndCardsUnchanged:true};
  }
  const hooks={strictSave,capture:async(_p,side,spec)=>{const name=tag+'-result.png',b=await p.screenshot({path:path.join(out,name)});return {name,sha256:sha(b),bytes:b.length};},
   exitAndReload:async(_p,x)=>{const before=await strictSave(p,'street-before-reload',x);
    await p.reload({waitUntil:'domcontentloaded'});await p.locator('#titleContinueBtn').waitFor({state:'visible'});await p.waitForFunction(()=>!!window.__JUN_CORE);
    assert.deepEqual(await snap(p),x);await enterTitle();await click('navWarpBtn');await click('locUniv');await p.locator('#campusScheduleHeading').waitFor({state:'visible'});
    assert.deepEqual(await snap(p),x);const saved=await strictSave(p,'reentered-campus',x);assert.equal(saved.canonicalV5,before.canonicalV5);
    return {before,saved,sameBody:true};},
   assertClean:async()=>{assert.deepEqual(foreign,[]);assert.deepEqual(errors,[]);assert.equal(denied.length,since);assert.deepEqual(await inactive(p),inert);}
  };
  const fx=related.scope(E,p,click,hooks,out,tag);await fx.before();const row=await runRoute(p,side,spec,hooks);const finance=await fx.after(row);return {tag,start,end:testStart(),...row,finance,errors,foreign,proxyAdditional:denied.length-since};
 }catch(e){await p.screenshot({path:path.join(out,tag+'-NG.png')}).catch(()=>{});throw e;}finally{await ctx.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,proxy:{server:origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 const report={scope:'Related FX and campus real UI in two contexts: market V6 natural ticks, wallet and pending through assessment/active reload; synthetic game only, not hardware.',start:testStart(),rows:[],pairs:[],failures:[],fence:null};const write=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 try{
  report.fence=await proveFence(browser);assert.equal(report.fence.decoyHits,0);write();
  for(const spec of pairs){
   const both={};
   for(const side of ['old','next']){const start=testStart();try{both[side]=await scenario(browser,side,spec);report.rows.push(both[side]);}catch(e){report.failures.push({side,width:spec.width,form:spec.form,error:String(e),stack:e.stack,start,end:testStart()});}write();}
   if(both.old&&both.next){const a=both.old,b=both.next;
    // Independent natural street events remain visible in each row. Compare university-owned delta before the street clock.
    try{assert.equal(a.route.length,b.route.length);for(let i=0;i<a.route.length;i++){
     const x=a.route[i],y=b.route[i];assert.deepEqual(a.overviewState,b.overviewState,'real stock-control states / labels');assert.deepEqual(x.preStreet.rpg.campus,y.preStreet.rpg.campus);assert.equal(x.preStreet.rpg.credits,y.preStreet.rpg.credits);assert.equal(x.preStreet.rpg.hp-x.before.rpg.hp,y.preStreet.rpg.hp-y.before.rpg.hp);
    }assert(a.finance.allPassed&&b.finance.allPassed);assert.equal(a.finance.final.walletYen-a.finance.origin.walletYen,a.route.reduce((s,x)=>s+x.streetDelta,0));assert.equal(b.finance.final.walletYen-b.finance.origin.walletYen,b.route.reduce((s,x)=>s+x.streetDelta,0));report.pairs.push({width:spec.width,form:spec.form,sameCampusRecords:true,eachOwnFullV5ReloadExact:true,independentNaturalSeedNoCrossBodyEqualityClaim:true,streetDeltas:[a.route.map(t=>t.streetDelta),b.route.map(t=>t.streetDelta)]});}catch(e){report.failures.push({side:'paired',width:spec.width,form:spec.form,error:String(e),stack:e.stack});}write();
   }
  }
 }finally{report.end=testStart();report.proxyDenied=denied;write();await browser.close();server.close();}
 console.log(JSON.stringify({cases:report.rows.length,pairs:report.pairs.length,failures:report.failures}));if(report.rows.length!==2||report.pairs.length!==1||report.failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
