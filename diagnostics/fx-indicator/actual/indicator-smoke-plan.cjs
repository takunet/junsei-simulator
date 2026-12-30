'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),qa=path.resolve(process.argv[3]),data=JSON.parse(fs.readFileSync(__dirname+'/fixture.json')),F='junchan_gamble_rpg_v7::free_life_v1',S='junchan_gamble_rpg_v7';
fs.mkdirSync(qa,{recursive:false});
const free={version:5,gameMode:'free',day:21,clockMin:540,walletYen:150000,lifeSavings:9500,junDebt:3300,consumer1Debt:100,consumer2Debt:200,yamikinDebt:300,settledDebt:400,rentArrears:500,balls:92,sandCreditYen:1700,heldPrizes:{gold5000:1,silver1000:2,bronze200:3},cashLedger:[],lastSavedAt:1,sanity:75,addiction:25,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:48,hp:93,commu:60,social:60,timeSlot:0,prologueSeen:true,diary:['旧Free fixture'],parlorHeat:90,arrestCount:0,halowsRank:2}};
const story={version:5,day:29,walletYen:123456,junDebt:650000,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:38,timeSlot:0,prologueSeen:true,gpa:1.15,hp:82,diary:[]},lastSavedAt:1};
const types={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',json:'application/json',png:'image/png',webmanifest:'application/manifest+json',mp3:'audio/mpeg',webp:'image/webp'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname==='/qa-seed'){res.writeHead(200,{'Content-Type':types.html});res.end('<!doctype html><meta charset=utf-8><title>synthetic seed</title>');return}const m=u.pathname.match(/^\/(off|on|legacy)\/(web|single)\/(.*)$/);if(!m){res.writeHead(404);res.end();return}const b=path.join(root,m[1],m[2]==='web'?'web-verified':''),f=path.resolve(b,m[3]||'index.html');if(!f.startsWith(b+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':types[path.extname(f).slice(1)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(500);res.end()}});
const stamp=()=>new Date().toLocaleString('sv-SE',{timeZone:'Asia/Tokyo',hour12:false}),sum=x=>x.walletYen+x.lifeSavings+(x.junTradeV1?.cash||0)-(x.junTradeV1?.debt||0);
const sameEconomy=(a,b)=>assert.deepEqual(a,b);
// Diagnostic egress backstop for worker-owned requests, which context.route cannot always intercept.
const deniedProxy=[];const refuse=http.createServer((req,res)=>{deniedProxy.push({type:'http',host:req.headers.host||''});res.writeHead(403);res.end()});refuse.on('connect',(req,socket)=>{deniedProxy.push({type:'connect',host:req.url});socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')});let origin;
async function seed(page,current=free){await page.goto(origin+'/qa-seed');return page.evaluate(async ({current,story,data,F,S})=>{
 const raw=JSON.stringify(current),inactive=JSON.stringify(story);
 for(const [k,v] of [[F,raw],[F+'::backup',raw],[S,inactive],[S+'::backup',inactive],['junsei.setouchi-card-lab.v1',JSON.stringify(data.card)],['junsei.setouchi-delivery-demo.v1',data.delivery]])localStorage.setItem(k,v);
 sessionStorage.setItem('onomichi.scratch.lab.v1',JSON.stringify(data.scratch));
 async function put(db,store,rows){await new Promise((resolve,reject)=>{const q=indexedDB.open(db,1);q.onupgradeneeded=()=>q.result.createObjectStore(store);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction(store,'readwrite');for(const [k,v]of rows)t.objectStore(store).put(v,k);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error)}})}
 await put('JunchanAutoSaveDB','saves',[[F,raw],[F+'::backup',raw],[S,inactive],[S+'::backup',inactive]]);await put('junsei.island-market.trade.v1','runs',[['active',data.fx]]);await put('onomichi-periodic-draw-lab-v1','runs',[['harbor-first-practice',data.periodic]]);
 return raw
 },{current,story,data,F,S})}
async function foreign(page){return page.evaluate(async ({F,S})=>{async function read(db,store,key){return new Promise((resolve,reject)=>{const q=indexedDB.open(db,1);q.onupgradeneeded=()=>{q.transaction.abort();reject(Error('unexpected new fixture DB'))};q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction(store,'readonly'),r=t.objectStore(store).get(key);t.oncomplete=()=>{d.close();resolve(r.result)};t.onerror=()=>reject(t.error)}})}
 return {story:localStorage.getItem(S),storyBackup:localStorage.getItem(S+'::backup'),card:localStorage.getItem('junsei.setouchi-card-lab.v1'),delivery:localStorage.getItem('junsei.setouchi-delivery-demo.v1'),scratch:sessionStorage.getItem('onomichi.scratch.lab.v1'),fx:await read('junsei.island-market.trade.v1','runs','active'),draw:await read('onomichi-periodic-draw-lab-v1','runs','harbor-first-practice'),storyIDB:await read('JunchanAutoSaveDB','saves',S),storyBackupIDB:await read('JunchanAutoSaveDB','saves',S+'::backup'),trialDB:(await indexedDB.databases()).some(d=>d.name.startsWith('junsei.jun-trade.stage9.lab.'))}
 },{F,S})}
const save=p=>p.evaluate(()=>structuredClone(window.__JUN_CORE.getSave())),getRaw=p=>p.evaluate(F=>localStorage.getItem(F),F),tap=(f,id,w)=>(typeof f.viewportSize==='function'?f.viewportSize():f.page().viewportSize()).width<=980?f.locator('#'+id).tap():f.locator('#'+id).click(),visible=async(p,id)=>p.locator('#'+id).isVisible().catch(()=>false);
const now=()=>new Date().toISOString();
async function enter(p,url){
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__JUN_CORE);await tap(p,'titleContinueBtn',390);
 if(await visible(p,'wakeUpStartBtn'))await tap(p,'wakeUpStartBtn',390);
 if(await visible(p,'leaveRoomToTownBtn'))await tap(p,'leaveRoomToTownBtn',390);
 if(await p.locator('#rpgSubView.open').count()&&await visible(p,'subViewBackBtn'))await tap(p,'subViewBackBtn',390);
 await p.locator('#navFinanceBtn').waitFor();await tap(p,'navFinanceBtn',390);await p.locator('#repayAllBtn').waitFor();
}
async function frame(p){
 await tap(p,'openJunTradeBtn',390);const el=await p.locator('#junTradeFrame').elementHandle(),f=await el.contentFrame();assert.equal(await el.getAttribute('sandbox'),'allow-scripts allow-popups allow-popups-to-escape-sandbox');
 await f.waitForFunction(()=>/\d/.test(document.getElementById('headWallet')?.textContent||''));const d=await f.evaluate(()=>{let opaque=false;try{void localStorage.length}catch{opaque=true}return {opaque,inner:innerWidth,scroll:document.documentElement.scrollWidth,chart:document.getElementById('chart').getBoundingClientRect().width}});assert(d.opaque&&d.scroll<=d.inner+1&&d.chart>40,JSON.stringify(d));return f;
}
function finance(x){return {wallet:x.walletYen,bank:x.lifeSavings,cash:x.junTradeV1.cash,debt:x.junTradeV1.debt,realized:x.junTradeV1.realized,seq:x.junTradeV1.seq,position:x.junTradeV1.position,run:x.junTradeV1.run}}
const sameAssets=(a,b)=>{for(const key of ['balls','sandCreditYen','heldPrizes','junDebt','consumer1Debt','consumer2Debt','yamikinDebt','settledDebt','rentArrears'])assert.deepEqual(a[key],b[key],key)};
function fullFinance(s){const keys=['version','gameMode','freeSaveHeadVersion','junTradeLinkV1','junTradeTickWall','walletYen','lifeSavings','cashLedger','junTradeV1'];for(const k of keys)assert(Object.hasOwn(s,k),k);return Object.fromEntries(keys.map(k=>[k,s[k]]))}
function journal(s,kinds){const a=s.junTradeV1;assert.equal(a.anchor.seq,0);assert.equal(a.seq,kinds.length);assert.deepEqual(a.journal.map(j=>j.kind),kinds);assert.deepEqual(a.journal.map(j=>j.id),kinds.map((_,i)=>i+1));for(let i=0;i<a.journal.length;i++){const j=a.journal[i];assert(j.rev>(i?a.journal[i-1].rev:0));assert(j.rev<=a.rev);if(j.kind==='close'){const open=a.journal.find(o=>o.kind==='open'&&o.order===j.order);assert(open&&j.pair===open.pair,'close must settle the preceding position')}}}
function exactMirror(local,mirror,live){assert.equal(typeof local,'string');assert.equal(typeof mirror,'string');assert.equal(mirror,local,'complete current V5 bytes differ across stores');const doc=JSON.parse(local);assert.deepEqual(fullFinance(doc),fullFinance(live),'complete finance, wallet, bank, cash ledger or linkage differs');return doc}
async function mirrored(p){return p.evaluate(async(F)=>{const value=await new Promise((res,rej)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>rej(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('saves','readonly'),r=t.objectStore('saves').get(F);t.oncomplete=()=>{d.close();res(r.result)};t.onerror=()=>rej(t.error)}});return [localStorage.getItem(F),value,structuredClone(__JUN_CORE.getSave())]},F)}

const crypto=require('node:crypto'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const expected={'jun-trade-connected.html':'fcbcc859643ab7798836a41707dff3042157cd6bc2f6d160bea492b9e9b7a57a','jun-finance-lifecycle-engine.js':'55b747092993ba55eab091d0bba3cfdfb7561edeac10c51788cdd65d6176a5a9','v5-finance-host.js':'ef1d7c946e5b25033863aa50ca7069d7e6f324139bd6ee06c5e40f78b9762dd9','jun-finance-channel.js':'1967722bb4ba66f2b8b7aac52d415f4e0d59cd575166f7808127c9d18f1a1cec'};
for(const [n,v]of Object.entries(expected))assert.equal(sha(fs.readFileSync(root+'/on/src/'+n)),v,n);
const manifest=JSON.parse(fs.readFileSync(root+'/on/web-verified/web-manifest.json')),rt=Object.keys(manifest.generated).find(k=>k.includes('/runtime-'));
for(const f of [root+'/on/web-verified/'+rt,root+'/on/index.html']){
 const bytes=fs.readFileSync(f),m=bytes.toString().match(/const junTradeConnectedDocument = '([^']*)';/);assert(m&&sha(Buffer.from(m[1],'base64'))===expected['jun-trade-connected.html'],f);
}
const parentCSS=fs.readFileSync(root+'/on/src/design_system.css'),parentInsertion=Buffer.from(fs.readFileSync(__dirname+'/parent-insert.css','utf8'));
assert.equal(sha(parentCSS),'2bdad3ac7fdf875bbadff44eb66f38c15a351404d54cffd751b4f4fb57a2b6a9');
for(const f of [root+'/on/index.html',root+'/on/web-verified/index.html'])assert(fs.readFileSync(f).includes(parentInsertion));
const E=require(root+'/on/src/jun-finance-lifecycle-engine.js');
const cases=[
 {tag:'tiny',width:320,height:568,release:'web'},
 {tag:'portrait',width:390,height:844,release:'web'},
 {tag:'narrow',width:667,height:375,release:'web'},
 {tag:'shock',width:780,height:360,release:'web'},
 {tag:'wide',width:844,height:390,release:'single'},
 {tag:'desktop',width:1365,height:900,release:'web'},
 {tag:'story-indicator',width:667,height:375,release:'web',story:true},
 {tag:'flag-off-linked',width:390,height:844,release:'web',mode:'off',off:true,offLinked:true},
 {tag:'flag-off-unlinked',width:390,height:844,release:'web',mode:'off',off:true,offUnlinked:true},
 {tag:'perf-mobile-viewport',width:667,height:375,release:'web',perf:true},
 {tag:'perf-desktop-viewport',width:1365,height:900,release:'web',perf:true}
];
async function runOne(b,t){
 const id=t.tag+'-'+t.width,report={...t,id,start:now(),kind:t.scope,scope:'actual production distribution in isolated synthetic Free account',pass:false,external:[],pageErrors:[],consoleErrors:[],storageTrace:[],malformedStorageTrace:[],proxy:[],checks:{}};let ctx,p;
 const mark=deniedProxy.length;
 try{
  ctx=await b.newContext({viewport:{width:t.width,height:t.height},deviceScaleFactor:1,hasTouch:t.width<=980,reducedMotion:'no-preference',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  await ctx.route(/^https?:/,r=>{if(new URL(r.request().url()).origin===origin)return r.continue();report.external.push(r.request().url());return r.abort()});
  ctx.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)report.external.push(r.url())});
  ctx.on('weberror',e=>report.pageErrors.push(e.error().message));
  await ctx.addInitScript(({F,performanceOnly})=>{
   if(!performanceOnly){
   const proto=CanvasRenderingContext2D.prototype,states=new WeakMap(),records=[];
   const active=x=>x.canvas?.id==='chart';
   const st=x=>{let s=states.get(x);if(!s){s={candles:0,labels:[]};states.set(x,s)}return s};
   const wrap=(name,fn)=>{const original=proto[name];proto[name]=function(...args){if(active(this))fn(this,args);return original.apply(this,args)}};
   wrap('clearRect',(c,[x,y])=>{if(x===0&&y===0)states.set(c,{candles:0,labels:[]})});
   for(const n of ['strokeRect','fillRect'])wrap(n,(c,[x,y,w])=>{const right=c.canvas.clientWidth-(c.canvas.clientWidth<340?82:90);if(x>=5&&x+w<=right+1&&w>0)st(c).candles++});
   wrap('fillText',(c,[text,x,y])=>st(c).labels.push({text:String(text),x,y}));
   for(const name of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click'])document.addEventListener(name,e=>{
    const t=e.target?.closest?.('#chartFocusToggle,#pairSwipe,#chart,#heldDockClose,#close,#approve,#cancelOrder,#reserveExit,#reserveCancel,#marketStripOpen,#marketPairs button,#nextPair,#priorPair,#latest');
    if(!t)return;records.push({name,id:t.id||t.textContent,pointerType:e.pointerType??null,trusted:e.isTrusted,touches:e.touches?.length??null,x:e.clientX??e.changedTouches?.[0]?.clientX??null,y:e.clientY??e.changedTouches?.[0]?.clientY??null});if(records.length>350)records.shift();
   },{capture:true,passive:true});
   window.__p0Native=()=>records.slice();window.__p0Clear=()=>{records.length=0};
   window.__p0Canvas=()=>{const c=document.getElementById('chart')?.getContext('2d');return c?structuredClone(st(c)):null};
   }
   if(top===self){
    const keys=new Set([F,F+'::backup']);let ordinal=0;window.__p0SaveOrdinal=()=>ordinal;
    const trace=(r)=>console.debug('P0-SAVE-TRACE:'+JSON.stringify({at:Date.now(),document:performance.timeOrigin,ordinal:++ordinal,...r}));
    const storage=Storage.prototype;
    for(const name of ['setItem','removeItem','clear']){
     const orig=storage[name];storage[name]=function(...args){
      const watched=this===localStorage&&(name==='clear'||keys.has(String(args[0]))),r=orig.apply(this,args);
      if(watched)trace({store:'ls',op:name==='setItem'?'set':name==='removeItem'?'delete':'clear',key:name==='clear'?null:String(args[0]),...(name==='setItem'?{raw:String(args[1])}:{})});
      return r
     }
    }
    const store=IDBObjectStore.prototype;
    for(const name of ['put','delete','clear','add']){
     const orig=store[name];store[name]=function(...args){
      const key=name==='put'||name==='add'?args[1]:args[0],watch=this.name==='saves'&&(name==='clear'||keys.has(key)),r=orig.apply(this,args);
      if(watch){const row={store:'idb',op:name,key:name==='clear'?null:key,...((name==='put'||name==='add')?{raw:typeof args[0]==='string'?args[0]:null}:{})};
       trace({...row,phase:'issued'});this.transaction.addEventListener('complete',()=>trace({...row,phase:'complete'}),{once:true});this.transaction.addEventListener('abort',()=>trace({...row,phase:'abort'}),{once:true})}
      return r
     }
    }
    addEventListener('pagehide',()=>trace({op:'pagehide',store:'observer'}));
   }
  },{F,performanceOnly:!!t.perf});
  await ctx.addInitScript(require('./preference-proof.cjs').installParentPrefObservation);if(t.perf)await ctx.addInitScript(require('./indicator-browser-observe.cjs').installPerformanceObservation);else{await ctx.addInitScript(require('./indicator-browser-observe.cjs').installCanvasIndicatorObservation);await ctx.addInitScript(require('./gesture-observe.cjs').installGestureObservation)}
  p=await ctx.newPage();p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(35000);p.on('pageerror',e=>report.pageErrors.push(e.message));p.on('crash',()=>report.pageErrors.push('page crash'));p.on('console',e=>{const v=e.text();if(v.startsWith('P0-SAVE-TRACE:')){try{report.storageTrace.push(JSON.parse(v.slice('P0-SAVE-TRACE:'.length)))}catch(e){report.malformedStorageTrace.push({text:v,error:String(e.message||e)})}}else if(e.type()==='error')report.consoleErrors.push({text:v,location:e.location()})});
  const module=t.perf?'./indicator-performance-case.cjs':t.story?'./indicator-story-case.cjs':t.off?'./indicator-off-case.cjs':'./indicator-cases.cjs';
  await require(module)({E,t,p,ctx,url:origin+'/'+(t.mode||'on')+'/'+t.release+'/?mode=free',report,qa,funs:{seed,enter,frame,save,foreign,fullFinance,mirrored,sameAssets,tap,visible,F}});
  if(t.release==='web'){
   await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
   report.worker=await p.evaluate(async()=>({controller:navigator.serviceWorker.controller?.scriptURL,scope:(await navigator.serviceWorker.getRegistration(location.href))?.scope}));
   assert.equal(report.worker.scope,origin+'/'+(t.mode||'on')+'/web/');assert.equal(report.worker.controller,report.worker.scope+'service-worker.js');
  }else assert.equal(await p.evaluate(()=>navigator.serviceWorker.controller?.scriptURL||null),null);
  assert.deepEqual(report.external,[]);assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.malformedStorageTrace,[]);report.pass=true;
 }catch(e){report.error=String(e.stack||e);if(p)try{await p.screenshot({path:path.join(qa,id+'-failure.png'),timeout:6000})}catch{}}
 finally{
  await ctx?.close().catch(()=>{});report.proxy=deniedProxy.slice(mark);if(report.proxy.length){report.pass=false;report.error=(report.error||'')+' proxy egress denied'}report.end=now();fs.writeFileSync(path.join(qa,id+'.json'),JSON.stringify(report,null,2));
 }
 return report;
}
(async()=>{let b;const start=now(),rows=[];try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;await new Promise(r=>refuse.listen(0,'127.0.0.1',r));
 b=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--mute-audio','--disable-background-networking','--proxy-server=http://127.0.0.1:'+refuse.address().port,'--proxy-bypass-list=localhost;127.0.0.1']});
 for(const t of cases){const r=await runOne(b,t);rows.push({tag:r.tag,width:r.width,height:r.height,pass:r.pass,error:r.error||null,start:r.start,end:r.end,scope:t.scope});fs.writeFileSync(path.join(qa,'attempts.json'),JSON.stringify(rows,null,2))}
 const pass=rows.length===cases.length&&rows.every(r=>r.pass)&&!deniedProxy.length;
 fs.writeFileSync(path.join(qa,'summary.json'),JSON.stringify({pass,expected,required:cases.length,passed:rows.filter(r=>r.pass).length,start,end:now(),actualHardware:false,syntheticOnly:true,externalEgress:deniedProxy,cases:rows,scope:'Indicator R3 candidate independent 6 widths + Story + 2 OFF + 2 uninstrumented-geometry performance viewports; candidate only, actual hardware false'},null,2));
 if(!pass)throw Error('Indicator independent browser gate failed; independent raw case evidence preserved')
 }catch(e){fs.writeFileSync(path.join(qa,'failure.json'),JSON.stringify({start,end:now(),failure:String(e.stack||e)},null,2));throw e}
 finally{await b?.close();server.close();refuse.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
