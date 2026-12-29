'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {sha,exact,instrument}=require('./shiogane-paid-instrument.cjs');
const startUTC=new Date().toISOString();
const [baseFile,candidateFile,outDir,...flags]=process.argv.slice(2);
assert(baseFile&&candidateFile&&outDir&&flags.every(x=>x==='--verify-inputs'));
const out=path.resolve(outDir);fs.mkdirSync(out,{recursive:true});
const read=(file,want)=>{const b=fs.readFileSync(file);assert.equal(sha(b),want,'exact standalone SHA');return b.toString('utf8');};
const originals={base:read(baseFile,exact.base),candidate:read(candidateFile,exact.candidate)};
// Assert the actual generated runtime key, not the obsolete v4 source-template placeholder.
for(const html of Object.values(originals)){assert.equal(html.split("const SAVE_KEY = 'junchan_gamble_rpg_v7';").length,2);assert.equal(html.split("const ACTIVE_SAVE_KEY = FREE_LIFE ? SAVE_KEY + '::free_life_v1' : SAVE_KEY;").length,2);assert.equal(html.split('bootstrap(window,"junchan_gamble_rpg_v7::free_life_v1",boot)').length,2);}
const marked=Object.fromEntries(Object.entries(originals).map(([k,s])=>[k,instrument(s)]));
const receipt={scope:'fresh game only, in-game currency; two read-only instrumented paid sessions (390), exact candidate no-charge route at 3 widths, no production change',startUTC,bundles:Object.fromEntries(Object.entries(marked).map(([k,r])=>[k,{original:r.shaOriginal,instrumented:sha(r.text),anchors:r.anchorCount}])),stage:'verified-inputs',sessions:[],comparisons:{}};
const saveReceipt=()=>fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({...receipt,updatedUTC:new Date().toISOString()},null,2));
saveReceipt();if(flags.includes('--verify-inputs')){console.log('EXACT INPUTS / STATIC ANCHORS ONLY');process.exit(0);}
const { chromium }=require('playwright');
const ORIGIN='http://localhost/?mode=free', DATE=Date.UTC(2026,0,2,6,0,0), SEED=0x51a09e;
const outJSON=(f,v)=>fs.writeFileSync(path.join(out,f),JSON.stringify(v,null,2));
function compare(a,b,label){assert.deepEqual(a,b,label);}
const state=async p=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),r=s.rpg;const o=JSON.parse(JSON.stringify(s));delete o.lastSavedAt;return{mode:__JUN_CORE.mode,version:s.version,gameMode:s.gameMode,wallet:s.walletYen,medals:r.medals??null,day:s.day,clock:s.clockMin,time:r.timeSlot,hp:r.hp,ledger:JSON.parse(JSON.stringify(s.cashLedger??[])),diary:JSON.parse(JSON.stringify(r.diary??[])),finance:{head:s.freeSaveHeadVersion??null,savings:s.lifeSavings??null,link:s.junTradeLinkV1??null,account:s.junTradeV1??null,tick:s.junTradeTickWall??null},save:o};});
const persisted=s=>[s.version,s.mode,s.gameMode,s.wallet,s.medals,s.day,s.clock,s.time,s.hp,s.ledger,s.diary,s.finance];
const financeBusiness=s=>[s.finance.savings,s.finance.link,s.finance.account,s.finance.tick];
// Read the real existing primary records (no storage writes or synthetic saves).
async function primaryStorage(p){
 return p.evaluate(async()=>{
  const key='junchan_gamble_rpg_v7::free_life_v1',name='JunchanAutoSaveDB';
  const use=raw=>{if(typeof raw!=='string'||!raw)return null;const v=JSON.parse(raw),r=v.rpg??{};delete v.lastSavedAt;return{fields:[v.version,'free',v.gameMode,v.walletYen,r.medals??null,v.day,v.clockMin,r.timeSlot,r.hp,v.cashLedger??[],r.diary??[],{head:v.freeSaveHeadVersion??null,savings:v.lifeSavings??null,link:v.junTradeLinkV1??null,account:v.junTradeV1??null,tick:v.junTradeTickWall??null}],save:v};};
  const result={local:use(localStorage.getItem(key)),session:use(sessionStorage.getItem(key)),idb:null};
  // Opening a non-existent DB would create it, so only open an existing DB and a read-only transaction.
  if((await indexedDB.databases()).some(d=>d.name===name)){
   result.idb=await new Promise((resolve,reject)=>{const open=indexedDB.open(name);
    open.onupgradeneeded=()=>{open.transaction.abort();reject(Error('unexpected DB upgrade'));};
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{const db=open.result,tx=db.transaction('saves','readonly'),req=tx.objectStore('saves').get(key);
      req.onsuccess=()=>resolve(use(req.result));req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();tx.onabort=()=>db.close();};
   });
  }
  return result;
 });
}
async function verifiedStorage(p,live){
 let records;
 for(let i=0;i<5;i++){
  records=await primaryStorage(p);
  if(['local','session','idb'].every(k=>records[k]&&JSON.stringify(records[k].fields)===JSON.stringify(persisted(live))))return records;
  await tick(p,80);
 }
 throw Error('primary V5 storage carriers do not match actual live state: '+JSON.stringify(Object.fromEntries(Object.entries(records).map(([k,v])=>[k,v?.fields??null]))));
}

const tick=(p,n)=>p.clock.runFor(n);
const snap=p=>p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__.snapshot());
// The old observer checked only visibility and then pressed after 134 virtual ms;
// travelTo closes the old full-screen room after 240 ms. Wait on actual actionability.
const routeMeta=new WeakMap();
async function availablePoint(p,sel){
 const blocked=[];
 for(let i=0;i<40;i++){
  const shown=await p.evaluate(s=>{const e=document.querySelector(s);return !!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.disabled);},sel);
  if(shown){
   await p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),sel);
   await tick(p,34);
   const evidence=await p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.disabled||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')return {point:null,blocker:'control-not-available'};const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,h=document.elementFromPoint(x,y);const point=e.contains(h)&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight?[x,y]:null;return{point,blocker:point?null:{tag:h?.tagName??null,id:h?.id??null,nearestOverlay:h?.closest('#rpgSubView,#travelOverlay,#rpgEventModal,#hamburgerBackdrop,#titleScreen')?.id??null,openRoom:!!document.querySelector('#rpgSubView.open'),travel:!!document.querySelector('#travelOverlay.show')}};},sel);
   if(evidence.point){if(blocked.length){receipt.navigationWaits??=[];receipt.navigationWaits.push({...routeMeta.get(p),selector:sel,blocked,attempts:i+1,clickedPoint:evidence.point});saveReceipt();}return evidence.point;}
   blocked.push(evidence.blocker);
  }else blocked.push('control-not-visible-or-disabled');
  await tick(p,150);await new Promise(r=>setTimeout(r,20));
 }
 receipt.navigationWaits??=[];receipt.navigationWaits.push({...routeMeta.get(p),selector:sel,blocked,attempts:40,clickedPoint:null});saveReceipt();throw Error('ordinary pointer still cannot hit '+sel+' '+JSON.stringify(blocked.at(-1)));
}
async function hit(p,sel,mobile){
 // Only a true visible hit area and trusted Playwright pointer/touch.
 const point=await availablePoint(p,sel);
 if(mobile)await p.touchscreen.tap(...point);else await p.mouse.click(...point);
 await tick(p,100);
}
async function make(browser,body,width,tag){
 const mobile=width<600,ctx=await browser.newContext({offline:true,viewport:{width,height:mobile?844:900},hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'no-preference',locale:'ja-JP'});
 const network=[],errors=[];
 await ctx.addInitScript(seed=>{
  const native=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:native.call(this,t,...a);};
  let value=seed>>>0,count=0;
  Math.random=()=>{count++;value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
  window.__PD_RNG_AUDIT__=Object.freeze({calls:()=>count,reset:n=>{value=n>>>0;count=0;}});
 },SEED);
 await ctx.route('**/*',r=>r.request().url()===ORIGIN&&r.request().isNavigationRequest()?r.fulfill({body,contentType:'text/html; charset=utf-8'}):
   (network.push(r.request().url()),r.abort()));
 const p=await ctx.newPage();routeMeta.set(p,{tag,width});p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(String(e)));p.on('crash',()=>errors.push('renderer crash'));
 await p.clock.install({time:new Date(DATE)});await p.clock.pauseAt(new Date(DATE+60000));
 return {ctx,p,mobile,network,errors,tag,width};
}
async function enter(s){
 const {p,mobile}=s;
 await p.goto(ORIGIN,{waitUntil:'domcontentloaded',timeout:35000});await tick(p,200);
 await hit(p,'#titleNewGameBtn',mobile);
 await hit(p,'#wakeUpStartBtn',mobile);
 await hit(p,'#leaveRoomToTownBtn',mobile);
 const pre=await state(p);assert.equal(pre.mode,'free');assert.equal(pre.wallet,30000);
 await hit(p,'#navWarpBtn',mobile);
 // This is a fresh deterministic input fixture, not a forced outcome or save.
 await p.evaluate(seed=>window.__PD_RNG_AUDIT__.reset(seed),SEED);
 await hit(p,'#locCenter',mobile);
 // A visible menu button can precede the asynchronous destination; wait for an actually hittable cabinet control without pressing it.
 await availablePoint(p,'#gcDrop');
 assert.equal(await p.locator('#centerCanvas').getAttribute('aria-label'),'潮鋼 メダルプッシャー');
 assert.equal(await p.locator('.gcTabBtn[data-tab="medal"]').getAttribute('aria-pressed'),'true');
 for(const id of ['#gcMedals','#gcWallet','#gcDrop','#gcAim','#gcAimLeft','#gcAimRight','#gcAimCenter','#gcBuy','#gcCash','#gcTally'])assert(await p.locator(id).isVisible(),'ordinary control '+id);
 const entry=await state(p);assert.equal(entry.medals,100);assert.equal(entry.wallet,30000);return entry;
}
async function uncharged(browser,width){
 const s=await make(browser,originals.candidate,width,'exact-candidate');const {p,mobile,network,errors}=s;
 const row={tag:s.tag,width,startedUTC:new Date().toISOString(),status:'NG',stage:'enter'};
 try{
  const entry=await enter(s);
  row.stage='aim';
  const aims=[];
  for(const id of ['#gcAimLeft','#gcAimRight','#gcAimCenter']){
   await hit(p,id,mobile);aims.push(Number(await p.locator('#gcAim').inputValue()));
  }
  assert(aims[0]<180&&aims[1]>180&&aims[2]===180,'real aim controls');
  const canvas=await p.locator('#centerCanvas').evaluate(e=>{const r=e.getBoundingClientRect();return{width:r.width,right:r.right,viewport:innerWidth};});
  assert(canvas.width>=250&&canvas.right<=canvas.viewport+.5,'reachable cabinet');
  await hit(p,'#subViewBackBtn',mobile);
  const end=await state(p);compare(persisted(end),persisted(entry),'uncharged exit unchanged live/save fields');
  compare(network,[],'offline route');compare(errors,[],'no page errors');
  row.status='pass';row.aims=aims;row.canvas=canvas;
 }catch(e){row.error=e.stack||String(e);}finally{row.endUTC=new Date().toISOString();receipt.sessions.push(row);saveReceipt();await s.ctx.close();}
 if(row.status!=='pass')throw Error(row.error);
}
async function frame(p,name){
 await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__.arm());await tick(p,50);
 const f=await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__.last());assert(f,'actual draw did not complete');assert(f.rects.length>0,'no actual medal draw');
 compare(f.after,f.before,'same-clock draw does not mutate physical owner IDs, state or RNG');
 compare(f.afterSave,f.beforeSave,'draw does not change live/save fields');
 const img=Buffer.from(f.png.replace(/^data:image\/png;base64,/,''),'base64');assert(img.length>100);
 fs.writeFileSync(path.join(out,name+'.png'),img);outJSON(name+'.json',{...f,png:undefined});return f;
}
function verifyOwners(s){
 const ids=s.coins.map(q=>q.id);assert(ids.length>0&&ids.every(Number.isSafeInteger)&&new Set(ids).size===ids.length,'all current real IDs unique');
 const drops=s.drops.map(q=>q.id);assert(drops.every(Number.isSafeInteger)&&new Set(drops).size===drops.length&&drops.length===s.dropTotal,'all accepted paid inputs have a unique real ID');
 const falls=s.receipts.map(q=>q.id);assert(falls.every(Number.isSafeInteger)&&new Set(falls).size===falls.length,'receipt IDs one terminal each');
 assert(!falls.some(id=>ids.includes(id)),'receipt cannot still be on the board');
 assert(!s.paused,'existing safety pause is NG');
}
// Same real physical collection predicate as R1/R2; both side and center remain observed separately.
const naturalCenter=s=>s.receipts.filter(q=>['medal','red10'].includes(q.kind)&&/^\+\d+$/.test(q.label)&&q.x>=84&&q.x<=276&&q.y>292);
async function paid(browser,tag){
 const s=await make(browser,marked[tag].text,390,'audited-'+tag);const {p,mobile,network,errors}=s;
 const row={tag:s.tag,width:390,startedUTC:new Date().toISOString(),status:'NG',stage:'enter'};
 const progress={samples:[]};
 try{
  const entry=await enter(s),first=await snap(p),samples=progress.samples;samples.push(first);progress.entry=entry;verifyOwners(first);assert.equal(first.dropTotal,0);
  row.stage='same-state initial draw';const idle=await frame(p,tag+'-idle');
  // Continue the same R2 fresh physical run; first 24 insertions use exactly its
  // aim/input/clock schedule and original 1800ms settling interval. A normal
  // game begins with 100 medals. Stop new real inputs on first center receipt,
  // otherwise allow at most the 52 actual taps of R3 (no new search).
  row.stage='real paid inserts';
  const aims=['#gcAimCenter','#gcAimLeft','#gcAimRight','#gcAimCenter'];
  let observed=null;
  for(let i=0;i<52;i++){
   await hit(p,aims[i%aims.length],mobile);
   await hit(p,'#gcDrop',mobile);await tick(p,320);
   const q=await snap(p);verifyOwners(q);
   assert.equal(q.dropTotal,i+1,'one physical paid acceptance per tap');
   assert.equal(q.medals,entry.medals-q.dropTotal+q.collected,'one ledger for actual spend and awarded medals');
   assert.equal(q.wallet,entry.wallet,'no cash movement in the ordinary medal round');
   samples.push(q);progress.completedInputs=i+1;outJSON(tag+'-paid-progress.json',progress);
   if(naturalCenter(q).length){observed={atInput:i+1,physicalTime:q.pusherT,receipt:naturalCenter(q)[0],source:'ordinary accepted tap'};break;}
   if(i===23){await tick(p,1800);const at24=await snap(p);verifyOwners(at24);assert.equal(at24.medals,entry.medals-at24.dropTotal+at24.collected);progress.at24Settled=at24;outJSON(tag+'-paid-progress.json',progress);if(naturalCenter(at24).length){observed={atInput:24,physicalTime:at24.pusherT,receipt:naturalCenter(at24)[0],source:'ordinary twenty-four-input settling'};break;}}
  }
  // No further paid taps once the actual central receipt is observed. If 52
  // did not suffice, allow only two ordinary cycles with no new inputs.
  await tick(p,observed?1800:5240);const end=await snap(p);progress.afterInputs=end;progress.observed=observed;outJSON(tag+'-paid-progress.json',progress);verifyOwners(end);
  const natural=naturalCenter(end);const naturalGate=natural.length>0&&end.collected>0;
  // Lock the known real R3 path: no additional paid inputs or alternative seed.
  assert.equal(end.dropTotal,52,'repeat the already-observed 52-input route');assert.equal(observed?.atInput,52,'R3 first real center receipt on input 52');assert.deepEqual(natural.map(x=>[x.id,x.label]),[[76,'+1'],[74,'+1']],'R3 actual natural terminal identities');
  assert.equal(end.medals,entry.medals-end.dropTotal+end.collected);
  // Even if natural collection remains unproven, complete the exact read-only
  // frame/save equivalence first, then maintain the mandatory NG gate below.
  row.stage='same-state paid draw';const final=await frame(p,tag+'-played');verifyOwners(final.after);
  const last=final.after;assert.equal(last.medals,entry.medals-last.dropTotal+last.collected);
  const beforeExit=await state(p);compare(financeBusiness(beforeExit),financeBusiness(entry),'medal operation must not touch finance account, savings or finance clock');
  row.stage='exit and actual V5 reload';
  await hit(p,'#subViewBackBtn',mobile);await tick(p,350);
  const afterExit=await state(p);
  // Closing a paid visit advances the regular game-time slot, which may
  // legitimately cause a random street event/accounting change. Both runs must
  // match exactly; the cabinet round itself moved no cash.
  assert.equal(afterExit.medals,last.medals);
  assert.equal(afterExit.version,5,'live save is V5');
  assert.equal(afterExit.mode,'free');
  assert(afterExit.diary.some(x=>JSON.stringify(x).includes('ゲームセンターで遊んだ')),'ordinary paid visit journal');
  progress.beforeExit=beforeExit;progress.afterExit=afterExit;outJSON(tag+'-paid-progress.json',progress);
  const storedBeforeReload=await verifiedStorage(p,afterExit);progress.storedBeforeReload=storedBeforeReload;outJSON(tag+'-paid-progress.json',progress);
  await p.reload({waitUntil:'domcontentloaded',timeout:35000});await tick(p,250);
  await hit(p,'#titleContinueBtn',mobile);await tick(p,450);
  const reloaded=await state(p);compare(persisted(reloaded),persisted(afterExit),'actual continued V5 save after natural collection');
  progress.reloaded=reloaded;outJSON(tag+'-paid-progress.json',progress);
  const storedAfterReload=await verifiedStorage(p,reloaded);progress.storedAfterReload=storedAfterReload;outJSON(tag+'-paid-progress.json',progress);
  compare(network,[],'no external resources');compare(errors,[],'no browser errors');
  const result={entry,first,samples,at24Settled:progress.at24Settled??null,end,natural,naturalGate,observed,last,beforeExit,afterExit,reloaded,storedBeforeReload,storedAfterReload,idle,final};
  // Keep the images separately, not redundant large JSON.
  outJSON(tag+'-actual-state.json',{...result,idle:{...idle,png:undefined},final:{...final,png:undefined}});
  row.status=naturalGate?'pass':'equivalence-only-no-natural';row.naturalGate=naturalGate;row.inputs=last.dropTotal;row.naturalReceipts=natural.length;row.collected=last.collected;row.sideFalls=last.sideFalls;row.endMedals=last.medals;
  return result;
 }catch(e){row.error=e.stack||String(e);try{const q=await snap(p);if(q)outJSON(tag+'-partial-state.json',q);}catch(_){}throw e;}
 finally{row.endUTC=new Date().toISOString();receipt.sessions.push(row);saveReceipt();await s.ctx.close();}
}
async function pixelPair(browser,a,b,name){
 compare([a.width,a.height,a.rects],[b.width,b.height,b.rects],'identical actual drawer geometry');
 const page=await browser.newPage();try{
  const result=await page.evaluate(async({a,b})=>{
   const decode=async s=>{const im=new Image();im.src=s;await im.decode();const can=document.createElement('canvas');can.width=im.width;can.height=im.height;const x=can.getContext('2d');x.drawImage(im,0,0);return x.getImageData(0,0,can.width,can.height).data;};
   const x=await decode(a.png),y=await decode(b.png);let changed=0,outside=0;
   const mask=new Uint8Array(a.width*a.height);
   for(const r of a.rects)for(let j=Math.max(0,r[1]);j<Math.min(a.height,r[3]);j++)for(let i=Math.max(0,r[0]);i<Math.min(a.width,r[2]);i++)mask[j*a.width+i]=1;
   for(let i=0;i<mask.length;i++)if(x[i*4]!==y[i*4]||x[i*4+1]!==y[i*4+1]||x[i*4+2]!==y[i*4+2]||x[i*4+3]!==y[i*4+3]){changed++;if(!mask[i])outside++;}
   return{changed,outside,canvas:[a.width,a.height],spriteRects:a.rects.length};
  },{a:{png:a.png,rects:a.rects,width:a.width,height:a.height},b:{png:b.png}});
  outJSON(name+'-pixels.json',result);assert(result.changed>0&&result.outside===0,'changed medal sprite pixels only');return result;
 }finally{await page.close();}
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  // R3 already observed exact candidate 320/390/1365 ordinary entrance/aim/exit success.
  // Preserve the source/run/artifact binding; this follow-up tests only the remaining paid save path.
  receipt.reusedOrdinaryRoutes={run:52495086460,artifact:18132769136,sha256:'157bae8fd3754038d8a04c669de403e952a2d715d428c85042dbe4f7c8b94273',widths:[320,390,1365],exactCandidate:exact.candidate,actualR3Passed:true,rerun:false};saveReceipt();
  const paidErrors=[];let a,b;
  receipt.stage='paid read-only audited 390 baseline';saveReceipt();try{a=await paid(browser,'base');}catch(e){paidErrors.push({tag:'base',error:String(e)});}
  receipt.stage='paid read-only audited 390 candidate';saveReceipt();try{b=await paid(browser,'candidate');}catch(e){paidErrors.push({tag:'candidate',error:String(e)});}
  assert.deepEqual(paidErrors,[],'bounded natural paid baseline and candidate');
  receipt.stage='same fixture owner ledger and saved states';saveReceipt();
  for(const k of ['entry','first','samples','at24Settled','end','natural','naturalGate','observed','last','beforeExit','afterExit','reloaded','storedBeforeReload','storedAfterReload'])compare(a[k],b[k],'exact same fixture '+k);
  compare(a.idle.before,b.idle.before,'fixed idle true owner snapshot');
  compare(a.final.before,b.final.before,'fixed played true owner snapshot');
  receipt.comparisons.idle=await pixelPair(browser,a.idle,b.idle,'idle');
  receipt.comparisons.played=await pixelPair(browser,a.final,b.final,'played');
  receipt.comparisons.sameRealIDsSamePhysicsSameAccountV5=true;receipt.comparisons.naturalGateBoth=a.naturalGate&&b.naturalGate;receipt.stage='natural collection gate after equivalence';saveReceipt();assert(receipt.comparisons.naturalGateBoth,'natural center collection not achieved; retain NG, no fabricated receipt');receipt.stage='pass';receipt.endUTC=new Date().toISOString();saveReceipt();console.log('PAID SHIOGANE VISUAL DIAGNOSTIC PASS');
 }catch(e){receipt.error=e.stack||String(e);receipt.endUTC=new Date().toISOString();saveReceipt();process.exitCode=1;console.error(receipt.error);}
 finally{await browser.close();}
})().catch(e=>{receipt.error=e.stack||String(e);saveReceipt();process.exitCode=1;});
