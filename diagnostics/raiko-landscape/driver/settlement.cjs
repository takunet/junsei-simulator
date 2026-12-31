// Read-only R4 instrumentation. Existing application writer/normalizer remains unchanged.
'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('./v5.cjs');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const eq=(a,b)=>G.canonical(a)===G.canonical(b);
const copy=x=>JSON.parse(JSON.stringify(x));
const keys=['ls','ss','window','idb','lsBackup','ssBackup','windowBackup','idbBackup'];
function mirrorRaw(s){return {ls:s.local,ss:s.session,window:s.profile?.latest??null,idb:s.idb.head,lsBackup:s.backup,ssBackup:s.sessionBackup,windowBackup:s.profile?.backup??null,idbBackup:s.idb.backup};}
function expectedReload(body){
  // Mirrors the two actual fractional numeric fields observed in #269.
  // Every other field, including the full nested V6, must remain identical.
  const b=copy(body);
  const clampInteger=(v,lo,hi)=>{A.ok(Number.isFinite(v));return Math.round(Math.max(lo,Math.min(hi,v)));};
  b.clockMin=clampInteger(body.clockMin,0,2880);
  b.sanity=clampInteger(body.sanity,0,100);
  return b;
}
function checkDrain(E,machine,initial,next,{ordinary=false}={}){
  A.deepEqual(E.validate(next),E.validate(initial),'detached FX account, reservation or funding changed');
  for(const k of ['day','walletYen','lifeSavings','cashLedger','sandCreditYen','heldPrizes','totalInvestedYen','junTradeLinkV1','junTradeTickWall','gameMode','freeSaveHeadVersion','settings'])A.deepEqual(next[k],initial[k],'detached '+k);
  const delta=k=>next[k]-initial[k],spins=delta('totalSpins'),normal=delta('totalNormalSpins'),won=delta('totalBallsWon'),shot=delta('totalBallsShot'),clock=delta('clockMin'),hits=delta('totalJackpots'),first=delta('totalFirstHits');
  A.ok([spins,normal,won,shot,hits,first].every(Number.isSafeInteger));A.ok(spins>=normal&&normal>=0&&won>=0&&hits>=first&&first>=0);
  A.equal(shot,0,'new physical shots after trusted exit');A.equal(delta('balls'),won,'detached held balls');
  A.equal(delta('todayBallsDelta'),won,'detached today delta');A.equal(delta('netBallDelta'),won,'detached net delta');
  // Actual tickDebtAndClockOnSpin chooses 2.1 or 0.5 from game.inRush.
  // Reconstruct an exact integer count for both clock classes; never ignore clock.
  // Normal-only trace must be exactly 2.1*normal; a carried ticket can have
  // a different ticket class in RUSH, so validate actual effective clock class.
  const n21=Math.round((clock-.5*spins)/1.6),n05=spins-n21;
  A.ok(n21>=0&&n05>=0&&Math.abs(clock-(2.1*n21+.5*n05))<1e-7,'detached time incompatible with source per-spin clock');
  if(ordinary)A.equal(n21,spins,'ordinary detached spin clock');
  const f0=initial.rpg.parlorFloor.pachi,f1=next.rpg.parlorFloor.pachi;
  const m0=f0.find(x=>x.no===machine),m1=f1.find(x=>x.no===machine);A.ok(m0&&m1,'actual original cabinet disappeared');
  A.deepEqual(f1.filter(x=>x.no!==machine),f0.filter(x=>x.no!==machine),'another cabinet changed during detached settlement');
  A.deepEqual(next.rpg.parlorFloor.slot,initial.rpg.parlorFloor.slot,'slot data changed');
  A.equal(m1.totalSpins-m0.totalSpins,normal,'original cabinet actual normal spin count');A.equal(m1.hitsToday-m0.hitsToday,hits,'original cabinet actual hits');
  if(!first){A.equal(delta('currentSpinCount'),normal);A.equal(m1.curSpin-m0.curSpin,normal);}
  else {A.ok(next.currentSpinCount>=0&&next.currentSpinCount<=normal);A.equal(m1.curSpin,next.currentSpinCount);}
  return {spins,normal,won,shot,clock,n21,n05,hits,first,table:{before:{no:m0.no,curSpin:m0.curSpin,totalSpins:m0.totalSpins,hitsToday:m0.hitsToday},after:{no:m1.no,curSpin:m1.curSpin,totalSpins:m1.totalSpins,hitsToday:m1.hitsToday}}};
}
function createTrace(machine){return {machine,scope:'trusted exit and detached actual UI; no write to game or storage; raw dictionaries losslessly deduplicated',stages:[],samples:[],liveBodies:{},rawBodies:{}};}
function put(t,dict,raw){if(raw===null||raw===undefined)return null;A.equal(typeof raw,'string');const hash=sha(raw);if(Object.hasOwn(t[dict],hash)){A.equal(t[dict][hash],raw);}else t[dict][hash]=raw;return hash;}
function markLive(t,label,x){const raw=JSON.stringify(x.body),h=put(t,'liveBodies',raw);return {label,at:x.at,machine:x.machine,other:x.other,busy:x.busy,seated:x.seated,auto:x.auto,visible:x.visible,stamp:x.stamp,bodySHA:h};}
function mirrored(t,s){const raw=mirrorRaw(s);return Object.fromEntries(keys.map(k=>[k,put(t,'rawBodies',raw[k])]));}
async function readLive(p,machine){
  return p.evaluate(machine=>{const core=window.__JUN_CORE,raw=JSON.parse(JSON.stringify(core.getSave())),stamp=raw.lastSavedAt;delete raw.lastSavedAt;const other=machine===103?106:103;
    const shown=window.__qaReadout?.last;return {at:performance.now(),machine:window.__JUN_PACHI_MACHINE?.no??null,other,busy:core.raikoSwitchBlocker(other),seated:!!core.sfx.seated,auto:document.getElementById('autoBtn')?.getAttribute('aria-pressed'),visible:shown?{spin:shown.spin,reserve:shown.reserve,at:shown.t}:null,stamp,body:raw};},machine);
}
function anchorFlight(t,x){
  A.ok(x.machine===t.machine&&x.seated===true&&x.auto==='false');A.ok(Number.isFinite(x.at));
  A.ok(x.visible&&x.visible.spin<=x.body.totalSpins&&x.visible.reserve>=0&&x.visible.reserve<=10&&x.visible.at<=x.at&&x.at-x.visible.at<500);
  if(x.visible.reserve>0)A.ok(x.busy!==null,'rendered held reserve at exit requires an owned pending cabinet');
  if(x.busy!==null){A.equal(x.busy.no,t.machine);A.equal(typeof x.busy.rush,'boolean');}
  t.flight={anchor:{...x},last:{...x},transitions:0,firstIdleAt:x.busy===null?x.at:null,closed:false};
}
function flightStep(E,t,x,label){
  const f=t.flight;A.ok(f&&!f.closed,'no open trusted-exit timeline');const prev=f.last;
  A.equal(x.machine,t.machine);A.equal(x.seated,false);A.equal(x.auto,'false');A.ok(x.at>=prev.at,'exit observation clock went backward');
  if(x.busy!==null){A.equal(x.busy.no,t.machine);A.equal(typeof x.busy.rush,'boolean');}
  const ordinary=prev.busy?.rush!==true&&x.busy?.rush!==true&&x.body.totalJackpots===prev.body.totalJackpots&&x.body.totalNormalSpins-prev.body.totalNormalSpins===x.body.totalSpins-prev.body.totalSpins;
  const step=checkDrain(E,t.machine,prev.body,x.body,{ordinary});
  A.ok(step.spins>=0&&step.normal>=0&&step.won>=0&&step.hits>=0&&step.first>=0,'nonmonotone detached spin/award counters');
  if(prev.busy===null){A.equal(x.busy,null,'idle original cabinet became busy without new real shots');A.equal(step.spins,0,'spin after observed quiescent exit');A.equal(step.won,0,'award after observed quiescent exit');A.equal(step.hits,0,'hit after observed quiescent exit');}
  if(f.firstIdleAt!==null){A.equal(x.busy,null);A.equal(step.spins,0);A.equal(step.won,0);}
  else if(x.busy===null)f.firstIdleAt=x.at;
  // The last visible frame is captured from real cabinet Canvas at the
  // trusted click. Once detached, a stale visible glyph may not invent stock:
  // every later increase requires an actual prior non-null owner blocker.
  const evidence={label,priorAt:prev.at,at:x.at,priorBusy:prev.busy,busy:x.busy,initialVisible:f.anchor.visible,delta:step};
  f.last={...x};f.transitions++;return evidence;
}
async function checkpoint(p,t,label,E=null){
  const before=await readLive(p,t.machine);
  const mirrors=await G.persisted(p);
  const after=await readLive(p,t.machine);
  const sample={label,before:markLive(t,label,before),mirrors:mirrored(t,mirrors),after:markLive(t,label,after)};
  // Preserve both observed bodies and raw generations before any assertion.
  t.samples.push(sample);
  if(t.flight&&!t.flight.closed){A.ok(E,'detached trace requires real engine');sample.transitionBefore=flightStep(E,t,before,label+'-before-IDB');sample.transitionAfter=flightStep(E,t,after,label+'-after-IDB');}
  return {sample,before,after,mirrors};
}
function ready(x){
  const {before,after,mirrors}=x,raw=mirrorRaw(mirrors);
  if(before.busy!==null||after.busy!==null||before.seated||after.seated||!eq(before.body,after.body))return false;
  if(keys.some(k=>typeof raw[k]!=='string'))return false;
  if(!['ls','ss','window','idb'].every(k=>raw[k]===raw.ls))return false;
  if(!['lsBackup','ssBackup','windowBackup','idbBackup'].every(k=>raw[k]===raw.lsBackup))return false;
  const b=JSON.parse(raw.ls),prev=G.bodyWithoutStamp(raw.ls);
  const envelope=JSON.parse(raw.lsBackup);
  if(envelope.version!==6||envelope.format!=='junsei:linked-free:previous-v5:1'||typeof envelope.previousFreeV5!=='string')return false;
  const old=JSON.parse(envelope.previousFreeV5);
  A.equal(b.version,5);A.equal(old.version,5);A.equal(b.freeSaveHeadVersion,1);A.equal(old.freeSaveHeadVersion,1);A.ok(Number.isSafeInteger(old.lastSavedAt)&&Number.isSafeInteger(b.lastSavedAt)&&old.lastSavedAt<b.lastSavedAt,'guarded previous generation must precede actual head');
  return eq(prev,after.body);
}
async function settleStreet(p,E,t,exitBody,{deadlineMs=120000,stableMs=4500}={}){
  const start=Date.now();let idleAt=null,idleBody=null,idleHead=null,final=null;
  while(Date.now()-start<=deadlineMs){
    const x=await checkpoint(p,t,'street-readonly',E);
    for(const q of [x.before,x.after]){
      A.equal(q.machine,t.machine,'original cabinet no longer selected; cannot attribute natural settlements');A.equal(q.seated,false,'seat reattached during street drain');A.equal(q.auto,'false','auto firing remained on');
      checkDrain(E,t.machine,exitBody,q.body,{ordinary:q.body.totalJackpots===exitBody.totalJackpots&&q.body.totalNormalSpins-exitBody.totalNormalSpins===q.body.totalSpins-exitBody.totalSpins});
    }
    if(ready(x)){
      if(idleAt===null||!eq(idleBody,x.after.body)){idleAt=Date.now();idleBody=x.after.body;idleHead=x.mirrors.local;}
      // A fresh genuine autosave generation while the same complete body
      // stayed stable proves the IDB/current/previous did not merely look old.
      if(Date.now()-idleAt>=stableMs&&x.mirrors.local!==idleHead){final=x;break;}
    }else{idleAt=null;idleBody=null;idleHead=null;}
    await p.waitForTimeout(250);
  }
  A.ok(final,'UNOBSERVED: original pending cabinet did not settle with stable 8 mirrors within bounded natural wait');
  const end=final.after.body,delta=checkDrain(E,t.machine,exitBody,end,{ordinary:end.totalJackpots===exitBody.totalJackpots&&end.totalNormalSpins-exitBody.totalNormalSpins===end.totalSpins-exitBody.totalSpins});
  t.settlement={durationMs:Date.now()-start,stableMs:Date.now()-idleAt,samples:t.samples.length,delta,final:final.sample};
  return end;
}
module.exports={expectedReload,checkDrain,createTrace,checkpoint,readLive,markLive,mirrored,ready,settleStreet,anchorFlight,flightStep};
