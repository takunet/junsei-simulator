'use strict';
const A=require('node:assert/strict'),G=require('./v5.cjs'),C=require('./collector-r7.cjs'),V=require('./observation-contract.cjs');
const cap=Object.freeze({normalStarts:300,stopAt:240,wallMs:1800000,tailReserveMs:120000,drainMs:90000,events:16000,eventBytes:4*1024*1024,pngBytes:8*1024*1024});
const now=()=>Date.now(),stamp=()=>new Date().toISOString();
function compact(s){return {walletYen:s.walletYen,sandCreditYen:s.sandCreditYen,totalInvestedYen:s.totalInvestedYen,balls:s.balls,totalBallsShot:s.totalBallsShot,totalBallsWon:s.totalBallsWon,totalSpins:s.totalSpins,totalNormalSpins:s.totalNormalSpins,day:s.day,clockMin:s.clockMin,lifeSavings:s.lifeSavings,cashLedger:s.cashLedger,bodySHA:G.normalizedDigest(JSON.stringify(s))};}
async function loan(r,E,base,trace){
 const p=r.page,before=await G.snap(p),debit=before.sandCreditYen>=500?0:1000;
 A.ok(!debit||before.walletYen>=debit,'diagnostic game wallet insufficient');
 const credit=before.sandCreditYen+debit-500;
 await r.click('#loanBallsBtn');
 await p.waitForFunction(({credit,before})=>{
  const a=window.__JUN_CORE.getSave(),shot=a.totalBallsShot-before.totalBallsShot,won=a.totalBallsWon-before.totalBallsWon;
  return a.sandCreditYen===credit&&a.balls===before.balls+125-shot+won;
 },{credit,before:compact(before)},{timeout:8000,polling:100});
 const after=await G.snap(p),shot=after.totalBallsShot-before.totalBallsShot,won=after.totalBallsWon-before.totalBallsWon;
 A.equal(after.walletYen,before.walletYen-debit);A.equal(after.totalInvestedYen,before.totalInvestedYen+debit);
 A.equal(after.sandCreditYen,credit);A.equal(after.balls,before.balls+125-shot+won);
 A.deepEqual(after.cashLedger,debit?[...before.cashLedger,{day:after.day,delta:-debit,balance:after.walletYen}].slice(-24):before.cashLedger);
 A.deepEqual(E.validate(after),E.validate(base));A.equal(after.lifeSavings,base.lifeSavings);
 trace.loans.push({before:compact(before),after:compact(after),debit,shot,won});
}

async function snapshot(r){const p=r.page;const q=await p.evaluate(()=>({observer:window.__qaR7Status(),passive:window.__qaR7Passive(),busy:window.__JUN_CORE.raikoSwitchBlocker(window.__JUN_PACHI_MACHINE?.no===103?106:103),auto:document.getElementById('autoBtn')?.getAttribute('aria-pressed'),seat:!!window.__JUN_CORE.sfx.seated}));return {...q,save:await G.snap(p),at:stamp()};}
async function run(r,E,speed){
 A.ok(speed===1||speed===3);const p=r.page,start=now(),deadline=start+cap.wallMs,fireDeadline=deadline-cap.tailReserveMs;
 const trace=r.opportunityTrace={scope:'R7 natural physical HESO, no fixture API or forced color/result/seed; only real UI operations',start:stamp(),cap,loans:[],tail:[],checks:[],status:'RUNNING',speed};
 let initial=null,entry=null,stopReason=null,drained=false,err=null,raw=null;
 function check(s){const q=s.observer;A.ok(q);A.equal(q.overflow,false);A.equal(q.faults,0);A.equal(q.total,q.events);A.ok(q.events<=cap.events&&q.eventBytes<=cap.eventBytes&&q.pngBytes<=cap.pngBytes);}
 const stop=async()=>{if(await p.locator('#autoBtn').getAttribute('aria-pressed')==='true')await r.click('#autoBtn');};
 try{
  A.equal(await p.evaluate(()=>typeof window.__qaRaikoR1Fixture),'undefined','natural received fixed API');A.equal(await p.evaluate(()=>typeof window.__qaR7Status),'function');
  initial=await G.snap(p);trace.initial=initial;trace.clockStart=(await snapshot(r)).observer.clockSteps;
  entry=await G.strictSave(p,'r7-seat-before-loan',initial,r.inert);trace.entry=entry;A.equal(initial.day,8);A.equal(initial.sandCreditYen,0);
  if((await p.locator('#speedBtn').innerText()).trim()!==speed+'x')await r.click('#speedBtn');A.equal((await p.locator('#speedBtn').innerText()).trim(),speed+'x');
  await loan(r,E,initial,trace);await r.click('#leftPresetBtn');await r.click('#autoBtn');
  let prior=0;
  while(now()<fireDeadline){const s=await snapshot(r);check(s);const n=s.save.totalNormalSpins-initial.totalNormalSpins;A.ok(n>=prior&&n<=cap.normalStarts);prior=n;
   if(!trace.checks.length||trace.checks.at(-1).starts!==n)trace.checks.push({starts:n,phase:s.passive.phase,held:s.passive.held,shots:s.save.totalBallsShot-initial.totalBallsShot,at:s.at});
   if(s.observer.potentialPair){stopReason='POTENTIAL_PAIR_PENDING_RAW_ADJUDICATION';break;}
   if(s.busy?.rush||s.passive.phase==='bonus_rounds'||s.save.day!==initial.day){stopReason='NATURAL_ROUND_TRANSITION';break;}
   if(n>=cap.stopAt){stopReason='NORMAL_STARTS_BOUND';break;}
   if(s.save.balls<30){if(s.save.sandCreditYen<500&&s.save.walletYen<1000){stopReason='FUNDS_BOUND';break;}await loan(r,E,initial,trace);}
   await p.waitForTimeout(200);
  }
  if(!stopReason)stopReason='WALL_BOUND';
 }catch(e){err=e;stopReason='STRICT_NG';}
 finally{
  trace.stopReason=stopReason;
  try{await stop();trace.autoStoppedAt=stamp();trace.shotsAtStop=(await G.snap(p)).totalBallsShot;}catch(e){err=err||e;trace.stopError=String(e);}
  try{const until=Math.min(deadline-30000,now()+cap.drainMs);while(now()<until){const s=await snapshot(r);trace.tail.push(s);check(s);A.ok(s.auto!=='true');A.equal(s.save.totalBallsShot,trace.shotsAtStop);A.ok(s.save.totalNormalSpins-(initial?.totalNormalSpins??s.save.totalNormalSpins)<=cap.normalStarts);
    const g=s.passive,settled=g.balls===0&&g.held===0&&g.phase==='idle'&&!g.push&&!g.blackout&&!g.fastStop&&!g.fastRepeat&&!g.storyFrame&&!g.visualTail&&s.observer.activeVoice===0;
    if(settled&&(!s.busy||(s.busy.rush&&(g.rush||g.lt)))){drained=true;trace.finalMode=s.busy?'PARKED_WAITING_FOR_RIGHT_INPUT':'NORMAL_IDLE';break;}
    await p.waitForTimeout(200);
  }}catch(e){err=err||e;trace.drainError=String(e);}
  trace.drained=drained;
  try{raw=await p.evaluate(()=>window.__qaR7Raw());trace.raw=raw;trace.final=await G.snap(p);trace.finalPersisted=await G.persisted(p);trace.finalInactive=await G.inactive(p);if(drained&&deadline-now()>=26000)trace.strictFinal=await G.strictSave(p,'r7-settled-before-exit',trace.final,r.inert);}catch(e){err=err||e;trace.rawError=String(e);}
 }
 try{
  A.ok(initial&&entry&&raw&&trace.final&&trace.finalPersisted);const f=trace.final,debit=trace.loans.reduce((n,v)=>n+v.debit,0),shots=f.totalBallsShot-initial.totalBallsShot,wins=f.totalBallsWon-initial.totalBallsWon;
  A.equal(f.walletYen,initial.walletYen-debit);A.equal(f.totalInvestedYen,initial.totalInvestedYen+debit);A.equal(f.sandCreditYen,initial.sandCreditYen+debit-500*trace.loans.length);A.equal(f.balls,initial.balls+125*trace.loans.length-shots+wins);A.ok(shots>0&&wins>=0);
  A.deepEqual(E.validate(f),E.validate(initial));A.equal(f.lifeSavings,initial.lifeSavings);A.deepEqual(f.heldPrizes,initial.heldPrizes);A.deepEqual(trace.finalInactive,r.inert);A.equal(f.day,initial.day);A.equal(f.totalBallsShot,trace.shotsAtStop);A.deepEqual(f.cashLedger,trace.loans.at(-1)?.after.cashLedger??initial.cashLedger);
  const normal=f.totalNormalSpins-initial.totalNormalSpins,total=f.totalSpins-initial.totalSpins,steps=raw.events.filter(e=>e.kind==='clock-step').slice(trace.clockStart);A.ok(normal>=0&&normal<=cap.normalStarts&&total>=normal);A.equal(steps.length,total);let expected=initial.clockMin;
  for(const e of steps){A.equal(typeof e.rush,'boolean');expected+=e.rush ? .5 : 2.1;A.ok(Math.abs(e.clockAfter-expected)<1e-6);}A.ok(Math.abs(f.clockMin-expected)<1e-6);
  const physical=raw.events.filter(e=>e.kind==='physical-heso');A.ok(physical.length>0&&physical.every(e=>Number.isInteger(e.before)&&Number.isInteger(e.after)&&e.before>=0&&e.after>=0&&e.after<=10));A.ok(drained&&trace.strictFinal);
  trace.clockReceipt={normal:steps.filter(e=>!e.rush).length,rush:steps.filter(e=>e.rush).length,bodyNormal:normal,bodyTotal:total};trace.actual={shots,wins,starts:normal,loanDebit:debit,loans:trace.loans.length,wallMs:now()-start,physicalEntries:physical.length};
  raw=C.bindRawPNGs(raw);trace.verifiedPNG=raw.receipts;
  // A strict real trusted exit after passive drain, no further shot or audio.
  const boundary=await p.evaluate(()=>{const o=window.__qaR7Exit={armed:performance.now(),click:null};const handler=e=>{if(!e.target?.closest?.('#pachiFloorBtn'))return;o.click={at:performance.now(),trusted:e.isTrusted,seated:!!window.__JUN_CORE.sfx.seated};document.removeEventListener('click',handler,true);};document.addEventListener('click',handler,true);return o.armed;});
  await r.click('#pachiFloorBtn');const x=await p.evaluate(()=>window.__qaR7Exit);A.equal(x.armed,boundary);A.ok(x.click?.trusted&&x.click.seated&&x.click.at>=boundary);
  await p.waitForFunction(()=>!window.__JUN_CORE.sfx.seated&&(window.__JUN_CORE.sfx.cabinetSamples?.size??0)===0,null,{timeout:7000});await p.waitForTimeout(350);
  const tail=await p.evaluate(()=>({status:window.__qaR7Status(),raw:window.__qaR7Raw(),seat:!!window.__JUN_CORE.sfx.seated}));check({observer:tail.status});A.equal(tail.seat,false);A.equal(tail.status.activeVoice,0);A.ok(!tail.raw.events.some(e=>e.kind==='story-source-start'&&e.at>=x.click.at));A.equal((await G.snap(p)).totalBallsShot,trace.shotsAtStop);
  const afterExit=await G.snap(p);A.deepEqual(E.validate(afterExit),E.validate(initial));trace.exit={actualTrusted:x.click,postExitVoiceStarts:0,activeVoice:0,seated:false};A.deepEqual(tail.raw.events.slice(0,trace.raw.events.length),trace.raw.events);A.deepEqual(tail.raw.pngs,trace.raw.pngs);trace.exitRawSuffix=tail.raw.events.slice(trace.raw.events.length);
  A.ok(now()<=deadline);r.assertClean();
  // The invocation is fenced by the remote binding and only uses trusted UI
  // interactions; no browser script writes game or RNG state after seed.
  trace.grade=V.pairProof(raw.events,{scope:'natural',noForceReceipt:true});
  trace.leadVoice=raw.events.filter(e=>e.kind==='seal'&&e.voice&&e.grade==='red'&&!e.promotion&&raw.events.some(q=>q.kind==='cue-accepted'&&q.scene===e.scene&&q.turn===e.turn&&q.grade==='red'&&q.lead===true&&q.phase==='spinning'&&q.at<=e.at)).map(e=>V.gradeProof(raw.events,e));
  trace.status='OBSERVATION_FINISHED';
 }catch(e){err=err||e;}
 trace.end=stamp();if(err){trace.status='NG';trace.error=String(err);throw err;}return trace;
}
module.exports={run,cap};
