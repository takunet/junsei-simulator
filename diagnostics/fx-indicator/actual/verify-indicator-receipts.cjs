'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),E=require(path.resolve(process.argv[3])),D=process.argv[2]==='-'?null:path.resolve(process.argv[2]),input=D===null?JSON.parse(fs.readFileSync(0,'utf8')):null,O=require('./indicator-oracle.cjs'),P=require('./preference-proof.cjs'),{verifyEarlyCancel}=require('./native-button-proof.cjs'),{verifyLinkedOff,verifyUnlinkedOff}=require('./off-protection-proof.cjs'),{verifyPerformanceReceipts}=require('./verify-performance-receipt.cjs'),{proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs'),{committedFinalInNewDoc}=require('./storage-browser.cjs'),{proveStoryHandoff}=require('./story-handoff-proof.cjs');
const F='junchan_gamble_rpg_v7::free_life_v1',read=n=>D===null?input[n]:JSON.parse(fs.readFileSync(path.join(D,n),'utf8')),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),validate=d=>E.validate(d),s=read('summary.json');
const cases={'portrait':390};
A.ok(s.pass&&s.required===1&&s.passed===1&&s.syntheticOnly&&!s.actualHardware&&s.externalEgress.length===0);A.deepEqual(s.cases.map(x=>x.tag).sort(),Object.keys(cases).sort());
const result={},histTotals={positive:0,negative:0};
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
  numeric(c.newPairNumeric);P.checkSaved(c.perfInitialPrefs.before,c.perfInitialPrefs.after,c.perfInitialPrefs.config);P.checkSaved(c.disabledPref.before,c.disabledPref.after,c.disabledPref.config);A.equal(c.styleOnlySameTick.length,2);A.ok(c.styleOnlySameTick.some(v=>v.preRev===v.postRev));for(const v of c.styleOnlySameTick){P.checkSaved(v.pref.before,v.pref.after,v.pref.config);if(v.preRev===v.postRev)A.equal(v.extraSlices,0)}
  result[r.tag]={performanceActual:true,initialReadyMs:c.warmup.elapsedMs,restartReadyMs:c.warmup.restartReadyMs,measured,hardware:false,thresholdDecisionSeparate:true};continue
 }
 if(r.tag==='flag-off-linked'){const v=c.offLinked;A.deepEqual(verifyLinkedOff({...v,trace:x.storageTrace}),v.proof);result[r.tag]={linkedOffProtected:true,zeroFreeWrites:true};continue}
 if(r.tag==='flag-off-unlinked'){const v=c.offUnlinked;A.deepEqual(verifyUnlinkedOff(v),v.proof);result[r.tag]={normalUnlinkedFree:true,financeDisabled:true};continue}
 if(r.tag==='story-indicator'){
  numeric(c.indicatorBeforeStory);A.ok(c.storyFreeWriteZero&&c.noNewFinancialOrders&&c.noOtherGameChange&&c.storyPrefRestored.restored);
  A.ok(c.fxMount.viewport===667&&c.facilities.length===2&&c.facilities.every(v=>v.width===460&&!v.frame&&v.guide!=='none')&&c.storyRoute.width===460&&!c.storyRoute.freeFinance);
  const first=c.initialFixture,before=c.beforeStory,story=c.storyRaw,final=c.returnFree;
  for(const v of [first,before,final])rawFour(v);A.equal(story.ordinal,0);A.deepEqual(story.raw.map(sha),story.sha);
  const h=proveStoryHandoff({before,story,trace:x.storageTrace,key:F,validate});A.ok(h.pass);A.deepEqual(h,c.storyHandoff);
  A.ok(verifyOwnerChain({before:first,after:before,trace:x.storageTrace,key:F,validate}).pass);
  const commits=committedFinalInNewDoc(final,story,x.storageTrace,F);A.ok(commits&&commits.length===2);A.deepEqual(commits,c.returnWindow.committedFinal);A.ok(c.returnWindow.naturalWaitMs<=15000);
  A.ok(proveReload({before,after:final,trace:x.storageTrace,live:final.live,key:F,validate}).pass);A.ok(c.returnReplay.normalizedCompleteV5Equal);
  A.equal(x.storageTrace.filter(v=>v.document===story.document&&['ls','idb'].includes(v.store)).length,0);P.checkSaved(c.storyPrefSaved.before,c.storyPrefSaved.after,c.storyPrefSaved.config);P.checkRestore(c.storyPrefRestored.before,c.storyPrefRestored.after,c.storyPrefRestored.config);
  result[r.tag]={storyActual:true,zeroFreeStoryWrites:true,noNewOrders:true};continue
 }
 A.ok(c.openActual&&c.indicator.length>=1&&c.preferenceRestored.restored);P.checkWidthCalibration(c.browserWidthCalibration);A.equal(c.paintRawBeforeAssertions.length,c.indicator.length);for(const v of c.paintRawBeforeAssertions){A.ok(v.canvas&&v.config&&v.preferenceACK.ack);const x=v.currentVisibleObservation,scope=P.paintScope(E,x.account,x.ui.pair,x.ui.minutes,v.config);A.deepEqual(v.paintScope,scope);A.deepEqual(P.checkPaint(v.canvas,v.config,v.lightMode,scope),v.paintVerified)}verifyEarlyCancel(c.cancelFirst);P.checkRestore(c.preferenceRestored.before,c.preferenceRestored.after,c.preferenceRestored.config);
 for(const v of c.indicator){
  numeric(v.numeric);P.checkSaved(v.set.pref.before,v.set.pref.after,v.set.pref.config);A.deepEqual(v.numeric.config,v.set.pref.config);const ps=P.paintScope(E,v.cur.account,v.cur.ui.pair,v.cur.ui.minutes,v.numeric.config);A.deepEqual(v.paintScope,ps);A.deepEqual(P.checkPaint(v.canvas,v.numeric.config,!!v.lightMode,ps),v.paint);if(v.mode==='price'){const o=v.candleOrder;A.deepEqual(P.checkCandleOrder(v.canvas,v.paint,o.colors,o.width),{firstPriceCandleOrder:o.firstPriceCandleOrder,candleBodies:o.candleBodies,clipCount:o.clipCount})}if(v.mode!=='price'){const l=v.selectedGeometry.labels;A.ok(l.length===v.selectedGeometry.tokens.length&&l.every((a,i)=>a.text===v.selectedGeometry.tokens[i]&&a.y===18&&a.left>=0&&a.right<=v.selectedGeometry.canvasWidth+1&&a.bottom<=27&&!isNaN(parseFloat(a.font))&&parseFloat(a.font)>=10));for(let i=1;i<l.length;i++)A.ok(l[i-1].right<=l[i].left+1)}const cur=v.cur,ac=cur.account,w=O.oracle(O.canonicalFromZero(E,ac,{pair:cur.ui.pair,minutes:cur.ui.minutes}),v.numeric.config.settings).at(-1);
  A.deepEqual(cur.rawOracle,w);A.deepEqual(cur.want,O.expectedDetail(w,v.numeric.config,E.digits(cur.ui.pair)));if(v.mode==='macd'){const rows=O.oracle(O.canonicalFromZero(E,ac,{pair:cur.ui.pair,minutes:cur.ui.minutes}),v.numeric.config.settings).slice(-44);A.deepEqual(cur.macdRows,rows);const h=P.checkHistogram(v.canvas,rows,v.numeric.config,!!v.lightMode);A.deepEqual(h,v.histGeometry);histTotals.positive+=h.positive;histTotals.negative+=h.negative}
  if(v.geometry){A.ok(v.geometry.plotHits.every(Boolean)&&v.geometry.outer.every(x=>x.id==='junTradeFrame'&&x.tag==='IFRAME')&&v.geometry.plot.h>=175&&v.geometry.setting.hit);if(v.mode!=='price')A.ok(cur.current.every(x=>x.visibleBy.length||x.canvas)&&cur.price.every(x=>x.visibleBy.length||x.canvas))}
  if(!v.readHeld.flat){const h=v.readHeld.account.position,book=E.forAccount(v.readHeld.account),q=book.quote(v.readHeld.account.seed,v.readHeld.account.tick,h.pair,v.readHeld.account.scenario),m=book.metrics(v.readHeld.account),fmt=n=>(n/10**E.digits(h.pair)).toFixed(E.digits(h.pair));
   A.equal(v.readHeld.v.heldExit,fmt(h.side===1?q.bid:q.ask));A.equal(v.readHeld.v.heldDockPrice,v.readHeld.v.heldExit);A.equal(v.readHeld.v.heldRatio,m.bp===null?'—':(m.bp/100).toFixed(2)+'%');
  }
 }
 if(r.tag==='shock')A.ok(c.naturalLC.actual&&c.naturalLC.tick===17320&&c.naturalLC.oneCut&&c.naturalLC.debt>0);
 else A.ok(c.closeActual.oneReceipt);
 if(r.tag==='tiny'){A.ok(c.invalidSettingsPreserved&&c.resetDidNotTrade);P.checkSaved(c.resetPref.before,c.resetPref.after,c.resetPref.config)}
 if(r.tag==='portrait'){P.checkNoWrites(c.invalidOldPref.prior,c.invalidOldPref.after);A.ok(c.offlinePrefs.actualNavigatorOffline);for(const a of [c.offlinePrefs.applied,c.offlinePrefs.restored])P.checkSaved(a.before,a.after,a.config);P.checkDenied(c.storageDenied.proof.before,c.storageDenied.proof.after,c.storageDenied.proof.config);const d=c.storageDenied,cur=d.currentVisibleObservation,scope=P.paintScope(E,cur.account,cur.ui.pair,cur.ui.minutes,d.config);A.deepEqual(d.config,d.proof.config);A.deepEqual(d.paintScope,scope);A.deepEqual(d.paintRawBeforeAssertion,cur.canvas);A.deepEqual(P.checkPaint(d.paintRawBeforeAssertion,d.config,d.lightMode,scope),d.presentationOnlyPaint);A.ok(d.presentationOnlyPaint.sma1.count>0&&d.presentationOnlyPaint.sma1.width===1.8&&d.presentationOnlyPaint.sma1.color===(d.lightMode?'#49586b':'#d1dce4'));A.ok(c.storageDenied.dialogStayedOpen&&c.storageDenied.nativeCancel&&c.peerPrefs.peerState.freeWrites===0&&c.peerPrefs.peerState.pref.raw===c.peerPrefs.primaryBefore.raw&&!c.peerPrefs.peerState.finance);P.checkNoWrites(c.peerPrefs.primaryBefore,c.peerPrefs.primaryAfter)}
 if(r.tag==='desktop')A.ok(c.reserveRestoredCancel.cancelled.cancel);
 if(r.tag==='narrow'){const g=c.nativeIndicatorSwipe;A.ok(g.positive.length===3&&g.negative.length===4&&g.rotation.n1<g.rotation.n0&&g.escapeKeptFocusAndConfig);A.deepEqual(g.rotation.before,g.rotation.back);A.ok(g.positive.every(v=>v.native.down.target==='focusPairControl'&&v.native.cancelCount===0))}
 rawFour(c.initialFixture);rawFour(c.reloadPre);rawFour(c.reloadPost);
 A.ok(verifyOwnerChain({before:c.initialFixture,after:c.reloadPre,trace:x.storageTrace,key:F,validate}).pass);
 A.ok(proveReload({before:c.reloadPre,after:c.reloadPost,trace:x.storageTrace,live:c.reloadPost.live,key:F,validate}).pass);
 const commits=committedFinalInNewDoc(c.reloadPost,c.reloadPre,x.storageTrace,F);A.ok(commits&&commits.length===2);A.deepEqual(commits,c.reloadWindow.commits);
 result[r.tag]={actual:true,indicatorModes:c.indicator.map(v=>v.mode),strictV5:true};
}
A.deepEqual(histTotals,{positive:0,negative:0});console.log(JSON.stringify({pass:true,required:1,passed:1,priorMACDActualRequiredInCombined:true,actualBrowser:true,actualHardware:false,histogramSignActualTotals:histTotals,results:result},null,2));
