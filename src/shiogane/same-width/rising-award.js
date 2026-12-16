/* Geometry-independent paid-in-medals manifest; this module never decides the award. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.JunseiRisingAward=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const MAX_PER_TOWER=1000, MEDALS_PER_LAYER=6;
  const exact=(x,low,high)=>Number.isSafeInteger(x)&&x>=low&&x<=high;
  const key=(v,max)=>typeof v==='string'&&v.length<=max&&/^[A-Za-z0-9:_-]+$/.test(v);
  // Match the independent floor-rise rig's crown order. Complete rings remain slot 0..5.
  const crownSlotOrder=Object.freeze([0,3,1,4,2,5]);
  const ringSlotOrder=Object.freeze([0,1,2,3,4,5]);

  // No upper limit of our own. A lazy allocation avoids huge array/body allocation for safe-integer totals.
  function splitAward(total) {
    if(!exact(total,0,Number.MAX_SAFE_INTEGER)) throw new RangeError('exact settled medal total required');
    const fullTowers=Math.floor(total/MAX_PER_TOWER);
    const remainder=total-fullTowers*MAX_PER_TOWER;
    const towerCount=fullTowers+(remainder>0?1:0);
    const medalsIn=towerNumber=>{
      if(!exact(towerNumber,1,towerCount)) throw new RangeError('tower number out of range');
      return towerNumber<=fullTowers?MAX_PER_TOWER:remainder;
    };
    return Object.freeze({total,fullTowers,remainder,towerCount,medalsIn});
  }

  // Coordinates/material/physics deliberately absent. Stable ID is safe under current physical naming schema.
  function makeTowerManifest({towerId,medals}={}) {
    if(!key(towerId,58)) throw new TypeError('towerId must be 1..58 characters from A-Z/a-z/0-9/:/_/-');
    if(!exact(medals,1,MAX_PER_TOWER)) throw new RangeError('tower medals must be 1..1000');
    const fullLayers=Math.floor(medals/MEDALS_PER_LAYER);
    const topPartial=medals%MEDALS_PER_LAYER;
    const layerCount=fullLayers+(topPartial>0?1:0);
    let nextMedal=0;
    const layersBottomUp=Object.freeze(Array.from({length:layerCount},(_,rowFromBottom)=>{
      const count=rowFromBottom<fullLayers?MEDALS_PER_LAYER:topPartial;
      const liftStep=layerCount-rowFromBottom;
      const slots=count===MEDALS_PER_LAYER?ringSlotOrder:crownSlotOrder.slice(0,count);
      const pieces=Object.freeze(slots.map(slot=>Object.freeze({
        medalId:towerId+':m'+(++nextMedal),amount:1,rowFromBottom,slot,
      })));
      return Object.freeze({rowFromBottom,liftStep,count,partial:count<MEDALS_PER_LAYER,pieces});
    }));
    // Feed the final top row first and add each later one from underneath it.
    const liftLayers=Object.freeze(layersBottomUp.slice().reverse());
    const liftPieces=Object.freeze(liftLayers.flatMap(layer=>layer.pieces));
    // The existing trusted physics receipt expects the bottom/base IDs first, NOT feed order.
    const pieces=Object.freeze(layersBottomUp.flatMap(layer=>layer.pieces)
      .map(({medalId,amount})=>Object.freeze({medalId,amount})));
    return Object.freeze({towerId,medals,fullLayers,topPartial,layerCount,layersBottomUp,liftLayers,liftPieces,pieces});
  }

  function makeAwardManifest({awardKey,total}={}) {
    // 40 + ':'/'t' + a 13 digit index + ':m1000' fits current physics' 64 char limit.
    if(!key(awardKey,40)) throw new TypeError('short, stable authoritative award key required');
    const allocation=splitAward(total);
    function tower(towerNumber) {
      const medals=allocation.medalsIn(towerNumber);
      return makeTowerManifest({towerId:awardKey+':t'+towerNumber,medals});
    }
    return Object.freeze({...allocation,awardKey,tower});
  }

  // Optional policy for the unmodified W engine's current validation limits. This does not
  // change its caps and must be supplied BEFORE it writes the new award's tower ledger.
  // An excessive total is explicitly refused rather than hidden as loose medals or truncated.
  function planForFrozenW({total}={}) {
    const s=splitAward(total);
    if(total>2000) return null;
    const towers=Array.from({length:s.towerCount},(_,i)=>s.medalsIn(i+1));
    return {towers,looseMedals:0};
  }

  return Object.freeze({MAX_PER_TOWER,MEDALS_PER_LAYER,splitAward,makeTowerManifest,makeAwardManifest,planForFrozenW});
});
