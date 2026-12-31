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

const crypto=require('node:crypto'),A=assert,sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const E=require(root+'/on/src/jun-finance-lifecycle-engine.js'),build=JSON.parse(fs.readFileSync(root+'/evidence/product-proof.json')),binding=JSON.parse(fs.readFileSync(root+'/evidence/binding.json')),PREF='jun_trade_indicator_prefs_v1';
const rt=build.modes.on.runtimePath,actualHTML=fs.readFileSync(root+'/on/src/jun-trade-connected.html');
A.equal(sha(actualHTML),binding.candidateHTMLSHA256);A.equal(E.tapeCatalogueCount,500);A.equal(sha(fs.readFileSync(root+'/on/web-verified/'+rt)),binding.expectedRuntimeSHA256);
for(const n of [root+'/on/index.html',root+'/on/web-verified/'+rt]){
 const data=fs.readFileSync(n).toString(),m=data.match(/const junTradeConnectedDocument = '([^']*)';/);A.ok(m);A.equal(sha(Buffer.from(m[1],'base64')),binding.candidateHTMLSHA256);
}
const cases=[
 {tag:'tiny',width:320,height:690,release:'web',focus:false},
 {tag:'portrait',width:390,height:844,release:'web',focus:false},
 {tag:'narrow',width:667,height:375,release:'web',focus:true},
 {tag:'land',width:780,height:360,release:'web',focus:true},
 {tag:'wide',width:844,height:390,release:'web',focus:true},
 {tag:'pc',width:1365,height:900,release:'web',focus:false}
];
const a=s=>s.junTradeV1,go=(s,c)=>E.applyReviewed(s,E.token(a(s)),c,c.type==='tick'?null:E.review(s,c));
const fixture=()=>{let s=E.create({...free,walletYen:1500000,lifeSavings:220000},14,'123456789012345678901234');s=go(s,{type:'deposit',amount:600000});while(a(s).tick<17773)s=go(s,{type:'tick'});return {...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567}};
function financialBody(s){const q=structuredClone(a(s));delete q.tick;delete q.rev;return {account:q,wallet:s.walletYen,savings:s.lifeSavings,ledger:s.cashLedger,link:s.junTradeLinkV1,assets:['balls','sandCreditYen','heldPrizes','junDebt','consumer1Debt','consumer2Debt','yamikinDebt','settledDebt','rentArrears'].map(k=>s[k])};}
const jst=t=>new Date((E.EPOCH+t*E.STEP+9*3600)*1000),day=t=>jst(t).toISOString().slice(0,10),time=t=>jst(t).toISOString().slice(11,16),pad=x=>String(x).padStart(2,'0');
const LEGACY={'米雇用統計':['USD','米国'],'ユーロ圏物価':['EUR','欧州'],'英中銀会合':['GBP','英国'],'日銀会合':['JPY','日本']};
function expectedPast(ac,key){
 const m=E.forAccount(ac),lo=Math.ceil((Date.parse(key+'T00:00:00Z')/1000-32400-E.EPOCH)/E.STEP),hi=lo+86400/E.STEP-1,records=[];
 for(let t=17292+Math.ceil((Math.max(1,lo)-17292)/160)*160;t<=Math.min(ac.tick,hi);t+=160){
  const prev=m.news(ac.seed,t-1),pub=m.news(ac.seed,t).published,n=prev.nextName;A.equal(prev.nextTick,t);A.ok(Object.hasOwn(LEGACY,n));
  const [c,area]=LEGACY[n],known=pub&&pub.tick===t&&pub.name===n&&pub.area===area&&typeof pub.title==='string';
  records.push([time(t)+'　'+c,n,known?'公表済 · '+pub.title:'結果未取得 · 歴史速報と同刻のため、定例の結果は未取得です。']);
 }
 return records.reverse();
}
function expectedNext(ac){const n=E.forAccount(ac).news(ac.seed,ac.tick),due=n.nextTick,cur=LEGACY[n.nextName][0],remain=(due-ac.tick)*E.STEP;return {name:n.nextName+'　'+cur+' · '+day(due).slice(5).replace('-','/')+' '+time(due),countdown:'ゲーム内残り '+[Math.floor(remain/3600),Math.floor(remain%3600/60),remain%60].map(pad).join(':'),due,asOf:ac.tick};}
const Storage=require('./storage-browser.cjs'),Owner=require('./owner-raw-proof.cjs'),Reload=require('./reload-proof.cjs');
const trusted=()=>{const events=[];document.addEventListener('click',e=>{const q=e.target?.closest?.('#calendarOpen,#calendarFocusOpen,#calendarDialog button,#calendarDialog summary,#chartFocusToggle,#long,#cancelOrder,#approve,#close,#indicatorSettings,#indicatorFocusSettings,#indicatorCancel,#marketStripOpen,#marketPairs button');if(q)events.push({id:q.id||q.tagName,trusted:e.isTrusted,date:q.dataset?.calDate??null,at:performance.now()})},true);window.__calInput=()=>events.slice();};
function traceStorage({F}){if(top!==self)return;const keys=new Set([F,F+'::backup']);let ordinal=0;window.__p0SaveOrdinal=()=>ordinal;const trace=r=>console.debug('CAL-SAVE:'+JSON.stringify({at:Date.now(),document:performance.timeOrigin,ordinal:++ordinal,...r}));for(const n of ['setItem','removeItem','clear']){const fn=Storage.prototype[n];Storage.prototype[n]=function(...args){const watch=this===localStorage&&(n==='clear'||keys.has(String(args[0]))),r=fn.apply(this,args);if(watch)trace({store:'ls',op:n==='setItem'?'set':n==='removeItem'?'delete':'clear',key:n==='clear'?null:String(args[0]),...(n==='setItem'?{raw:String(args[1])}:{})});return r}}for(const n of ['put','add','delete','clear']){const fn=IDBObjectStore.prototype[n];IDBObjectStore.prototype[n]=function(...args){const key=n==='put'||n==='add'?args[1]:args[0],watch=this.name==='saves'&&(n==='clear'||keys.has(key)),r=fn.apply(this,args);if(watch){const row={store:'idb',op:n,key:n==='clear'?null:key,...((n==='put'||n==='add')?{raw:typeof args[0]==='string'?args[0]:null}:{})};trace({...row,phase:'issued'});this.transaction.addEventListener('complete',()=>trace({...row,phase:'complete'}),{once:true});this.transaction.addEventListener('abort',()=>trace({...row,phase:'abort'}),{once:true})}return r}}addEventListener('pagehide',()=>trace({store:'observer',op:'pagehide'}));}
function boundaryFixture(kind){
 const tick=kind==='midnight'?20860:17900;let s=E.create({...free,walletYen:1500000,lifeSavings:220000},14,'123456789012345678901234');
 while(a(s).tick<tick)s=go(s,{type:'tick'});
 s=go(s,{type:'deposit',amount:kind==='cut'?64653:600000});
 if(kind==='cut')s=go(s,{type:'open',pair:'GBP/JPY',side:-1,size:1000,lev:3});
 if(kind!=='midnight')s=go(s,{type:'reserve',intent:kind==='entry'?'entry':'exit',kind:'stop',pair:'GBP/JPY',side:1,size:1000,lev:3,position:kind==='entry'?null:a(s).position.order,target:194464,ttl:80});
 return {...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567};
}
function replayTo(s,tick){A.ok(tick>=a(s).tick&&tick-a(s).tick<500);while(a(s).tick<tick)s=go(s,{type:'tick'});return s;}
async function boundarySmoke(browser,t,report,kind){
 const c=await browser.newContext({viewport:{width:t.width,height:t.height},deviceScaleFactor:1,hasTouch:t.width<=980,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'no-preference'});let p,f;
 const tr=[];const out={kind,native:[],naturalOnly:true};report.checks.boundary=out;
 try{
  await c.route(/^https?:/,r=>{if(new URL(r.request().url()).origin===origin)return r.continue();report.external.push(r.request().url());return r.abort()});c.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)report.external.push(r.url())});c.on('weberror',e=>report.pageErrors.push(e.error().message));
  await c.addInitScript(trusted);await c.addInitScript(traceStorage,{F});p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>report.pageErrors.push(e.message));p.on('console',e=>{const v=e.text();if(v.startsWith('CAL-SAVE:'))tr.push(JSON.parse(v.slice(9)))});
  const fixture=boundaryFixture(kind);E.validate(fixture);out.fixture=fixture;
  const baseTick=a(fixture).tick,baseDay=day(baseTick),due=kind==='midnight'?(()=>{let q=baseTick;while(day(q)===baseDay)q++;return q})():17932;
  out.due=due;const predicted=replayTo(fixture,due);out.expectedBoundary=predicted;
  if(kind!=='midnight'){const pre=replayTo(fixture,due-1);A.ok(a(pre).pending);if(kind==='cut'){A.ok(a(pre).position&&E.metrics(a(pre)).bp>=10000);A.equal(E.forAccount(a(predicted)).execPrice(a(predicted).seed,due,{side:1,pair:'GBP/JPY'}),194464);A.equal(a(predicted).journal.at(-1).kind,'cut')}else A.equal(a(predicted).journal.at(-1).kind,'reserve-open');A.equal(a(predicted).journal.at(-1).tick,due);out.priorExpected=pre;}
  await seed(p,fixture);const initialRaw=await Storage.initialFixture({p,F,report:{checks:{}},expected:fixture,validate:E.validate});out.initialRaw=initialRaw;
  const url=origin+'/on/web/?mode=free';await enter(p,url);f=await frame(p);
  const click=async(id)=>{const l=f.locator('#'+id);await l.scrollIntoViewIfNeeded();const n=await f.evaluate(()=>window.__calInput().length);if(t.width<=980)await l.tap();else await l.click();const raw=await f.evaluate(n=>window.__calInput().slice(n),n);A.ok(raw.some(x=>x.trusted),id+' not trusted');out.native.push({id,raw})};
  await f.locator('#pair').selectOption('GBP/JPY');await click('calendarOpen');await f.locator('#calendarDialog[open]').waitFor();
  const ui=()=>f.evaluate(()=>{const d=id=>document.getElementById(id);return {selected:d('calDays').querySelector('[aria-pressed=true]')?.dataset.calDate,dayCount:d('calDays').children.length,rows:[...d('calRows').children].map(e=>[...e.children].map(q=>q.textContent)),next:d('calNext').textContent,clock:d('clock').textContent,price:d('last').textContent,countdown:d('calCountdown').textContent,pair:d('pair').value,open:d('calendarDialog').open}});
  async function coherent(){let last;for(let i=0;i<100;i++){const before=await save(p),v=await ui(),after=await save(p),ac=a(before);const wanted=expectedNext(ac),m=E.forAccount(ac),q=m.quote(ac.seed,ac.tick,v.pair,ac.scenario);const price=(q.mid/10**E.digits(v.pair)).toFixed(E.digits(v.pair)),clock=new Date((E.EPOCH+ac.tick*E.STEP)*1000).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})+' JST · ゲーム時計';
   last={save:before,ui:v,wanted,price,clock};if(a(before).rev===a(after).rev&&v.next===wanted.name&&v.countdown===wanted.countdown&&v.price===price&&v.clock===clock){A.deepEqual(a(before),a(replayTo(fixture,ac.tick)));return last}await sleep(80)}throw Error('release/chart clock coherence '+JSON.stringify(last));}
  const before=await coherent();out.before=before;A.ok(a(before.save).tick<due,'natural release boundary passed before read');if(kind!=='midnight'){A.equal(before.wanted.due,due);A.ok(before.ui.rows.some(x=>x[1]==='英中銀会合'&&x[2]==='公表待ち'));A.ok(!before.ui.rows.some(x=>x[0]==='11:43　GBP'&&x[1]==='英中銀会合'&&x[2]!=='公表待ち'))}else A.equal(before.ui.selected,baseDay);
  await p.screenshot({path:path.join(qa,t.tag+'-'+t.width+'-'+kind+'-before.png'),animations:'disabled'});
  await p.waitForFunction(tick=>__JUN_CORE.getSave().junTradeV1.tick>=tick,due,{timeout:180000});
  if(kind==='midnight')await click('calToday');
  const after=await coherent();out.after=after;A.ok(a(after.save).tick>=due);
  if(kind==='midnight'){A.equal(after.ui.selected,day(due));A.equal(after.ui.dayCount,21);A.equal(a(after.save).seq,a(fixture).seq);A.ok(after.ui.rows.filter(x=>x[2]==='公表待ち').length<=1);}
  else{const published=after.ui.rows.filter(x=>x[0]==='11:43　GBP'&&x[1]==='英中銀会合');A.equal(published.length,1);A.ok(published[0][2].startsWith('公表済'));A.notEqual(after.wanted.due,due);const journal=a(after.save).journal.filter(j=>j.tick===due);A.equal(journal.length,1);A.equal(journal[0].kind,kind==='cut'?'cut':'reserve-open');A.equal(a(after.save).pending,null);if(kind==='cut')A.equal(a(after.save).position,null);else A.equal(a(after.save).position.pair,'GBP/JPY');}
  await p.screenshot({path:path.join(qa,t.tag+'-'+t.width+'-'+kind+'-after.png'),animations:'disabled'});
  await click('calClose');await f.locator('#calendarDialog').waitFor({state:'hidden'});const rawBefore=await Storage.stableFour(p,F,{checks:{}},kind+' before reload');out.rawBefore=rawBefore;
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__JUN_CORE);const rawAfter=await Storage.stableFour(p,F,{checks:{}},kind+' after reload');out.rawAfter=rawAfter;
  const restored=JSON.parse(rawAfter.raw[0]);E.validate(restored);A.deepEqual(a(restored),a(replayTo(fixture,a(restored).tick)));A.equal(a(restored).seq,a(after.save).seq);if(kind!=='midnight')A.equal(a(restored).journal.filter(j=>j.tick===due).length,1);else A.deepEqual(a(restored).journal,a(fixture).journal);
  out.reloadRestored=restored;out.noDuplicate=true;out.trace=tr;
 }finally{await c.close()}
}
async function slotSmoke(browser,t,report){
 const c=await browser.newContext({viewport:{width:t.width,height:t.height},deviceScaleFactor:1,hasTouch:t.width<=980,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'no-preference'});let p;
 try{
  await c.route(/^https?:/,r=>{if(new URL(r.request().url()).origin===origin)return r.continue();report.external.push(r.request().url());return r.abort()});c.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)report.external.push(r.url())});c.on('weberror',e=>report.pageErrors.push(e.error().message));
  p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>report.pageErrors.push(e.message));
  await p.goto(origin+'/on/web/?mode=free',{waitUntil:'domcontentloaded'});
  for(const sel of ['#titleNewGameBtn','#wakeUpSkipBtn','#omFallbackMapBtn','.om-index [data-place=locPachinko]','.om-route','#tabSlotFloor','#sitMachineBtn']){const l=p.locator(sel);await l.waitFor({state:'visible'});if(t.width<=980)await l.tap();else await l.click();}
  await p.locator('#slotCabEl').waitFor({state:'visible'});const before=await save(p);
  const geom=await p.evaluate(()=>{const q=document.getElementById('slotMsg'),host=document.getElementById('slotCabEl'),st=getComputedStyle(q),r=e=>{const n=e.getBoundingClientRect();return {x:n.left,y:n.top,r:n.right,b:n.bottom,w:n.width,h:n.height}};const box=r(q),cab=r(host),metric=r(document.querySelector('#slotCabEl .slot-seg-group')),stops=[0,1,2].map(i=>r(document.getElementById('sStop'+i))),range=document.createRange();range.selectNodeContents(q);const textRects=[...range.getClientRects()].filter(v=>v.width&&v.height).map(v=>[v.left,v.top,v.right,v.bottom]);return {text:q.textContent,box,cab,metric,stops,whiteSpace:st.whiteSpace,textOverflow:st.textOverflow,overflow:st.overflow,role:q.getAttribute('role'),live:q.getAttribute('aria-live'),atomic:q.getAttribute('aria-atomic'),textRects,scrollWidth:q.scrollWidth,clientWidth:q.clientWidth,scrollHeight:q.scrollHeight,clientHeight:q.clientHeight};});
  A.equal(geom.whiteSpace,'normal');A.equal(geom.textOverflow,'clip');A.equal(geom.overflow,'visible');A.deepEqual([geom.role,geom.live,geom.atomic],['status','polite','true']);A.ok(geom.box.h>=43.99&&geom.box.x>=geom.cab.x-1&&geom.box.r<=geom.cab.r+1&&geom.metric.b<=geom.box.y+1&&geom.stops.every(x=>x.y>=geom.box.b-1));A.ok(geom.textRects.every(x=>x[0]>=geom.box.x-1&&x[2]<=geom.box.r+1&&x[1]>=geom.box.y-1&&x[3]<=geom.box.b+1));A.ok(geom.scrollWidth<=geom.clientWidth+1&&geom.scrollHeight<=geom.clientHeight+1);
  const after=await save(p);A.equal(before.walletYen,after.walletYen);A.equal(before.rpg.slotSpins,after.rpg.slotSpins);A.equal(before.rpg.slotProfit,after.rpg.slotProfit);A.deepEqual(before.cashLedger,after.cashLedger);report.checks.slotReadOnly={geom,unchanged:true,noBetOrPurchase:true};
  await p.locator('#slotMsg').screenshot({path:path.join(qa,t.tag+'-'+t.width+'-slot-guide.png'),timeout:8000});
 }finally{await c.close()}
}
async function each(browser,t){const id=t.tag+'-'+t.width,report={...t,id,start:now(),pass:false,actualHardware:false,scope:'Actual candidate web distribution in a synthetic V5 account',productTree:build.productTree,external:[],pageErrors:[],consoleErrors:[],storageTrace:[],native:[],checks:{}};let ctx,p,f;
 const mark=deniedProxy.length;
 try{
  ctx=await browser.newContext({viewport:{width:t.width,height:t.height},deviceScaleFactor:1,hasTouch:t.width<=980,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'no-preference'});
  await ctx.route(/^https?:/,r=>{if(new URL(r.request().url()).origin===origin)return r.continue();report.external.push(r.request().url());return r.abort()});
  ctx.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)report.external.push(r.url())});ctx.on('weberror',e=>report.pageErrors.push(e.error().message));
  await ctx.addInitScript(trusted);await ctx.addInitScript(traceStorage,{F});
  p=await ctx.newPage();p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(35000);
  p.on('pageerror',e=>report.pageErrors.push(e.message));p.on('crash',()=>report.pageErrors.push('page crash'));p.on('console',e=>{const text=e.text();if(text.startsWith('CAL-SAVE:'))report.storageTrace.push(JSON.parse(text.slice(9)));else if(e.type()==='error')report.consoleErrors.push({text,location:e.location()})});
  const initial=fixture();await seed(p,initial);const fixtureRaw=await Storage.initialFixture({p,F,report,expected:initial,validate:E.validate}),foreign0=await foreign(p);
  const url=origin+'/on/web/?mode=free';await enter(p,url);f=await frame(p);const touch=t.width<=980;
  const shot=name=>p.screenshot({path:path.join(qa,id+'-'+name+'.png'),animations:'disabled'});
  async function native(locator,label,{min=44,calendar=true}={}){
   await locator.scrollIntoViewIfNeeded();const box=await locator.boundingBox();
   const inside=await locator.evaluate(e=>{const r=e.getBoundingClientRect(),q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,hit:q===e||e.contains(q),disabled:e.disabled??false,tag:e.tagName,type:e.type??null}});
   const outer=box&&await p.evaluate(b=>document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.id,box);
   A.ok(inside.hit&&!inside.disabled&&inside.w>=min&&inside.h>=min&&outer==='junTradeFrame',JSON.stringify({label,inside,outer}));
   const n=await f.evaluate(()=>window.__calInput().length);if(touch)await locator.tap();else await locator.click();
   const raw=await f.evaluate(n=>window.__calInput().slice(n),n);if(calendar)A.ok(raw.some(x=>x.trusted),label+' native input not observed');
   report.native.push({label,inside,outer,raw});
  }
  const button=(id,options)=>native(f.locator('#'+id),id,options);
  if(t.focus){await button('chartFocusToggle');await f.waitForFunction(()=>document.body.classList.contains('chart-focus'));}
  const openID=t.focus?'calendarFocusOpen':'calendarOpen';
  const cashBefore=await save(p),prefBefore=await p.evaluate(k=>localStorage.getItem(k),PREF),pairBefore=await f.locator('#pair').inputValue(),tfBefore=await f.locator('#frame').inputValue();
  E.validate(cashBefore);const marketBefore=E.forAccount(a(cashBefore));A.equal(marketBefore.tapeCatalogueCount,500);
  async function snapshot(){return f.evaluate(()=>{const d=id=>document.getElementById(id),r=e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,w:b.width,h:b.height}};const days=d('calDays'),selected=days.querySelector('[aria-pressed=true]'),sr=selected?r(selected):null,dr=r(days),modal=r(d('calendarDialog'));return {innerWidth,innerHeight,modal,dayBand:dr,display:getComputedStyle(days).display,scrollLeft:days.scrollLeft,scrollWidth:days.scrollWidth,clientWidth:days.clientWidth,days:[...days.children].map(e=>({date:e.dataset.calDate,selected:e.getAttribute('aria-pressed'),label:e.getAttribute('aria-label'),rect:r(e)})),selectedVisible:!!sr&&sr.left>=dr.left-1&&sr.right<=dr.right+1&&sr.top>=dr.top-1&&sr.bottom<=dr.bottom+1,focus:document.activeElement?.id,next:d('calNext').textContent,countdown:d('calCountdown').textContent,scrollTop:d('calendarDialog').scrollTop,summary:d('calSummary').textContent,caution:d('calCaution').textContent,rows:[...d('calRows').children].map(e=>[...e.children].map(x=>x.textContent)),more:d('calMore').hidden,open:d('calendarDialog').open};});}
  async function stableNext(){let last;for(let i=0;i<50;i++){const before=await save(p),v=await snapshot(),after=await save(p),want=expectedNext(a(before));last={before:a(before),v,want};if(a(before).rev===a(after).rev&&v.next===want.name&&v.countdown===want.countdown)return last;await sleep(80)}throw Error('canonical next mismatch:'+JSON.stringify(last));}
  async function open(){await button(openID);await f.locator('#calendarDialog[open]').waitFor();await f.locator('#calDays button').first().waitFor();return snapshot();}
  const first=await open();report.checks.first=first;A.equal(first.days.length,21);A.equal(first.days.filter(x=>x.selected==='true').length,1);A.ok(first.selectedVisible&&first.focus==='calClose');A.ok(first.modal.w>260&&first.modal.left>=-1&&first.modal.right<=first.innerWidth+1&&first.modal.top>=-1&&first.modal.bottom<=first.innerHeight+1);A.ok(first.days.every(x=>x.rect.w>=44&&x.rect.h>=44));
  A.equal(first.display,t.tag==='pc'?'grid':'flex');if(t.tag==='pc')A.equal(new Set(first.days.map(x=>x.rect.top)).size,3);else A.ok(first.scrollWidth>first.clientWidth);
  report.checks.next=await stableNext();await shot('initial');
  if(touch){
   // Actual native date strip swipe; start/end coordinates within visible band.
   const b=await f.locator('#calDays').boundingBox(),session=await ctx.newCDPSession(p),left0=first.scrollLeft;
   try{const x=b.x+b.width*.8,y=b.y+b.height*.47,d=Math.min(160,b.width*.57);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});for(let i=1;i<=7;i++){await sleep(30);await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-d*i/7,y,id:1}]});}await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});for(let i=0;i<20&&await f.locator('#calDays').evaluate(e=>e.scrollLeft)<=left0+15;i++)await sleep(50);
    const left1=await f.locator('#calDays').evaluate(e=>e.scrollLeft);report.checks.swipe={left0,left1,nativeCDP:true};A.ok(left1>left0+15,'native horizontal date swipe did not scroll');
   }finally{await session.detach()}
  }
  const future=first.days.at(-1).date;await native(f.locator('button[data-cal-date="'+future+'"]'),'future');const unknown=await snapshot();report.checks.future=unknown;A.equal(unknown.summary,'予定未公表');A.equal(unknown.rows.length,0);A.ok(unknown.selectedVisible);if(touch)A.ok(unknown.scrollLeft>0);A.ok(unknown.caution.includes('未公表')&&unknown.caution.includes('未提供'));await shot('future');
  await button('calClose');await f.locator('#calendarDialog').waitFor({state:'hidden'});await f.waitForFunction(id=>document.activeElement?.id===id,openID);
  const reopened=await open();report.checks.reopenedToday=reopened;A.equal(reopened.days[0].selected,'true');A.ok(reopened.selectedVisible&&reopened.scrollLeft<=1&&reopened.scrollTop<=1);await shot('reopened-today');
  // Keep exercising remaining functions even if current candidate has the re-open scroll defect; final gate still fails.
  await native(f.locator('button[data-cal-date="'+future+'"]'),'future again');await button('calToday');const todayReset=await snapshot();A.ok(todayReset.selectedVisible&&todayReset.scrollLeft<=1);await native(f.locator('button[data-cal-date="'+future+'"]'),'future before prev');await button('calPrev');const previousReset=await snapshot();A.ok(previousReset.selectedVisible&&previousReset.scrollLeft<=1);await native(f.locator('button[data-cal-date="'+previousReset.days.at(-1).date+'"]'),'future before forward');await button('calForward');const forwardReset=await snapshot();A.ok(forwardReset.selectedVisible&&forwardReset.scrollLeft<=1);report.checks.explicitNavigation={todayReset,previousReset,forwardReset};await button('calPrev');const pastDay=day(a(await save(p)).tick-86400/E.STEP),pastBtn=f.locator('button[data-cal-date="'+pastDay+'"]');await native(pastBtn,'past-date');
  let past=await snapshot();const want=expectedPast(a(await save(p)),pastDay),expectInit=t.focus?3:t.tag==='pc'?6:4;A.equal(want.length,36);A.equal(past.rows.length,expectInit);A.deepEqual(past.rows,want.slice(0,expectInit));
  const historyPages=[past.rows.length];while(!past.more){await button('calMore');past=await snapshot();A.deepEqual(past.rows,want.slice(0,past.rows.length));historyPages.push(past.rows.length);}
  A.equal(past.rows.length,36);report.checks.history={pastDay,want,ui:past,pages:historyPages,account:a(await save(p))};await shot('history');
  await native(f.locator('#calSeriesBox summary'),'series-guide');const initialGuide=await f.evaluate(()=>({open:document.getElementById('calSeriesBox').open,count:document.getElementById('calSeries').childElementCount})),guideStart=Date.now();report.checks.guideObservation={initial:initialGuide,waitLimitMs:2000};await f.waitForFunction(()=>document.getElementById('calSeriesBox').open&&document.getElementById('calSeries').childElementCount===16,null,{timeout:2000});const settledGuide=await f.evaluate(()=>({open:document.getElementById('calSeriesBox').open,count:document.getElementById('calSeries').childElementCount}));Object.assign(report.checks.guideObservation,{settled:settledGuide,waitMs:Date.now()-guideStart});const guide=await f.locator('#calSeries li').evaluateAll(es=>es.map(e=>[...e.children].map(q=>q.textContent)));
  report.checks.guide=guide;A.equal(guide.length,16);A.equal(guide.filter(x=>x[2]==='ゲーム内で公表').length,4);A.equal(guide.filter(x=>x[2]==='参考').length,12);A.equal(new Set(guide.map(x=>x[0])).size,9);
  if(t.tag==='narrow'){await p.setViewportSize({width:390,height:844});await f.waitForFunction(()=>!document.body.classList.contains('chart-focus'));const rotated=await snapshot();A.equal(rotated.days.find(x=>x.selected==='true').date,pastDay);await p.setViewportSize({width:t.width,height:t.height});const returned=await snapshot();A.equal(returned.days.find(x=>x.selected==='true').date,pastDay);report.checks.rotation={rotated,returned};await button('calClose');await f.locator('#calendarDialog').waitFor({state:'hidden'});if(!await f.evaluate(()=>document.body.classList.contains('chart-focus'))){await button('chartFocusToggle');await f.waitForFunction(()=>document.body.classList.contains('chart-focus'))}}
  else{await p.keyboard.press('Escape');await f.locator('#calendarDialog').waitFor({state:'hidden'});await f.waitForFunction(id=>document.activeElement?.id===id,openID);}
  const cashAfterCalendar=await save(p);E.validate(cashAfterCalendar);A.deepEqual(financialBody(cashAfterCalendar),financialBody(cashBefore));A.equal(await p.evaluate(k=>localStorage.getItem(k),PREF),prefBefore);A.equal(await f.locator('#pair').inputValue(),pairBefore);A.equal(await f.locator('#frame').inputValue(),tfBefore);
  report.checks.calendarOnly={before:cashBefore,after:cashAfterCalendar,prefsBefore:prefBefore,prefsAfter:await p.evaluate(k=>localStorage.getItem(k),PREF),pairBefore,tfBefore};
  // Existing news-to-related-pair path: actual native button, no new market feature.
  if(t.focus){await button('chartFocusToggle');await f.waitForFunction(()=>!document.body.classList.contains('chart-focus'));}
  await button('marketStripOpen',{min:36});await f.locator('#marketPairs button').first().waitFor({state:'visible'});
  const pairs=await f.locator('#marketPairs button').allTextContents();A.ok(pairs.length>=1&&pairs.length<=3&&pairs.every(x=>E.PAIRS.includes(x)));
  const from=await f.locator('#pair').inputValue(),dest=pairs.find(x=>x!==from)||pairs[0];await native(f.locator('#marketPairs button').filter({hasText:dest}),'news-related-pair',{min:36});await f.waitForFunction(pair=>document.getElementById('pair').value===pair&&document.activeElement?.id==='deskChart',dest);
  const newsAfter=await save(p);A.deepEqual(financialBody(newsAfter),financialBody(cashAfterCalendar));A.equal(await p.evaluate(k=>localStorage.getItem(k),PREF),prefBefore);report.checks.relatedPair={from,dest,pairs,actualChartPair:await f.locator('#pair').inputValue(),focus:await f.evaluate(()=>document.activeElement?.id),before:cashAfterCalendar,after:newsAfter};
  if(t.focus){await button('chartFocusToggle');await f.waitForFunction(()=>document.body.classList.contains('chart-focus'));}
  // Existing indicator modal remains accessible and does not make a trade.
  const indicator=t.focus?'indicatorFocusSettings':'indicatorSettings';await button(indicator);await f.locator('#indicatorDialog[open]').waitFor();await button('indicatorCancel');await f.locator('#indicatorDialog').waitFor({state:'hidden'});
  A.deepEqual(financialBody(await save(p)),financialBody(cashAfterCalendar));A.equal(await p.evaluate(k=>localStorage.getItem(k),PREF),prefBefore);
  if(t.focus){await button('chartFocusToggle');await f.waitForFunction(()=>!document.body.classList.contains('chart-focus'));}
  await f.locator('#pair').selectOption('USD/JPY');await f.locator('#size').selectOption('100');await f.locator('#lev').selectOption('3');
  const orderBase=await save(p);await button('long',{min:36});await f.locator('#confirm[open]').waitFor();await button('cancelOrder',{min:36});await f.locator('#confirm').waitFor({state:'hidden'});A.deepEqual(financialBody(await save(p)),financialBody(orderBase));
  async function approve(id,kind){const before=await save(p),seq=a(before).seq;await button(id,{min:36});await f.locator('#confirm[open]').waitFor();for(let i=0;i<12;i++){const text=await f.evaluate(()=>({open:document.getElementById('confirm').open,text:document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent}));if(!text.open)break;await button('approve',{min:36});await f.waitForFunction(x=>!document.getElementById('confirm').open||document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent!==x,text.text,{timeout:5000})};await p.waitForFunction(seq=>__JUN_CORE.getSave().junTradeV1.seq===seq+1,seq);await f.locator('#confirm').waitFor({state:'hidden'});const after=await save(p);E.validate(after);A.equal(a(after).journal.at(-1).kind,kind);return {before,after};}
  const opened=await approve('long','open');A.equal(a(opened.after).position.pair,'USD/JPY');const closed=await approve('close','close');A.equal(a(closed.after).position,null);sameAssets(orderBase,closed.after);report.checks.orders={orderBase,opened,closed};
  const endBefore=await Storage.stableFour(p,F,report,'calendar and trades live'),head=JSON.parse(endBefore.raw[0]);A.equal(a(head).seq,a(closed.after).seq);const chain=Owner.verifyOwnerChain({before:fixtureRaw,after:endBefore,trace:report.storageTrace,key:F,validate:E.validate});report.checks.ownerChain=chain;A.ok(chain.pass,JSON.stringify(chain.issues));
  const foreign1=await foreign(p);A.deepEqual(foreign1,foreign0);
  // Exit finance, normal reload and verify the account/journal remains in the same V5.
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__JUN_CORE);const reRaw=await Storage.stableFour(p,F,report,'post reload'),reHead=JSON.parse(reRaw.raw[0]);E.validate(reHead);A.deepEqual(financialBody(reHead),financialBody(head));report.checks.v5={before:endBefore,after:reRaw,head,reHead,foreignUnchanged:true};
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});report.worker=await p.evaluate(async()=>({controller:navigator.serviceWorker.controller?.scriptURL,scope:(await navigator.serviceWorker.getRegistration(location.href))?.scope}));A.equal(report.worker.scope,origin+'/on/web/');A.equal(report.worker.controller,report.worker.scope+'service-worker.js');
  if(t.tag==='portrait')await boundarySmoke(browser,t,report,'entry');if(t.tag==='pc')await boundarySmoke(browser,t,report,'cut');if(t.tag==='narrow')await boundarySmoke(browser,t,report,'midnight');await slotSmoke(browser,t,report);A.deepEqual(report.external,[]);A.deepEqual(report.pageErrors,[]);A.ok(reopened.selectedVisible,'reopen resets selected date but leaves it outside the visible strip');report.pass=true;
 }catch(e){report.error=String(e.stack||e);if(p)try{await p.screenshot({path:path.join(qa,id+'-failure.png'),timeout:8000})}catch{}}
 finally{await ctx?.close().catch(()=>{});report.proxy=deniedProxy.slice(mark);if(report.proxy.length){report.pass=false;report.error=(report.error||'')+' proxy denied egress'}report.end=now();fs.writeFileSync(path.join(qa,id+'.json'),JSON.stringify(report,null,2));}
 return report;
}
(async()=>{let b;const start=now(),rows=[];try{await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;await new Promise(r=>refuse.listen(0,'127.0.0.1',r));b=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--mute-audio','--disable-background-networking','--proxy-server=http://127.0.0.1:'+refuse.address().port,'--proxy-bypass-list=localhost;127.0.0.1']});
for(const t of cases){const r=await each(b,t);rows.push({id:r.id,width:r.width,height:r.height,pass:r.pass,error:r.error||null,start:r.start,end:r.end});fs.writeFileSync(path.join(qa,'attempts.json'),JSON.stringify(rows,null,2));}
const pass=rows.length===cases.length&&rows.every(x=>x.pass)&&!deniedProxy.length;fs.writeFileSync(path.join(qa,'summary.json'),JSON.stringify({pass,start,end:now(),required:6,passed:rows.filter(x=>x.pass).length,actualHardware:false,sourceSHA:sha(actualHTML),productTree:build.productTree,base:binding.officialCommit,externalEgress:deniedProxy,cases:rows},null,2));if(!pass)throw Error('6-width actual gate failed; retain raw');}finally{await b?.close();server.close();refuse.close()}})().catch(e=>{console.error(e);process.exitCode=1});
