'use strict';
// Proposed diagnostic only; no runner was started in this task.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright'),{injectFixed,installAudioObserver}=require('./slot-stop-probe-hooks.cjs');
const cfg=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=path.resolve(cfg.out);
fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),builds={};
for(const key of ['old','next']){
 const p=cfg[key],single=fs.readFileSync(p.single),dir=path.resolve(p.web),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),manifest=JSON.parse(raw);
 assert.equal(sha(single),manifest.offlineSha256);assert.equal(sha(raw),p.manifestSHA);
 const allow=new Map(Object.entries({...manifest.generated,...manifest.staticFiles}));allow.set('web-manifest.json',{sha256:sha(raw),bytes:raw.length});
 for(const [n,e] of allow){const f=path.resolve(dir,n);assert(f.startsWith(dir+path.sep));const b=fs.readFileSync(f);assert.equal(b.length,e.bytes,n);assert.equal(sha(b),e.sha256,n);}
 builds[key]={single,dir,allow,manifest,fixed:Buffer.from(injectFixed(single.toString('utf8'),key))};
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
 const m=p.match(/^\/(old|next)\/(fixed|single|web)\/junsei-simulator\/(.*)$/);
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

// Fixed clock is test-only, retaining a real native WebAudio clock.
// Seat and decode still use ordinary real browser input.
function fixedClock(){
 let seed=0x421918d,draws=0,planned=[],clock=17000,id=0,frames=new Map();
 Math.random=()=>{draws++;if(planned.length)return planned.shift();seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 performance.now=()=>clock;
 window.requestAnimationFrame=fn=>{const i=++id;frames.set(i,fn);return i;};window.cancelAnimationFrame=i=>frames.delete(i);
 window.__slotTestClock={seed(n,p=[]){seed=n;draws=0;planned=p.slice();},get:()=>({seed,draws,pending:planned.length}),frame(n=1){for(let i=0;i<n;i++){clock+=1000/60;for(const [k,fn]of [...frames])if(frames.delete(k))fn(clock);}}};
}
async function open(browser,key,form,width){
 const context=await browser.newContext({viewport:{width,height:widthHeight(width)},hasTouch:width<600,isMobile:width<600,reducedMotion:'no-preference',locale:'ja-JP',serviceWorkers:'allow'});
 const page=await context.newPage(),errors=[],foreign=[];
 context.on('request',r=>{if(!isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin);});
 page.on('pageerror',e=>errors.push(String(e)));
 await context.route('**/*',async route=>{const req=route.request(),u=req.url();if(isLocalUrl(u)||req.serviceWorker?.())await route.continue();else await route.abort('blockedbyclient');});
 if(form==='fixed')await context.addInitScript(fixedClock);
 const click=async sel=>{const l=page.locator(sel);assert.equal(await l.count(),1,sel);await(width<600?l.tap({timeout:15000}):l.click({timeout:15000}));};
 try{
  await page.goto(origin+'/'+key+'/'+form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  if(form==='fixed')await page.evaluate(()=>__slotTestClock.seed(0x421918d));
  for(const sel of ['#titleNewGameBtn','#wakeUpSkipBtn','#omFallbackMapBtn','.om-index [data-place=locPachinko]','.om-route','#tabSlotFloor','#sitMachineBtn']){
   await page.waitForSelector(sel,{state:'visible',timeout:15000});
   if(form==='fixed'&&['.om-route','#tabSlotFloor','#sitMachineBtn'].includes(sel))await page.evaluate(v=>__slotTestClock.seed(v),sel==='.om-route'?8107:sel==='#tabSlotFloor'?8108:8109);
   await click(sel);
   if(form==='fixed')await page.evaluate(()=>__slotTestClock.frame(1));
  }
  await page.waitForSelector('#slotCabEl',{state:'visible',timeout:15000});
  const before=await save(page);
  await click('#sBuy50Btn');
  const purchased=await save(page);assert.equal(before.wallet-purchased.wallet,1000);
  if(form==='fixed')assert.equal(await page.evaluate(()=>__slotFixtureRead().medals),46);
  else await page.waitForFunction(()=>Number(document.getElementById('slotCreditSeg').textContent)===46,null,{timeout:10000});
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
  await r.click('#sMaxBetBtn');await r.click('#sLeverBtn');
  for(const i of [0,1,2]){
   await r.click('#sStop'+i);assert.equal(await p.locator('#sStop'+i).isDisabled(),true);
  }
  const result=await save(p);assert.equal(result.slotSpins-r.purchased.slotSpins,1);
  const paid=Number(await p.locator('#slotPaySeg').innerText()),total=43+paid;
  await p.waitForFunction(total=>Number(document.getElementById('slotCreditSeg').textContent)+document.querySelectorAll('.slot-bet-led.on').length===total,total,{timeout:10000});
  const sounds=await p.evaluate(()=>__slotAudioQA.read());
  if(key==='next')checkNewAudio(sounds.events,3);else checkOldAudio(sounds.events,3);
  const gain=Math.round(total*17.85);
  assert.equal(await p.evaluate(installCashoutBoundaryObserver),true);
  await r.click('#sCashoutBtn');
  const cashout=await p.evaluate(()=>__slotCashoutBoundary());
  // Store this completed operation before assertions/reload, including any
  // random existing street event and raw ledger at the actual boundary.
  const partial={tag,before:r.before,purchased:r.purchased,paid,total,gain,result,sounds,cashout};
  fs.writeFileSync(path.join(out,tag+'-cashout-boundary.json'),JSON.stringify(partial,null,2)+'\n');
  const reload=await reloadCheck(p),row={...partial,reload};
  fs.writeFileSync(path.join(out,tag+'-natural-receipt.json'),JSON.stringify(row,null,2)+'\n');
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);
  return checkCashoutBoundary(row);
 }catch(e){await shot(p,tag);throw e;}finally{await r.context.close();}
}
async function fixedSequence(browser,key){
 const tag=key+'-fixed-sequence',r=await open(browser,key,'fixed',390),p=r.page;
 const orders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]],rows=[];
 try{
  for(const quiet of [false,true])for(const [j,order]of orders.entries()){
   await p.waitForTimeout(220); // previous real voice has naturally ended
   const row=await p.evaluate(({quiet,j,order})=>{
    const q=__slotAudioQA,read=__slotFixtureRead,s=__JUN_CORE.getSave();s.settings.flashLevel=quiet?'mild':'max';
    __slotTestClock.seed(1000+j,[.94]);const start=q.read().events.length,button=id=>document.getElementById(id).click();
    button('sMaxBetBtn');button('sLeverBtn');const locked=read(),beforeStopRng=__slotTestClock.get();
    for(const i of [order[0],order[0],order[1],order[2],order[2]])button('sStop'+i);
    const settled=read(),rng=__slotTestClock.get(),sound=q.read();
    return {quiet,order,locked,settled,beforeStopRng,rng,events:sound.events.slice(start),highWater:sound.highWater,actualSetCount:sound.actualSetCount};
   },{quiet,j,order});
   assert(row.locked.spinning.every(Boolean));assert(row.settled.spinning.every(v=>!v));assert.equal(row.settled.stoppedCount,3);assert.equal(row.settled.sessionSpins,rows.length+1);
   const drums=row.events.filter(e=>e.kind==='drumStop');assert.deepEqual(drums.map(e=>e.i),order);assert.equal(row.events.filter(e=>e.kind==='settlement').length,1);
   if(key==='next'){
    checkNewAudio(row.events,3);
    for(const [i,event] of drums.entries()){
     const nextStart=starts(row.events)[i];assert.equal(nextStart.i,event.i);assert(row.events.indexOf(nextStart)>row.events.indexOf(event));
     assert(row.events.indexOf(nextStart)<row.events.findIndex((e,k)=>k>row.events.indexOf(event)&&e.kind==='stopReturn'));
    }
    assert(row.highWater<=3);assert(row.actualSetCount<=3);
   }else checkOldAudio(row.events,3);
   rows.push(row);
  }
  if(key==='next')assert(rows.some(x=>x.highWater===3),'real three-voice overlap not attained');
  const state=await p.evaluate(()=>__slotFixtureRead());const finalSound=await p.evaluate(()=>__slotAudioQA.read());
  assert.equal(state.sessionSpins,12);
  await r.click('#sCashoutBtn');const reload=await reloadCheck(p);
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);
  return {tag,rows,state,finalSound,reload};
 }catch(e){await shot(p,tag);throw e;}finally{await r.context.close();}
}
async function boundary(browser,key,kind){
 const tag=[key,'fixed-boundary',kind].join('-'),r=await open(browser,key,'fixed',390),p=r.page;
 try{
  const initial=await save(p);
  const trace=await p.evaluate(({kind,key})=>{
   const q=__slotAudioQA,s=__JUN_CORE.getSave(),read=__slotFixtureRead;
   const click=id=>{const x=document.getElementById(id);if(!x)throw Error(id);x.click();};
   __slotTestClock.seed(1230,[.94]);
   click('sMaxBetBtn');click('sLeverBtn');click('sStop0');
   const before=q.read(),pre=read(),rngBefore=__slotTestClock.get();q.mark(kind);
   if(kind==='rapid'){
    click('sStop1');click('sStop2');click('sMaxBetBtn');click('sLeverBtn');click('sStop0');click('sStop1');click('sStop2');
    return {before,pre,rngBefore,after:q.read(),post:read(),rngAfter:__slotTestClock.get()};
   }
   if(kind==='mute'){
    click('rpgSoundBtn');const afterMute=q.read(),soundSetting=s.settings.sound;click('sStop1');const mutedStop=q.read();
    click('rpgSoundBtn');click('sStop2');
    return {before,pre,rngBefore,afterMute,mutedStop,after:q.read(),soundSetting,post:read(),rngAfter:__slotTestClock.get()};
   }
   if(kind==='exit')click('sFloorMoveBtn');
   if(kind==='arrest'){s.rpg.parlorHeat=60;click('sDaipanBtn');}
   return {before,pre,rngBefore,after:q.read(),rngAfter:__slotTestClock.get()};
  },{kind,key});
  if(kind==='rapid'){
   assert.equal(trace.post.sessionSpins,2);assert.equal(trace.after.events.filter(e=>e.kind==='drumStop').length,6);
   if(key==='next'){
    checkNewAudio(trace.after.events,6);assert.equal(trace.after.highWater,3);assert(trace.after.actualSetCount<=3);
    assert(trace.after.events.filter(e=>e.kind==='bufferStop'&&e.immediate).length>=1,'rapid STOP did not exercise actual cap eviction');
   }else checkOldAudio(trace.after.events,6);
  }else if(key==='next'){
   assert(trace.before.activeCount>0,'validate the source was alive before actual boundary');
   const after=kind==='mute'?trace.afterMute:trace.after;assert.equal(after.activeCount,0);assert.equal(after.actualSetCount,0);
   const ids=starts(trace.before.events).map(e=>e.id);
   assert(after.events.some(e=>e.kind==='bufferStop'&&e.immediate&&ids.includes(e.id)),'actual in-flight STOP voice not stopped');
   if(kind==='mute'){assert.equal(trace.soundSetting,false);assert.equal(starts(trace.mutedStop.events).length,starts(trace.before.events).length);assert.equal(starts(trace.after.events).length,starts(trace.before.events).length+1);}
  }
  let reload=null;
  if(kind==='mute'||kind==='rapid'){await r.click('#sCashoutBtn');reload=await reloadCheck(p);}
  else if(kind==='exit'){await p.waitForSelector('#parlorGrid',{state:'visible',timeout:10000});reload=await reloadCheck(p);}
  else if(kind==='arrest'){await p.waitForSelector('#arrestAckBtn',{state:'visible',timeout:10000});reload=await reloadCheck(p);assert.equal(reload.before.wallet,0);assert.equal(reload.before.balls,0);assert.equal(reload.before.sand,0);assert.equal(reload.before.debt,initial.debt+300000);assert.equal(reload.before.day,initial.day+5);assert.equal(reload.before.arrests,initial.arrests+1);}
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);
  return {tag,initial,trace,reload};
 }catch(e){await shot(p,tag);throw e;}finally{await r.context.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,proxy:{server:origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 const report={scope:'Slot diagnostic R2; natural-only, product unmodified; prior #236 fixed/8 boundaries preserved',priorFixed:{run:52518017488,artifact:18143567238,sha256:'9bbb0586f6d70e939abc670cceba1695ad8eed746fa4709fc4c12f713b6a7e74',fixedOldNewPairs:12,boundaries:8},networkFence:null,fixed:[],boundary:[],natural:[],failures:[],proxyDenied:denied};
 const saveReport=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
 const run=async(tag,fn)=>{try{return await fn()}catch(e){report.failures.push({tag,error:String(e),stack:e.stack});return null}finally{saveReport();}};
 try{
  report.networkFence=await run('local-network-fence',()=>proveFence(browser));
  if(cfg.naturalOnly!==true&&!report.failures.length){
   for(const key of ['old','next']){const x=await run(key+'-fixed',()=>fixedSequence(browser,key));if(x){report.fixed.push(x);saveReport();}if(report.failures.length)break;}
   if(report.fixed.length===2)await run('fixed-compare',async()=>{
    const [a,b]=report.fixed;
    assert.deepEqual(a.rows.map(({quiet,order,locked,settled,beforeStopRng,rng})=>({quiet,order,locked,settled,beforeStopRng,rng})),b.rows.map(({quiet,order,locked,settled,beforeStopRng,rng})=>({quiet,order,locked,settled,beforeStopRng,rng})));
    assert.deepEqual(a.state,b.state);
    assert.deepEqual(a.reload.before,b.reload.before);
    assert.deepEqual(a.reload.canonicalV5,b.reload.canonicalV5,'fixed old/new full normalized V5 body');
   });
  }
  boundaryLoop:for(const kind of (cfg.naturalOnly===true?[]:['rapid','mute','exit','arrest']))for(const key of ['old','next']){
   if(report.failures.length)break boundaryLoop;const x=await run(key+'-boundary-'+kind,()=>boundary(browser,key,kind));if(x){report.boundary.push(x);saveReport();}
   if(key==='next'&&report.boundary.length>=2&&!report.failures.length)await run('boundary-compare-'+kind,async()=>{const [a,b]=report.boundary.slice(-2);assert.deepEqual(a.trace.rngBefore,b.trace.rngBefore);assert.deepEqual(a.trace.rngAfter,b.trace.rngAfter);assert.deepEqual(a.reload.before,b.reload.before);assert.deepEqual(a.reload.canonicalV5,b.reload.canonicalV5,'boundary old/new full normalized V5 body');});
  }
  naturalLoop:for(const width of cfg.widths??[320,390,1365])for(const form of ['web','single'])for(const key of ['old','next']){
   if(report.failures.length)break naturalLoop;const x=await run([key,form,width].join('-'),()=>natural(browser,key,form,width));if(x){report.natural.push(x);saveReport();}
  }
 }finally{saveReport();await browser.close();server.close();}
 console.log(JSON.stringify({fixed:report.fixed.length,fixedRows:report.fixed.reduce((a,b)=>a+b.rows.length,0),boundary:report.boundary.length,natural:report.natural.length,failures:report.failures}));
 if(report.failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
