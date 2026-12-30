'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),qa=path.resolve(process.argv[3]),data=JSON.parse(fs.readFileSync(__dirname+'/fixture.json')),F='junchan_gamble_rpg_v7::free_life_v1',S='junchan_gamble_rpg_v7';
fs.mkdirSync(qa,{recursive:false});
const free={version:5,gameMode:'free',day:21,clockMin:540,walletYen:150000,lifeSavings:9500,junDebt:3300,consumer1Debt:100,consumer2Debt:200,yamikinDebt:300,settledDebt:400,rentArrears:500,balls:92,sandCreditYen:1700,heldPrizes:{gold5000:1,silver1000:2,bronze200:3},cashLedger:[],lastSavedAt:1,sanity:75,addiction:25,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:48,hp:93,commu:60,social:60,timeSlot:0,prologueSeen:true,diary:['旧Free fixture'],parlorHeat:90,arrestCount:0,halowsRank:2}};
const story={version:5,day:29,walletYen:123456,junDebt:650000,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:38,timeSlot:0,prologueSeen:true,gpa:1.15,hp:82,diary:[]},lastSavedAt:1};
const types={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',json:'application/json',png:'image/png',webmanifest:'application/manifest+json',mp3:'audio/mpeg',webp:'image/webp'};
const netProof=require('./offline-proof.cjs'),probe=netProof.createNetworkProbe('/on/web/');
const server=http.createServer((req,res)=>{try{probe.observe(req);if(probe.handle(req,res))return;const u=new URL(req.url,'http://localhost');if(u.pathname==='/qa-seed'){res.writeHead(200,{'Content-Type':types.html});res.end('<!doctype html><meta charset=utf-8><title>synthetic seed</title>');return}const m=u.pathname.match(/^\/(off|on|legacy)\/(web|single)\/(.*)$/);if(!m){res.writeHead(404);res.end();return}const b=path.join(root,m[1],m[2]==='web'?'web-verified':''),f=path.resolve(b,m[3]||'index.html');if(!f.startsWith(b+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':types[path.extname(f).slice(1)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(500);res.end()}});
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
const save=p=>p.evaluate(()=>structuredClone(window.__JUN_CORE.getSave())),getRaw=p=>p.evaluate(F=>localStorage.getItem(F),F),tap=(f,id,w)=>(typeof f.viewportSize==='function'?f.viewportSize():f.page().viewportSize()).width<=790?f.locator('#'+id).tap():f.locator('#'+id).click(),visible=async(p,id)=>p.locator('#'+id).isVisible().catch(()=>false);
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
async function confirm(f,id){await tap(f,id,390);await f.locator('#confirm[open]').waitFor();for(let i=0;i<12;i++){await tap(f,'approve',390);if(!await f.locator('#confirm').isVisible())return;await f.waitForTimeout(90)}throw Error('confirmation did not finish '+id)}
function finance(x){return {wallet:x.walletYen,bank:x.lifeSavings,cash:x.junTradeV1.cash,debt:x.junTradeV1.debt,realized:x.junTradeV1.realized,seq:x.junTradeV1.seq,position:x.junTradeV1.position,run:x.junTradeV1.run}}
const sameAssets=(a,b)=>{for(const key of ['balls','sandCreditYen','heldPrizes','junDebt','consumer1Debt','consumer2Debt','yamikinDebt','settledDebt','rentArrears'])assert.deepEqual(a[key],b[key],key)};
function fullFinance(s){const keys=['version','gameMode','freeSaveHeadVersion','junTradeLinkV1','junTradeTickWall','walletYen','lifeSavings','cashLedger','junTradeV1'];for(const k of keys)assert(Object.hasOwn(s,k),k);return Object.fromEntries(keys.map(k=>[k,s[k]]))}
function journal(s,kinds){const a=s.junTradeV1;assert.equal(a.anchor.seq,0);assert.equal(a.seq,kinds.length);assert.deepEqual(a.journal.map(j=>j.kind),kinds);assert.deepEqual(a.journal.map(j=>j.id),kinds.map((_,i)=>i+1));for(let i=0;i<a.journal.length;i++){const j=a.journal[i];assert(j.rev>(i?a.journal[i-1].rev:0));assert(j.rev<=a.rev);if(j.kind==='close'){const open=a.journal.find(o=>o.kind==='open'&&o.order===j.order);assert(open&&j.pair===open.pair,'close must settle the preceding position')}}}
function exactMirror(local,mirror,live){assert.equal(typeof local,'string');assert.equal(typeof mirror,'string');assert.equal(mirror,local,'complete current V5 bytes differ across stores');const doc=JSON.parse(local);assert.deepEqual(fullFinance(doc),fullFinance(live),'complete finance, wallet, bank, cash ledger or linkage differs');return doc}
async function mirrored(p){return p.evaluate(async(F)=>{const value=await new Promise((res,rej)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>rej(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('saves','readonly'),r=t.objectStore('saves').get(F);t.oncomplete=()=>{d.close();res(r.result)};t.onerror=()=>rej(t.error)}});return [localStorage.getItem(F),value,structuredClone(__JUN_CORE.getSave())]},F)}

const A=assert;
async function headRaw(p){return p.evaluate(async F=>{const raw=localStorage.getItem(F),backup=localStorage.getItem(F+'::backup'),idb=await new Promise((ok,no)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>no(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('saves','readonly'),s=t.objectStore('saves'),h=s.get(F),b=s.get(F+'::backup');t.oncomplete=()=>{db.close();ok([h.result,b.result])};t.onerror=()=>{db.close();no(t.error)}}});return [raw,backup,...idb]},F)}
const E=require(root+'/on/src/jun-finance-lifecycle-engine.js'),H=require(root+'/on/src/v5-finance-host.js'),O=require(root+'/legacy/src/jun-finance-lifecycle-engine.js'),Storage=require('./storage-browser.cjs'),{migrationFixture}=require('./guard-extra.cjs'),crypto=require('node:crypto'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),funs={save,tap,frame,confirm,seed,enter,mirrored,exactMirror,finance,sameAssets,foreign,fullFinance,F,headRaw};
function linkedFixture(){let s=E.create({...structuredClone(free),walletYen:1500000,lifeSavings:220000,cashLedger:[]},550,'0123456789abcdef01234567'),a=s.junTradeV1;const c={type:'deposit',amount:100000};s=E.applyReviewed(s,E.token(a),c,E.review(s,c));for(let i=0;i<3;i++)s=E.apply(s,E.token(s.junTradeV1),{type:'tick'});return {...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567}}
async function guards(p,ctx,url,tag,report){
 if(tag==='two-tabs'){
  const {state,expected}=migrationFixture(root,free),ownerObserver=await Storage.installOwnerObserver(p,F,report);
  await seed(p,state);const initialFour=await Storage.initialFixture({p,F,report,expected:state,validate:d=>H.validateIntegrated(E,d)});
  await require('./two-tabs-retry.cjs')({p,ctx,url,funs,report,state,E,H,expectedBoundary:expected.boundary,ownerObserver,initialFour});return
 }
 const linked=tag!=='off-plain',state=linked?linkedFixture():free;await seed(p,state);const raw=await headRaw(p),other0=await foreign(p);
 if(tag==='off-linked'||tag==='old-protect'){
  A.equal(state.junTradeV1.marketEpoch.alg,4);
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.getByRole('heading',{name:'金融または新形式の保存を保護中'}).waitFor({timeout:20000});
  A.equal(await p.locator('#openJunTradeBtn').count(),0);await sleep(6000);A.deepEqual(await headRaw(p),raw);A.deepEqual(await foreign(p),other0);report.guard={protected:true,noChanges:true,actualAlg4Fixture:true,blobSHA:raw.map(x=>hash(x))};return
 }
 await enter(p,url);A.equal(await p.evaluate(()=>!!__JUN_CORE.getFreeWriterCapability().finance),false);A.equal(await p.locator('#openJunTradeBtn').count(),0);const before=await save(p);A.ok(!before.junTradeV1);await sleep(7000);const after=await save(p);A.ok(!after.junTradeV1);A.equal(after.walletYen,before.walletYen);A.equal(after.lifeSavings,before.lifeSavings);if(tag==='story')A.deepEqual(await headRaw(p),raw);
 // Story's own autosave is permitted; all other foreign stores remain exact.
 const other1=await foreign(p);for(const k of Object.keys(other0))if(tag!=='story'||!['story','storyBackup','storyIDB','storyBackupIDB'].includes(k))A.deepEqual(other1[k],other0[k],k);
 report.guard={marketAbsent:true,walletUnchanged:true,storyFreePreserved:tag==='story',foreignNonStoryPreserved:true};
}

function clockstamp(){return new Date().toISOString()}
async function one(browser,t){
 const {tag,width,height,mode='free',flag='on',release='web',video=false}=t;
 const id=tag+'-'+width+'-'+flag+'-'+release,report={id,tag,start:clockstamp(),width,height,flag,mode,release,video,scope:'synthetic actual distribution, localhost only',external:[],pageErrors:[],consoleErrors:[],proxy:[],pass:false};
 let c,p,v;const proxy0=deniedProxy.length;
 try{
  c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<=790,reducedMotion:'no-preference',locale:'ja-JP',timezoneId:'Asia/Tokyo',...(video?{recordVideo:{dir:path.join(qa,'videos'),size:{width,height}}}:{})});
  await c.route(/^https?:/,r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();report.external.push(u.href);return r.abort()});
  c.on('weberror',e=>report.pageErrors.push(e.error().message));
  c.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)report.external.push(r.url())});
  if(tag==='p0-ui-rail'){report.checks={};report.storageTrace=[];await require('./p0-observer.cjs')(c,F)}
  p=await c.newPage();v=p.video();p.on('pageerror',e=>report.pageErrors.push(e.message));p.on('crash',()=>report.pageErrors.push('page crash'));p.on('console',m=>{if(tag==='p0-ui-rail'&&m.text().startsWith('P0-SAVE-TRACE:'))report.storageTrace.push(JSON.parse(m.text().slice('P0-SAVE-TRACE:'.length)));else if(m.type()==='error')report.consoleErrors.push({text:m.text(),location:m.location()})});p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(35000);
  const url=origin+'/'+flag+'/'+release+'/?mode='+mode,args={tag,width,p,ctx:c,url,origin,funs,fixt:free,gameRoot:root,report,artifactDir:qa,release,offline:{server,probe,netProof}};
  if(Object.hasOwn(require('./precondition-old-market.cjs').spec,tag))await require('./migration-browser.cjs')(args);
  else if(['offline-reload','legacy-active'].includes(tag))await require('./guard-extra.cjs')(args);
  else if(tag==='p0-ui-rail')await require('./p0-cases.cjs')({E,t:{tag:'landscape-gesture',width,height,release},p,ctx:c,url,report,qa,funs});
  else if(['off-plain','off-linked','old-protect','story','two-tabs'].includes(tag))await guards(p,c,url,tag,report);
  else A.fail('unknown fixed case '+tag);
  if(release==='web'&&!['off-linked','old-protect'].includes(tag)){await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});report.worker=await p.evaluate(async()=>({controller:navigator.serviceWorker.controller?.scriptURL,scope:(await navigator.serviceWorker.getRegistration(location.href))?.scope}));A.equal(report.worker.scope,origin+'/'+flag+'/web/');A.equal(report.worker.controller,report.worker.scope+'service-worker.js')}
  if(release==='single')A.equal(await p.evaluate(()=>navigator.serviceWorker.controller?.scriptURL||null),null);
  if(tag==='offline-reload'){
   A.equal(report.market.networkProof.pass,true,'actual origin-off/SW/uncached nonce proof');
   const u=report.market.networkProof.online.url;report.expectedProbeConsoleErrors=report.consoleErrors.filter(x=>x.location?.url===u&&/^Failed to load resource:.*net::ERR_(INTERNET_DISCONNECTED|NETWORK_CHANGED|ADDRESS_UNREACHABLE|CONNECTION_REFUSED|CONNECTION_RESET|FAILED)/.test(x.text));
   A.deepEqual(report.consoleErrors.filter(x=>!report.expectedProbeConsoleErrors.includes(x)),[],'unexpected page console errors');
  }else A.deepEqual(report.consoleErrors,[]);
  A.deepEqual(report.external,[]);A.deepEqual(report.pageErrors,[]);A.deepEqual(deniedProxy.slice(proxy0),[]);
  await c.close();c=null;
  if(video){const f=await v.path(),b=fs.readFileSync(f),timing=require('./webm-packet-span.cjs').verifyVideoPacketSpan(f,b);
   report.videoProof={file:path.relative(qa,f),bytes:b.length,sha256:hash(b),...timing,unmodified:true,normalRate:true};
  }
  A.deepEqual(deniedProxy.slice(proxy0),[]);report.pass=true;
 }catch(e){report.error=String(e.stack||e);if(p&&!p.isClosed()){try{report.body=(await p.locator('body').innerText({timeout:1500})).slice(0,1200);await p.screenshot({path:path.join(qa,id+'-failure.png'),timeout:3000})}catch{}}}
 finally{await c?.close().catch(e=>{report.closeError=String(e);report.pass=false});if(video&&v&&!report.videoProof){try{const f=await v.path(),bytes=fs.readFileSync(f);report.failedVideo={file:path.relative(qa,f),bytes:bytes.length,sha256:hash(bytes)}}catch{}}report.proxy=deniedProxy.slice(proxy0);if(report.proxy.length||report.external.length)report.pass=false;report.end=clockstamp();fs.writeFileSync(path.join(qa,id+'.json'),JSON.stringify(report,null,2))}
 return report;
}
const fullCases=[
 {tag:'pc-397-500-ster49',width:1365,height:1050,video:true},
 {tag:'phone-397-500-snbfloor11',width:390,height:844,video:true},
 {tag:'lc-397-500-ster49',width:390,height:844},
 {tag:'indirect-397-500-ash10',width:780,height:360,release:'single'},
 {tag:'compat-446-500',width:320,height:690},
 {tag:'compat-397-446-500',width:390,height:844},
 {tag:'offline-reload',width:390,height:844},
 {tag:'two-tabs',width:390,height:844},
 {tag:'old-protect',width:390,height:844,flag:'legacy'},
 {tag:'off-plain',width:390,height:844,flag:'off'},
 {tag:'off-linked',width:390,height:844,flag:'off'},
 {tag:'story',width:390,height:844,mode:'story'},
 {tag:'legacy-active',width:390,height:844},
 {tag:'p0-ui-rail',width:390,height:844}
];A.equal(fullCases.length,14);
const singleLandscape=process.argv[4]==='--only-landscape';A.ok(singleLandscape,'R4 diagnostic is residual landscape only, never reruns the prior thirteen');
const cases=fullCases.filter(x=>x.tag==='indirect-397-500-ash10');A.equal(cases.length,1);
(async()=>{let b;const start=clockstamp(),rows=[];try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;await new Promise(r=>refuse.listen(0,'127.0.0.1',r));
 b=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--mute-audio','--disable-background-networking','--proxy-server=http://127.0.0.1:'+refuse.address().port,'--proxy-bypass-list=localhost;127.0.0.1']});
 for(const t of cases){const r=await one(b,t);rows.push({tag:r.tag,width:r.width,pass:r.pass,error:r.error||null,video:r.videoProof||null,start:r.start,end:r.end});fs.writeFileSync(path.join(qa,'attempts.json'),JSON.stringify(rows,null,2))}
 await b.close();b=null;const vids=rows.filter(x=>x.video);
 const pass=rows.length===1&&rows.every(x=>x.pass)&&vids.length===0&&!deniedProxy.length;
 fs.writeFileSync(path.join(qa,'summary.json'),JSON.stringify({pass,start,end:clockstamp(),residualOnly:'indirect-397-500-ash10',priorR2:{run:52729375662,artifactSHA256:'5094e02159c1fec1a8b95fcc20de780475d6a8e9d7df24cad59d293c0226c709',originalPass:13,originalRequired:14},priorR3:{run:52732675516,artifactSHA256:'3d9fe427b600ea831c7b22dd2ddd68c8ca7f59b0a32915a1f46f854f86e38a29',originalPass:0,originalRequired:1},required:cases.length,completed:rows.length,passed:rows.filter(x=>x.pass).length,actualHardware:false,syntheticOnly:true,noExternalEgress:!deniedProxy.length,proxy:deniedProxy,fixedBuildOnly:{run:52726742438,artifactSHA256:'c8a492ce363047e8532974cc5869cae7540acc561203b2d67b9619c850b3c447',productTree:'c083083cbd3dc4f3912bff903db324c7e22d3b77'},actualVideoUnedited:vids,cases:rows},null,2));
 if(!pass)throw Error('formal market500 single residual landscape browser gate failed; evidence retained')
 }catch(e){fs.writeFileSync(path.join(qa,'failure.json'),JSON.stringify({start,end:clockstamp(),failure:String(e.stack||e)},null,2));throw e}
 finally{await b?.close();server.close();refuse.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
