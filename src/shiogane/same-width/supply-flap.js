/* Read-side actuator. No award rules, result selection, emit, physics calls,
 * timers, storage or synthetic particles. Input is already authoritative. */
((root)=>{
  'use strict';
  const valid=x=>typeof x==='string'&&/^[-A-Za-z0-9:_./]{1,112}$/.test(x);
  const tick=x=>Number.isSafeInteger(x)&&x>=0;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const q=clamp(x);return q*q*(3-2*q);};
  const closed=()=>({phase:'closed',open:0,batchId:null,receiptId:null,seen:[],evidence:'none'});
  function create({session}={}){
    if(!valid(session))return null;
    const facts=new Map(),fed=new Map(),ids=new Set();
    const log=[];
    let last=-1,dead=false,status=closed();
    const reject=reason=>({ok:false,reason});
    function resolved(r){
      if(dead||r?.session!==session)return reject('wrong-session');
      if(!valid(r.receiptId)||!['miss','satellite','orb','medals'].includes(r.kind))return reject('bad-result');
      if(facts.has(r.receiptId))return reject('duplicate-result');
      if(facts.size>=4096)return reject('visit-capacity');
      facts.set(r.receiptId,{kind:r.kind,shown:false});
      return {ok:true};
    }
    function reelsStopped(r){
      if(dead||r?.session!==session)return reject('wrong-session');
      const f=facts.get(r.receiptId);
      if(!f||f.kind!==r.kind)return reject('unknown-or-conflicting-result');
      if(f.shown)return reject('already-shown');
      f.shown=true;return {ok:true};
    }
    function register(r,scheduled){
      if(scheduled){r={...r,releaseTick:r.earliestReleaseTick};}
      if(dead||r?.session!==session)return reject('wrong-session');
      const f=facts.get(r.receiptId);
      if(!f||f.kind!==r.kind||!['orb','medals'].includes(r.kind))return reject('unmatched-supply');
      if(fed.has(r.batchId))return reject('duplicate-batch');
      if(!valid(r.batchId)||!tick(r.openTick)||!tick(r.releaseTick)||r.releaseTick<r.openTick||
         r.releaseTick-r.openTick>480||!Array.isArray(r.pieceIds)||r.pieceIds.length<1||r.pieceIds.length>180||
         new Set(r.pieceIds).size!==r.pieceIds.length||r.pieceIds.some(id=>!valid(id)||ids.has(id)))return reject('bad-supply');
      if(fed.size>=1024)return reject('visit-capacity');
      const closeTick=tick(r.closeTick)?r.closeTick:r.releaseTick+12;
      if(closeTick<r.releaseTick||closeTick-r.releaseTick>120)return reject('bad-close');
      const e={...r,scheduled,releaseIDs:new Map(),allReleased:!scheduled,closeTick,until:closeTick+14,
        pieceIds:Object.freeze([...r.pieceIds]),seen:new Set(),
        openAnnounced:false,complete:false};
      for(const id of e.pieceIds)ids.add(id);
      fed.set(e.batchId,e);
      return {ok:true};
    }
    const supplied=r=>register(r,false); // adapter path: an already-authoritative fixed release receipt
    const queued=r=>register(r,true);    // production proposal: a reservation, not an observed release
    function released(r){
      if(dead||r?.session!==session)return reject('wrong-session');
      const e=fed.get(r.batchId);
      if(!e||!e.scheduled||e.complete||e.receiptId!==r.receiptId||e.kind!==r.kind||
         !tick(r.releaseTick)||r.releaseTick<e.releaseTick||
         !Array.isArray(r.pieceIds)||!r.pieceIds.length||new Set(r.pieceIds).size!==r.pieceIds.length||
         r.pieceIds.some(k=>!e.pieceIds.includes(k)||e.releaseIDs.has(k)))return reject('unknown-or-invalid-physical-release');
      for(const id of r.pieceIds)e.releaseIDs.set(id,r.releaseTick);
      e.closeTick=Math.max(e.closeTick,r.releaseTick+12);e.until=e.closeTick+14;
      e.allReleased=e.releaseIDs.size===e.pieceIds.length;
      return {ok:true};
    }
    function completed(r){
      if(dead||r?.session!==session)return reject('wrong-session');
      const e=fed.get(r.batchId);
      if(!e||e.complete||e.receiptId!==r.receiptId||!e.allReleased||
        (Array.isArray(r.pieceIds)&&(r.pieceIds.length!==e.pieceIds.length||e.pieceIds.some(id=>!r.pieceIds.includes(id)))))
        return reject('incomplete-physical-batch');
      if(tick(r.releaseTick))e.closeTick=Math.max(e.closeTick,r.releaseTick+12);
      e.until=e.closeTick+14;
      return {ok:true};
    }
    function failed(r){
      if(dead||r?.session!==session)return reject('wrong-session');
      const e=fed.get(r.batchId);
      if(!e||e.complete||e.receiptId!==r.receiptId)return reject('unknown-physical-batch');
      e.complete=true;e.failed=true;log.push({batchId:e.batchId,receiptId:e.receiptId,kind:'physical-feed-failed',
        seen:e.seen.size,planned:e.pieceIds.length});
      if(log.length>64)log.shift();
      return {ok:true};
    }
    function sample(s,{reducedMotion=false}={}){
      if(dead||s?.session!==session||!tick(s.tick)||s.tick<last)return status;
      const now=s.tick;last=now;
      const visible=[...(s.coins||[]),...(s.orbs||[])];
      const bodies=new Set(visible.map(x=>x.key||x.orbId));
      status=closed();
      const live=[];
      for(const e of fed.values()){
        if(e.complete||now<e.openTick)continue;
        const r=facts.get(e.receiptId);
        // A real batch can precede a backed-up visual queue. Never replay its
        // delivery or jam the physical path waiting for a decorative spin.
        if(now>=e.releaseTick)for(const key of e.pieceIds)
          if((!e.scheduled||e.releaseIDs.has(key)&&e.releaseIDs.get(key)<=now)&&bodies.has(key))e.seen.add(key);
        if(now>e.until){
          if(e.scheduled&&!e.allReleased)continue; // wait for real delayed event, with flap closed
          e.complete=true;log.push({batchId:e.batchId,receiptId:e.receiptId,
            seen:e.seen.size,planned:e.pieceIds.length,kind:e.openAnnounced?'animated':'missed-visible-window'});
          if(log.length>64)log.shift();continue;
        }
        if(!r.shown)continue;
        e.openAnnounced=true;live.push(e);
      }
      live.sort((a,b)=>a.openTick-b.openTick);
      if(!live.length)return status;
      const e=live[0],kind=e.kind;
      const phase=now<e.releaseTick?'opening':e.scheduled&&!e.releaseIDs.size?'waiting':now<=e.closeTick?'release':'closing';
      const frac=phase==='opening'?smooth((now-e.openTick)/Math.max(1,e.releaseTick-e.openTick)):
        phase==='release'||phase==='waiting'?1:1-smooth((now-e.closeTick)/Math.max(1,e.until-e.closeTick));
      status={phase,open:reducedMotion?Number(phase==='release'):frac,batchId:e.batchId,receiptId:e.receiptId,
        kind,pieceIds:e.pieceIds,seen:[...e.seen],pending:live.length-1,
        evidence:e.seen.size?'observed-actual-body':phase==='waiting'?'awaiting-release-receipt':now>=e.releaseTick?'awaiting-physical-body':'actuator-only'};
      return status;
    }
    return Object.freeze({resolved,reelsStopped,supplied,queued,released,completed,failed,sample,inspect:()=>({status,log:log.slice()}),dispose(){
      dead=true;facts.clear();fed.clear();ids.clear();status=closed();
    }});
  }
  function draw(c,state,{x,y,w,h}={}){
    if(!c||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return false;
    const f=clamp(state?.open||0);
    c.save();c.translate(x,y);c.scale(w/84,h/32);
    const plate=c.createLinearGradient(0,0,0,31);plate.addColorStop(0,'#995e34');plate.addColorStop(.28,'#d5a263');
    plate.addColorStop(.46,'#ad7a4c');plate.addColorStop(.85,'#624130');plate.addColorStop(1,'#372821');
    c.fillStyle=plate;c.fillRect(1,2,82,29);c.strokeStyle='#543b2e';c.lineWidth=1;c.strokeRect(.5,1.5,83,30);
    c.fillStyle='#211418';c.fillRect(7,7,70,18);
    c.fillStyle='#071016';c.fillRect(10,8,64,14);
    // Rectangular shutter recedes toward an upper hinge. No fake coin
    // shapes, highlights or rings are drawn over authoritative object poses.
    c.beginPath();c.moveTo(9,7);c.lineTo(75,7);c.lineTo(73-2*f,24-13*f);c.lineTo(11+2*f,24-13*f);c.closePath();
    c.fillStyle=plate;c.fill();c.strokeStyle='#e1ac66';c.lineWidth=.9;c.stroke();
    for(const q of [5,79]){
      c.beginPath();c.arc(q,16,1.7,0,Math.PI*2);c.fillStyle='#251916';c.fill();
    }
    c.restore();return true;
  }
  const api=Object.freeze({create,draw});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_SUPPLY_FLAP=api;
})(globalThis);
