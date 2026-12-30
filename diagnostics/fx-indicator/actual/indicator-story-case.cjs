'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),storage=require('./storage-browser.cjs'),{norm,proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs'),{proveStoryHandoff,four}=require('./story-handoff-proof.cjs');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),a=s=>s.junTradeV1;
const stripStory=x=>Object.fromEntries(Object.entries(x).filter(([k])=>!k.startsWith('story')));
async function storyQuiet(p,F,report,quiet=600){
 let first=null,last=null,count=0;
 const limit=Date.now()+10000;
 do{
  const x=await storage.observeFour(p,F),valid=four(x)&&Number.isSafeInteger(x.ordinal)&&x.ordinal===x.begin;last=x;
  if(valid&&first&&x.document===first.document&&x.ordinal===first.ordinal&&x.raw.every((v,i)=>v===first.raw[i])){
   count++;if(x.at-first.at>=quiet)return {...x,quietStart:{at:first.at,document:first.document,ordinal:first.ordinal,rawSHA:first.raw.map(hash)},quietReadCount:count,quietObservedMs:x.at-first.at};
  }else{first=valid?x:null;count=valid?1:0}
  await sleep(100)
 }while(Date.now()<limit);
 report.checks.storyQuietFailure={first,last,count};throw Error('Story raw and ordinal did not remain naturally quiet')
}
module.exports=async function({E,t,p,ctx,url,report,qa,funs}){
 const {seed,enter,frame,save,foreign,fullFinance,sameAssets,tap,F}=funs,validate=d=>E.validate(d);
 const source=JSON.parse(fs.readFileSync(__dirname+'/story-handoff-fixture.json','utf8')),expected=JSON.parse(source.raw);
 A.equal(hash(source.raw),source.headSHA256);A.equal(JSON.stringify(expected),source.raw);validate(expected);A.equal(a(expected).position,null);
 report.checks.priorActualFixture={...source,raw:source.raw};
 await seed(p,expected);const first=await storage.initialFixture({p,F,report,expected,validate}),foreign0=await foreign(p);
 const journal=a(expected).journal,seq=a(expected).seq,cash=a(expected).cash;
 // Supplement only missing ownership boundary of the previously proven
 // same product. Use its exact synthetic closed account, no new trade.
 await enter(p,url);const f=await frame(p);
 const H=require('./indicator-case-helpers.cjs'),P=require('./preference-proof.cjs'),config=P.config('macd'),prefInitial=await P.capture(p);
 await H.nativeButton(p,f,'chartFocusToggle',{touch:true});await f.waitForFunction(()=>document.body.classList.contains('chart-focus'));await H.openSettings(p,f,true,true);await H.applySettings(p,f,config,true);report.checks.storyPrefSaved=P.checkSaved(prefInitial,await P.capture(p),config);await H.awaitReady(f);report.checks.indicatorBeforeStory=await H.matchNumeric({E,page:p,frame:f,save,config,touch:true,focus:true});A.equal(a(await save(p)).seq,seq);
 const fx=await p.evaluate(()=>{const b=document.getElementById('junTradeFrame').getBoundingClientRect();return {viewport:innerWidth,frameWidth:b.width,guide:getComputedStyle(document.getElementById('subGuideSlot')).display}});
 A.ok(fx.viewport===667&&Math.abs(fx.frameWidth-667)<=1&&fx.guide==='none');report.checks.fxMount=fx;
 await tap(p,'subViewBackBtn',667);await p.locator('#repayAllBtn').waitFor();
 await tap(p,'subViewBackBtn',667);await p.locator('#navWarpBtn').waitFor();
 const facilities=report.checks.facilities=[];
 for(const [id,title] of [['locUniv','大学'],['locCenter','ゲームセンター']]){
  await tap(p,'navWarpBtn',667);await p.locator('#'+id).waitFor();await tap(p,id,667);
  await p.locator('#rpgSubView.open #subViewTitle').filter({hasText:title}).waitFor({timeout:35000});
  const x=await p.evaluate(()=>({frame:!!document.getElementById('junTradeFrame'),guide:getComputedStyle(document.getElementById('subGuideSlot')).display,title:document.getElementById('subViewTitle').textContent,back:document.getElementById('subViewBackBtn').getBoundingClientRect().height,viewport:innerWidth,width:document.getElementById('rpgSubView').getBoundingClientRect().width}));
  facilities.push(x);A.ok(!x.frame&&x.guide!=='none'&&x.back>=44&&x.viewport===667&&Math.abs(x.width-460)<=1);
  await tap(p,'subViewBackBtn',667);await p.locator('#navWarpBtn').waitFor()
 }
 const assertAccount=d=>{validate(d);A.equal(a(d).position,null);A.equal(a(d).seq,seq);A.equal(a(d).cash,cash);A.deepEqual(a(d).journal,journal);A.equal(d.walletYen,expected.walletYen);A.equal(d.lifeSavings,expected.lifeSavings);sameAssets(expected,d)};
 const before=await storage.stableFour(p,F,report,'old Free owner before Story',{quiet:600}),body=JSON.parse(before.raw[0]),liveBefore=await save(p);
 assertAccount(body);assertAccount(liveBefore);A.deepEqual(norm(body),norm(liveBefore));A.ok(liveBefore.lastSavedAt>=body.lastSavedAt);
 const prefBeforeStory=await P.capture(p);const foreignBefore=await foreign(p);A.deepEqual(foreignBefore,foreign0);report.checks.foreignStages={initial:foreign0,beforeStory:foreignBefore};report.checks.beforeStory={...before,sha:before.raw.map(hash),live:liveBefore};
 // Existing Free writer may perform its natural last metadata save during
 // unload. Capture all actual raw and order, rather than pretending it stopped.
 const route=report.checks.storyNavigation={start:Date.now(),oldDocument:before.document,oldOrdinal:before.ordinal};
 await enter(p,url.replace('?mode=free','?mode=story'));route.entered=Date.now();
 const st=await p.evaluate(()=>({frame:!!document.getElementById('junTradeFrame'),guide:getComputedStyle(document.getElementById('subGuideSlot')).display,freeFinance:!!window.__JUN_CORE.getFreeWriterCapability?.().finance,viewport:innerWidth,width:document.getElementById('rpgSubView').getBoundingClientRect().width,document:performance.timeOrigin,mode:window.__JUN_CORE.getSave().gameMode??null,href:location.href}));
 report.checks.storyRoute=st;A.equal(await p.locator('#openJunTradeBtn').count(),0);
 A.ok(!st.frame&&!st.freeFinance&&st.guide!=='none'&&st.viewport===667&&Math.abs(st.width-460)<=1&&st.mode!=='free'&&st.href.includes('mode=story')&&st.document>before.document);
 const prefInStory=await P.capture(p);P.checkNoWrites(prefBeforeStory,prefInStory);const story=await storyQuiet(p,F,report);report.checks.storyRaw={...story,sha:story.raw.map(hash)};
 A.equal(story.document,st.document);const foreignStory=await foreign(p);A.deepEqual(stripStory(foreignStory),stripStory(foreign0));report.checks.foreignStages.story=foreignStory;
 const handoff=proveStoryHandoff({before,story,trace:report.storageTrace,key:F,validate});report.checks.storyHandoff=handoff;
 A.ok(handoff.pass&&!report.malformedStorageTrace.length,JSON.stringify(handoff.issues));
 // Return through genuine Free game route; wait passively, never force save.
 const returning=report.checks.returnWindow={navigationStart:Date.now(),storyDocument:story.document,newDocNaturalWaitMaxMs:15000,quietMs:600};
 await enter(p,url);returning.entered=Date.now();const deadline=returning.entered+15000;let final=null,commits=null,attempts=0;
 do{final=await storage.stableFour(p,F,report,'return Free new owner final mirror',{quiet:600,deadline});attempts++;
  commits=storage.committedFinalInNewDoc(final,story,report.storageTrace,F);
  if(commits)break;returning.lastUnattributed={at:final.at,document:final.document,ordinal:final.ordinal,rawSHA:final.raw.map(hash)};await sleep(100)
 }while(Date.now()<deadline);
 returning.attempts=attempts;returning.finalReadAt=final?.at;returning.newDocument=final?.document;returning.newOrdinal=final?.ordinal;returning.naturalWaitMs=final?.at-returning.entered;returning.committedFinal=commits;returning.finalRawSHA=final?.raw.map(hash);
 A.ok(commits&&final.document>story.document&&final.at<=deadline,'real new Free document final committed head/backup required');
 const live=await save(p);report.checks.returnFree={...final,sha:final.raw.map(hash),live};
 const owner=verifyOwnerChain({before:first,after:before,trace:report.storageTrace,key:F,validate});report.checks.ownerBeforeStory=owner;
 A.ok(owner.pass,JSON.stringify(owner.issues));const replay=proveReload({before,after:final,trace:report.storageTrace,live,key:F,validate});report.checks.returnReplay=replay;A.ok(replay.pass,JSON.stringify(replay.issues));
 A.ok(report.storageTrace.filter(r=>r.document===story.document&&['ls','idb'].includes(r.store)).length===0,'Story wrote Free after quiet observation');
 assertAccount(live);A.deepEqual(fullFinance(live),fullFinance(body));A.deepEqual(norm(live),norm(body));
 const finalForeign=await foreign(p);A.deepEqual(stripStory(finalForeign),stripStory(foreign0));report.checks.foreignStages.returned=finalForeign;report.checks.noOtherGameChange=true;report.checks.noNewFinancialOrders=true;report.checks.storyFreeWriteZero=true;
 const reopened=await frame(p);report.checks.storyPrefRestored=await H.verifyRestored({page:p,frame:reopened,config,focus:false,touch:true,before:prefBeforeStory});P.checkNoWrites(prefInStory,await P.capture(p));
};
