'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),{sha,instrument}=require('./instrument.cjs'),{performance:wall}=require('node:perf_hooks');
const {makeTrace,decodeTrace,RAW_LIMIT:MAX_TRACE_RAW,PACK_LIMIT:MAX_TRACE}=require('./trace-zstd.cjs');
const {encodeResult}=require('./frame-refs.cjs');
const {validateTerminals,terminalPrefix}=require('./per-run-finance.cjs');
const {validateReloadLineage}=require('./legacy-reload-lineage.cjs');
const {KEY,BACK,installLocalHeadObserver,browserReadStorage,validateStorage,storagePairProof}=require('./storage.cjs'),{createBudget}=require('./output-budget.cjs');
const [baseFile,candidateFile,outDir,bindingFile,...flags]=process.argv.slice(2);
assert(baseFile&&candidateFile&&outDir&&bindingFile&&flags.every(x=>x==='--verify-inputs'));
const binding=JSON.parse(fs.readFileSync(bindingFile,'utf8'));
assert(binding.baseCommit&&binding.baseTree&&binding.candidateProjectedTree);
const read=(f,x)=>{const b=fs.readFileSync(f);assert.equal(sha(b),x,'exact actual standalone SHA');return b.toString('utf8');};
const originals={base:read(baseFile,binding.oldStandalone.sha),candidate:read(candidateFile,binding.projectedStandalone.sha)};
for(const html of Object.values(originals)){assert.equal(html.split("const SAVE_KEY = 'junchan_gamble_rpg_v7';").length,2);assert.equal(html.split("const ACTIVE_SAVE_KEY = FREE_LIFE ? SAVE_KEY + '::free_life_v1' : SAVE_KEY;").length,2);assert.equal(html.split('bootstrap(window,"junchan_gamble_rpg_v7::free_life_v1",boot)').length,2);}
const marked=Object.fromEntries(Object.entries(originals).map(([k,s])=>[k,instrument(s)]));
const out=path.resolve(outDir);fs.mkdirSync(out,{recursive:true});
const receipt={scope:'fresh game fixtures: 6 candidate ordinary routes, 12 independent paid sessions with native game RNG, 6 independent visual comparisons on the same captured input; not trajectory equivalence. No actual money, product writes or forced game outcomes.',startUTC:new Date().toISOString(),binding:{baseCommit:binding.baseCommit,baseTree:binding.baseTree,candidateProjectedTree:binding.candidateProjectedTree},bundles:Object.fromEntries(Object.entries(marked).map(([k,r])=>[k,{original:r.shaOriginal,instrumented:sha(r.text),anchors:r.anchorCount}])),stage:'verified-inputs',sessions:[],comparisons:[],ordinary:[]};
const MAX_TOTAL=160*1024**2,MAX_FILE=8*1024**2,CASE_LIMIT=13*1024**2;
const caseKey=n=>/^(base|candidate)-(320|390|1365)-(normal|quiet)(?=[.-])/.exec(n)?.[0]??null;
const budget=createBudget(out,{total:MAX_TOTAL,caseLimit:CASE_LIMIT,caseKey,summary:()=>({stage:receipt.stage,binding:receipt.binding,ordinary:receipt.ordinary.length,sessions:receipt.sessions.length,comparisons:receipt.comparisons.length})});
const traceSinks=new WeakMap(),clockTrack=new WeakMap();
function writeBounded(f,b,cap=MAX_FILE){budget.write(f,b,{cap});}
function saveReceipt(){
 const f=path.join(out,'receipt.json'),old=budget.inventory['receipt.json']||0,without=budget.used-old,updatedUTC=new Date().toISOString();
 let reported=without,b=null;
 for(let i=0;i<8;i++){b=Buffer.from(JSON.stringify({...receipt,updatedUTC,outputBytes:reported},null,2));const actual=without+b.length;if(actual===reported)break;reported=actual;}
 assert.equal(without+b.length,reported,'self-inclusive receipt bytes');
 budget.write(f,b,{cap:2*1024**2});assert.equal(budget.used,reported);
}
saveReceipt();if(flags.includes('--verify-inputs')){console.log('EXACT INPUTS / STATIC ANCHORS ONLY');process.exit(0);}
const zipJSON=(name,val)=>writeBounded(path.join(out,name+'.json.gz'),zlib.gzipSync(Buffer.from(JSON.stringify(val)),{level:5}));
function traceSink(name){
 const writer=makeTrace(out,name,budget);let last=0;
 return {name,file:writer.file,indexFile:writer.indexFile,async drain(p){
  const d=await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__?.drain()??null);if(!d)return;
  if(!d.rows.length){assert.equal(d.overflow,false,'browser step observation cap; prior raw retained');return;}
  // Exact same original unrounded NDJSON bytes, new diagnostic-only encoding.
  const rawBuffer=Buffer.from(d.rows.join('\n')+'\n');
  for(const s of d.rows){const row=JSON.parse(s);assert.equal(row.pre[0],last+1,'exact external step count');last++;}
  if(!d.overflow)assert.equal(last,d.step,'no missed completed step');else assert(last<d.step);
  writer.append(rawBuffer);assert.equal(d.overflow,false,'browser step observation cap; prefix retained');
 },finish(complete=true){const x=writer.finish(complete);if(complete)assert.equal(x.steps,last);return x;}};
}
const { chromium }=require('playwright');
const {buildVisual}=require('./same-frame-visual.cjs');const visualDoc=buildVisual(marked.candidate.text,marked.base.text,fs.readFileSync(path.join(__dirname,'before-region.txt'),'utf8'),fs.readFileSync(path.join(__dirname,'after-region.txt'),'utf8'));
const ORIGIN='http://localhost/?mode=free', DATE=Date.UTC(2026,0,2,6,0,0), SEED=0x51a09e, CLOCK_START=DATE+60000;
const outJSON=(f,v)=>writeBounded(path.join(out,f),Buffer.from(JSON.stringify(v,null,2)),8*1024**2);
function compare(a,b,label){assert.deepEqual(a,b,label);}
const state=async p=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),r=s.rpg;const o=JSON.parse(JSON.stringify(s));delete o.lastSavedAt;return{mode:__JUN_CORE.mode,version:s.version,gameMode:s.gameMode,wallet:s.walletYen,medals:r.medals??null,day:s.day,clock:s.clockMin,time:r.timeSlot,hp:r.hp,ledger:JSON.parse(JSON.stringify(s.cashLedger??[])),diary:JSON.parse(JSON.stringify(r.diary??[])),finance:{head:s.freeSaveHeadVersion??null,savings:s.lifeSavings??null,link:s.junTradeLinkV1??null,account:s.junTradeV1??null,tick:s.junTradeTickWall??null},save:o};});
const persisted=s=>[s.version,s.mode,s.gameMode,s.wallet,s.medals,s.day,s.clock,s.time,s.hp,s.ledger,s.diary,s.finance];
const financeBusiness=s=>[s.finance.savings,s.finance.link,s.finance.account,s.finance.tick];
// Real current V5 body and actual LS/session/IDB previous-V5 backups; only readonly reads.
async function primaryStorage(p){return p.evaluate(browserReadStorage,{key:KEY,back:BACK});}
async function verifiedStorage(p,live,name,previous=null){
 let records=null,why=null;
 await tick(p,800);
 for(let i=0;i<40;i++){
  try{
   records=await primaryStorage(p);
   const result=validateReloadLineage(records,live.save,previous);
   zipJSON(name+'-storage-pass',result);return result;
  }catch(e){if(budget.failed)throw e;why=e.stack||String(e);}
  await new Promise(r=>setTimeout(r,100));
 }
 // True failed raw retained, not merely the selected scalar fields.
 zipJSON(name+'-storage-NG',{records,expectedLive:live.save,previousProof:previous?.proof??null,why});
 throw Error('full V5 current/backup actual storage NG: '+String(why).slice(0,1200));
}
// Test-clock accounting only. The game clock functions and physical step remain unmodified.
async function clockCheckpoint(p,phase){
 const t=clockTrack.get(p);const x=await p.evaluate(()=>({date:Date.now(),performance:performance.now(),origin:performance.timeOrigin,rng:window.__PD_RNG_AUDIT__?.calls()??null}));
 assert([x.date,x.performance,x.origin].every(Number.isFinite));t.milestones.push({phase,requestedElapsed:t.elapsed,observed:x});return x;
}
const tick=async(p,n)=>{const t=clockTrack.get(p);assert(t&&Number.isSafeInteger(n)&&n>=0);await p.clock.runFor(n);t.elapsed+=n;const sink=traceSinks.get(p);if(sink)await sink.drain(p);};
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
 await ctx.addInitScript(installLocalHeadObserver,{key:KEY,back:BACK});
 await ctx.addInitScript(seed=>{
  const capturedNow=performance.now.bind(performance);window.__AB_NATIVE_TIME__=capturedNow;window.__AB_TRUSTED__=[];
  document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('button');if(b&&window.__AB_TRUSTED__.length<512)window.__AB_TRUSTED__.push([b.id||b.dataset.tab||'',e.isTrusted,e.pointerType,performance.now()]);},true);
  const native=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:native.call(this,t,...a);};
  let count=0;const original=Math.random;Math.random=function(){count++;return original.call(Math);};
  window.__PD_RNG_AUDIT__=Object.freeze({calls:()=>count});
 },SEED);
 await ctx.route('**/*',r=>r.request().url()===ORIGIN&&r.request().isNavigationRequest()?r.fulfill({body,contentType:'text/html; charset=utf-8'}):
   (network.push(r.request().url()),r.abort()));
 // Playwright 1.62.1 pauseAt automatically installs the official clock. Register
 // one paused init-log record BEFORE any page exists: no host install→pause delta
 // is accumulated in the replayed performance ticks on navigation.
 await ctx.clock.pauseAt(new Date(CLOCK_START));
 const p=await ctx.newPage();routeMeta.set(p,{tag,width});p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(String(e)));p.on('crash',()=>errors.push('renderer crash'));
 const clock={tag,width,elapsed:0,milestones:[]};clockTrack.set(p,clock);
 try{await clockCheckpoint(p,'blank-context');}catch(e){await ctx.close();throw e;}
 return {ctx,p,mobile,network,errors,tag,width,clock};
}
async function enter(s){
 const {p,mobile}=s;
 await p.goto(ORIGIN,{waitUntil:'domcontentloaded',timeout:35000});await clockCheckpoint(p,'document-start');await tick(p,200);
 await hit(p,'#titleNewGameBtn',mobile);
 await hit(p,'#wakeUpStartBtn',mobile);
 await hit(p,'#leaveRoomToTownBtn',mobile);
 const pre=await state(p);assert.equal(pre.mode,'free');assert.equal(pre.wallet,30000);
 await hit(p,'#navWarpBtn',mobile);
 // Independent native RNG; no seed selection, storage injection or outcome-generation override.
 await hit(p,'#locCenter',mobile);
 // A visible menu button can precede the asynchronous destination; wait for an actually hittable cabinet control without pressing it.
 await availablePoint(p,'#gcDrop');
 assert.equal(await p.locator('#centerCanvas').getAttribute('aria-label'),'潮鋼 メダルプッシャー');
 assert.equal(await p.locator('.gcTabBtn[data-tab="medal"]').getAttribute('aria-pressed'),'true');
 for(const id of ['#gcMedals','#gcWallet','#gcDrop','#gcAim','#gcAimLeft','#gcAimRight','#gcAimCenter','#gcBuy','#gcCash','#gcTally'])assert(await p.locator(id).isVisible(),'ordinary control '+id);
 await clockCheckpoint(p,'cabinet-entry');const entry=await state(p);assert.equal(entry.medals,100);assert.equal(entry.wallet,30000);return entry;
}
const PHASES=[{width:390,quiet:false},{width:1365,quiet:true}];
const COMPLEMENT=[{tag:'base',width:390,quiet:false},{tag:'candidate',width:390,quiet:false},{tag:'candidate',width:1365,quiet:true}];
const label=(w,q)=>w+'-'+(q?'quiet':'normal');
const pkey=(s)=>[s.physical.pusherT,s.step,s.time,s.physical.rng,s.physical.dropTotal];
async function setQuiet(s,quiet){const {p,mobile}=s;assert.equal(await p.locator('#gcCalm').getAttribute('aria-pressed'),'false');
 if(quiet)await hit(p,'#gcCalm',mobile);else await availablePoint(p,'#gcCalm');
 assert.equal(await p.locator('#gcCalm').getAttribute('aria-pressed'),String(quiet));}
async function ordinary(browser,width,quiet){
 const s=await make(browser,originals.candidate,width,'exact-'+label(width,quiet));const {p,mobile,network,errors}=s,row={width,quiet,status:'NG',startUTC:new Date().toISOString()};
 try{const pre=await enter(s);await setQuiet(s,quiet);const aims=[];
  for(const id of ['#gcAimLeft','#gcAimCenter','#gcAimRight']){await hit(p,id,mobile);aims.push(Number(await p.locator('#gcAim').inputValue()));}
  assert(aims[0]<180&&aims[1]===180&&aims[2]>180);
  const info=await p.locator('#centerCanvas').evaluate(e=>{const r=e.getBoundingClientRect();return{width:r.width,right:r.right,viewport:innerWidth};});assert(info.width>=250&&info.right<=info.viewport+.5);
  if(width===390&&!quiet){
   for(const [t,aria]of [['smart','スマート'],['crane','クレーン'],['air','ホッケー'],['medal','潮鋼']]){
    const selector='.gcTabBtn[data-tab="'+t+'"]';await hit(p,selector,mobile);assert.equal(await p.locator(selector).getAttribute('aria-pressed'),'true');assert((await p.locator('#centerCanvas').getAttribute('aria-label')).includes(aria));}
  }
  await hit(p,'#subViewBackBtn',mobile);await tick(p,350);compare(persisted(await state(p)),persisted(pre),'uncharged route live balance/time state');
  if(width===390&&!quiet){
   // Real doors and actual target controls, no play/payment; no assumption about accessibility or opening.
   for(const [location,target]of [['#locPachinko','#tabPachiFloor'],['#locCasino','#casTabBac']]){
    await hit(p,'#navWarpBtn',mobile);await hit(p,location,mobile);await availablePoint(p,target);
    const title=await p.locator('#rpgSubView.open').innerText();assert(title.includes(location==='#locPachinko'?'パチンコ':'カジノ'));
    await hit(p,'#subViewBackBtn',mobile);await tick(p,350);const now=await state(p);assert.equal(now.wallet,pre.wallet);assert.equal(now.medals,pre.medals);
   }
  }
  compare(network,[],'external network');compare(errors,[],'page errors');row.status='pass';row.aims=aims;row.canvas=info;row.trusted=await p.evaluate(()=>window.__AB_TRUSTED__);assert(row.trusted.every(x=>x[1]===true));
 }catch(e){row.error=e.stack||String(e);}finally{row.endUTC=new Date().toISOString();receipt.ordinary.push(row);saveReceipt();await s.ctx.close();}
 return row;
}
async function frame(p,name){
 await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__.arm());await tick(p,50);
 const f=await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__.last());assert(f&&f.rects.length>0,'actual draw frame');compare(f.after,f.before,'draw changes no physics/RNG/save');
 const png=Buffer.from(f.png.replace(/^data:image\/png;base64,/,''),'base64');assert(png.length>100);writeBounded(path.join(out,name+'.png'),png);
 const proof={...f,png:undefined,tiles:f.tiles.map(q=>({width:q.width,height:q.height,pngSHA:sha(Buffer.from(q.png.replace(/^data:image\/png;base64,/,''),'base64'))}))};
 // Actual raw cached-tile PNGs retained, decoded RGBA equivalence follows identical lossless file bytes.
 zipJSON(name+'-frame',{...f,png:undefined});return{proof,pngSHA:sha(png)};
}
const normalCenter=s=>s.falls.filter(q=>['medal','red10'].includes(q.kind)&&/^\+\d+$/.test(q.label)&&q.x>=84&&q.x<=276&&q.y>292);
function idsUnique(a,label){assert(a.every(Number.isSafeInteger)&&new Set(a).size===a.length,label);}
function validatePhysical(p,births,falls,drops,checkers,entry,terminals){
 const board=p.coins.map(q=>q[0]),deferred=p.deferred.map(q=>q[0][0]),b=births.slice(0,p.births),f=falls.slice(0,p.falls),d=drops.slice(0,p.drops),c=checkers.slice(0,p.checkers);
 assert.equal(b.length,p.births);assert.equal(f.length,p.falls);assert.equal(d.length,p.drops);assert.equal(c.length,p.checkers);
 const bIDs=b.map(q=>q.id),fIDs=f.map(q=>q.id),dIDs=d.map(q=>q.id),chk=c.map(q=>q.hit.id);
 idsUnique(bIDs,'all allocated owner IDs');idsUnique(fIDs,'terminal IDs');idsUnique(dIDs,'accepted paid owner IDs');idsUnique(chk,'true checker-token IDs');
 const terminal=terminalPrefix(p,terminals);validateTerminals(terminal,p.collected,f);const physicalIDs=[...board,...deferred,...terminal.map(x=>x.id)];idsUnique(physicalIDs,'distinct live/deferred/terminal ownership');
 const owners=new Set(physicalIDs),gen=new Set(bIDs);assert(physicalIDs.every(id=>gen.has(id)),'no unexpected ID');
 const outside=b.filter(q=>!owners.has(q.id));assert(outside.every(q=>q.source==='tower')&&outside.length===p.towerPending,'unadmitted native reserved tower count (not claimed as live)');
 assert.equal(dIDs.length,p.dropTotal);assert(dIDs.every(id=>b.some(z=>z.id===id&&z.source==='paid')));
 assert.equal(p.medals,entry.medals-p.dropTotal+p.collected,'game medal ledger');assert.equal(p.sideFalls,terminal.filter(q=>q.side).length,'actual side-fall counter');assert(f.filter(q=>/^\+\d+$/.test(q.label)).reduce((n,q)=>n+Number(q.label.slice(1)),0)<=p.collected,'awarded amount covers each actual marked collection');assert.equal(p.wallet,entry.wallet);assert(!p.paused,'existing safety pause (NG)');
 for(const q of c){assert(q.witness&&gen.has(q.witness.ownerId)&&q.witness.id===q.hit.id&&q.witness.side===q.hit.side&&q.witness.fraction===q.hit.fraction,'actual witness to queued hit');}
 for(const q of f)assert(q.y>292&&(q.label==='×'?(q.x<84||q.x>276):q.x>=84&&q.x<=276),'true terminal geometry');
}
function validateTrace(sink,meta,last,entry){
 let n=0;
 const proof=decodeTrace(sink.file,sink.indexFile,{requireComplete:true,onLine(line,num){
  const row=JSON.parse(line.toString('utf8'));assert.equal(row.pre[0],++n);assert.equal(num,n);assert(row.ok,'failed actual 60Hz step');
  validatePhysical(row.post,last.births,last.falls,last.drops,last.checkers,entry,last.terminals);
  assert(row.post.handoffs<=last.handoffs.length);
  const born=new Set(last.births.slice(0,row.post.births).map(q=>q.id)),present=new Set(row.post.coins.map(q=>q[0])),terminated=new Set(terminalPrefix(row.post,last.terminals).map(q=>q.id));
  for(const q of last.handoffs.slice(0,row.post.handoffs).filter(q=>q.step===n))assert(born.has(q.id)&&(present.has(q.id)||terminated.has(q.id)),'actual committed handoff owner continuous');
 }});
 assert.equal(n,meta.steps);assert.equal(proof.rawBytes,meta.rawBytes);assert.equal(proof.compressedBytes,meta.compressedBytes);assert.equal(proof.sha256,meta.sha256);assert.equal(proof.crc32,meta.crc32);assert.equal(proof.indexSHA,meta.indexSHA);assert.equal(proof.packedSHA256,meta.packedSHA256);assert.equal(proof.packedCRC32,meta.packedCRC32);
 return{validatedSteps:n,actualPaidLowerHandoffIDs:[...new Set(last.handoffs.filter(q=>!q.finiteReceiver&&!q.detached&&last.drops.some(z=>z.id===q.id)).map(q=>q.id))],stepBytesSHA:meta.sha256,stepBytesCRC:meta.crc32};
}
async function paid(browser,tag,width,quiet){
 const s=await make(browser,marked[tag].text,width,tag+'-'+label(width,quiet)),{p,mobile,network,errors}=s,name=tag+'-'+label(width,quiet);
 const row={name,tag,width,quiet,status:'NG',startedUTC:new Date().toISOString(),stage:'enter',clockProof:s.clock.milestones};const trace=traceSink(name);traceSinks.set(p,trace);
 const progress={samples:[],actions:[],clockProof:s.clock.milestones};
 let traceMeta=null,res=null;
 const t=wall.now();
 try{
  const entry=await enter(s);await setQuiet(s,quiet);await clockCheckpoint(p,'first-cabinet-snapshot');const first=await snap(p);assert.equal(first.quiet,quiet,'actual quiet mode');assert.equal(first.physical.dropTotal,0);
  validatePhysical(first.physical,first.births,first.falls,first.drops,first.checkers,entry,first.terminals);progress.entry=entry;progress.first=first;
  const seedProof=await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__.seedProof());
  assert(seedProof&&seedProof.coins.length===82&&Number.isSafeInteger(seedProof.before.rng)&&seedProof.after.rng>=seedProof.before.rng,'actual initial physical RNG proof');
  assert(seedProof.after.time>=seedProof.before.time&&seedProof.after.date>=seedProof.before.date,'actual native game seeding occurred without retrograde time');
  progress.seedProof=seedProof;row.seedProof={before:seedProof.before,after:seedProof.after,coins:seedProof.coins.length,rawSHA:sha(Buffer.from(JSON.stringify(seedProof)))};
  // Native render timer may be virtual due to clock installation order. Prove before publishing timings.
  const w0=await p.evaluate(()=>window.__AB_NATIVE_TIME__());await new Promise(r=>setTimeout(r,50));const w1=await p.evaluate(()=>window.__AB_NATIVE_TIME__());
  const nativeClockObservedAdvance=w1-w0>=30;row.nativeClockObservedAdvance=nativeClockObservedAdvance;
  row.stage='actual initial draw';const idle=await frame(p,name+'-idle');await clockCheckpoint(p,'after-idle-draw');row.stage='real accepted inputs';
  const aims=['#gcAimCenter','#gcAimLeft','#gcAimRight','#gcAimCenter'];
  for(let i=0;i<92;i++){
   assert(wall.now()-t<150000,'session 150s capacity');
   const pointBefore=await snap(p),prior=pointBefore.physical;
   const aim=aims[i%4];await hit(p,aim,mobile);const beforeDrop=await snap(p);
   await hit(p,'#gcDrop',mobile);await tick(p,320);
   const q=await snap(p);validatePhysical(q.physical,q.births,q.falls,q.drops,q.checkers,entry,q.terminals);
   assert.equal(q.physical.dropTotal,i+1,'one actual accepted paid input, independent of receipt');
   const accepted=q.drops.at(-1);assert(accepted&&accepted.dropTotal===i+1&&accepted.step>=beforeDrop.step&&accepted.step<=q.step,'real accepted input timestamp');
   progress.actions.push({i:i+1,aim,preAim:pkey(pointBefore),preDrop:pkey(beforeDrop),accepted,post:pkey(q)});
   progress.samples.push(q);
   // Fixed 92-input schedule and fixed tail; never stop at a payout or force a prior outcome.
   if(i===23){await tick(p,1800);const at24=await snap(p);validatePhysical(at24.physical,at24.births,at24.falls,at24.drops,at24.checkers,entry,at24.terminals);progress.at24=at24;}
   if((i+1)%8===0)zipJSON(name+'-partial',progress);
  }
  await tick(p,10000);
  await clockCheckpoint(p,'after-92-and-fixed-tail');const end=await snap(p);validatePhysical(end.physical,end.births,end.falls,end.drops,end.checkers,entry,end.terminals);assert.equal(end.physical.dropTotal,92);
  progress.end=end;row.stage='actual end draw';const final=await frame(p,name+'-played');
  const last=final.proof.after.snapshot,priorExit=await state(p);validatePhysical(last.physical,last.births,last.falls,last.drops,last.checkers,entry,last.terminals);
  compare(financeBusiness(priorExit),financeBusiness(entry),'FX and savings not changed by arcade');compare(priorExit.ledger,entry.ledger,'cash ledger untouched before paid exit');
  row.stage='ordinary paid exit';await hit(p,'#subViewBackBtn',mobile);await tick(p,350);await trace.drain(p);
  await clockCheckpoint(p,'paid-exit');const events=await snap(p);
  const trustedBeforeReload=await p.evaluate(()=>window.__AB_TRUSTED__);
  const paidTrusted=trustedBeforeReload.filter(q=>q[0]==='gcDrop');
  assert.equal(paidTrusted.length,92,'92 actual trusted gcDrop pointerdown');assert(paidTrusted.every(q=>q[1]===true&&q[2]===(mobile?'touch':'mouse')));
  const renderSamples=await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__.renderTimes());
  assert(renderSamples.length>0&&renderSamples.length<8192);
  const finiteRender=renderSamples.filter(q=>!q[2]&&Number.isFinite(q[1])&&q[1]>=0).map(q=>q[1]).sort((a,b)=>a-b);
  row.render={completedActualDrawCalls:renderSamples.length,clockObservedAdvance:nativeClockObservedAdvance,p95DrawWallMs:nativeClockObservedAdvance&&finiteRender.length?finiteRender[Math.floor(.95*(finiteRender.length-1))]:null,notDeviceFPS:true};
  zipJSON(name+'-trusted-render',{trustedBeforeReload,renderSamples,renderSummary:row.render});
  traceMeta=trace.finish();traceSinks.delete(p);row.trace=traceMeta;
  const rawProof=validateTrace(trace,traceMeta,events,entry);row.raw=rawProof;
  const afterExit=await state(p);assert.equal(afterExit.medals,events.physical.medals);assert.equal(afterExit.version,5);assert.equal(afterExit.mode,'free');
  assert(afterExit.diary.some(x=>JSON.stringify(x).includes('ゲームセンターで遊んだ')),'actual paid visit journal');
  progress.beforeExit=priorExit;progress.afterExit=afterExit;progress.events=events;progress.trace=traceMeta;
  row.stage='V5 primary read and actual Continue';
  const storedBeforeReload=await verifiedStorage(p,afterExit,name+'-before-reload');await clockCheckpoint(p,'before-reload');
  await p.reload({waitUntil:'domcontentloaded',timeout:35000});await clockCheckpoint(p,'reloaded-document');await tick(p,250);await hit(p,'#titleContinueBtn',mobile);await tick(p,450);
  const reloaded=await state(p);compare(persisted(reloaded),persisted(afterExit),'actual Continue V5');compare(reloaded.save,afterExit.save,'actual full normalized V5 body on Continue');
  const storedAfterReload=await verifiedStorage(p,reloaded,name+'-after-reload',storedBeforeReload);row.reloadProof=storedAfterReload.proof.source;progress.reloaded=reloaded;progress.reloadedStorage=storedAfterReload.proof;await clockCheckpoint(p,'after-continue');
  // Board owner IDs are scoped to each visit by existing seedPile. The saved medal balance, not the temporary board, must persist.
  // Actual normal re-entry, without a new paid input. Existing routes may close submenu automatically.
  row.stage='ordinary re-entry';await hit(p,'#navWarpBtn',mobile);await hit(p,'#locCenter',mobile);await availablePoint(p,'#gcDrop');
  const reentry=await state(p),fresh=await snap(p);
  assert.equal(reentry.medals,afterExit.medals);assert.equal(reentry.wallet,reloaded.wallet);assert.equal(fresh.physical.dropTotal,0);assert.equal(fresh.births.filter(q=>q.source==='initial').length,82);
  idsUnique(fresh.physical.coins.map(q=>q[0]),'fresh visit ID namespace; no invented persisted board');assert(fresh.drops.length===0);
  await hit(p,'#subViewBackBtn',mobile);await tick(p,350);const endReentry=await state(p);compare(persisted(endReentry),persisted(reentry),'uncharged re-entry state unchanged');const reentryStorage=await verifiedStorage(p,endReentry,name+'-after-reentry-exit',storedAfterReload);row.reentryStorageProof=reentryStorage.proof.source;row.reentryVerified=true;progress.reentry=reentry;progress.endReentry=endReentry;progress.reentryStorage=reentryStorage.proof;
  compare(network,[]);compare(errors,[]);await clockCheckpoint(p,'reentry-exit');
  const trusted=await p.evaluate(()=>window.__AB_TRUSTED__); // after reload; original input proof below from accepted events and pre-reload audit capture.
  assert(trusted.every(x=>x[1]===true),'actual trusted pointer after reload');
  const natural=normalCenter(events),naturalGate=natural.length>0&&events.physical.collected>0&&events.checkers.length>0&&rawProof.actualPaidLowerHandoffIDs.length>0;
  res={entry,first,samples:progress.samples,actions:progress.actions,at24:progress.at24,end,last,events,priorExit,afterExit,reloaded,storedBeforeReload,storedAfterReload,reentry,fresh,endReentry,idle:idle.proof,final:final.proof,raw:rawProof,traceMeta,paidTrusted,natural,naturalGate,clockProof:progress.clockProof,seedProof:progress.seedProof};
  const exactResult=encodeResult(res,out,name);zipJSON(name+'-actual',exactResult);row.actualResultReference=exactResult.fullResultJSON;
  row.status='pass';row.natural={center:natural.length,left:events.checkers.filter(q=>q.hit.side===0||q.hit.side==='left').length,right:events.checkers.filter(q=>q.hit.side===1||q.hit.side==='right').length,checkerSides:[...new Set(events.checkers.map(q=>q.hit.side))],checker:events.checkers.length,paidLower:rawProof.actualPaidLowerHandoffIDs.length,side:events.falls.filter(x=>x.label==='×').length,inputs:events.physical.dropTotal,paid:events.physical.dropTotal,collected:events.physical.collected,medals:events.physical.medals};row.naturalGate=naturalGate;row.renderDurationClockVerified=nativeClockObservedAdvance;
 }catch(e){row.error=e.stack||String(e);try{const a=await p.evaluate(()=>window.__PD_SHIOGANE_AUDIT__?.snapshot()??null);if(a)progress.partial=a;zipJSON(name+'-NG-partial',progress);}catch(q){row.partialError=String(q);}if(!traceMeta&&!budget.failed){try{await trace.drain(p);}catch(q){row.traceDrainError=String(q);}try{traceMeta=trace.finish(false);row.trace=traceMeta;}catch(q){row.traceError=String(q);}}
 }finally{traceSinks.delete(p);row.endUTC=new Date().toISOString();row.wallMs=wall.now()-t;receipt.sessions.push(row);saveReceipt();await s.ctx.close();}
 return {row,res};
}
async function visual(browser,width,quiet){
 const s=await make(browser,visualDoc,width,'visual-'+label(width,quiet));const row={width,quiet,status:'NG'};
 try{
  await enter(s);await setQuiet(s,quiet);const v=await s.p.evaluate(()=>window.__AB_PAINT_PAIR__());
  for(const f of [v.old,v.new]){compare(f.before,f.after,'draw changes no board RNG or save');assert(f.rects.length>=40&&f.tiles.length>=1);}
  compare(v.old.before,v.new.before,'exact same actual board, animation phase, RNG and V5');
  compare(v.old.rects,v.new.rects,'same actual tile identities, positions and transforms');
  compare(v.old.tiles,v.new.tiles,'identical physical medal sprite PNG pixels');
  assert(v.changedPixels>0&&v.outsideSpriteChanged>0&&v.totalPixels>v.changedPixels,'changed painted cabinet pixels, unaffected field exists');
  for(const [tag,f] of [['base',v.old],['candidate',v.new]]){const b=Buffer.from(f.png.replace(/^data:image\/png;base64,/,''),'base64');writeBounded(path.join(out,'visual-'+label(width,quiet)+'-'+tag+'.png'),b);}
  zipJSON('visual-'+label(width,quiet)+'-same-input',{before:v.old.before,after:v.new.after,rects:v.old.rects,tileHashes:v.old.tiles.map(t=>sha(Buffer.from(t.png.split(',')[1],'base64'))),changed:v.changedPixels,outside:v.outsideSpriteChanged,frameArea:v.totalPixels});
  compare(s.network,[]);compare(s.errors,[]);row.status='pass';row.tiles=v.old.rects.length;row.changed=v.changedPixels;row.outside=v.outsideSpriteChanged;
 }catch(e){row.error=e.stack||String(e);}finally{await s.ctx.close();receipt.comparisons.push(row);saveReceipt();}
}
(async()=>{const browser=await chromium.launch({headless:true});
 const start=wall.now();
 try{
  receipt.stage='independent natural game and graphics; no cross-session physical identity prerequisite';saveReceipt();
  receipt.stage='exact candidate paid-free controls 6';saveReceipt();
  for(const q of PHASES)await ordinary(browser,q.width,q.quiet);
  for(const q of COMPLEMENT){assert(wall.now()-start<600000,'global 600s cap');receipt.stage='targeted '+q.tag+' '+label(q.width,q.quiet);saveReceipt();await paid(browser,q.tag,q.width,q.quiet);}
  await visual(browser,390,false);
  assert.equal(receipt.ordinary.length,2);assert.equal(receipt.sessions.length,3);assert.equal(receipt.comparisons.length,1);
  assert(receipt.ordinary.every(r=>r.status==='pass')&&receipt.sessions.every(r=>r.status==='pass'&&r.reentryVerified===true)&&receipt.comparisons.every(r=>r.status==='pass'),'targeted play, save, continue, reentry and visual checks');
  for(const tag of ['base','candidate']){const rows=receipt.sessions.filter(r=>r.tag===tag),sum=k=>rows.reduce((n,r)=>n+r.natural[k],0),sides=[...new Set(rows.flatMap(r=>r.natural.checkerSides))];assert.equal(rows.length,tag==='base'?1:2);assert.equal(sum('inputs'),92*rows.length);assert(sum('paidLower')>0&&sides.includes('left')&&sides.includes('right'),'actual lower transfer and both true mouths');receipt.naturalByVersion??={};receipt.naturalByVersion[tag]={trustedInputs:92*rows.length,center:sum('center'),paidLower:sum('paidLower'),checkers:sum('checker'),realSides:sides,centralObserved:sum('center')>0};}
  receipt.naturalObservationStatus=['base','candidate'].every(t=>receipt.naturalByVersion[t].centralObserved)?'both-center-observed':'one-or-both-center-not-observed';
  receipt.scope='latest slot material complement. Functional tests separate from fixed-budget observational center coverage. #301 prior center/lineage raw evidence not overwritten.';
  receipt.stage='pass';receipt.endUTC=new Date().toISOString();saveReceipt();console.log('SHIOGANE MATERIAL COMPLEMENT: targeted 3 PASS');
 }catch(e){receipt.stage='NG';receipt.error=e.stack||String(e);receipt.endUTC=new Date().toISOString();saveReceipt();process.exitCode=1;console.error(receipt.error);}
 finally{await browser.close();}
})().catch(e=>{receipt.error=e.stack||String(e);saveReceipt();process.exitCode=1;});
