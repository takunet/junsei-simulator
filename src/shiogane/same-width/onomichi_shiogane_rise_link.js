/* Physical center-lift authority adapter; candidate handshake, never a renderer. */
((root,factory)=>{
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_RISE_LINK=api;
})(globalThis,()=>{
  'use strict';
  const MAX_TOWERS=3,MAX_PIECES=1000,SLOTS=6;
  const id=x=>typeof x==='string'&&/^[A-Za-z0-9:_-]{1,64}$/.test(x);
  const i=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
  const exact=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((k,j)=>k===b[j]);
  const manifest=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((p,j)=>p?.amount===1&&p.medalId===b[j]);
  const response=(ok,reason)=>({ok,...reason?{reason}:{}});
  function create({session,commit,knownMedal,arrived,makeManifest}={}){
    if(!id(session)||![commit,knownMedal,arrived,makeManifest].every(f=>typeof f==='function'))throw Error('scoped lift transport required');
    let active=null,closed=false;
    const acceptedIds=new Set();
    function reserve(awards,tick){
      if(closed)return response(false,'closed');
      if(active)return response(false,'busy');
      if(!Array.isArray(awards)||!i(awards.length,1,MAX_TOWERS)||!i(tick,0,Number.MAX_SAFE_INTEGER))return response(false,'invalid-rising-group');
      const awardId=awards[0]?.roundId;
      if(!id(awardId)||acceptedIds.has(awardId))return response(false,'invalid-rising-round');
      const ids=new Set();
      const group=[];
      for(const [j,p] of awards.entries()){
        if(p.loose||p.roundId!==awardId||p.sequence!==j+1||!id(p.id)||!i(p.medals,1,MAX_PIECES)||
           p.id.length>44||ids.has(p.id)||acceptedIds.has(p.id))return response(false,'invalid-rising-tower');
        ids.add(p.id);
        const m=makeManifest({towerId:p.id,medals:p.medals});
        const keys=m.pieces.map(r=>r.medalId),liftKeys=m.liftLayers.map(q=>q.pieces.map(r=>r.medalId));
        const layers=Math.ceil(p.medals/SLOTS),partial=p.medals%SLOTS||SLOTS;
        if(m.towerId!==p.id||keys.length!==p.medals||new Set(keys).size!==keys.length||keys.some(k=>!id(k)||knownMedal(k))||
           liftKeys.length!==layers||liftKeys[0]?.length!==partial||liftKeys.slice(1).some(q=>q.length!==SLOTS)||
           new Set(liftKeys.flat()).size!==keys.length||liftKeys.some(q=>q.some(k=>!keys.includes(k))))return response(false,'bad-unit-manifest');
        group.push({towerId:p.id,keys,liftKeys,layers,partial,shown:0,complete:false});
      }
      const towers=group.map(t=>({towerId:t.towerId,pieces:t.keys.map(medalId=>({medalId,amount:1})),
        liftLayers:t.liftKeys.map(r=>r.map(medalId=>({medalId,amount:1}))),
        liftPieces:t.liftKeys.flat().map(medalId=>({medalId,amount:1}))}));
      const ack=commit({session,awardId,towers});
      if(ack?.ok!==true)return response(false,ack?.reason||'unrecognized-reserve-refusal');
      if(ack.status!=='queued'||ack.session!==session||ack.awardId!==awardId||!i(ack.tick,tick,tick+1)||
         !Array.isArray(ack.towers)||ack.towers.length!==group.length||!ack.towers.every((t,j)=>t?.towerId===group[j].towerId&&manifest(t.pieces,group[j].keys)))
        return response(false,'unverified-lift-reservation');
      acceptedIds.add(awardId);for(const t of group)acceptedIds.add(t.towerId);
      active={awardId,group,tick:ack.tick,cursor:0};
      return response(true);
    }
    function track(event,snapshot){
      if(!event||event.session!==session||!['tower-lift-progress','tower-built'].includes(event.type))return;
      const q=active;
      if(!q||event.awardId!==q.awardId||!i(event.tick,q.tick,snapshot.tick))throw Error('unknown lift group');
      const t=q.group[q.cursor];
      if(!t||t.towerId!==event.towerId)throw Error('tower transport must keep group order');
      if(event.type==='tower-lift-progress'){
        if(!['raising','assembled'].includes(event.phase)||event.totalLayers!==t.layers||
           !i(event.layersSeen,t.shown,Math.min(t.shown+1,t.layers))||
           (event.layersSeen===t.shown+1&&!exact(event.medalIds,t.liftKeys[t.shown]))||event.piecesVisible!==(event.layersSeen===0?0:t.partial+(event.layersSeen-1)*SLOTS))
          throw Error('unverified physical row count');
        t.shown=event.layersSeen;t.phase=event.phase;
        return;
      }
      // The W award is consumed only when its exact registered pieces have
      // finished lifting and physically arrived at the actual moving play deck.
      const physical=(snapshot.towers||[]).find(x=>x.id===t.towerId);
      if(t.shown!==t.layers||t.phase!=='assembled'||event.phase!=='standing'||physical?.phase!=='standing'||
         !manifest(event.pieces,t.keys)||!exact(physical.pieceIds,t.keys))throw Error('missing final stable-body manifest');
      const r=arrived(t.towerId,t.keys);if(r?.ok!==true)throw Error('tower rule refused physical arrival');
      t.complete=true;t.phase='standing';
      if(++q.cursor>=q.group.length)active=null;
    }
    function progress(){
      if(!active||closed)return null;
      const t=active.group[active.cursor];
      return Object.freeze({index:active.cursor+1,total:active.group.length,towerId:t.towerId,
        phase:t.phase??'waiting',layersSeen:t.shown,totalLayers:t.layers,piecesVisible:t.shown?t.partial+(t.shown-1)*SLOTS:0,towerMedals:t.keys.length});
    }
    function close(){closed=true;active=null;acceptedIds.clear();}
    return Object.freeze({reserve,track,progress,close});
  }
  return Object.freeze({create});
});
