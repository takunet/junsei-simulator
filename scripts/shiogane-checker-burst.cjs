'use strict';
const a=require('node:assert/strict');
const S=require('../src/shiogane/same-width/checker-slot.js');
const total=177,run=(burstSpinMs)=>{
  const output=[],draws=[],settles=[],delivered=[];
  let seed=48120;
  const select=S.weightedSelector({weights:{miss:720,medals:212,orb:60,'777':8},medalAmount:4,
    rng:()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)});
  const slot=S.createCheckerSlot({sessionId:'rush',spinMs:700,burstSpinMs,burstThreshold:8,
    selectOutcome:r=>{draws.push(r.medalId);return select(r);}});
  for(let i=1;i<=total;i++)a(slot.physics.hit({medalId:'actual-'+i,hole:i%2?'left':'right'}).ok);
  a.equal(slot.physics.hit({medalId:'actual-1',hole:'right'}).ok,false);
  for(let t=0;t<140000;t+=10){
    const r=slot.clock.advance(10);a(r.ok);
    for(const e of r.effects)if(e.type==='spin-settled'){settles.push(e.at);output.push(e.outcome);}
    for(let p=slot.delivery.peek();p;p=slot.delivery.peek()){
      delivered.push(p.prizeId);a(slot.delivery.ack(p.prizeId).ok);
    }
    if(slot.snapshot().settled===total)break;
  }
  const q=slot.snapshot();
  a.equal(q.hitCount,total);a.equal(q.settled,total);a.equal(q.pendingPrizes,0);
  a.equal(q.waiting,0);a.equal(q.active,null);a.equal(new Set(delivered).size,delivered.length);
  a.deepEqual(draws,Array.from({length:total},(_,i)=>'actual-'+(i+1)));
  return {output,delivered,duration:settles.at(-1),tally:q.outcomes};
};
const slow=run(700),fast=run(140);
a.deepEqual(fast.output,slow.output);a.deepEqual(fast.delivered,slow.delivered);
a(fast.duration<32000&&fast.duration<slow.duration);
console.log('SHIOGANE_CHECKER_BURST_FIFO_OK',JSON.stringify({total,ordinaryMs:slow.duration,burstMs:fast.duration,sameDraws:true,sameReceiptOrder:true,uniqueDeliveries:fast.delivered.length,tally:fast.tally}));
