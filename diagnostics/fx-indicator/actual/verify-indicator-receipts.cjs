'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),E=require(path.resolve(process.argv[3])),D=path.resolve(process.argv[2]),O=require('./indicator-oracle.cjs'),{verifyPerformanceReceipts}=require('./verify-performance-receipt.cjs'),{proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs'),{committedFinalInNewDoc}=require('./storage-browser.cjs'),{proveStoryHandoff}=require('./story-handoff-proof.cjs');
const F='junchan_gamble_rpg_v7::free_life_v1',read=n=>JSON.parse(fs.readFileSync(path.join(D,n),'utf8')),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),validate=d=>E.validate(d),s=read('summary.json');
const cases={'tiny':320,'portrait':390,'narrow':667,'shock':780,'wide':844,'desktop':1365,'story-indicator':667,'flag-off':390,'perf-mobile-viewport':667,'perf-desktop-viewport':1365};
A.ok(s.pass&&s.required===10&&s.passed===10&&s.syntheticOnly&&!s.actualHardware&&s.externalEgress.length===0);A.deepEqual(s.cases.map(x=>x.tag).sort(),Object.keys(cases).sort());
const result={};
function numeric(n){
 A.ok(n&&n.historyAnchorTick===0&&n.account.tick===n.accountTick&&n.account.rev===n.rev);
 const input=O.canonicalFromZero(E,n.account,{pair:n.ui.pair,minutes:n.ui.minutes,endTick:n.end}),row=O.oracle(input,n.config.settings).at(-1);
 A.deepEqual(row,n.rawOracle);A.deepEqual(O.expectedDetail(row,n.config,E.digits(n.ui.pair)),n.want);A.deepEqual(n.ui.items,n.want.rows.map(x=>x.dialogText));
 return true;
}
function rawFour(v){A.ok(v.raw.length===4&&v.raw[0]===v.raw[2]&&v.raw[1]===v.raw[3]&&v.begin===v.ordinal&&v.quietReadCount>=2&&v.quietObservedMs===v.at-v.quietStart.at);A.deepEqual(v.raw.map(sha),v.sha);A.deepEqual(v.sha,v.quietStart.rawSHA)}
for(const r of s.cases){
 const x=read(r.tag+'-'+cases[r.tag]+'.json'),c=x.checks;A.ok(r.pass&&x.pass);A.equal(x.width,cases[r.tag]);A.deepEqual(x.external,[]);A.deepEqual(x.proxy,[]);A.deepEqual(x.pageErrors,[]);A.deepEqual(x.malformedStorageTrace,[]);
 if(r.tag.startsWith('perf-')){
  A.ok(c.noOrders&&c.syntheticViewportNotHardware);const measured=verifyPerformanceReceipts(c.performance);A.ok(c.warmup.elapsedMs>=c.warmup.restartReadyMs&&c.warmup.newPair!==c.warmup.previousPair&&c.warmup.allSlices>=c.warmup.initialSlices&&c.warmup.allSlices>0);
  A.ok(c.sameTickSamples.some(v=>v.preRev===v.postRev));for(const a of c.sameTickSamples.filter(v=>v.preRev===v.postRev))A.equal(a.extraSlices,0);
  numeric(c.newPairNumeric);
  result[r.tag]={performanceActual:true,initialReadyMs:c.warmup.elapsedMs,restartReadyMs:c.warmup.restartReadyMs,measured,hardware:false,thresholdDecisionSeparate:true};continue
 }
 if(r.tag==='flag-off'){A.ok(c.off.actual&&c.off.disabled&&c.off.completeV5SameExceptMetadata&&c.off.foreignUnchanged&&c.off.raw4[0]===c.off.raw4[2]&&c.off.raw4[1]===c.off.raw4[3]);result[r.tag]={flagOffActual:true};continue}
 if(r.tag==='story-indicator'){
  numeric(c.indicatorBeforeStory);A.ok(c.storyFreeWriteZero&&c.noNewFinancialOrders&&c.noOtherGameChange&&c.indicatorOffAfterStory);
  A.ok(c.fxMount.viewport===667&&c.facilities.length===2&&c.facilities.every(v=>v.width===460&&!v.frame&&v.guide!=='none')&&c.storyRoute.width===460&&!c.storyRoute.freeFinance);
  const first=c.initialFixture,before=c.beforeStory,story=c.storyRaw,final=c.returnFree;
  for(const v of [first,before,final])rawFour(v);A.equal(story.ordinal,0);A.deepEqual(story.raw.map(sha),story.sha);
  const h=proveStoryHandoff({before,story,trace:x.storageTrace,key:F,validate});A.ok(h.pass);A.deepEqual(h,c.storyHandoff);
  A.ok(verifyOwnerChain({before:first,after:before,trace:x.storageTrace,key:F,validate}).pass);
  const commits=committedFinalInNewDoc(final,story,x.storageTrace,F);A.ok(commits&&commits.length===2);A.deepEqual(commits,c.returnWindow.committedFinal);A.ok(c.returnWindow.naturalWaitMs<=15000);
  A.ok(proveReload({before,after:final,trace:x.storageTrace,live:final.live,key:F,validate}).pass);A.ok(c.returnReplay.normalizedCompleteV5Equal);
  A.equal(x.storageTrace.filter(v=>v.document===story.document&&['ls','idb'].includes(v.store)).length,0);
  result[r.tag]={storyActual:true,zeroFreeStoryWrites:true,noNewOrders:true};continue
 }
 A.ok(c.openActual&&c.indicator.length>=1&&c.indicatorOffAfterReload);
 for(const v of c.indicator){
  numeric(v.numeric);const cur=v.cur,ac=cur.account,w=O.oracle(O.canonicalFromZero(E,ac,{pair:cur.ui.pair,minutes:cur.ui.minutes}),v.numeric.config.settings).at(-1);
  A.deepEqual(cur.rawOracle,w);A.deepEqual(cur.want,O.expectedDetail(w,v.numeric.config,E.digits(cur.ui.pair)));
  if(v.geometry){A.ok(v.geometry.plotHits.every(Boolean)&&v.geometry.outer.every(x=>x.id==='junTradeFrame'&&x.tag==='IFRAME')&&v.geometry.plot.h>=175&&v.geometry.setting.hit);if(v.mode!=='price')A.ok(cur.current.every(x=>x.visibleBy.length||x.canvas)&&cur.price.every(x=>x.visibleBy.length||x.canvas))}
  if(!v.readHeld.flat){const h=v.readHeld.account.position,book=E.forAccount(v.readHeld.account),q=book.quote(v.readHeld.account.seed,v.readHeld.account.tick,h.pair,v.readHeld.account.scenario),m=book.metrics(v.readHeld.account),fmt=n=>(n/10**E.digits(h.pair)).toFixed(E.digits(h.pair));
   A.equal(v.readHeld.v.heldExit,fmt(h.side===1?q.bid:q.ask));A.equal(v.readHeld.v.heldDockPrice,v.readHeld.v.heldExit);A.equal(v.readHeld.v.heldRatio,m.bp===null?'—':(m.bp/100).toFixed(2)+'%');
  }
 }
 if(r.tag==='shock')A.ok(c.naturalLC.actual&&c.naturalLC.tick===17320&&c.naturalLC.oneCut&&c.naturalLC.debt>0);
 else A.ok(c.closeActual.oneReceipt);
 if(r.tag==='tiny')A.ok(c.invalidSettingsPreserved&&c.resetDidNotTrade);
 if(r.tag==='desktop')A.ok(c.reserveRestoredCancel.cancelled.cancel);
 if(r.tag==='narrow'){const g=c.nativeIndicatorSwipe;A.ok(g.positive.length===3&&g.negative.length===4&&g.rotation.n1<g.rotation.n0&&g.escapeKeptFocusAndConfig);A.deepEqual(g.rotation.before,g.rotation.back);A.ok(g.positive.every(v=>v.native.down.target==='focusPairControl'&&v.native.cancelCount===0))}
 rawFour(c.initialFixture);rawFour(c.reloadPre);rawFour(c.reloadPost);
 A.ok(verifyOwnerChain({before:c.initialFixture,after:c.reloadPre,trace:x.storageTrace,key:F,validate}).pass);
 A.ok(proveReload({before:c.reloadPre,after:c.reloadPost,trace:x.storageTrace,live:c.reloadPost.live,key:F,validate}).pass);
 const commits=committedFinalInNewDoc(c.reloadPost,c.reloadPre,x.storageTrace,F);A.ok(commits&&commits.length===2);A.deepEqual(commits,c.reloadWindow.commits);
 result[r.tag]={actual:true,indicatorModes:c.indicator.map(v=>v.mode),strictV5:true};
}
console.log(JSON.stringify({pass:true,required:10,passed:10,actualBrowser:true,actualHardware:false,results:result},null,2));
