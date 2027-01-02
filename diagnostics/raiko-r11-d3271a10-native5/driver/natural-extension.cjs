'use strict';
// Diagnostic only: trusted normal controls and read-only actual game state.
// Stop conditions bound observation, never choose a ticket, result or hold.
const A=require('node:assert/strict'),G=require('./v5.cjs'),{cameraEligible,naturalReadable}=require('./probe-r10.cjs');
const LIMIT=Object.freeze({wallMs:180000,normalStarts:40,ballFloor:32,loanPairs:3,pollMs:300});
function summary(q){
 A.equal(q.faults,0);A.equal(q.overflow,false);A.equal(q.total,q.rawEventCount??q.events.length);
 const g=new Map();
 for(const f of q.events){
  if(!f.visible||!f.painted||!f.seated||f.speed!==3||!f.words.length||f.f.tier!=='normal'||f.f.stage!=='signal'||f.f.beat!=='intro'||f.f.verdict!==null||f.f.motion!=='iris'||!f.view.sides||f.view.phase!=='reach'||f.view.visualDuration!==560||!naturalReadable(f))continue;
  const txt=f.words.map(x=>x.text).join(''),k=f.f.id+'|'+txt;let o=g.get(k);if(!o){o={id:f.f.id,txt,frames:[]};g.set(k,o);}o.frames.push(f);
 }
 const receipts=[];for(const o of g.values()){
  const a=o.frames.sort((x,y)=>x.at-y.at);let longest=0,first=a[0].at,prev=first;
  for(const f of a){if(f.at-prev>100)first=f.at;longest=Math.max(longest,f.at-first);prev=f.at;}
  const images=q.pngs.filter(x=>x.frameId===o.id&&x.speed===3),entry=images.some(x=>x.reason==='entry'),focus=images.some(x=>x.reason==='focus'),returned=images.some(x=>x.reason==='return');
  receipts.push({id:o.id,text:o.txt,readableContinuousMs:longest,genuineTrueReach:a.some(f=>cameraEligible(f.f,f.view,f.ordinary)&&f.painted&&f.digits.length>=3),actualEntryAndFocusPNG:entry&&focus,actualReturnPNG:returned,frames:a.length});
 }
 const successes=receipts.filter(x=>x.genuineTrueReach&&x.readableContinuousMs>=500&&x.actualEntryAndFocusPNG&&x.actualReturnPNG);
 return {eligibleLiveReceipts:receipts,successes,observerEvents:q.rawEventCount??q.events.length,liveFrames:q.liveFrames??q.events.filter(e=>e.view.live&&e.seated).length,liveNormalSignalFrames:q.liveNormalSignalFrames??q.events.filter(e=>e.view.live&&e.seated&&e.f.stage==='signal'&&e.f.tier==='normal').length,pngCount:q.pngs.length,observerBytes:q.bytes,pngBytes:q.pngBytes};
}
async function extend(r,E,before,preserveEconomy){
 const p=r.page;A.equal((await p.locator('#speedBtn').innerText()).trim(),'3x');A.equal(await p.locator('#autoBtn').getAttribute('aria-pressed'),'false');
 A.equal(before.sandCreditYen,0);A.ok(Number.isSafeInteger(before.balls)&&before.balls>=0);
 await p.evaluate(()=>{const e=[];window.__qaR10ExtensionClicks=()=>e.slice();document.addEventListener('click',x=>{const q=x.target?.closest?.('#autoBtn,#loanBallsBtn,#leftPresetBtn');if(q&&e.length<128)e.push({id:q.id,at:performance.now(),trusted:x.isTrusted,seat:!!window.__JUN_CORE.sfx.seated,pressed:q.getAttribute('aria-pressed')});},true);});
 const initialAt=await p.evaluate(()=>performance.now()),start=Date.now();let segmentStart=before,pairs=0,addedBalls=0,paidYen=0,reason='wall-bound',latest=null,active=false,expectedLedger=before.cashLedger.slice();
 const segments=[],loans=[],polls=[];r.naturalExtensionTrace={startUTC:new Date(start).toISOString(),limits:LIMIT,before,segments,loans,polls};r.naturalTrace.extensionAttempt=r.naturalExtensionTrace;
 async function pollObservation(){return p.evaluate(()=>{const q=window.__qaR10Raw(),events=q.events;return {total:q.total,faults:q.faults,overflow:q.overflow,bytes:q.bytes,pngBytes:q.pngBytes,rawEventCount:events.length,liveFrames:events.filter(e=>e.view.live&&e.seated).length,liveNormalSignalFrames:events.filter(e=>e.view.live&&e.seated&&e.f.stage==='signal'&&e.f.tier==='normal').length,pngs:q.pngs.map(({base64,...v})=>v),events:events.filter(e=>e.speed===3&&e.f.tier==='normal'&&e.f.stage==='signal'&&e.f.beat==='intro')};});}
 async function tap(sel){
  const n=await p.evaluate(()=>window.__qaR10ExtensionClicks().length);await r.click(sel);const row=await p.evaluate(n=>window.__qaR10ExtensionClicks().slice(n),n);A.equal(row.length,1,'one ordinary trusted control click');A.ok(row[0].trusted&&row[0].seat&&row[0].id===sel.slice(1)&&row[0].at>=initialAt);return row[0];
 }
 async function stop(){
  if(await p.locator('#autoBtn').getAttribute('aria-pressed')==='true'){await tap('#autoBtn');}
  A.equal(await p.locator('#autoBtn').getAttribute('aria-pressed'),'false');active=false;
  const after=await G.snap(p);segments.push({before:segmentStart,after,actual:preserveEconomy(E,segmentStart,after)});segmentStart=after;return after;
 }
 async function restart(){
  A.equal(await p.locator('#autoBtn').getAttribute('aria-pressed'),'false');await tap('#leftPresetBtn');await tap('#autoBtn');A.equal(await p.locator('#autoBtn').getAttribute('aria-pressed'),'true');active=true;
 }
 async function loanPair(){
  A.equal(await p.locator('#autoBtn').getAttribute('aria-pressed'),'false');A.equal(segmentStart.sandCreditYen,0);
  for(let i=0;i<2;i++){
   const b=await G.snap(p);preserveEconomy(E,segmentStart,b);
   A.equal(b.sandCreditYen,i===0?0:500);
   const click=await tap('#loanBallsBtn');
   await p.waitForFunction(w=>window.__JUN_CORE.getSave().sandCreditYen===w,i===0?500:0,{timeout:15000});
   const a=await G.snap(p),debit=i===0?1000:0,shot=a.totalBallsShot-b.totalBallsShot,won=a.totalBallsWon-b.totalBallsWon;
   A.ok(shot>=0&&won>=0);A.equal(a.balls,b.balls+125-shot+won);A.equal(a.walletYen,b.walletYen-debit);A.equal(a.totalInvestedYen,b.totalInvestedYen+debit);A.equal(a.sandCreditYen,i===0?500:0);
   A.deepEqual(E.validate(a),E.validate(b));for(const k of ['lifeSavings','heldPrizes','junTradeLinkV1','junTradeTickWall','settings'])A.deepEqual(a[k],b[k],k);
   if(debit)expectedLedger=[...expectedLedger,{day:a.day,delta:-debit,balance:a.walletYen}].slice(-24);
   A.deepEqual(a.cashLedger,expectedLedger);loans.push({before:b,after:a,click,paidYen:debit,creditedBalls:125,shot,won});segmentStart=a;addedBalls+=125;paidYen+=debit;
  }
  pairs++;A.equal(segmentStart.sandCreditYen,0);
 }
 try{
  if(before.balls<=LIMIT.ballFloor+8)await loanPair();await restart();
  while(Date.now()-start<LIMIT.wallMs){
   await p.waitForTimeout(LIMIT.pollMs);
   const snap=await G.snap(p);A.equal(await p.evaluate(()=>!!window.__JUN_CORE.sfx.seated),true);A.equal(snap.settings.sound,true);A.equal(snap.settings.flashLevel,'max');A.equal((await p.locator('#speedBtn').innerText()).trim(),'3x');
   const raw=await pollObservation();latest=summary(raw);
   polls.push({wallMs:Date.now()-start,normalStarts:snap.totalNormalSpins-before.totalNormalSpins,totalSpins:snap.totalSpins-before.totalSpins,balls:snap.balls,heldObserver:latest.observerEvents,liveFrames:latest.liveFrames,liveNormalSignalFrames:latest.liveNormalSignalFrames,liveReceipts:latest.eligibleLiveReceipts.length,genuineFullReceipts:latest.successes.length});
   if(latest.successes.length){reason='genuine-live-reach-captured';break;}
   if(snap.totalNormalSpins-before.totalNormalSpins>=LIMIT.normalStarts){reason='normal-start-bound';break;}
   if(snap.balls<=LIMIT.ballFloor+8){await stop();if(pairs>=LIMIT.loanPairs){reason='ball-floor-extra-loan-bound';break;}await loanPair();if(Date.now()-start>=LIMIT.wallMs){reason='wall-bound-after-loan';break;}await restart();}
   else if(await p.locator('#autoBtn').getAttribute('aria-pressed')==='false'){await stop();reason='auto-stopped-by-product';break;}
  }
 }finally{if(active||await p.locator('#autoBtn').getAttribute('aria-pressed')==='true')await stop();}
 const after=await G.snap(p);preserveEconomy(E,segmentStart,after);A.ok(after.balls>=LIMIT.ballFloor,'insufficient actual ball reserve for original quiet/mute shots');const shot=after.totalBallsShot-before.totalBallsShot,won=after.totalBallsWon-before.totalBallsWon;
 A.equal(after.balls,before.balls+addedBalls-shot+won);A.equal(after.walletYen,before.walletYen-paidYen);A.equal(after.totalInvestedYen,before.totalInvestedYen+paidYen);A.equal(after.sandCreditYen,0);A.deepEqual(after.cashLedger,expectedLedger);
 A.deepEqual(E.validate(after),E.validate(before));A.equal(after.lifeSavings,before.lifeSavings);A.ok(pairs<=LIMIT.loanPairs&&addedBalls===pairs*250&&paidYen===pairs*1000);A.equal(await p.locator('#autoBtn').getAttribute('aria-pressed'),'false');
 const q=await pollObservation();latest=summary(q);const clicks=await p.evaluate(()=>window.__qaR10ExtensionClicks());A.ok(clicks.length>=2&&clicks.every(x=>x.trusted&&x.seat));
 const out={before,after,limits:LIMIT,stopReason:reason,wallMs:Date.now()-start,normalStarts:after.totalNormalSpins-before.totalNormalSpins,shots:shot,wins:won,pairs,addedBalls,paidYen,segments,loans,polls,clicks,readOnlyOpportunitySummary:latest,releaseGateNotAdjudicatedHere:true};
 r.naturalExtensionTrace=out;return out;
}
module.exports={extend,summary,LIMIT};
