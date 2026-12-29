'use strict';
// Product-related route regression; isolated local player only, no real account/finance order.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const r=path.resolve(process.env.CARD_ROOT||''),E=require(path.join(r,'src/jun-finance-lifecycle-engine.js')),qa=path.resolve(process.env.QA_DIR||''),fmt=process.env.FORMAT||'web',key='junsei.setouchi-card-lab.v1',save='junchan_gamble_rpg_v7',base='/junsei-simulator/';
assert(process.env.CARD_ROOT&&process.env.QA_DIR);fs.mkdirSync(qa,{recursive:true});
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname===base+'qa-seed'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end('<!doctype html><meta charset=utf-8><title>Isolated test seed</title>');return}if(!u.pathname.startsWith(base)){res.writeHead(404);res.end();return}const f=path.resolve(r,u.pathname.slice(base.length)||'index.html');if(!f.startsWith(r+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}const mime={'.js':'application/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)});
const report={format:fmt,syntheticOnly:true,stages:[],errors:[],external:[]},note=s=>report.stages.push({s,at:new Date().toISOString()});
(async()=>{let b;try{
 await new Promise(x=>server.listen(0,'127.0.0.1',x));const origin='http://127.0.0.1:'+server.address().port+base;
 b=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true});const p=await c.newPage();p.setDefaultTimeout(50000);p.on('pageerror',e=>report.errors.push(String(e)));p.on('crash',()=>report.errors.push('renderer crash'));c.on('request',q=>{if(/^https?:/.test(q.url())&&!q.url().startsWith(origin))report.external.push(q.url())});
 await c.route(/^https?:/,async q=>{if(q.request().url().startsWith(origin))await q.continue();else await q.abort()});
 const hit=async(f,s)=>f.locator(s).tap(),vis=s=>p.locator(s).isVisible();
 note('one isolated browser profile with legacy Story and Free saves in LS and IDB');
 await p.goto(origin+'qa-seed',{waitUntil:'domcontentloaded'});
 const seed=await p.evaluate(async save=>{
  const rows={};for(const mode of ['story','free']) {
   const k=mode==='free'?save+'::free_life_v1':save;
   const state={version:5,gameMode:mode,day:mode==='free'?365:29,walletYen:mode==='free'?150000:123456,lifeSavings:9500,lastSavedAt:1,rpg:{career:'student',credits:48,hp:93,timeSlot:0,prologueSeen:true},settings:{sound:false,bgm:false}};
   if(mode==='story')state.junDebt=650000;
   rows[k]=rows[k+'::backup']=JSON.stringify(state);
  }
  for(const [k,v] of Object.entries(rows))localStorage.setItem(k,v);
  await new Promise((ok,fail)=>{const req=indexedDB.open('JunchanAutoSaveDB',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onerror=()=>fail(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readwrite');for(const [k,v] of Object.entries(rows))tx.objectStore('saves').put(v,k);tx.oncomplete=()=>{db.close();ok()};tx.onerror=()=>fail(tx.error)}});
  return rows;
 },save);
 const foreign=()=>p.evaluate(async k=>{
  const keys=[k,k+'::backup'];const values=await new Promise((ok,fail)=>{const req=indexedDB.open('JunchanAutoSaveDB',1);req.onerror=()=>fail(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readonly'),q=keys.map(s=>tx.objectStore('saves').get(s));tx.oncomplete=()=>{db.close();ok(q.map(r=>r.result))};tx.onerror=()=>fail(tx.error)}});
  return {local:keys.map(s=>localStorage.getItem(s)),idb:values}
 },save);
 note('Story title to Free title using actual link (one page and storage profile)');
 await p.goto(origin+'?mode=story',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__JUN_CORE?.mode==='story');
 await p.locator('#titleContinueBtn').waitFor({state:'visible'});const storyTitle=await foreign();
 const storyCore=raw=>{const s=JSON.parse(raw);return {wallet:s.walletYen,day:s.day,debt:s.junDebt}};
 const expectedStory=storyCore(seed[save]);for(const raw of [...storyTitle.local,...storyTitle.idb])assert.deepEqual(storyCore(raw),expectedStory);
 assert.equal(await p.locator('#modeStoryLink').getAttribute('aria-current'),'page');
 await Promise.all([p.waitForURL(u=>u.searchParams.get('mode')==='free'),hit(p,'#modeFreeLink')]);
 await p.waitForFunction(()=>window.__JUN_CORE?.mode==='free');await p.locator('#titleContinueBtn').waitFor({state:'visible'});
 assert.equal(await p.locator('#modeFreeLink').getAttribute('aria-current'),'page');report.sameProfileSwitch=true;
 // Story normally persists on page unload. Capture its stable, inactive bytes after the actual navigation.
 const storyBefore=await foreign();for(const raw of [...storyBefore.local,...storyBefore.idb])assert.deepEqual(storyCore(raw),expectedStory);
 const freeTitle=await p.evaluate(()=>({wallet:__JUN_CORE.getSave().walletYen,bank:__JUN_CORE.getSave().lifeSavings,day:__JUN_CORE.getSave().day}));
 assert.deepEqual(freeTitle,{wallet:150000,bank:9500,day:365});report.freeTitle=freeTitle;
 await hit(p,'#titleContinueBtn');if(await vis('#wakeUpStartBtn'))await hit(p,'#wakeUpStartBtn');if(await p.locator('#rpgSubView.open').count())await hit(p,'#subViewBackBtn');
 const home=async()=>{if(!await vis('#leaveRoomToTownBtn')){await hit(p,'#navWarpBtn');await hit(p,'#locHome');await p.locator('#leaveRoomToTownBtn').waitFor()}};
 await home();
 note('old card pack retains legacy 10-field ledger and exact sale');
 const raw=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),funds=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();return {walletYen:s.walletYen,lifeSavings:s.lifeSavings,day:s.day,clockMin:s.clockMin}});
 const shop=async()=>{await hit(p,'#subViewBackBtn');await hit(p,'#navWarpBtn');await hit(p,'.town-filters button:nth-child(3)');await hit(p,'#locSetouchiCards');const f=await(await p.locator('#setouchiCardFrame').elementHandle()).contentFrame();await f.locator('#cash').waitFor();return f};
 const gallery=async(s,n)=>{await home();const before=await raw();await hit(p,'#homeCardDisplayBtn');const f=await(await p.locator('#setouchiHomeFrame').elementHandle()).contentFrame();await f.getByText('所持 '+n+'枚 · '+s.owned.filter(Boolean).length+'種類',{exact:true}).waitFor();assert.deepEqual(await raw(),before);for(let i=0;i<16;i++)assert.equal(await f.locator('[data-key="pack-'+i+'"]').count(),s.owned[i]?1:0);await hit(p,'#subViewBackBtn')};
 assert.equal(await raw(),null);let f=await shop(),before=await funds();await hit(f,'#pack');await hit(f,'#buy');await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='pack',key);const pending=await raw();assert.equal(pending.owned.length,10);assert(pending.pending.ids.every(i=>i<10));assert.equal(pending.cash,2820);
 for(let i=0;i<12&&(await raw()).pending;i++){for(const s of ['#all','#tear','#next'])if(await f.locator(s).isVisible()&&await f.locator(s).isEnabled()){await hit(f,s);break}await f.waitForTimeout(150)}
 const old=await raw();assert.equal(old.pending,null);assert.equal(old.owned.length,10);assert.equal(old.appraisal.items.length,3);assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(old,3);
 f=await shop();before=await funds();await hit(f,'#hop-appraise');const sold=old.appraisal.items[0].id;await f.locator('#salesSelect').selectOption(sold);await hit(f,'#salesQuote');await hit(f,'#salesConfirm');await f.waitForFunction(({k,s})=>!JSON.parse(localStorage.getItem(k)).appraisal.items.some(x=>x.id===s),{k:key,s:sold});const after=await raw();assert.equal(after.owned.length,10);assert.deepEqual(after.appraisal.items,old.appraisal.items.filter(x=>x.id!==sold));assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(after,2);
 note('prior tide-light pack: 13-wide ledger and old ownership receipts preserved');f=await shop();before=await funds();
 if(await f.locator('.craft').getAttribute('open')===null)await hit(f,'.craft>summary');await hit(f,'#product-tidelight');await hit(f,'#buy');
 await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='tidelight',key);
 const tidePending=await raw();assert.equal(tidePending.owned.length,13);assert(tidePending.pending.ids.every(i=>i>=10&&i<13));assert.equal(tidePending.cash,after.cash-210);
 for(let i=0;i<12&&(await raw()).pending;i++){for(const selector of ['#all','#tear','#next'])if(await f.locator(selector).isVisible()&&await f.locator(selector).isEnabled()){await hit(f,selector);break}await f.waitForTimeout(150)}
 const tide=await raw();assert.equal(tide.pending,null);assert.equal(tide.owned.length,13);assert.deepEqual(tide.owned.slice(0,10),after.owned);assert.deepEqual(tide.appraisal.items.slice(0,after.appraisal.items.length),after.appraisal.items);assert.deepEqual(tide.appraisal.receipts,after.appraisal.receipts);assert.equal(tide.appraisal.items.length,5);assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(tide,5);
 note('connected finance opens and returns without trade or cash change');await p.waitForFunction(()=>__JUN_CORE.getFreeWriterCapability?.().finance===true);await p.locator('#homeJunTradeBtn').waitFor({state:'visible'});const finBefore=await funds(),cardsBefore=await raw();await hit(p,'#homeJunTradeBtn');const fin=await(await p.locator('#junTradeFrame').elementHandle()).contentFrame();await fin.waitForFunction(y=>{const text=document.getElementById('wallet')?.textContent;return !!text&&Number(text.replace(/[^0-9]/g,''))===y},finBefore.walletYen);assert(await fin.locator('#wallet').isVisible());
 const pairs=await fin.locator('#pair').evaluate(e=>[...e.options].map(o=>o.value));assert.deepEqual(pairs,E.PAIRS);assert.equal(pairs.length,30);
 const economics=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),a=s.junTradeV1;return {wallet:s.walletYen,savings:s.lifeSavings,cash:a?.cash,debt:a?.debt,seq:a?.seq,position:a?.position}});
 const account0=await economics(),chosen='USD/SGD';await fin.locator('#pair').selectOption(chosen);let aligned=false;
 for(let i=0;i<70;i++){const a=await p.evaluate(()=>__JUN_CORE.getSave().junTradeV1),v=await fin.evaluate(()=>({pair:document.getElementById('pair').value,mid:document.getElementById('last').textContent,bid:document.getElementById('bid').textContent,ask:document.getElementById('ask').textContent})),b=await p.evaluate(()=>__JUN_CORE.getSave().junTradeV1);if(a.tick===b.tick&&a.rev===b.rev&&v.pair===chosen){const q=E.quote(a.seed,a.tick,chosen),fmt=n=>(n/10**E.digits(chosen)).toFixed(E.digits(chosen));if(v.mid===fmt(q.mid)&&v.bid===fmt(q.bid)&&v.ask===fmt(q.ask)){aligned=true;break}}await fin.waitForTimeout(35)}
 assert(aligned,'new FX pair price must align with authoritative host; no order');assert.deepEqual(await economics(),account0);
 report.financePairs=pairs;report.newFinancePairAligned=chosen;await hit(p,'#subViewBackBtn');await p.locator('#homeJunTradeBtn').waitFor();const finAfter=await funds();assert.equal(finAfter.walletYen,finBefore.walletYen);assert.equal(finAfter.lifeSavings,finBefore.lifeSavings);assert.deepEqual(await raw(),cardsBefore);report.oldLedger10=after;report.oldLedger13=tide;report.financeEntry=true;assert.deepEqual(await foreign(),storyBefore);report.storyPreserved=true;report.storyRaw=storyBefore;await c.close();
 assert.deepEqual(report.external,[]);assert.deepEqual(report.errors,[]);report.pass=true;
 }catch(e){report.pass=false;report.error=String(e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(path.join(qa,'transition-'+fmt+'-390.json'),JSON.stringify(report,null,2));if(b)await b.close();server.closeAllConnections();server.close()}})();
