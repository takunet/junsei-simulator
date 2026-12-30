'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const E=require(path.resolve(process.argv[3])),{verifyOwnerChain}=require('./owner-raw-proof.cjs'),{proveReload}=require('./reload-proof.cjs'),{committedFinalInNewDoc}=require('./storage-browser.cjs');
const F='junchan_gamble_rpg_v7::free_life_v1';
const D=path.resolve(process.argv[2]),read=n=>JSON.parse(fs.readFileSync(path.join(D,n),'utf8')),s=read('summary.json');
const want={'focus-snb':[780,360],'focus-rotate':[667,375],'focus-wide':[844,390],'portrait-regression':[390,844],'desktop-regression':[1365,900]};
A.ok(s.pass&&s.required===5&&s.passed===5&&s.syntheticOnly===true&&s.actualHardware===false&&s.externalEgress.length===0);
A.deepEqual(s.cases.map(x=>x.tag).sort(),Object.keys(want).sort());
const trueKeys=(o,...k)=>A.ok(k.every(x=>o[x]===true)),hash=v=>crypto.createHash('sha256').update(v).digest('hex');
const out={};
for(const r of s.cases){
 const [w,h]=want[r.tag],x=read(r.tag+'-'+w+'.json'),c=x.checks;A.deepEqual([x.width,x.height],[w,h]);A.ok(r.pass&&x.pass);A.deepEqual(x.external,[]);A.deepEqual(x.proxy,[]);A.deepEqual(x.pageErrors,[]);A.deepEqual(x.malformedStorageTrace,[]);
 A.ok(c.fullWidth&&Math.abs(c.fullWidth.frame.w-w)<=1&&Math.abs(c.fullWidth.frame.x)<=1&&Math.abs(c.fullWidth.subview.w-w)<=1);
 trueKeys(c.close,'actual','oneReceipt','assetPreserved');trueKeys(c.settledPendingSchema,'validatedByEngine');
 const q=c.reload;trueKeys(q,'pass','beforeFourMirrored','afterFourMirrored','normalizedCompleteV5Equal','liveNormalizedCompleteV5Equal','financeFieldsExactAfterReload','actualGameRoute','marketEpochPreserved','foreignSaveUnchanged','afterOpeningFinanceOnlyJournalEpochSeqCashCompared');
 A.deepEqual(q.issues,[]);A.deepEqual(q.normalizedBodyDifferenceKeys,[]);A.ok(q.fullBodyDifferenceKeys.every(k=>k==='$.lastSavedAt'));
 for(const [n,side] of [['reloadPre','before'],['reloadPost','after']]){const a=c[n].raw;A.ok(a.length===4&&a[0]===a[2]&&a[1]===a[3]);A.deepEqual(a,q[side]);A.deepEqual(a.map(hash),c[n].sha)}
 const first=c.initialFixture,pre=c.reloadPre,post=c.reloadPost,win=c.reloadWindow;
 A.ok(first.fixtureOnly&&first.raw.every(v=>v===first.raw[0]));A.deepEqual(first.raw.map(hash),first.sha);
 for(const [f,min] of [[first,200],[pre,600],[post,600]]){
  A.ok(f.begin===f.ordinal&&Number.isSafeInteger(f.ordinal)&&f.quietReadCount>=2&&f.quietObservedMs===f.at-f.quietStart.at&&f.quietObservedMs>=min);
  A.equal(f.document,f.quietStart.document);A.equal(f.ordinal,f.quietStart.ordinal);A.deepEqual(f.raw.map(hash),f.quietStart.rawSHA);
 }
 A.ok(win.ownerVerifierDeferredUntilAfterNavigation&&win.newDocNaturalWaitMaxMs===15000&&pre.document<post.document&&win.navigationStart>=pre.at&&win.enteredAt>=win.navigationStart&&win.naturalWaitMs===post.at-win.enteredAt&&win.naturalWaitMs>=0&&win.naturalWaitMs<=15000&&win.finalReadAt===post.at&&win.newOrdinal===post.ordinal&&win.oldOrdinal===pre.ordinal&&Number.isSafeInteger(win.attempts)&&win.attempts>=1);
 A.deepEqual(win.finalRawSHA,post.raw.map(hash));
 const commits=committedFinalInNewDoc(post,pre,x.storageTrace,F);A.ok(commits&&commits.length===2);A.deepEqual(commits,win.committedFinal);
 const validate=d=>E.validate(d),owner=verifyOwnerChain({before:first,after:pre,trace:x.storageTrace,key:F,validate});
 A.ok(c.ownerChain.pass&&owner.pass);A.deepEqual(owner.hashes,c.ownerChain.hashes);A.deepEqual(owner.actualFencedTrace,c.ownerChain.actualFencedTrace);
 const trace=x.storageTrace.filter(r=>r.document>pre.document||r.document===pre.document&&r.ordinal>pre.ordinal);
 const second=proveReload({before:pre,after:post,trace,live:post.live,key:F,validate});
 A.ok(second.pass&&second.normalizedCompleteV5Equal&&second.liveNormalizedCompleteV5Equal);
 A.deepEqual(second.headSHA256,q.headSHA256);A.deepEqual(second.observedWrites,q.observedWrites);
 if(r.tag.startsWith('focus-')){
  A.ok(c.fullPlot.length>=4);for(const z of c.fullPlot){A.ok(z.actualGeometry&&z.plot.h>=175&&z.plot.right<=z.dock.x+1&&z.targets.every(t=>t.hit&&t.w>=44&&t.h>=44));A.ok(z.axisLabels.length>=3);const control=z.swipeControl;A.ok(control.tag==='BUTTON'&&control.type==='button'&&control.visible&&!control.disabled&&control.hit&&control.w>=44&&control.h>=44&&control.touchAction==='none'&&control.stripTouchAction==='none'&&control.gapBeforeFrame>=5);A.equal(z.outerCanvasHits.length,5);A.deepEqual(z.outerCanvasHits.map(t=>t.name),['top-left','top-right','bottom-left','bottom-right','center']);A.ok(z.outerCanvasHits.every(t=>t.hit&&t.actual==='junTradeFrame'&&t.tag==='IFRAME'));A.equal(z.parent.guideDisplay,'none');A.ok(z.parent.backHit)}
 }
 if(r.tag==='focus-snb'){trueKeys(c.naturalShock,'actualElapsedFromFresh');A.equal(c.naturalShock.onset,17320);A.equal(c.naturalShock.mainScroll,0)}
 if(r.tag==='focus-rotate'){
  const swipe=c.swipeAttempt;A.ok(swipe&&swipe.paceMs===24&&swipe.dispatches.length===6&&swipe.dispatches[0].type==='touchStart'&&swipe.dispatches[5].type==='touchEnd'&&swipe.dispatches.slice(1,5).every(v=>v.type==='touchMove')&&swipe.before.pair===swipe.from&&swipe.reached.current.pair===swipe.to&&swipe.outerHit.every(v=>v.id==='junTradeFrame'&&v.tag==='IFRAME')&&swipe.innerHit.every(v=>v.strip&&v.id==='focusPairControl'&&v.touchAction==='none'));A.ok(c.nativeGestureFinal.events.some(v=>v.type==='pointerdown'&&v.stripTarget&&v.trusted&&v.pointerType==='touch')&&c.nativeGestureFinal.events.some(v=>v.type==='pointerup'&&v.stripTarget&&v.trusted));
  const {nativeSwipe,negativeGesture}=require('./focus-native-proof.cjs');A.deepEqual(nativeSwipe(swipe.reached.events,swipe.before.at,-1),swipe.nativeProof);
  const g=c.semanticGestureControls;A.ok(g.rightEdge.actual===g.rightEdge.expected&&g.positive.length===2&&g.negative.length===4&&g.tapKeyboard.length===2&&g.tapKeyboard.every(v=>v.selectorFocused===true));
  A.deepEqual(g.positive.map(v=>v.label),['left edge reverse','center towards next']);A.deepEqual(g.negative.map(v=>v.label),['49px below threshold','vertical movement','cancelled horizontal movement','two fingers on strip']);
  A.ok([...g.positive.map(v=>v.result),...g.negative.map(v=>v.result),...g.tapKeyboard].every(v=>v.seq===swipe.seqBefore));
  A.deepEqual(nativeSwipe(g.positive[0].after.events,g.positive[0].before.at,1),g.positive[0].nativeProof);A.deepEqual(nativeSwipe(g.positive[1].after.events,g.positive[1].before.at,-1),g.positive[1].nativeProof);
  for(const v of g.negative)A.deepEqual(negativeGesture(v.label,v.after.events,v.before.at),v.proof);
  A.equal(g.positive[0].result.pair,swipe.from);A.ok([...g.positive.slice(1).map(v=>v.result),...g.negative.map(v=>v.result),...g.tapKeyboard].every(v=>v.pair===swipe.to));
  const k=c.nativeRotation;trueKeys(k,'seqUnchanged');A.ok(k.countAfterPinch<k.countBeforePinch);for(const p of ['pair','frame','latest','candles'])A.equal(k.viewBefore[p],k.restored[p]);
  trueKeys(c.otherRoutes,'freeFourRawUnchanged');A.equal(c.otherRoutes.facilities.length,2);A.ok(c.otherRoutes.facilities.every(f=>!f.frame&&f.guide!=='none'&&f.viewport===667&&Math.abs(f.width-460)<=1));A.ok(!c.otherRoutes.story.frame&&!c.otherRoutes.story.freeFinance&&c.otherRoutes.story.guide!=='none'&&c.otherRoutes.story.viewport===667&&Math.abs(c.otherRoutes.story.width-460)<=1)
 }
 if(r.tag==='portrait-regression')trueKeys(c.normalPortrait,'focusHidden','semanticControlHidden','dockUnchanged','guideVisible');
 if(r.tag==='desktop-regression')trueKeys(c.normalDesktop,'reservationActual','cancelNoReceipt','semanticControlHidden');
 out[r.tag]={actualPass:true,width:w,height:h,fullPlotHeights:c.fullPlot?.map(z=>z.plot.h)??[],V5NormalizedComplete:true,newDocumentFinalCommits:commits.length,ownerValid:true,quietBeforeAfter:[pre.quietObservedMs,post.quietObservedMs]};
}
console.log(JSON.stringify({pass:true,required:5,passed:5,actualBrowser:true,actualHardware:false,cases:out},null,2));
