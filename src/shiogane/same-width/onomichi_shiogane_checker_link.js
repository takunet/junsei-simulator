/* Bridges board-verified events to the independent checker authority.
 * No renderer has access to clock, hit or prize delivery. */
((root,factory)=>{
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_CHECKER_LINK=api;
})(globalThis,()=>{
  'use strict';
  const LIMIT=4096, SAFE=/^[A-Za-z0-9:_-]{1,64}$/;
  const i=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
  const id=s=>typeof s==='string'&&SAFE.test(s);
  const resultKinds=Object.freeze({miss:'miss',medals:'medals',orb:'orb','777':'satellite'});
  const transient=new Set(['capacity','blocked-placement','busy']);
  function physicalProof(holes,radius){
    if(!Array.isArray(holes)||holes.length!==2||!Number.isFinite(radius)||radius<=0||
       !['left','right'].every(side=>holes.filter(h=>h?.side===side).length===1)||
       !holes.every(h=>[h.x,h.z,h.width,h.depth,h.checkerY].every(Number.isFinite)&&h.width>2*radius&&h.depth>2*radius))
      throw Error('two physical checker hole geometries required');
    const centers=new Map(holes.map(h=>[h.side,{...h}]));
    return e=>{
      const h=centers.get(e.hole),finite=Number.isFinite;
      if(!h||e.support!=='checker-receiver'||e.checkerY!==h.checkerY||Math.abs(e.y-h.checkerY)>.000001||
         !finite(e.arrivalVelocityY)||e.arrivalVelocityY>=0||
         ![e.entryX,e.entryZ,e.previousX,e.previousZ,e.x,e.z].every(finite))return false;
      const inside=(x,z)=>Math.abs(x-h.x)<=h.width*.5-radius+1e-10&&Math.abs(z-h.z)<=h.depth*.5-radius+1e-10;
      return inside(e.entryX,e.entryZ)&&!inside(e.previousX,e.previousZ)&&inside(e.x,e.z);
    };
  }
  function create({session,initialTick,hz,createSlot,config,verifyHit,deliver,exists}={}){
    if(!id(session)||!i(initialTick,0,Number.MAX_SAFE_INTEGER)||!i(hz,1,1000)||
       ![createSlot,config,verifyHit,deliver,exists].every(f=>typeof f==='function'))throw Error('explicit checker policy and physics contract required');
    const slot=createSlot({...config(Object.freeze({session})),sessionId:session});
    let t=initialTick,logicalMs=0,retryTick=initialTick,closed=false;
    const seen=new Set(),visual=[];
    function addVisual(res){
      if(res?.ok!==true)throw Error('checker clock refused');
      for(const e of res.effects||[]){
        if(e.type!=='spin-settled')continue;
        if(visual.length>=LIMIT||!Object.hasOwn(resultKinds,e.outcome))throw Error('checker presentation exceeded its physical envelope');
        // Presentation gets the immutable resolved result only, not its authority.
        visual.push(Object.freeze({id:e.spinId,kind:resultKinds[e.outcome]}));
      }
    }
    function clockTo(to){
      if(closed||!i(to,t,t+20))throw Error('unrecognized checker clock');
      const ms=Math.floor((to-initialTick)*1000/hz);
      if(ms!==logicalMs){addVisual(slot.clock.advance(ms-logicalMs));logicalMs=ms;}
      t=to;
    }
    function hit(event,{before,frame}){
      if(closed||event?.type!=='checker'||event.session!==session||!id(event.medalId)||
         (event.hole!=='left'&&event.hole!=='right')||!i(event.tick,before+1,frame)||event.tick<t||
         seen.has(event.medalId)||!exists(event.medalId)||verifyHit(Object.freeze({...event}))!==true)return false;
      if(seen.size>=LIMIT)throw Error('checker hit registry full');
      clockTo(event.tick);
      const r=slot.physics.hit({medalId:event.medalId,hole:event.hole});
      if(!r?.ok)throw Error('checker rejected a witnessed body');
      seen.add(event.medalId);return true;
    }
    function pump(to){
      clockTo(to);
      if(t<retryTick)return;
      for(let n=0;n<24;n++){
        const p=slot.delivery.peek();
        if(!p)return;
        const result=deliver(Object.freeze({...p}),t);
        if(result?.ok!==true){
          if(transient.has(result?.reason)){retryTick=t+Math.max(1,Math.ceil(hz*.12));return;}
          throw Error('checker prize transport refused');
        }
        if(slot.delivery.ack(p.prizeId)?.ok!==true)throw Error('checker prize acknowledgement failed');
      }
    }
    function progress(){
      if(closed)return null;
      const q=slot.snapshot();
      return Object.freeze({hits:q.hitCount,pending:q.waiting+(q.active?1:0),displayWaiting:visual.length,awaitingSupply:q.pendingPrizes});
    }
    function peek(){return closed?null:visual[0]||null;}
    function acknowledge(id){
      if(closed||!visual.length||id!==visual[0].id)return false;
      visual.shift();return true;
    }
    function close(){if(closed)return;closed=true;seen.clear();visual.length=0;}
    return Object.freeze({hit,pump,progress,peek,acknowledge,close});
  }
  return Object.freeze({create,physicalProof});
});
