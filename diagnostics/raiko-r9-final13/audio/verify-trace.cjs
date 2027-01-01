'use strict';
const A=require('node:assert/strict');
function verifyTrace(row,x){
 const q=x.newTrace,legacy=x.oldTrace;A.equal(q.overflow,false);A.deepEqual(q.errors,[]);A.ok(Array.isArray(q.events));A.ok(legacy,'original native buffer ledger not installed');
 A.equal(legacy.overflow,false);
 const trace=q.events,starts=trace.filter(e=>e.kind==='start'),ids=new Set();
 for(const e of starts){A.ok(Number.isFinite(e.at)&&e.at>=0);A.ok(e.stack&&e.route&&Array.isArray(e.chain));A.ok(!ids.has(e.id),'duplicate native start id');ids.add(e.id)}
 for(const c of ['pachiFloorBtn','subViewBackBtn']){
  A.ok(trace.some(e=>e.kind==='trusted-click'&&e.trusted&&e.target===c),c+' actual stage not observed');
  A.ok(trace.some(e=>e.kind==='mark'&&e.label==='before:#'+c)&&trace.some(e=>e.kind==='mark'&&e.label==='after:#'+c),c+' before/after boundary missing')
 }
 const exit=trace.find(e=>e.kind==='trusted-click'&&e.target==='pachiFloorBtn'&&e.trusted),town=trace.find(e=>e.kind==='trusted-click'&&e.target==='subViewBackBtn'&&e.trusted&&e.at>=exit.at);
 A.ok(exit&&town&&exit.at<=town.at&&exit.route.seated===true);A.ok(trace.some(e=>e.kind==='mark'&&e.label==='after:#pachiFloorBtn'&&e.route.seated===false));
 // Old native subset is cross-identified by order/nearby time, tag, duration
 // and seat. Do not classify based on time alone. Keep uncertainty explicit
 // rather than treating an unmatched old event as a new failure or success.
 const used=new Set(),links=[];
 for(const e of legacy.events.filter(e=>e.kind==='start')){
  const plausible=starts.filter(n=>n.tag==='buffer'&&!used.has(n.id)&&n.route.seated===e.seated&&Math.abs((n.bufferDuration??0)-e.duration)<1e-7).map(n=>[Math.abs(n.at-e.at),n]).sort((a,b)=>a[0]-b[0]);
  const hit=plausible[0];A.ok(hit&&hit[0]<=100,'old native event could not be correlated');used.add(hit[1].id);
  links.push({legacyId:e.id,newId:hit[1].id,deltaMs:hit[0],ambiguous:plausible.length>1&&Math.abs(plausible[1][0]-hit[0])<.1,postExit:e.at>=exit.at,method:e.method})
 }
 const post=starts.filter(n=>n.at>=exit.at),ends=post.map(n=>({id:n.id,stop:trace.filter(e=>e.id===n.id&&e.kind==='stop').map(e=>e.at),ended:trace.filter(e=>e.id===n.id&&e.kind==='ended').map(e=>e.at),disconnect:trace.filter(e=>e.id===n.id&&e.kind==='disconnect').map(e=>e.at),lastObservedAt:trace.at(-1).at}));
 return {complete:true,start:exit.at,town:town.at,postSeatBeforeTown:post.filter(e=>e.at<town.at).length,postTown:post.filter(e=>e.at>=town.at).length,nativeStarts:starts.length,nativeBuffer:starts.filter(e=>e.tag==='buffer').length,legacyStarts:links.length,legacyPost:links.filter(x=>x.postExit).length,oldLinks:links,postEndEvidence:ends,strictOriginalStatus:row.oldRoute,classificationByFullStacksReviewPending:true}
}
module.exports={verifyTrace};
