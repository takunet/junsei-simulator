'use strict';
const A=require('node:assert/strict'),H=require('./indicator-case-helpers.cjs'),B=require('./indicator-browser-observe.cjs'),O=require('./indicator-oracle.cjs'),P=require('./preference-proof.cjs'),{fixture}=require('./indicator-cases.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),a=s=>s.junTradeV1;
const c=P.config('price',{styles:P.defaultStyles()});
function metrics(p){
 const durations=x=>x.map(y=>y.duration),sum=x=>x.reduce((a,b)=>a+b,0);
 const stat=x=>x.length?{count:x.length,p50:B.percentile(x,.5),p95:B.percentile(x,.95),p99:B.percentile(x,.99),max:Math.max(...x)}:{count:0};
 return {raf:stat(p.rafGaps),rafFramesPerSecond:p.rafGaps.length&&1000*p.rafGaps.length/sum(p.rafGaps),longTaskSupported:p.longTaskSupported,longTasks:p.longTasks,schedulerSlice:stat(durations(p.schedulerSlice)),canvasTaskUntilMicrotask:stat(durations(p.canvasTaskUntilMicrotask))};
}
module.exports=async function({E,t,p,ctx,url,report,funs}){
 const {seed,enter,frame,save,foreign,tap,F}=funs,initial=fixture(E,false),touch=t.width<=980,focus=t.width===667;
 await seed(p,initial);const beforeForeign=await foreign(p);await enter(p,url);const f=await frame(p);
 const seq=a(await save(p)).seq;if(focus){await H.nativeButton(p,f,'chartFocusToggle',{touch});await f.waitForFunction(()=>document.body.classList.contains('chart-focus'))}
 const startPerf=()=>f.evaluate(()=>window.__indicatorPerformance.start()),stopPerf=()=>f.evaluate(()=>window.__indicatorPerformance.stop()),snap=()=>f.evaluate(()=>window.__indicatorPerformance.snapshot());
 function rec(name,raw){(report.checks.performance??=[]).push({name,raw,metrics:metrics(raw)})}
 await startPerf();await sleep(2000);rec('indicator off baseline 2s',await stopPerf());
 const prefBefore=await P.capture(p);const hook=await H.openSettings(p,f,focus,touch);await startPerf();const warmAt=Date.now();await H.applySettings(p,f,c,touch);report.checks.perfInitialPrefs=P.checkSaved(prefBefore,await P.capture(p),c);
 // Request an actual 1-minute timeframe while its initial warmup is visibly
 // active, then interrupt through real pair selection; no timer/clock forcing.
 const tf=f.locator('#frame');await tf.scrollIntoViewIfNeeded();await H.hitLocator(p,tf);const initialTfAt=Date.now();await tf.selectOption('1');
 await f.waitForFunction(()=>/指標計算中/.test(document.getElementById('indicatorReadout').textContent),{},{timeout:10000});
 const loading=await f.locator('#indicatorReadout').textContent(),loadingSeenAt=Date.now(),started=await snap(),pair=f.locator('#pair'),oldPair=await pair.inputValue(),nextPair=await pair.evaluate(e=>Array.from(e.options,v=>v.value).find(v=>v!==e.value));
 await pair.scrollIntoViewIfNeeded();await H.hitLocator(p,pair);const restartAt=Date.now();await pair.selectOption(nextPair);
 A.equal(await pair.inputValue(),nextPair);await H.awaitReady(f,25000);
 const ready=await snap(),readyAt=Date.now();rec('cold warmup + interrupted previous pair + new pair ready',ready);
 A.ok(ready.schedulerSlice.length>0,'scheduler callback observation missing');
 report.checks.warmup={hook,startedAt:warmAt,readyAt,elapsedMs:readyAt-warmAt,initialTfAt,loadingSeenAt,restartAt,restartReadyMs:readyAt-restartAt,loading,previousPair:oldPair,newPair:nextPair,initialSlices:started.schedulerSlice.length,allSlices:ready.schedulerSlice.length};
 await stopPerf();const numeric=await H.matchNumeric({E,page:p,frame:f,save,config:c,touch,focus});report.checks.newPairNumeric=numeric;
 // Observe ready navigation of same tick. Count only a real same-revision
 // span and record if natural tick prevented a sample; no favorable clock waits.
 await startPerf();const b=await f.locator('#chart').boundingBox();const samples=report.checks.sameTickSamples=[];
 for(let trial=0;trial<3;trial++){
  const pre=await save(p),s0=await snap();for(let i=0;i<10;i++)await p.mouse.move(b.x+b.width*(.3+i*.03),b.y+b.height*.5);
  const s1=await snap(),post=await save(p);const sample={preRev:a(pre).rev,postRev:a(post).rev,extraSlices:s1.schedulerSlice.length-s0.schedulerSlice.length,mouseMoves:10};samples.push(sample);
  if(sample.preRev===sample.postRev)A.equal(sample.extraSlices,0,'repeated draw scheduled indicator calculation on same canonical tick');
 }
 A.ok(samples.some(v=>v.preRev===v.postRev),'no complete actual same-tick observation; unconfirmed cache test');
 const styleTrials=[];let prior=c;for(const color of ['gold','cyan']){const next=structuredClone(prior);next.styles.sma1={color,width:2.4};await H.openSettings(p,f,focus,touch);const detail=f.locator('#indStyleDetails');if(!await detail.evaluate(e=>e.open)){const q=detail.locator('summary');await H.hitLocator(p,q);if(touch)await q.tap();else await q.click()}await H.settingField(p,f,'indColor_sma1',color,{touch});await H.settingField(p,f,'indWidth_sma1','2.4',{touch});const p0=await P.capture(p),pre=await save(p),s0=await snap();await H.nativeButton(p,f,'indicatorApply',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});const s1=await snap(),post=await save(p),pf=P.checkSaved(p0,await P.capture(p),next);const sample={preRev:a(pre).rev,postRev:a(post).rev,extraSlices:s1.schedulerSlice.length-s0.schedulerSlice.length,pref:pf};if(sample.preRev===sample.postRev)A.equal(sample.extraSlices,0);styleTrials.push(sample);prior=next}report.checks.styleOnlySameTick=styleTrials;A.ok(styleTrials.some(v=>v.preRev===v.postRev),'style-only same-tick actual sample not established');
 await sleep(2000);rec('indicator ready 2s + pointer movements + style changes',await stopPerf());
 const disableBefore=await P.capture(p);await H.openSettings(p,f,focus,touch);await H.nativeButton(p,f,'indicatorReset',{touch});await H.nativeButton(p,f,'indicatorApply',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});report.checks.disabledPref=P.checkSaved(disableBefore,await P.capture(p),P.defaults());
 await startPerf();await sleep(1500);const off=await stopPerf();A.equal(off.schedulerSlice.length,0,'indicator background scheduler continued after disabling');rec('indicator disabled 1.5s',off);
 A.equal(a(await save(p)).seq,seq);A.deepEqual(await foreign(p),beforeForeign);report.checks.noOrders=true;report.checks.syntheticViewportNotHardware=true;
 await tap(p,'subViewBackBtn',t.width);await p.locator('#repayAllBtn').waitFor();
};
