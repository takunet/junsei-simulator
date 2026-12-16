/* Receipts authorize scheduled physical delivery, not a currency balance.
 * A matching fixed-step release plus live board observation is required. */
((root,factory)=>{
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_SUPPLY_LINK=api;
})(globalThis,()=>{
  'use strict';
  const SAFE=/^[A-Za-z0-9:_-]{1,64}$/;
  const valid=s=>typeof s==='string'&&SAFE.test(s);
  const receiptKey=s=>typeof s==='string'&&/^[A-Za-z0-9:_/-]{1,112}$/.test(s);
  const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
  const finite=Number.isFinite;
  const kinds=new Set(['orb','medals']);
  const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
  function create({session,geometry,seedRegistry}={}){
    if(!valid(session)||!geometry||![geometry.entryY,geometry.entryZ,geometry.entryHalf].every(finite)||typeof seedRegistry!=='function')
      throw Error('fixed entry geometry and live registry required');
    let active=null,closed=false;
    const paid=new Map(),used=new Set(),view=[];
    const response=(ok,reason)=>({ok,...reason?{reason}:{}});
    function present(row){
      if(view.length>=8192)throw Error('physical supply observation limit');
      view.push(Object.freeze(row));
    }
    function reserve({tick,kind,receiptId,batchId,pieceIds,commit}={}){
      if(closed)return response(false,'closed');
      if(active)return response(false,'busy');
      if(!int(tick,0,Number.MAX_SAFE_INTEGER-500000)||!kinds.has(kind)||!valid(batchId)||!receiptKey(receiptId)||
         !Array.isArray(pieceIds)||!int(pieceIds.length,1,1024)||kind==='orb'&&pieceIds.length!==1||
         used.has(receiptId)||used.has(batchId)||used.size+pieceIds.length+2>4096||
         pieceIds.some(k=>!valid(k)||used.has(k)||seedRegistry(k))||new Set(pieceIds).size!==pieceIds.length||typeof commit!=='function')
        return response(false,'invalid-supply-request');
      const r=commit();
      if(r?.ok!==true)return response(false,r?.reason||'unrecognized-supply-refusal');
      if(r.status!=='queued'||r.session!==session||r.kind!==kind||r.receiptId!==receiptId||r.batchId!==batchId||
        !same(r.pieceIds,pieceIds)||!int(r.openTick,tick,tick+1)||!int(r.earliestReleaseTick,r.openTick+1,r.openTick+12000))
        return response(false,'unverified-supply-reservation');
      const q={kind,receiptId,batchId,pieceIds:pieceIds.slice(),openTick:r.openTick,earliestReleaseTick:r.earliestReleaseTick,cursor:0};
      active=q;
      for(const k of [receiptId,batchId,...pieceIds])used.add(k);
      present({type:'supply-reserved',session,kind,receiptId,batchId,openTick:q.openTick,earliestReleaseTick:q.earliestReleaseTick,
        pieceIds:Object.freeze(q.pieceIds.slice())});
      return response(true);
    }
    function track(e,frame){
      if(!e||e.session!==session||!['supply-release','supply-complete'].includes(e.type))return;
      const q=active;
      if(!q||e.receiptId!==q.receiptId||e.batchId!==q.batchId||e.kind!==q.kind||e.openTick!==q.openTick||
         e.tick!==frame?.tick)throw Error('unrecognized physical supply event');
      if(e.type==='supply-complete'){
        if(q.cursor!==q.pieceIds.length||!same(e.pieceIds,q.pieceIds)||e.tick!==q.lastReleaseTick)throw Error('supply completed without all live bodies');
        active=null;
        present({type:'supply-complete',session,kind:q.kind,receiptId:q.receiptId,batchId:q.batchId,openTick:q.openTick,releaseTick:e.tick,pieceIds:Object.freeze(q.pieceIds.slice())});
        return;
      }
      if(e.releaseTick!==e.tick||e.tick<q.earliestReleaseTick||e.tick<(q.lastReleaseTick??0)||!same(e.pieceIds,[q.pieceIds[q.cursor]])||
         ![e.x,e.y,e.z].every(finite)||Math.abs(e.x)>geometry.entryHalf+.001||
         Math.abs(e.y-geometry.entryY)>.18||Math.abs(e.z-geometry.entryZ)>.18)throw Error('unverified supply release position or sequence');
      const key=q.pieceIds[q.cursor],live=q.kind==='orb'?(frame.orbs||[]).find(p=>p.orbId===key):(frame.coins||[]).find(p=>p.key===key);
      if(!live||![live.x,live.y,live.z].every(finite)||Math.hypot(live.x-e.x,live.y-e.y,live.z-e.z)>.18||
         (q.kind==='orb'&&live.session!==session)||live.supply?.receiptId!==q.receiptId||live.supply?.batchId!==q.batchId||live.supply?.releaseTick!==e.tick)throw Error('supply release without a live body');
      q.cursor++;q.lastReleaseTick=e.tick;
      if(q.kind==='medals')paid.set(key,Object.freeze({batchId:q.batchId,receiptId:q.receiptId}));
      present({type:'supply-release',session,kind:q.kind,receiptId:q.receiptId,batchId:q.batchId,openTick:q.openTick,releaseTick:e.tick,pieceIds:Object.freeze([key])});
    }
    function releasedMedal(k){return closed?null:paid.get(k)??null;}
    function progress(){return active?Object.freeze({remaining:active.pieceIds.length-active.cursor,kind:active.kind}):null;}
    function drain(){return closed?[]:view.splice(0);}
    function close(){closed=true;active=null;view.length=0;paid.clear();used.clear();}
    return Object.freeze({reserve,track,releasedMedal,progress,drain,close});
  }
  return Object.freeze({create});
});
