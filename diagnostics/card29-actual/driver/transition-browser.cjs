'use strict';
// Product-related route regression; isolated local player only, no real account/finance order.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const r=path.resolve(process.env.CARD_ROOT||''),E=require(path.join(r,'src/jun-finance-lifecycle-engine.js')),qa=path.resolve(process.env.QA_DIR||''),fmt=process.env.FORMAT||'web',key='junsei.setouchi-card-lab.v1',save='junchan_gamble_rpg_v7',base='/junsei-simulator/';
assert(process.env.CARD_ROOT&&process.env.QA_DIR);fs.mkdirSync(qa,{recursive:true});
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname===base+'qa-seed'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end('<!doctype html><meta charset=utf-8><title>Isolated test seed</title>');return}if(!u.pathname.startsWith(base)){res.writeHead(404);res.end();return}const f=path.resolve(r,u.pathname.slice(base.length)||'index.html');if(!f.startsWith(r+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}const mime={'.js':'application/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)});
const report={format:fmt,syntheticOnly:true,stages:[],errors:[],external:[],sandboxFormWarnings:[]},note=s=>report.stages.push({s,at:new Date().toISOString()});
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

(async()=>{let b;try{
 await new Promise(x=>server.listen(0,'127.0.0.1',x));const origin='http://127.0.0.1:'+server.address().port+base;
 b=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true});const p=await c.newPage();p.setDefaultTimeout(50000);p.on('pageerror',e=>report.errors.push(String(e)));p.on('console',m=>{if(/Blocked form submission|allow-forms.*permission/i.test(m.text()))report.sandboxFormWarnings.push({type:m.type(),text:m.text(),at:new Date().toISOString()})});p.on('crash',()=>report.errors.push('renderer crash'));c.on('request',q=>{if(/^https?:/.test(q.url())&&!q.url().startsWith(origin))report.external.push(q.url())});
 await c.route(/^https?:/,async q=>{if(q.request().url().startsWith(origin))await q.continue();else await q.abort()});
 const hit=async(f,s)=>f.locator(s).tap(),vis=s=>p.locator(s).isVisible();
 note('one isolated browser profile with legacy Story and Free saves in LS and IDB');
 await p.goto(origin+'qa-seed',{waitUntil:'domcontentloaded'});
 const seed=await p.evaluate(async save=>{
  const rows={};for(const mode of ['story','free']) {
   const k=mode==='free'?save+'::free_life_v1':save;
   const state={version:5,gameMode:mode,day:mode==='free'?365:29,walletYen:mode==='free'?150000:123456,lifeSavings:9500,lastSavedAt:1,rpg:{career:'student',credits:48,hp:93,timeSlot:0,prologueSeen:true},settings:{sound:false,bgm:false}};
   if(mode==='story')state.junDebt=650000; else Object.assign(state.rpg,{slotSpins:0,slotProfit:0}); // exact cold-start fields for the added slot route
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
 const raw=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),rawBytes=()=>p.evaluate(k=>localStorage.getItem(k),key),funds=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();return {walletYen:s.walletYen,lifeSavings:s.lifeSavings,day:s.day,clockMin:s.clockMin}});
 const shop=async()=>{await hit(p,'#subViewBackBtn');await hit(p,'#navWarpBtn');await hit(p,'.town-filters button:nth-child(3)');await hit(p,'#locSetouchiCards');const f=await(await p.locator('#setouchiCardFrame').elementHandle()).contentFrame();await f.locator('#cash').waitFor();return f};
 const gallery=async(s,n)=>{await home();const before=await rawBytes();await hit(p,'#homeCardDisplayBtn');const f=await(await p.locator('#setouchiHomeFrame').elementHandle()).contentFrame();await f.getByText('所持 '+n+'枚 · '+s.owned.filter(Boolean).length+'種類',{exact:true}).waitFor();assert.equal(await rawBytes(),before);for(let i=0;i<22;i++)assert.equal(await f.locator('[data-key="pack-'+i+'"]').count(),s.owned[i]?1:0);await hit(p,'#subViewBackBtn')};
 assert.equal(await raw(),null);let f=await shop(),before=await funds();assert.equal(await f.locator('#singleProducts button').count(),7);assert.match(await f.locator('#collection').textContent(),/図鑑登録 29\/150種/);report.legacySingleProducts=await f.locator('#singleProducts button strong').allTextContents();await hit(f,'#pack');await hit(f,'#buy');await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='pack',key);const pending=await raw();assert.equal(pending.owned.length,10);assert(pending.pending.ids.every(i=>i<10));assert.equal(pending.cash,2820);
 for(let i=0;i<12&&(await raw()).pending;i++){for(const s of ['#all','#tear','#next'])if(await f.locator(s).isVisible()&&await f.locator(s).isEnabled()){await hit(f,s);break}await f.waitForTimeout(150)}
 const old=await raw();assert.equal(old.pending,null);assert.equal(old.owned.length,10);assert.equal(old.appraisal.items.length,3);assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(old,3);
 f=await shop();before=await funds();await hit(f,'#hop-appraise');const sold=old.appraisal.items[0].id;await f.locator('#salesSelect').selectOption(sold);await hit(f,'#salesQuote');await hit(f,'#salesConfirm');await f.waitForFunction(({k,s})=>!JSON.parse(localStorage.getItem(k)).appraisal.items.some(x=>x.id===s),{k:key,s:sold});const after=await raw();assert.equal(after.owned.length,10);assert.deepEqual(after.appraisal.items,old.appraisal.items.filter(x=>x.id!==sold));assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(after,2);report.oldLedger10=after;
 note('prior tide-light pack: 13-wide ledger and old ownership receipts preserved');f=await shop();before=await funds();
 if(await f.locator('.craft').getAttribute('open')===null)await hit(f,'.craft>summary');await hit(f,'#product-tidelight');await hit(f,'#buy');
 await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='tidelight',key);
 const tidePending=await raw();assert.equal(tidePending.owned.length,13);assert(tidePending.pending.ids.every(i=>i>=10&&i<13));assert.equal(tidePending.cash,after.cash-210);
 for(let i=0;i<12&&(await raw()).pending;i++){for(const selector of ['#all','#tear','#next'])if(await f.locator(selector).isVisible()&&await f.locator(selector).isEnabled()){await hit(f,selector);break}await f.waitForTimeout(150)}
 const tide=await raw();assert.equal(tide.pending,null);assert.equal(tide.owned.length,13);assert.deepEqual(tide.owned.slice(0,10),after.owned);assert.deepEqual(tide.appraisal.items.slice(0,after.appraisal.items.length),after.appraisal.items);assert.deepEqual(tide.appraisal.receipts,after.appraisal.receipts);assert.equal(tide.appraisal.items.length,5);assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(tide,5);report.oldLedger13=tide;
 note('third prior shore pack: 16-wide old ledger, exact pieces and receipts preserved');f=await shop();before=await funds();
 if(await f.locator('.craft').getAttribute('open')===null)await hit(f,'.craft>summary');await hit(f,'#product-shorefolio');await hit(f,'#buy');
 await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='shorefolio',key);
 const shorePending=await raw();assert.equal(shorePending.owned.length,16);assert(shorePending.pending.ids.every(i=>i>=13&&i<16));assert.equal(shorePending.cash,tide.cash-210);
 for(let i=0;i<12&&(await raw()).pending;i++){for(const selector of ['#all','#tear','#next'])if(await f.locator(selector).isVisible()&&await f.locator(selector).isEnabled()){await hit(f,selector);break}await f.waitForTimeout(150)}
 const shore=await raw();assert.equal(shore.pending,null);assert.equal(shore.owned.length,16);assert.deepEqual(shore.owned.slice(0,13),tide.owned);assert.deepEqual(shore.appraisal.items.slice(0,tide.appraisal.items.length),tide.appraisal.items);assert.deepEqual(shore.appraisal.receipts,tide.appraisal.receipts);assert.equal(shore.appraisal.items.length,8);assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(shore,8);report.oldLedger16=shore;
 note('fourth prior island pack retains official 19-wide ledger and all prior receipts');f=await shop();before=await funds();
 if(await f.locator('.craft').getAttribute('open')===null)await hit(f,'.craft>summary');await hit(f,'#product-islandglow');await hit(f,'#buy');
 await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='islandglow',key);
 const islandPending=await raw();assert.equal(islandPending.owned.length,19);assert(islandPending.pending.ids.every(i=>i>=16&&i<19));assert.equal(islandPending.cash,shore.cash-210);
 for(let i=0;i<12&&(await raw()).pending;i++){for(const selector of ['#all','#tear','#next'])if(await f.locator(selector).isVisible()&&await f.locator(selector).isEnabled()){await hit(f,selector);break}await f.waitForTimeout(150)}
 const island=await raw();assert.equal(island.pending,null);assert.equal(island.owned.length,19);assert.deepEqual(island.owned.slice(0,16),shore.owned);assert.deepEqual(island.appraisal.items.slice(0,shore.appraisal.items.length),shore.appraisal.items);assert.deepEqual(island.appraisal.receipts,shore.appraisal.receipts);assert.equal(island.appraisal.items.length,11);assert.deepEqual(await funds(),before);await hit(p,'#subViewBackBtn');await gallery(island,11);report.oldLedger19=island;
 note('connected finance opens and returns without trade or cash change');await p.waitForFunction(()=>__JUN_CORE.getFreeWriterCapability?.().finance===true);await p.locator('#homeJunTradeBtn').waitFor({state:'visible'});const finBefore=await funds(),cardsBefore=await rawBytes();await hit(p,'#homeJunTradeBtn');const financeFrame=await p.locator('#junTradeFrame').elementHandle(),fin=await financeFrame.contentFrame();report.sandbox=await financeFrame.getAttribute('sandbox');assert.equal(report.sandbox,'allow-scripts allow-popups allow-popups-to-escape-sandbox');await fin.waitForFunction(y=>{const text=document.getElementById('wallet')?.textContent;return !!text&&Number(text.replace(/[^0-9]/g,''))===y},finBefore.walletYen);assert(await fin.locator('#wallet').isVisible());
 const pairs=await fin.locator('#pair').evaluate(e=>[...e.options].map(o=>o.value));assert.deepEqual(pairs,E.PAIRS);assert.equal(pairs.length,30);
 const economics=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),a=s.junTradeV1;return {wallet:s.walletYen,savings:s.lifeSavings,cash:a?.cash,debt:a?.debt,seq:a?.seq,position:a?.position,pending:a?.pending}});
 const account0=await economics(),chosen='USD/SGD';await fin.locator('#pair').selectOption(chosen);let aligned=false;
 for(let i=0;i<70;i++){const a=await p.evaluate(()=>__JUN_CORE.getSave().junTradeV1),v=await fin.evaluate(()=>({pair:document.getElementById('pair').value,mid:document.getElementById('last').textContent,bid:document.getElementById('bid').textContent,ask:document.getElementById('ask').textContent})),b=await p.evaluate(()=>__JUN_CORE.getSave().junTradeV1);if(a.tick===b.tick&&a.rev===b.rev&&v.pair===chosen){const q=E.quote(a.seed,a.tick,chosen,a.scenario),fmt=n=>(n/10**E.digits(chosen)).toFixed(E.digits(chosen));if(v.mid===fmt(q.mid)&&v.bid===fmt(q.bid)&&v.ask===fmt(q.ask)){aligned=true;break}}await fin.waitForTimeout(35)}
 assert(aligned,'new FX pair price must align with authoritative host; no order');assert.deepEqual(await economics(),account0);
 note('P1 actual 390 portrait -> 667 landscape chart focus -> portrait, without financial commands');
 const p1View=()=>fin.evaluate(()=>({active:document.body.classList.contains('chart-focus'),toggleHidden:document.querySelector('#chartFocusToggle').hidden,pairControlHidden:document.querySelector('#focusPairControl').hidden,pair:document.querySelector('#pair').value,frame:document.querySelector('#frame').value,chartW:document.querySelector('#chart').getBoundingClientRect().width,chartH:document.querySelector('#chart').getBoundingClientRect().height}));
 const p1Guide=()=>p.evaluate(()=>({guide:getComputedStyle(document.getElementById('subGuideSlot')).display,back:document.getElementById('subViewBackBtn').getBoundingClientRect().height}));
 const portraitBefore=await p1View();assert(!portraitBefore.active&&portraitBefore.toggleHidden&&portraitBefore.pairControlHidden);assert.notEqual((await p1Guide()).guide,'none');
 await p.setViewportSize({width:667,height:375});await fin.locator('#chartFocusToggle').waitFor({state:'visible',timeout:12000});
 const landscapeBefore=await p1View(),landscapeGuide=await p1Guide();assert(!landscapeBefore.active&&!landscapeBefore.toggleHidden);assert.equal(landscapeGuide.guide,'none');assert(landscapeGuide.back>=44);
 await fin.locator('#chartFocusToggle').evaluate(btn=>{const ev=[];for(const type of ['pointerdown','pointerup','click'])btn.addEventListener(type,e=>ev.push({type,trusted:e.isTrusted}));window.__cardQP1FocusEvents=()=>ev.slice()});
 await fin.locator('#chartFocusToggle').tap();await fin.waitForFunction(()=>document.body.classList.contains('chart-focus'),null,{timeout:12000});assert.equal(await fin.locator('#chartFocusToggle').getAttribute('aria-pressed'),'true');
 const landscapeFocused=await p1View();assert(landscapeFocused.active&&!landscapeFocused.pairControlHidden&&landscapeFocused.chartW>0&&landscapeFocused.chartH>0);assert.equal(landscapeFocused.pair,portraitBefore.pair);assert.equal(landscapeFocused.frame,portraitBefore.frame);
 const p1Events=await fin.evaluate(()=>__cardQP1FocusEvents());assert(p1Events.some(e=>e.type==='pointerdown'&&e.trusted));assert.deepEqual(await economics(),account0);assert.equal(await rawBytes(),cardsBefore);
 await p.setViewportSize({width:390,height:844});await fin.waitForFunction(()=>!document.body.classList.contains('chart-focus')&&document.querySelector('#chartFocusToggle').hidden&&document.querySelector('#focusPairControl').hidden,null,{timeout:12000});
 const portraitAfter=await p1View();assert.equal(portraitAfter.pair,portraitBefore.pair);assert.equal(portraitAfter.frame,portraitBefore.frame);assert.equal(await fin.locator('#chartFocusToggle').getAttribute('aria-pressed'),'false');assert.notEqual((await p1Guide()).guide,'none');assert.deepEqual(await economics(),account0);assert.equal(await rawBytes(),cardsBefore);
 report.p1Rotation={portraitBefore,landscapeBefore,landscapeFocused,portraitAfter,landscapeGuide,events:p1Events,financeUnchanged:true,cardRawUnchanged:true};

 note('actual finance transfer ticket opened and cancelled, no order or wallet change; compatible with historical market event upgrade');
 await fin.locator('#pocket').selectOption('wallet');await fin.locator('#amount').fill('1000');
 await fin.locator('#deposit').tap();await fin.locator('#confirm[open]').waitFor();const ticket=await fin.locator('#detail').innerText();assert.match(ticket,/1,000/);const cancel=fin.locator('#cancelOrder');assert.equal(await cancel.getAttribute('type'),'button');
 await cancel.evaluate(btn=>{const events=[];for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])btn.addEventListener(type,e=>events.push({type:e.type,trusted:e.isTrusted,pointerType:e.pointerType??null}));window.__cardQACancelEvents=()=>events.slice()});
 await cancel.tap();await fin.locator('#confirm').waitFor({state:'hidden'});const cancelEvents=await fin.evaluate(()=>__cardQACancelEvents());assert(cancelEvents.some(e=>e.type==='click'&&e.trusted));assert(cancelEvents.some(e=>e.type==='pointerdown'&&e.trusted));report.financeCancelTrusted=cancelEvents;assert(!(await fin.locator('#confirm').evaluate(e=>e.open)));assert.deepEqual(report.sandboxFormWarnings,[]);assert.deepEqual(await economics(),account0);report.financeTicket=ticket;
 report.financePairs=pairs;report.newFinancePairAligned=chosen;await hit(p,'#subViewBackBtn');await p.locator('#homeJunTradeBtn').waitFor();const finAfter=await funds();assert.equal(finAfter.walletYen,finBefore.walletYen);assert.equal(finAfter.lifeSavings,finBefore.lifeSavings);assert.equal(await rawBytes(),cardsBefore);report.oldLedger10=after;report.oldLedger13=tide;report.oldLedger16=shore;report.financeEntry=true;
 note('existing slot natural entry, three actual STOPs, cashout; cards/finance/Story untouched');
 const slot=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();return {wallet:s.walletYen,bank:s.lifeSavings,slotSpins:s.rpg.slotSpins,slotProfit:s.rpg.slotProfit,day:s.day,ledger:(s.cashLedger||[]).map(v=>({...v})),finance:s.junTradeV1?Object.fromEntries(Object.entries(s.junTradeV1).filter(([k])=>k!=='rev'&&k!=='tick')):null}});
 const slotBefore=await slot();
 // Finance's Back returns to the home subview, not the street. The actual
 // existing shop route also uses this Back control before opening town warp.
 await p.locator('#rpgSubView.open').waitFor({state:'visible'});
 report.slotEntryHomeBefore={subviewOpen:true,homeFinanceButton:await p.locator('#homeJunTradeBtn').isVisible(),rootTitle:await p.locator('#subViewTitle').textContent()};
 assert(report.slotEntryHomeBefore.homeFinanceButton);
 await hit(p,'#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});
 assert.equal(await p.locator('#rpgSubView.open').count(),0);assert.deepEqual(await slot(),slotBefore);assert.equal(await rawBytes(),cardsBefore);
 report.slotEntryHomeBack=true;await hit(p,'#navWarpBtn');await hit(p,'.town-filters button:nth-child(3)');await hit(p,'#locPachinko');await p.locator('#tabSlotFloor').waitFor({state:'visible'});await hit(p,'#tabSlotFloor');await hit(p,'#sitMachineBtn');await p.locator('#slotCabEl').waitFor({state:'visible'});
 const preBuy=await slot();
 const slotInputs=await p.evaluate(()=>{const s=__JUN_CORE.getSave(),r=s.rpg;return {wallet:s.walletYen,bank:s.lifeSavings,day:s.day,clockMin:s.clockMin,timeSlot:r.timeSlot,hp:r.hp,commu:r.commu,social:r.social,slotSpins:r.slotSpins,slotProfit:r.slotProfit,parlorHeat:r.parlorHeat,parlorBanUntilDay:r.parlorBanUntilDay,arrestCount:r.arrestCount,diary:Array.isArray(r.diary),heldPrizes:!!s.heldPrizes&&typeof s.heldPrizes==='object',cashLedger:Array.isArray(s.cashLedger),parlorFloor:!!r.parlorFloor&&Array.isArray(r.parlorFloor.slot)}});
 report.slotInputs=slotInputs;assert(Object.entries(slotInputs).filter(([k])=>!['diary','heldPrizes','cashLedger','parlorFloor'].includes(k)).every(([,v])=>Number.isFinite(v)),'canonical slot preconditions must be numeric');
 assert(slotInputs.diary&&slotInputs.heldPrizes&&slotInputs.cashLedger&&slotInputs.parlorFloor);assert.equal(slotInputs.slotSpins,0);assert.equal(slotInputs.slotProfit,0);
 assert.equal(preBuy.wallet,slotBefore.wallet);await hit(p,'#sBuy50Btn');const got=await slot();report.slotPurchased=got;assert(Number.isFinite(got.slotSpins)&&Number.isFinite(got.slotProfit));assert.equal(got.wallet,preBuy.wallet-1000);await p.waitForFunction(()=>Number(document.getElementById('slotCreditSeg').textContent)===46);
 await hit(p,'#sMaxBetBtn');await hit(p,'#sLeverBtn');for(const i of [0,1,2]){await hit(p,'#sStop'+i);assert.equal(await p.locator('#sStop'+i).isDisabled(),true)}
 const settled=await slot();report.slotThreeStops=settled;assert(Number.isFinite(settled.slotSpins)&&Number.isFinite(settled.slotProfit));assert.equal(settled.slotSpins-got.slotSpins,1);const paid=Number(await p.locator('#slotPaySeg').innerText()),total=43+paid;assert(Number.isFinite(total));await p.waitForFunction(n=>Number(document.getElementById('slotCreditSeg').textContent)+document.querySelectorAll('.slot-bet-led.on').length===n,total);
 const gain=Math.round(total*17.85);assert.equal(await p.evaluate(installCashoutBoundaryObserver),true);await hit(p,'#sCashoutBtn');
 const cashout=await p.evaluate(()=>__slotCashoutBoundary());await p.locator('#slotCabEl').waitFor({state:'hidden'});const end=await slot();
 report.slotNatural={before:slotBefore,purchased:got,result:settled,paid,total,gain,cashout,reload:{before:end}};
 assert.equal(end.bank,slotBefore.bank);assert.deepEqual(end.finance,slotBefore.finance);assert.equal(await rawBytes(),cardsBefore);
 // Capture the exact town event delta and running ledger separately from the exchange.
 const checked=checkCashoutBoundary(report.slotNatural);report.slotNatural=checked;
 const mirror=async expected=>{
  const k=save+'::free_life_v1';let last;
  for(let i=0;i<80;i++){
   last=await p.evaluate(async k=>{const ls=localStorage.getItem(k),idb=await new Promise((ok,no)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>no(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('saves','readonly'),v=t.objectStore('saves').get(k);t.oncomplete=()=>{db.close();ok(v.result)};t.onerror=()=>no(t.error)}});return {ls,idb}},k);
   if(last.ls&&last.ls===last.idb){const x=JSON.parse(last.ls);if(x.walletYen===expected.wallet&&x.rpg.slotSpins===expected.slotSpins&&x.rpg.slotProfit===expected.slotProfit&&JSON.stringify(x.cashLedger)===JSON.stringify(expected.ledger))return last.ls;}
   await p.waitForTimeout(100);
  }throw Error('slot V5 wallet/ledger did not converge between LS and IDB');
 };
 const beforeReloadHead=await mirror(end);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__JUN_CORE?.mode==='free');await p.locator('#titleContinueBtn').waitFor({state:'visible'});const afterReload=await slot();
 assert.deepEqual(afterReload,end);const afterReloadHead=await mirror(afterReload);report.slotNatural.reload.after=afterReload;report.slotNatural.reload.heads={before:require('node:crypto').createHash('sha256').update(beforeReloadHead).digest('hex'),after:require('node:crypto').createHash('sha256').update(afterReloadHead).digest('hex'),bothLSIDBExact:true};assert.equal(await rawBytes(),cardsBefore);assert.deepEqual(await foreign(),storyBefore);report.storyPreserved=true;report.storyRaw=storyBefore;
 note('actual Story home and entertainment route hides card entry');
 const beforeStoryURL=new URL(p.url()),storyLink=p.locator('#modeStoryLink'),actualStoryHref=await storyLink.getAttribute('href');
 assert(actualStoryHref,'actual Story link must declare href');const expectedStoryURL=new URL(actualStoryHref,beforeStoryURL);
 assert.equal(expectedStoryURL.origin,beforeStoryURL.origin);assert.equal(expectedStoryURL.pathname,beforeStoryURL.pathname);
 assert(expectedStoryURL.searchParams.get('mode')===null||expectedStoryURL.searchParams.get('mode')==='story','Story link mode must be absent or explicitly story');
 assert.equal(expectedStoryURL.searchParams.getAll('mode').length,expectedStoryURL.searchParams.has('mode')?1:0);assert.equal(expectedStoryURL.hash,'');
 const sameOtherParams=url=>{const u=new URL(url);u.searchParams.delete('mode');u.hash='';return u.href};
 assert.equal(sameOtherParams(expectedStoryURL),sameOtherParams(beforeStoryURL),'all other navigation parameters must remain consistent');
 const marker=require('node:crypto').randomUUID();await p.evaluate(v=>{if(Object.hasOwn(window,'__cardQAStoryDocumentMarker'))throw Error('unexpected QA marker');window.__cardQAStoryDocumentMarker=v},marker);
 report.storyCanonicalNavigation={before:beforeStoryURL.href,href:expectedStoryURL.href,modeParameter:expectedStoryURL.searchParams.get('mode')};
 await Promise.all([p.waitForURL(u=>u.href===expectedStoryURL.href,{waitUntil:'domcontentloaded'}),hit(p,'#modeStoryLink')]);
 await p.waitForFunction(()=>__JUN_CORE.mode==='story');
 assert.equal(p.url(),expectedStoryURL.href);assert.equal(await p.evaluate(()=>Object.hasOwn(window,'__cardQAStoryDocumentMarker')),false,'Story must use a new document');
 assert.equal(await p.locator('#modeStoryLink').getAttribute('aria-current'),'page');assert.equal(await p.locator('#modeFreeLink').getAttribute('aria-current'),null);
 report.storyCanonicalNavigation.after=p.url();report.storyCanonicalNavigation.coreMode=await p.evaluate(()=>__JUN_CORE.mode);report.storyCanonicalNavigation.newDocument=true;
 assert.equal(await rawBytes(),cardsBefore);await hit(p,'#titleContinueBtn');if(await vis('#wakeUpStartBtn'))await hit(p,'#wakeUpStartBtn');if(await p.locator('#rpgSubView.open').count())await hit(p,'#subViewBackBtn');await home();assert.equal(await p.locator('#homeCardDisplayBtn').count(),0);assert.equal(await p.locator('#setouchiHomeFrame').count(),0);await hit(p,'#subViewBackBtn');await hit(p,'#navWarpBtn');await hit(p,'.town-filters button:nth-child(3)');assert.equal(await p.locator('#locSetouchiCards').isVisible(),false);assert.equal(await rawBytes(),cardsBefore);report.storyCardEntryHidden=true;await c.close();
 assert.deepEqual(report.external,[]);assert.deepEqual(report.errors,[]);assert.deepEqual(report.sandboxFormWarnings,[]);report.pass=true;
 }catch(e){report.pass=false;report.error=String(e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(path.join(qa,'transition-'+fmt+'-390.json'),JSON.stringify(report,null,2));if(b)await b.close();server.closeAllConnections();server.close()}})();
