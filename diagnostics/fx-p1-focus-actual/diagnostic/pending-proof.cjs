'use strict';
const A=require('node:assert/strict');
function settledPending(E,s){
 const z=s.junTradeV1;
 A.deepEqual(E.validate(s),z,'actual saved account must pass formal engine contract');
 const native=z.v===6?z.nativeMarketVersion:z.v;
 A.ok([2,3,4,5].includes(native),'unrecognized native account version');
 const owns=Object.hasOwn(z,'pending'),start=Object.hasOwn(z,'orderStart');
 if(native===5){
  A.ok(owns&&start,'native5 requires reservation keys');
  A.equal(z.pending,null,'native5 no reservation must own null');
  A.ok(Number.isSafeInteger(z.orderStart)&&z.orderStart>=1);
 }else{
  A.equal(owns,false,'native2–4 must not own pending');
  A.equal(start,false,'native2–4 must not own orderStart');
 }
 A.equal(z.position,null,'position must be closed');
 return {native,ownPending:owns,ownOrderStart:start,pendingNull:native===5,validatedByEngine:true};
}
module.exports={settledPending};
