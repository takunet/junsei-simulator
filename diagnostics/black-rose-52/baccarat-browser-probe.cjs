'use strict';
// Proposed diagnostic only; no runner was started in this task.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright'),{injectFixed,setupFixed,installAudioObserver}=require('./observer.cjs'),contract=require('./round-contract.cjs');
const cfg=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=path.resolve(cfg.out);
fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),builds={};
for(const key of ['old','next']){
 const p=cfg[key],single=fs.readFileSync(p.single),dir=path.resolve(p.web),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),manifest=JSON.parse(raw);
 assert.equal(sha(single),manifest.offlineSha256);assert.equal(sha(raw),p.manifestSHA);
 const allow=new Map(Object.entries({...manifest.generated,...manifest.staticFiles}));allow.set('web-manifest.json',{sha256:sha(raw),bytes:raw.length});
 for(const [n,e] of allow){const f=path.resolve(dir,n);assert(f.startsWith(dir+path.sep));const b=fs.readFileSync(f);assert.equal(b.length,e.bytes,n);assert.equal(sha(b),e.sha256,n);}
 builds[key]={single,dir,allow,manifest,fixed:Buffer.from(injectFixed(single.toString('utf8')))};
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


async function save(p){
 return p.evaluate(()=>{
  const s=window.__JUN_CORE.getSave(),r=s.rpg||{};
  return {gameMode:s.gameMode,wallet:s.walletYen,lifeSavings:s.lifeSavings,debt:s.junDebt,balls:s.balls,sand:s.sandCreditYen,day:s.day,timeSlot:r.timeSlot,hp:r.hp,casinoHands:r.casinoHands,casinoProfit:r.casinoProfit,slotSpins:r.slotSpins,slotProfit:r.slotProfit,ledger:(s.cashLedger||[]).map(v=>({...v})),diary:(r.diary||[]).slice(0,8),heldPrizes:s.heldPrizes,finance:s.junTradeV1??null};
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
const FIXED_TIME=1798546320000,now=()=>new Date().toISOString();
async function make(browser,key,form,width,{fixed=false,mild=false,synthetic=false}={}){
 const context=await browser.newContext({viewport:{width,height:widthHeight(width)},hasTouch:width<600,isMobile:width<600,reducedMotion:fixed&&width!==320?'reduce':'no-preference',locale:'ja-JP',serviceWorkers:'allow'});
 const page=await context.newPage(),errors=[],foreign=[];
 page.setDefaultTimeout(15000);
 context.on('request',r=>{if(!isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin);});
 page.on('pageerror',e=>errors.push(String(e)));page.on('crash',()=>errors.push('renderer crash'));
 await context.route('**/*',async route=>{const req=route.request(),u=req.url();if(isLocalUrl(u)||req.serviceWorker?.())await route.continue();else await route.abort('blockedbyclient');});
 if(fixed)await context.addInitScript(setupFixed,FIXED_TIME);
 const click=async sel=>{const l=page.locator(sel);assert.equal(await l.count(),1,sel);await(width<600?l.tap({timeout:15000}):l.click({timeout:15000}));};
 const vis=sel=>page.locator(sel).isVisible();
 try{
  if(synthetic||fixed){
   await page.goto(origin+'/__qa-seed/');
   await page.evaluate(async ({fixed,width})=>{
    const k='junchan_gamble_rpg_v7::free_life_v1',a=k+'::backup',raw=JSON.stringify({version:5,gameMode:'free',day:365,clockMin:540,walletYen:150000,lifeSavings:9500,lastSavedAt:1,rpg:{career:'student',credits:48,hp:93,timeSlot:0,prologueSeen:true,diary:['isolated fixture'],casinoHands:0,casinoProfit:0,slotSpins:0,slotProfit:0},settings:{sound:true,bgm:true,flashLevel:fixed&&width!==320?'mild':'max'}});
    for(const n of [k,a])localStorage.setItem(n,raw);
    await new Promise((resolve,reject)=>{const req=indexedDB.open('JunchanAutoSaveDB',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readwrite');for(const n of [k,a])tx.objectStore('saves').put(raw,n);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error);};});
   },{fixed,width});
  }
  await page.goto(origin+'/'+key+'/'+form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  if(synthetic||fixed){
   await click('#titleContinueBtn');
   for(const sel of ['#wakeUpStartBtn','#leaveRoomToTownBtn'])if(await vis(sel))await click(sel);
   if(await vis('#rpgSubView.open'))await click('#subViewBackBtn');
  }else{
   await click('#titleNewGameBtn');await click('#wakeUpSkipBtn');
  }
  if(mild)await page.emulateMedia({reducedMotion:'no-preference'}); // fixed 1365 only: saved mild, media no preference
  return {context,page,click,vis,errors,foreign,key,form,width,fixed};
 }catch(e){await page.screenshot({path:path.join(out,[key,form,width,'entry-NG.png'].join('-'))}).catch(()=>{});await context.close();throw e;}
}
async function mapEnter(r,place){
 // This fallback map path has already passed 3-width slot tests.
 const {page:p,click}=r;await p.waitForSelector('#omFallbackMapBtn',{state:'visible'});
 await click('#omFallbackMapBtn');await click('.om-index [data-place='+place+']');await click('.om-route');
}
async function enterBac(r){
 const {page:p,click}=r;
 // Natural exact page: only an observer, not RNG or product data manipulation.
 // Hook before room music is decoded, after title user gesture.
 await p.waitForFunction(()=>window.__JUN_CORE?.sfx?.ctx?.state==='running',null,{timeout:15000});
 assert.equal(await p.evaluate(installAudioObserver),true);
 await mapEnter(r,'locCasino');await p.waitForSelector('#casTabBac',{state:'visible'});
 await click('#casTabBac');await p.waitForSelector('#bacPlayerBtn',{state:'visible'});
 await p.waitForFunction(()=>__bacAudioQA.read().events.some(e=>e.kind==='start'&&e.key==='M45'&&e.loop&&e.ctx==='running'&&e.peak>0),null,{timeout:15000});
 const audio=await p.evaluate(()=>__bacAudioQA.read());
 assert.equal(audio.activeCasino.length,1,'one real non-silent M45 loop');
 const s=await save(p);assert(s.wallet>=3000);assert(Number.isFinite(s.casinoHands)&&Number.isFinite(s.casinoProfit));
 return audio;
}
async function inspect(p,key,quiet){
 const q=await p.evaluate(()=>{
  const groups=[...document.querySelectorAll('.casino-baccarat-hands .card-hand')],area=document.querySelector('.casino-baccarat-hands'),body=document.querySelector('#subViewBody');
  const rect=e=>{const v=e.getBoundingClientRect();return {x:v.x,y:v.y,w:v.width,h:v.height,right:v.right,bottom:v.bottom}};
  const cards=groups.map(g=>[...g.querySelectorAll('.playing-card')].map(e=>{
   const v=e.querySelector('svg'),st=getComputedStyle(e);
   return {label:e.getAttribute('aria-label'),role:e.getAttribute('role'),red:e.classList.contains('red'),color:st.color,box:rect(e),animation:st.animationName,duration:st.animationDuration,delay:st.animationDelay,delayVar:e.style.getPropertyValue('--bac-deal-delay'),svg:v?{box:rect(v),hidden:v.getAttribute('aria-hidden'),focusable:v.getAttribute('focusable'),viewBox:v.getAttribute('viewBox'),pips:v.querySelectorAll('.bac-pip-ink').length,texts:[...v.querySelectorAll('text')].map(x=>x.textContent),rot:[...v.querySelectorAll('[transform]')].map(x=>x.getAttribute('transform'))}:null};
  }));
  return {cards,groups:groups.map(g=>({label:g.getAttribute('aria-label'),role:g.getAttribute('role'),box:rect(g),width:g.clientWidth,scrollWidth:g.scrollWidth})),labels:[...document.querySelectorAll('.casino-baccarat-hands .casino-hand-label span')].map(e=>e.textContent),betButtons:[...document.querySelectorAll('.casino-baccarat-bets button')].map(e=>({id:e.id,disabled:e.disabled,label:e.getAttribute('aria-label'),...rect(e)})),log:document.querySelector('#casinoLog').textContent,logRole:document.querySelector('#casinoLog').getAttribute('role'),live:document.querySelector('#casinoLog').getAttribute('aria-live'),bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,motion:area.classList.contains('bac-dealt-now')};
 });
 assert.deepEqual(q.groups.map(x=>x.label),['PLAYERの手札','BANKERの手札']);
 assert(q.groups.every(x=>x.role==='group'));assert.equal(q.cards.length,2);
 assert.equal(q.logRole,'status');assert.equal(q.live,'polite');assert(q.betButtons.length===3&&q.betButtons.every(x=>!x.disabled&&x.w>=44&&x.h>=44&&x.label));
 for(const group of q.cards){
  assert(group.length===2||group.length===3);
  for(const c of group){
   const e=contract.face(c.label);assert.equal(c.role,'img');assert.equal(c.red,e.red);
   assert.equal(c.color,e.red?'rgb(157, 40, 58)':'rgb(23, 34, 31)');
   if(key==='next'){
    assert(c.svg);assert.equal(c.svg.viewBox,'0 0 50 70');assert.equal(c.svg.hidden,'true');assert.equal(c.svg.focusable,'false');
    assert.equal(c.svg.pips,e.pips);assert.deepEqual(c.svg.texts,[e.rank,e.rank]);assert(c.svg.rot.includes('rotate(180 25 35)'));
    assert(c.svg.box.w>15&&c.svg.box.h>25);
   }else assert.equal(c.svg,null);
  }
 }
 if(quiet){assert(!q.motion);assert(q.cards.flat().every(c=>c.animation==='none'));}
 else{
  assert(q.motion);let order=0;
  for(let i=0;i<3;i++)for(const arr of q.cards)if(arr[i]){
   const c=arr[i];assert.equal(c.delayVar,order*92+'ms');assert.equal(c.animation,'bac-card-laydown');assert.equal(c.duration,'0.255s');assert(Math.abs(parseFloat(c.delay)*1000-order*92)<.1);order++;
  }
 }
 return q;
}
function staticHand(q){
 assert(q.bodyScroll<=q.bodyWidth+2,'body overflow at stable hand');
 // Only stable boxes, after CSS laydown has completed.
 for(let i=0;i<q.cards.length;i++){
  const a=q.cards[i],g=q.groups[i].box;
  for(let j=0;j<a.length;j++){
   const v=a[j].box;assert(v.w>20&&v.h>30&&Math.abs(v.h/v.w-1.4)<.12);
   assert(v.x>=g.x-1&&v.right<=g.right+1,'card clipped horizontally');
   if(j)assert(a[j-1].box.right<=v.x+1,'card overlap');
  }
 }
}
const buttonFor={player:'#bacPlayerBtn',banker:'#bacBankerBtn',tie:'#bacTieBtn'};
async function deal(r,side,quiet,fixture=null,seed=111){
 const {page:p,key,click}=r,before=await save(p);
 if(fixture){
  await p.evaluate(({id,seed,rolls})=>{
   const b=document.querySelector(id);b.addEventListener('click',()=>__bacFixed.arm(seed,rolls),{capture:true,once:true});
   document.addEventListener('click',()=>{window.__lastBacFixture=__bacFixed.finish();},{once:true});
  },{id:buttonFor[side],seed,rolls:fixture.fixtureRolls});
 }
 await click(buttonFor[side]);
 const after=await save(p),q=await inspect(p,key,quiet);
 const pCards=q.cards[0].map(x=>x.label),bCards=q.cards[1].map(x=>x.label),m=contract.fromVisible(pCards,bCards,side,1000);
 assert.deepEqual(q.labels,['('+m.pPts+')','('+m.bPts+')']);
 assert(q.log.includes(m.winner.toUpperCase())&&q.log.includes('('+m.pPts+' vs '+m.bPts+')'));
 contract.assertEconomy(before,after,m);
 let fixed=null;
 if(fixture){
  fixed=await p.evaluate(()=>__lastBacFixture);assert.equal(fixed.remaining,0);
  assert.equal(fixed.consumed.length,m.randomDraws);
  assert.deepEqual(fixed.consumed.map(x=>x.used),fixture.fixtureRolls);
  assert.deepEqual(m.p,fixture.p);assert.deepEqual(m.b,fixture.b);assert.equal(m.payout,fixture.payout);assert.equal(m.winner,fixture.winner);
 }
 return {side,before,after,visible:q,model:m,fixed};
}
function installTown(){
 const core=window.__JUN_CORE,hub=window.__JUN_RPG,fn=hub.advanceTimeSlot,events=[];
 const read=()=>{const s=core.getSave(),r=s.rpg;return {wallet:s.walletYen,hp:r.hp,casinoHands:r.casinoHands,casinoProfit:r.casinoProfit,slotSpins:r.slotSpins,slotProfit:r.slotProfit,day:s.day,timeSlot:r.timeSlot,diary:(r.diary||[]).slice(0,8),ledger:(s.cashLedger||[]).map(v=>({...v}))};};
 hub.advanceTimeSlot=function(...args){const before=read();try{return fn.apply(this,args);}finally{events.push({steps:args[0]??1,before,after:read()});}};
 window.__bacTown=()=>{hub.advanceTimeSlot=fn;return events.slice();};return true;
}
function boundary(last,r,events,kind='casino',gain=null){
 assert.equal(events.length,1,'one street time step on exit');const e=events[0];assert.equal(e.steps,1);
 if(kind==='casino'){
  assert.equal(e.before.wallet,last.wallet);assert.equal(e.before.casinoProfit,last.casinoProfit);assert.equal(e.before.casinoHands,last.casinoHands);assert.equal(e.after.casinoProfit,e.before.casinoProfit);assert.equal(e.after.casinoHands,e.before.casinoHands);
 }else{
  assert.equal(e.before.wallet-last.wallet,gain);assert.equal(e.before.slotSpins,last.slotSpins);assert.equal(e.after.slotProfit,e.before.slotProfit);assert.equal(e.after.slotSpins,e.before.slotSpins);
 }
 assert.equal(r.wallet,e.after.wallet);assert.equal(r.day,e.after.day);assert.equal(r.timeSlot,e.after.timeSlot);
 let balance=last.wallet;const prefix=last.ledger;
 assert.deepEqual(r.ledger.slice(0,prefix.length),prefix);
 for(const row of r.ledger.slice(prefix.length)){balance+=row.delta;assert.equal(balance,row.balance);}
 assert.equal(balance,r.wallet);
 return e.after.wallet-e.before.wallet;
}
async function rate(p,r,last){
 const click=r.click;await click('.casBetBtn[data-v="5000"]');
 assert.deepEqual(await save(p),last.after);const q=await p.evaluate(()=>({labels:[...document.querySelectorAll('.casino-baccarat-hands .card-hand')].map(g=>[...g.querySelectorAll('.playing-card')].map(c=>c.getAttribute('aria-label'))),active:document.querySelector('.casino-baccarat-hands').classList.contains('bac-dealt-now')}));
 assert.deepEqual(q.labels,[last.model.p,last.model.b]);assert(!q.active);
 await click('.casBetBtn[data-v="1000"]');assert.deepEqual(await save(p),last.after);
}
async function exitBac(r,last,initialAudio){
 const {page:p,click}=r;assert.equal(await p.evaluate(installTown),true);
 const soundBefore=await p.evaluate(()=>__bacAudioQA.read());
 assert.equal(soundBefore.activeCasino.length,1);assert.equal(soundBefore.events.filter(e=>e.kind==='start'&&e.loop&&e.key==='M45').length,1);
 if(r.fixed)await p.evaluate(()=>{document.querySelector('#subViewBackBtn').addEventListener('click',()=>__bacFixed.arm(765433,[]),{capture:true,once:true});document.addEventListener('click',()=>{window.__bacExitFixed=__bacFixed.finish();},{once:true});});
 await click('#subViewBackBtn');await p.waitForSelector('#rpgSubView.open',{state:'hidden'});
 const events=await p.evaluate(()=>__bacTown()),after=await save(p),streetNet=boundary(last.after,after,events);
 await p.waitForTimeout(500);const soundAfter=await p.evaluate(()=>__bacAudioQA.read());assert.equal(soundAfter.activeCasino.length,0);
 const id=soundBefore.activeCasino[0];assert(soundAfter.events.some(e=>e.id===id&&(e.kind==='ended'||e.kind==='stop'&&e.immediate)));
 assert.equal(soundAfter.events.filter(e=>e.kind==='start'&&e.loop&&e.key==='M45').length,1);
 const exitFixed=r.fixed?await p.evaluate(()=>__bacExitFixed):null,sw=await p.evaluate(()=>navigator.serviceWorker.controller?.scriptURL??null);
 if(r.form==='web'){await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});}
 else assert.equal(sw,null);
 const reload=await reloadCheck(p);
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);
 return {soundStart:initialAudio,soundBefore,soundAfter,streetEvents:events,streetNet,reload,exitFixed,sw:sw||await p.evaluate(()=>navigator.serviceWorker.controller?.scriptURL??null)};
}
async function nonBacViews(r,last){
 // No new SVGs in the three unrelated casino tabs, no economy touch.
 for(const [tab,target] of [['#casTabBj','#bjDealBtn'],['#casTabWheel','#casinoTable'],['#casTabPoker','#poker3dCanvas'],['#casTabBac','#bacPlayerBtn']]){
  await r.click(tab);await r.page.waitForSelector(target,{state:'visible'});
  if(tab!=='#casTabBac')assert.equal(await r.page.locator('.bac-pip-ink').count(),0);
 }
 assert.deepEqual(await save(r.page),last.after);
}
async function natural(browser,key,form,width){
 const r=await make(browser,key,form,width),p=r.page,tag=[key,form,width].join('-');
 try{
  const audio=await enterBac(r),rows=[];
  for(const side of ['player','banker','tie'])rows.push(await deal(r,side,false));
  await p.waitForTimeout(800);const q=await inspect(p,key,false);staticHand(q);
  await p.screenshot({path:path.join(out,tag+'-baccarat.png')});
  const last=rows.at(-1);await rate(p,r,last);
  if(width===390&&form==='web')await nonBacViews(r,last);
  const result=await exitBac(r,last,audio);
  return {tag,rows,stable:q,...result};
 }catch(e){await p.screenshot({path:path.join(out,tag+'-NG.png')}).catch(()=>{});throw e;}finally{await r.context.close();}
}
async function fixed(browser,key,width){
 const r=await make(browser,key,'fixed',width,{fixed:true,mild:width===1365}),p=r.page,tag=[key,'fixed',width].join('-');
 const quiet=width!==320;
 try{
  const actual=await p.evaluate(()=>({media:matchMedia('(prefers-reduced-motion: reduce)').matches,mild:__JUN_CORE.getSave().settings.flashLevel==='mild'}));
  assert.deepEqual(actual,{media:width===390,mild:quiet});
  const audio=await enterBac(r),rows=[];
  for(const [i,f] of contract.check().rows.entries()){rows.push(await deal(r,f.side,quiet,f,8100+i));if(i===0||i===1){await p.waitForTimeout(800);const v=await inspect(p,key,quiet);staticHand(v);await p.screenshot({path:path.join(out,tag+'-court-'+i+'.png')});}}
  await p.waitForTimeout(800);const q=await inspect(p,key,quiet);staticHand(q);await p.screenshot({path:path.join(out,tag+'-baccarat.png')});
  const last=rows.at(-1);await rate(p,r,last);
  // Do not switch poker/BJ because their existing BGM and shared hand states
  // may change the exact compare; cross view is a separate real check.
  const result=await exitBac(r,last,audio);
  return {tag,actual,rows,stable:q,...result};
 }catch(e){await p.screenshot({path:path.join(out,tag+'-NG.png')}).catch(()=>{});throw e;}finally{await r.context.close();}
}
function fixedCompare(a,b){
 const project=x=>x.rows.map(({before,after,model,fixed})=>({before,after,model,fixed}));
 assert.deepEqual(project(a),project(b),'fixed actual draws, RNG and all hand economy old/new');
 assert.deepEqual(a.exitFixed,b.exitFixed,'fixed exit RNG');assert.deepEqual(a.reload.before,b.reload.before);
 assert.deepEqual(a.reload.canonicalV5,b.reload.canonicalV5,'fixed full V5 normalized content');
}
function cardSeedGeneration(){
 const k='junchan_gamble_rpg_v7::free_life_v1',b=k+'::backup';
 const local=localStorage.getItem(k),backup=localStorage.getItem(b),session=sessionStorage.getItem(k),sb=sessionStorage.getItem(b);
 let profile=null;if(window.name.startsWith('__JUN_PROFILES_V1__:'))profile=JSON.parse(window.name.slice('__JUN_PROFILES_V1__:'.length)).free||null;
 const generation=raw=>{if(!raw)return null;const x=JSON.parse(raw);if(x.version===6&&x.format==='junsei:linked-free:previous-v5:1')return x.previousFreeV5?JSON.parse(x.previousFreeV5).lastSavedAt:null;return x.lastSavedAt;};
 const head=generation(local),prior=generation(backup);
 return {head,prior,sessionHead:generation(session),sessionPrior:generation(sb),profileHead:generation(profile?.latest),profilePrior:generation(profile?.backup),
  ready:Number.isSafeInteger(head)&&head>1&&Number.isSafeInteger(prior)&&prior>0&&prior<head&&session===local&&profile?.latest===local&&sb===backup&&profile?.backup===backup};
}
async function waitCardSeedGeneration(p){
 const begin=await p.evaluate(cardSeedGeneration);
 // No save or seed write. The actual product already runs persistSave(false)
 // every 2500ms; same-gen seed is merely not ready until ordinary autosave.
 // Evaluate the exact same read-only predicate in the page.
 await p.waitForFunction(cardSeedGenerationReady,null,{timeout:10000,polling:100});
 const ready=await p.evaluate(cardSeedGeneration);assert(ready.ready);assert(ready.head>1&&ready.prior<ready.head);
 return {begin,ready};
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
async function cross(browser,key,kind){
 const r=await make(browser,key,'web',390,{synthetic:true}),p=r.page,tag=[key,'related',kind].join('-');
 try{
  const before=await save(p);let result;
  if(kind==='slot'){
   await r.click('#navWarpBtn');await p.waitForSelector('.town-filters button:nth-child(3)',{state:'visible'});await r.click('.town-filters button:nth-child(3)');await p.waitForSelector('#locPachinko',{state:'visible'});await r.click('#locPachinko');await p.waitForSelector('#tabSlotFloor',{state:'visible'});await r.click('#tabSlotFloor');await p.waitForSelector('#sitMachineBtn',{state:'visible'});await r.click('#sitMachineBtn');await p.waitForSelector('#slotCabEl',{state:'visible'});
   const base=await save(p);await r.click('#sBuy50Btn');const purchased=await save(p);assert.equal(base.wallet-purchased.wallet,1000);
   await p.waitForFunction(()=>Number(document.getElementById('slotCreditSeg').textContent)===46);
   await r.click('#sMaxBetBtn');await r.click('#sLeverBtn');for(const i of [0,1,2]){await r.click('#sStop'+i);assert(await p.locator('#sStop'+i).isDisabled());}
   const settled=await save(p);assert.equal(settled.slotSpins,purchased.slotSpins+1);assert.equal(settled.wallet,purchased.wallet);
   const paid=Number(await p.locator('#slotPaySeg').innerText()),total=43+paid;await p.waitForFunction(n=>Number(document.getElementById('slotCreditSeg').textContent)+document.querySelectorAll('.slot-bet-led.on').length===n,total);
   const gain=Math.round(total*17.85);await p.evaluate(installTown);await r.click('#sCashoutBtn');await p.waitForSelector('#slotCabEl',{state:'hidden'});
   const events=await p.evaluate(()=>__bacTown()),after=await save(p),streetNet=boundary(settled,after,events,'slot',gain);
   assert.equal(events[0].before.slotProfit-base.slotProfit,gain-1000);assert.equal(after.casinoHands,base.casinoHands);assert.equal(after.casinoProfit,base.casinoProfit);
   result={before,base,purchased,settled,paid,total,gain,events,streetNet,reload:await reloadCheck(p)};
  }else if(kind==='finance'){
   await r.click('#navFinanceBtn');await p.waitForSelector('#openJunTradeBtn',{state:'visible'});await r.click('#openJunTradeBtn');
   const frame=await p.locator('#junTradeFrame').elementHandle(),f=await frame.contentFrame();
   assert.equal(await frame.getAttribute('sandbox'),'allow-scripts allow-popups allow-popups-to-escape-sandbox');
   await f.waitForFunction(y=>{const s=document.getElementById('wallet')?.textContent;return !!s&&Number(s.replace(/[^0-9]/g,''))===y},before.wallet);
   const pairs=await f.locator('#pair').evaluate(e=>[...e.options].map(x=>x.value));assert.equal(pairs.length,30);
   await f.locator('#snbPanel summary').click();const panel=await f.locator('#snbPanel').innerText();
   assert.match(panel,/2015年1月15日 10:30/);assert.match(panel,/最大3倍・1,000通貨/);
   await f.locator('#armSNB').tap();await f.locator('#confirm[open]').waitFor();await f.locator('#cancelOrder').tap();await f.locator('#confirm').waitFor({state:'hidden'});
   const account=await save(p);assert(account.finance);assert.equal(account.wallet,before.wallet);assert.equal(account.lifeSavings,before.lifeSavings);assert.equal(account.finance.cash,0);assert.equal(account.finance.seq,0);assert(!account.finance.scenario);assert(!account.finance.position);
   await r.click('#subViewBackBtn');result={before,account,pairs,panel,reload:await reloadCheck(p)};
  }else{
   await r.click('#navWarpBtn');await p.waitForSelector('.town-filters button:nth-child(3)',{state:'visible'});await r.click('.town-filters button:nth-child(3)');await p.waitForSelector('#locSetouchiCards',{state:'visible'});await r.click('#locSetouchiCards');
   const f=await (await p.locator('#setouchiCardFrame').elementHandle()).contentFrame();
   await f.locator('#cash').waitFor();const text=await f.locator('#collection').innerText();
   assert.match(text,/図鑑登録 26\/150種/);assert.match(text,/パック所持 0枚/);
   const cardKey='junsei.setouchi-card-lab.v1',cardRaw=()=>p.evaluate(k=>localStorage.getItem(k),cardKey);
   const naturalAutoSave=await waitCardSeedGeneration(p);
   const rawBefore=await cardRaw(),cashBefore=await f.locator('#cash').innerText(),mainBefore=await awaitHead(p);
   assert.equal(await f.locator('#confirm').isVisible(),false);
   await f.locator('#pack').tap();await f.locator('#confirm').waitFor({state:'visible'});await f.locator('#buy').waitFor({state:'visible'});
   assert(await f.locator('#buy').isEnabled());const quote=await f.locator('#quote').innerText();assert.match(quote,/潮風パック.*180/);
   await f.locator('#cancel').tap();await f.locator('#confirm').waitFor({state:'hidden'});
   assert.equal(await f.locator('#cash').innerText(),cashBefore);assert.equal(await f.locator('#collection').innerText(),text);assert.equal(await cardRaw(),rawBefore);
   assert.equal(await f.locator('#pack').evaluate(el=>el===document.activeElement),true);
   const observed=await save(p),mainAfter=await awaitHead(p);assert.deepEqual(observed,before);
   assert.equal(normalizedDigest(mainAfter.local),normalizedDigest(mainBefore.local),'card select/cancel leaves entire main V5 body unchanged');
   await r.click('#subViewBackBtn');assert.deepEqual(await save(p),before);assert.equal(await cardRaw(),rawBefore);
   const reload=await reloadCheck(p);assert.equal(await cardRaw(),rawBefore);assert.equal(reload.canonicalV5.before,normalizedDigest(mainBefore.local));
   result={before,catalog:text,naturalAutoSave,cashBefore,quote,confirmedVisibleAndEnabled:true,cancelClosed:true,cardRawBefore:rawBefore,cardRawAfter:await cardRaw(),canonicalBefore:normalizedDigest(mainBefore.local),canonicalAfter:normalizedDigest(mainAfter.local),reload};
  }
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);
  return {tag,...result};
 }catch(e){await p.screenshot({path:path.join(out,tag+'-NG.png')}).catch(()=>{});throw e;}finally{await r.context.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,proxy:{server:origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 const report={scope:'R4 card-only with natural autosave prerequisite: exact same product; prior #243 natural12/fixed6 and related slot/finance4 passed separately. No reruns. No user records.',networkFence:null,natural:[],fixed:[],cross:[],failures:[],proxyDenied:denied,start:now()};
 const write=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
 const run=async(tag,fn)=>{const start=now();try{return {...await fn(),start,end:now()}}catch(e){report.failures.push({tag,error:String(e),stack:e.stack,start,end:now()});return null}finally{write()}};
 try{
  report.networkFence=await run('local-network-fence',()=>proveFence(browser));
  crossLoop:for(const kind of ['card'])for(const key of ['old','next']){
   if(!report.networkFence)break crossLoop;
   const x=await run([key,'related',kind].join('-'),()=>cross(browser,key,kind));if(x){report.cross.push(x);write();}
  }
 }finally{report.end=now();write();await browser.close();server.close();}
 console.log(JSON.stringify({natural:report.natural.length,naturalHands:report.natural.reduce((a,b)=>a+b.rows.length,0),fixed:report.fixed.length,fixedHands:report.fixed.reduce((a,b)=>a+b.rows.length,0),cross:report.cross.length,failures:report.failures}));
 if(report.failures.length||report.natural.length!==0||report.fixed.length!==0||report.cross.length!==2)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
