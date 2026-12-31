'use strict';
const A=require('node:assert/strict'),G=require('./v5.cjs'),N=require('./natural.cjs');
const cap=Object.freeze({normalStarts:300,stopAt:240,wallMs:1800000,tailReserveMs:120000,drainMs:90000,events:16000,eventBytes:4*1024*1024});
const now=()=>Date.now(),stamp=()=>new Date().toISOString();
function installSeals(){
 const q={all:[],last:null,total:0,overflow:false,error:null,red:null,pair:null};
 window.__qaSeals=q.all;
 window.__qaRaikoR1Seal=x=>{
  const e={...x,wall:performance.now()};q.last=e;q.total++;
  if(q.all.length>=1200){q.overflow=true;return;}q.all.push(e);
  if(e.grade==='red'&&!e.promotion){
   q.red={seal:e,frame:null};const r=q.red;
   requestAnimationFrame(()=>{try{const c=document.getElementById('gameCanvas');r.frame={wall:performance.now(),width:c.width,height:c.height,png:c.toDataURL('image/png').split(',')[1]};}catch(err){q.error=String(err);}});
  }else if(e.grade==='gold'&&e.promotion&&!q.pair){
   const red=q.red;
   if(!red||red.seal.turn!==e.turn||red.seal.family!==e.family||!red.frame){q.error='actual promotion missing prior red frame';return;}
   q.pair={red: red.seal,redFrame:red.frame,gold:e,goldFrame:null};
   requestAnimationFrame(()=>{try{const c=document.getElementById('gameCanvas');q.pair.goldFrame={wall:performance.now(),width:c.width,height:c.height,png:c.toDataURL('image/png').split(',')[1]};}catch(err){q.error=String(err);}});
  }
 };
 window.__qaR5SealStatus=()=>({total:q.total,kept:q.all.length,overflow:q.overflow,error:q.error,observed:!!q.pair?.goldFrame,last:q.last});
 window.__qaR5SealRaw=()=>({all:q.all.slice(),...window.__qaR5SealStatus(),pair:q.pair,tailRed:q.red?.seal??null});
}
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
async function snapshot(r){
 const p=r.page;
 const q=await p.evaluate(()=>({opportunity:window.__qaR5OpportunityStatus(),seal:window.__qaR5SealStatus(),read:window.__qaRaikoR1Read(),passive:window.__qaR6Passive(),busy:window.__JUN_CORE.raikoSwitchBlocker(106),auto:document.getElementById('autoBtn')?.getAttribute('aria-pressed'),seat:!!window.__JUN_CORE.sfx.seated}));
 return {...q,save:await G.snap(p),at:stamp()};
}
async function run(r,E){
 const p=r.page,start=now(),deadline=start+cap.wallMs,fireDeadline=deadline-cap.tailReserveMs;
 const trace=r.opportunityTrace={scope:'matched 390 Web103 real physical HESO, separate observed QA, not release grade4',start:stamp(),cap,loans:[],tail:[],checks:[],status:'RUNNING'};
 let initial=null,entry=null,stopReason=null,drained=false,err=null,tailRaw=null;
 const checkCollector=s=>{
  A.equal(s.opportunity.overflow,false,'opportunity collector overflow');
  A.equal(s.opportunity.collectorErrors,0,'opportunity collector error');
  A.ok(s.opportunity.kept<=cap.events&&s.opportunity.bytes+s.opportunity.tailBytes<=cap.eventBytes);
  A.equal(s.opportunity.total,s.opportunity.kept);
  A.equal(s.seal.overflow,false,'seal collector overflow');A.equal(s.seal.error,null,'seal frame collector error');A.equal(s.seal.total,s.seal.kept);
 };
 const stop=async()=>{if(await p.locator('#autoBtn').getAttribute('aria-pressed')==='true')await r.click('#autoBtn');};
 try{
  await p.evaluate(installSeals);
  A.equal(await p.evaluate(()=>typeof window.__qaR5OpportunityRead),'function');
  initial=await G.snap(p);trace.initial=initial;trace.clockStart=await p.evaluate(()=>window.__qaR5OpportunityRead().events.filter(e=>e.kind==='clock-step').length);
  entry=await G.strictSave(p,'opportunity-seat-before-loan',initial,r.inert);trace.entry=entry;
  A.equal(initial.day,8);A.equal(initial.sandCreditYen,0);
  if((await p.locator('#speedBtn').innerText()).trim()!=='3x')await r.click('#speedBtn');
  A.equal((await p.locator('#speedBtn').innerText()).trim(),'3x');
  await loan(r,E,initial,trace);
  await r.click('#leftPresetBtn');await r.click('#autoBtn');
  let priorSpins=0;
  while(now()<fireDeadline){
   const s=await snapshot(r);checkCollector(s);
   const n=s.save.totalNormalSpins-initial.totalNormalSpins;
   A.ok(n>=priorSpins&&n<=cap.normalStarts,'normal-start cap or monotonicity');priorSpins=n;
   // Record every new normal-start boundary and a bounded final tail.
   if(!trace.checks.length||trace.checks.at(-1).starts!==n)trace.checks.push({starts:n,phase:s.read.reelState,reserve:s.read.reserve,shots:s.save.totalBallsShot-initial.totalBallsShot,at:s.at});
   if(s.seal.observed){stopReason='OBSERVED_SAME_TURN_SEAL';break;}
   if(s.busy?.rush||s.read.reelState==='bonus_rounds'||s.save.day!==initial.day){stopReason='NATURAL_ROUND_TRANSITION';break;}
   // MAX_BALLS=44 + STOCK_LIMIT=10: stop before cap by 60 (54 pending and 6 polling margin).
   if(n>=cap.stopAt){stopReason='NORMAL_STARTS_BOUND';break;}
   if(s.save.balls<30){if(s.save.sandCreditYen<500&&s.save.walletYen<1000){stopReason='FUNDS_BOUND';break;}await loan(r,E,initial,trace);}
   await p.waitForTimeout(200);
  }
  if(!stopReason)stopReason='WALL_BOUND';
 }catch(e){err=e;stopReason='STRICT_NG';}
 finally{
  trace.stopReason=stopReason;
  try{await stop();trace.autoStoppedAt=stamp();trace.shotsAtStop=(await G.snap(p)).totalBallsShot;}catch(e){err=err||e;trace.stopError=String(e);}
  // Allow only the existing pending physical balls and committed spins to
  // advance, never fire, change speed, force a draw or extend the deadline.
  try{
   const last=now(),until=Math.min(deadline-23000,last+cap.drainMs);
   while(now()<until){
    const s=await snapshot(r);trace.tail.push(s);checkCollector(s);
    A.ok(s.auto!=='true','auto still active during drain');A.equal(s.save.totalBallsShot,trace.shotsAtStop,'new firing after stop');
    A.ok(s.save.totalNormalSpins-(initial?.totalNormalSpins??s.save.totalNormalSpins)<=cap.normalStarts,'normal cap exceeded while draining');
    const g=s.passive;
    const settled=g&&g.balls===0&&g.held===0&&g.phase==='idle'&&!g.push&&!g.blackout&&!g.fastStop&&!g.fastRepeat;
    if(settled&&(!s.busy||(s.busy.rush&&(g.rush||g.lt)))){
      drained=true;trace.finalMode=s.busy?'PARKED_WAITING_FOR_RIGHT_INPUT':'NORMAL_IDLE';break;
    }
    await p.waitForTimeout(200);
   }
  }catch(e){err=err||e;trace.drainError=String(e);}
  trace.drained=drained;
  // Final raw after last drain observation; preserve even on collector NG.
  try{
   tailRaw=await p.evaluate(()=>({opportunity:window.__qaR5OpportunityRead?.()??null,seals:window.__qaR5SealRaw?.()??null,read:window.__qaRaikoR1Read?.()??null,auto:document.getElementById('autoBtn')?.getAttribute('aria-pressed'),seat:!!window.__JUN_CORE.sfx.seated}));
   trace.tailRaw=tailRaw;trace.final=await G.snap(p);trace.finalPersisted=await G.persisted(p);trace.finalInactive=await G.inactive(p);
   if(drained&&deadline-now()>=22000)trace.strictFinal=await G.strictSave(p,'opportunity-settled-final',trace.final,r.inert);
  }catch(e){err=err||e;trace.tailRawError=String(e);}
 }
 try{
  A.ok(initial&&entry&&tailRaw&&trace.final&&trace.finalPersisted,'missing final raw');
  const f=trace.final,loanDebit=trace.loans.reduce((n,v)=>n+v.debit,0),shots=f.totalBallsShot-initial.totalBallsShot,wins=f.totalBallsWon-initial.totalBallsWon;
  A.equal(f.walletYen,initial.walletYen-loanDebit);A.equal(f.totalInvestedYen,initial.totalInvestedYen+loanDebit);
  A.equal(f.sandCreditYen,initial.sandCreditYen+loanDebit-500*trace.loans.length);
  A.equal(f.balls,initial.balls+125*trace.loans.length-shots+wins);
  A.ok(shots>0&&wins>=0&&f.totalNormalSpins>=initial.totalNormalSpins&&f.totalNormalSpins-initial.totalNormalSpins<=cap.normalStarts);
  A.deepEqual(E.validate(f),E.validate(initial));A.equal(f.lifeSavings,initial.lifeSavings);A.deepEqual(f.heldPrizes,initial.heldPrizes);A.deepEqual(trace.finalInactive,r.inert);
  A.equal(f.day,initial.day);A.equal(f.totalBallsShot,trace.shotsAtStop);
  A.deepEqual(f.cashLedger,trace.loans.at(-1)?.after.cashLedger??initial.cashLedger);
  const normal=f.totalNormalSpins-initial.totalNormalSpins,total=f.totalSpins-initial.totalSpins;
  A.ok(total>=normal);
  // Held-ticket class can diverge from the current ST/LT clock mode.
  const steps=tailRaw.opportunity.events.filter(e=>e.kind==='clock-step').slice(trace.clockStart);
  A.equal(steps.length,total,'one observed clock write per actual spin');let expected=initial.clockMin;
  for(const e of steps){A.equal(typeof e.rush,'boolean');expected+=e.rush ? .5 : 2.1;
    A.ok(Math.abs(e.clockAfter-expected)<1e-6,'actual sequential mode-dependent clock write');}
  A.ok(Math.abs(f.clockMin-expected)<1e-6,'final phase clock accounting');
  trace.clockReceipt={normal:steps.filter(e=>!e.rush).length,rush:steps.filter(e=>e.rush).length,bodyNormal:normal,bodyTotal:total};
  A.ok(drained&&trace.strictFinal,'final passive drain or complete V5 mirror strict verification not completed');
  const q=tailRaw.opportunity,z=tailRaw.seals;
  A.ok(q&&z&&q.total===q.kept&&q.kept<=cap.events&&q.bytes+q.tailBytes<=cap.eventBytes&&!q.overflow&&q.collectorErrors===0);
  A.ok(z.total===z.kept&&!z.overflow&&z.error===null&&tailRaw.auto!=='true');
  A.ok(now()<=deadline,'30-minute observation bound exceeded');
  trace.actual={shots,wins,starts:f.totalNormalSpins-initial.totalNormalSpins,loanDebit,loans:trace.loans.length,wallMs:now()-start};
  if(z.pair?.goldFrame){
   const {red,gold,redFrame,goldFrame}=z.pair;
   A.equal(red.turn,gold.turn);A.equal(red.family,gold.family);A.equal(red.id,red.family+'-B');A.equal(gold.id,gold.family+'-C');
   A.ok(red.wall<gold.wall&&!red.promotion&&gold.promotion&&!red.quiet&&!gold.quiet&&redFrame.wall>=red.wall&&goldFrame.wall>=gold.wall&&goldFrame.wall-gold.wall<360);
   trace.status='OBSERVED';
  }else trace.status='UNOBSERVED';
 }catch(e){err=err||e;}
 trace.end=stamp();
 if(err){trace.status='NG';trace.error=String(err);throw err;}
 return trace;
}
module.exports={run,cap,installSeals};
