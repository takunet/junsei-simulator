'use strict';
// Proposed diagnostic only; no runner was started in this task.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright'),{installAudioObserver}=require('./slot-stop-probe-hooks.cjs'),ui=require('./status-layout.cjs');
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
  res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});res.end(b[kind]);return;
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
const widthHeight=w=>w===320?568:w===390?844:920;

async function open(browser,key,form,width){
 const context=await browser.newContext({viewport:{width,height:widthHeight(width)},hasTouch:width<600,isMobile:width<600,reducedMotion:'no-preference',locale:'ja-JP',serviceWorkers:'allow'});
 const page=await context.newPage(),errors=[],foreign=[];
 context.on('request',r=>{if(!isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin);});
 page.on('pageerror',e=>errors.push(String(e)));
 await context.route('**/*',async route=>{const req=route.request(),u=req.url();if(isLocalUrl(u)||req.serviceWorker?.())await route.continue();else await route.abort('blockedbyclient');});
 assert(['single','web'].includes(form));
 const click=async sel=>{const l=page.locator(sel);assert.equal(await l.count(),1,sel);await(width<600?l.tap({timeout:15000}):l.click({timeout:15000}));};
 try{
  await page.goto(origin+'/'+key+'/'+form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  for(const sel of ['#titleNewGameBtn','#wakeUpSkipBtn','#omFallbackMapBtn','.om-index [data-place=locPachinko]','.om-route','#tabSlotFloor','#sitMachineBtn']){
   await page.waitForSelector(sel,{state:'visible',timeout:15000});
   await click(sel);
  }
  await page.waitForSelector('#slotCabEl',{state:'visible',timeout:15000});
  const before=await save(page);
  await click('#sBuy50Btn');
  const purchased=await save(page);assert.equal(before.wallet-purchased.wallet,1000);
  await page.waitForFunction(()=>Number(document.getElementById('slotCreditSeg').textContent)===46,null,{timeout:10000});
  await page.waitForFunction(()=>{const s=window.__JUN_CORE.sfx;return s.ctx?.state==='running'&&s.samples?.S100 instanceof AudioBuffer&&s.samples?.clink2 instanceof AudioBuffer;},null,{polling:100,timeout:15000});
  assert.equal(await page.evaluate(installAudioObserver),true);
  return {context,page,click,before,purchased,errors,foreign};
 }catch(e){await page.screenshot({path:path.join(out,[key,form,width,'entry-NG.png'].join('-'))}).catch(()=>{});await context.close();throw e;}
}
const shot=(p,tag)=>p.screenshot({path:path.join(out,tag+'-NG.png')}).catch(()=>{});
async function save(p){
 return p.evaluate(()=>{
  const s=window.__JUN_CORE.getSave(),r=s.rpg||{};
  const ledger=(s.cashLedger||[]).map(({day,delta,balance,reason,kind,...rest})=>({day,delta,balance,reason:reason??null,kind:kind??null}));
  return {gameMode:s.gameMode,wallet:s.walletYen,lifeSavings:s.lifeSavings,debt:s.junDebt,balls:s.balls,sand:s.sandCreditYen,day:s.day,slotSpins:r.slotSpins,slotProfit:r.slotProfit,arrests:r.arrestCount,ban:r.parlorBanUntilDay,heat:r.parlorHeat,ledger,heldPrizes:s.heldPrizes,finance:s.junTradeV1??null};
 });
}
// Read only the newly created isolated context's canonical V5 head/mirrors.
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
async function reloadCheck(p){
 const before=await save(p),headBefore=await awaitHead(p);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#titleContinueBtn',{state:'visible',timeout:20000});
 const after=await save(p),headAfter=await awaitHead(p);
 assert.deepEqual(after,before,'reload economy mismatch');assert.deepEqual(bodyWithoutStamp(headAfter.local),bodyWithoutStamp(headBefore.local),'canonical V5 content changed on reload');
 const beforeDigest=normalizedDigest(headBefore.local),afterDigest=normalizedDigest(headAfter.local);
 assert.equal(afterDigest,beforeDigest,'full normalized V5 digest changed on reload');
 const receipt=s=>Object.fromEntries(Object.entries({local:s.local,backup:s.backup,session:s.session,sessionBackup:s.sessionBackup,profileLatest:s.profile?.latest??null,profileBackup:s.profile?.backup??null,idb:s.idb.head,idbBackup:s.idb.backup}).map(([k,v])=>[k,v===null?null:sha(Buffer.from(v))]));
 return {before,after,headBefore:receipt(headBefore),headAfter:receipt(headAfter),canonicalV5:{before:beforeDigest,after:afterDigest},backupBefore:headBefore.backups,backupAfter:headAfter.backups,sameBody:true};
}
function starts(events){return events.filter(e=>e.kind==='bufferStart'&&e.type==='new');}
function checkNewAudio(events,count) {
 const x=starts(events);assert.equal(x.length,count,'one real recording per accepted STOP');
 for(const e of x){assert.equal(e.context,'running');assert.equal(e.rate,24000);assert.equal(e.duration,.155);assert(e.peak>0&&e.onsetMs!==null&&e.onsetMs<=10);assert(e.startArg!==null&&Math.abs(e.startArg-e.ctxBeforeStart)<.015);}
 const legacy=events.filter(e=>e.kind==='legacyReelStop'&&e.type==='new');assert.equal(legacy.length,count);assert(legacy.every(e=>e.audible===false));assert(!events.some(e=>e.kind==='oscillatorStart'&&e.type==='new'),'old tone duplicated');assert(x.every(e=>e.voicesActive<=3));
}
function checkOldAudio(events,count){const old=events.filter(e=>e.kind==='legacyReelStop'&&e.type==='old');assert.equal(old.length,count);assert(old.every(e=>e.audible));assert(events.some(e=>e.kind==='oscillatorStart'&&e.type==='old'));}
// Observe the existing real cashout -> town-time boundary, without changing
// RNG, suppressing street events, or adjusting any game amount.
function installCashoutBoundaryObserver(){
 const core=window.__JUN_CORE,rpg=window.__JUN_RPG,old=rpg?.advanceTimeSlot;
 if(typeof old!=='function')throw Error('existing town time boundary unavailable');
 let entries=[];
 const read=()=>{const s=core.getSave(),r=s.rpg||{};return {wallet:s.walletYen,slotProfit:r.slotProfit,slotSpins:r.slotSpins,day:s.day,timeSlot:r.timeSlot,diary:(r.diary||[]).slice(0,6),ledger:(s.cashLedger||[]).map(v=>({...v}))};};
 rpg.advanceTimeSlot=function(...args){
  const before=read();let result;
  try{result=old.apply(this,args);return result;}
  finally{entries.push({steps:args[0]??1,before,after:read(),returned:typeof result==='boolean'?result:null});}
 };
 window.__slotCashoutBoundary=()=>{rpg.advanceTimeSlot=old;return entries.slice();};
 return true;
}
function checkCashoutBoundary(row){
 const {before,purchased,gain,result,reload,cashout}=row;
 assert.equal(cashout.length,1,'one actual town-time advance after cashout');const x=cashout[0];
 assert.equal(x.steps,1);
 assert.equal(result.wallet,purchased.wallet,'play did not directly change wallet');
 assert.equal(x.before.wallet-purchased.wallet,gain,'actual cashout amount before town event');
 assert.equal(x.before.slotProfit-before.slotProfit,gain-1000,'actual slot session P/L before town event');
 assert.equal(x.before.slotSpins,purchased.slotSpins+1,'one actual completed spin');
 assert.equal(x.after.slotProfit,x.before.slotProfit,'town event must not change slot P/L');
 assert.equal(x.after.slotSpins,x.before.slotSpins,'town event must not change slot count');
 assert.equal(reload.before.wallet,x.after.wallet,'post-event wallet persisted');
 assert.equal(reload.before.slotProfit,x.after.slotProfit,'post-event slot P/L persisted');
 assert.equal(reload.before.slotSpins,x.after.slotSpins,'post-event completed spin persisted');
 assert.equal(reload.before.day,x.after.day,'post-event day persisted');
 const oldLedger=purchased.ledger,newLedger=reload.before.ledger;
 assert.deepEqual(newLedger.slice(0,oldLedger.length),oldLedger,'fresh-game ledger prefix must be retained');
 const add=newLedger.slice(oldLedger.length);let balance=purchased.wallet;
 for(const e of add){balance+=e.delta;assert.equal(e.balance,balance,'ledger running balance after cashout/town event');}
 assert.equal(balance,reload.before.wallet,'ledger all cashout/town-event changes');
 return {...row,townEventDelta:x.after.wallet-x.before.wallet};
}
async function natural(browser,key,form,width){
 const tag=[key,form,width].join('-'),r=await open(browser,key,form,width),p=r.page;
 try{
  const layout=await ui.measured(p,key,tag,width,out,save);
  await r.click('#sMaxBetBtn');await r.click('#sLeverBtn');
  for(const i of [0,1,2]){
   await r.click('#sStop'+i);assert.equal(await p.locator('#sStop'+i).isDisabled(),true);
  }
  const result=await save(p),actualResult=await ui.natural(p,key,width); assert.equal(result.slotSpins-r.purchased.slotSpins,1);
  const paid=Number(await p.locator('#slotPaySeg').innerText()),total=43+paid;
  await p.waitForFunction(total=>Number(document.getElementById('slotCreditSeg').textContent)+document.querySelectorAll('.slot-bet-led.on').length===total,total,{timeout:10000});
  const sounds=await p.evaluate(()=>__slotAudioQA.read());
  checkNewAudio(sounds.events,3); // Both builds retain production #237 brake sound.
  const gain=Math.round(total*17.85);
  assert.equal(await p.evaluate(installCashoutBoundaryObserver),true);
  await r.click('#sCashoutBtn');
  const cashout=await p.evaluate(()=>__slotCashoutBoundary());
  // Store this completed operation before assertions/reload, including any
  // random existing street event and raw ledger at the actual boundary.
  const partial={tag,layout,actualResult,before:r.before,purchased:r.purchased,paid,total,gain,result,sounds,cashout};
  fs.writeFileSync(path.join(out,tag+'-cashout-boundary.json'),JSON.stringify(partial,null,2)+'\n');
  const reload=await reloadCheck(p),row={...partial,reload};
  fs.writeFileSync(path.join(out,tag+'-natural-receipt.json'),JSON.stringify(row,null,2)+'\n');
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);
  return checkCashoutBoundary(row);
 }catch(e){await shot(p,tag);throw e;}finally{await r.context.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,proxy:{server:origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 const report={scope:'slot status panel: CSS-only production; fixed display strings separate from actual natural play, no RNG or payout forcing',networkFence:null,natural:[],failures:[],proxyDenied:denied};
 const saveReport=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
 const run=async(tag,fn)=>{try{return await fn()}catch(e){report.failures.push({tag,error:String(e),stack:e.stack});return null}finally{saveReport();}};
 try{
  report.networkFence=await run('local-network-fence',()=>proveFence(browser));
  naturalLoop:for(const width of cfg.widths??[320,390,1365])for(const form of ['web','single'])for(const key of ['old','next']){
   if(report.failures.length)break naturalLoop;const x=await run([key,form,width].join('-'),()=>natural(browser,key,form,width));if(x){report.natural.push(x);saveReport();}
  }
 }finally{saveReport();await browser.close();server.close();}
 if(!report.failures.length){assert.equal(report.natural.length,16);assert.equal(new Set(report.natural.map(x=>x.tag)).size,16);const baselineChanged=report.natural.filter(r=>r.tag.startsWith('old-')).some(r=>r.layout.rows.some(x=>!x.textFits));assert(baselineChanged,'no measured old clipping: no verified UX improvement');}
 console.log(JSON.stringify({natural:report.natural.length,failures:report.failures}));
 if(report.failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
