'use strict';
const {instrument}=require('./ticket-real-parent-probe.cjs');
const assert=require('node:assert/strict');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ack=p=>p.evaluate(()=>window.__JUN_TICKET_PROBE.rows());
const snapshot=f=>f.evaluate(()=>({open:document.getElementById('confirm').open,title:document.getElementById('dialogtitle').textContent,detail:document.getElementById('detail').textContent}));
const owner=p=>p.evaluate(()=>structuredClone(window.__JUN_CORE.getSave()));
const a=s=>s.junTradeV1;
const flows=['open','close','cancel'];
// Runner supplies its established native CDP/touch/mouse driver, trusted input
// evidence, owned V5 pairing and foreign-context checks. The supplement only
// changes the diagnostic harness, never product code.
function cases({button,shot,E}){
 return async z=>{
  const {p,f,report,id}=z;
  const kind=id.endsWith('-cancel')?'cancel':id.endsWith('-close')?'close':'open',trace=[];
  let held=null;
  const tap=id=>button(p,f,report,id,36);
  const open=async()=>{
   const base=await owner(p);
   if(kind!=='close'){await f.locator('#pair').selectOption('USD/JPY');await f.locator('#size').selectOption('100');await f.locator('#lev').selectOption('3');}
   if(kind==='close')assert.ok(a(base).position);
   else assert.equal(a(base).position,null);
   await tap(kind==='close'?'close':'long');
   await f.locator('#confirm[open]').waitFor();
   const offer=await snapshot(f);
   assert(offer.open&&offer.detail.length>0);
   const token=id+'-once';await p.evaluate(x=>window.__JUN_TICKET_PROBE.arm(x),token);
   await p.waitForFunction(x=>window.__JUN_TICKET_PROBE.peek()?.token===x,token,{timeout:2500});
   held=await p.evaluate(()=>window.__JUN_TICKET_PROBE.peek());assert(held.ok&&held.kind==='tick');
   const before=await owner(p);assert.equal(a(before).seq,a(base).seq);
   assert.equal(a(before).tick,held.out.tick);assert.equal(a(before).rev,held.out.rev);
   assert.deepEqual(held.owner,held.out);
   // Genuine parent tick saved before native approval; authentic reply still withheld.
   const beforeRows=await ack(p);await tap('approve');
   await f.locator('#dialogtitle').filter({hasText:'価格を更新中…'}).waitFor({timeout:1500});
   assert.equal(a(await owner(p)).seq,a(before).seq);
   const whileHeld=await ack(p);assert.equal(whileHeld.filter(x=>x.event==='request'&&['open','close'].includes(x.kind)).length,beforeRows.filter(x=>x.event==='request'&&['open','close'].includes(x.kind)).length);
   if(kind==='cancel'){await tap('cancelOrder');await f.locator('#confirm').waitFor({state:'hidden'});}
   const originalSeq=a(before).seq;
   await p.evaluate(x=>window.__JUN_TICKET_PROBE.release(x),token);
   held=null;
   if(kind==='cancel'){
    await p.waitForFunction(t=>window.__JUN_CORE.getSave().junTradeV1.tick>t,a(before).tick,{timeout:3000});
    assert.equal((await snapshot(f)).open,false);assert.equal(a(await owner(p)).seq,originalSeq);
    return {offer,before,after:await owner(p),cancelled:true,whileHeld};
   }
   await f.locator('#dialogtitle').filter({hasText:/^更新：/}).waitFor({timeout:1500});
   const refreshed=await snapshot(f);assert(refreshed.open&&refreshed.title!==offer.title);
   assert.equal(a(await owner(p)).seq,originalSeq);
   // Explicit native taps only. Preserve the normal eight-review/12s budget.
   const limit=Date.now()+12000;let done=null;
   for(let i=0;i<8&&Date.now()<limit;i++){
    const shown=await snapshot(f),st=await owner(p);assert.equal(a(st).seq,originalSeq);
    await tap('approve');
    await f.waitForFunction(x=>!document.getElementById('confirm').open||document.getElementById('dialogtitle').textContent!==x.title||document.getElementById('detail').textContent!==x.detail,shown,{timeout:1500});
    const after=await snapshot(f);trace.push({shown,after,ownerBefore:st});
    if(!after.open){
     await p.waitForFunction(seq=>window.__JUN_CORE.getSave().junTradeV1.seq===seq+1,originalSeq,{timeout:2000});
     done=await owner(p);break;
    }
    // An authentic pending tick may show the updating interim title, then a
    // fresh review; it is never permission to retransmit automatically.
    await f.waitForFunction(()=>document.getElementById('dialogtitle').textContent.startsWith('更新：'),null,{timeout:1500});assert.equal(a(await owner(p)).seq,originalSeq);
   }
   assert(done,'8 explicit reviews / 12s exhausted');assert.equal(a(done).journal.at(-1).kind,kind);E.validate(done);
   if(kind==='close')assert.equal(a(done).position,null);else assert.ok(a(done).position);
   return {offer,before,refreshed,whileHeld,after:done,entry:a(done).journal.at(-1),explicitReviews:trace};
  };
  try{
   report.checks.realParentTicket=await open();
   const o=report.checks.realParentTicket;
   if(kind!=='cancel')report.checks.nativeTrades=[{command:kind==='close'?{type:'close'}:{type:'open',pair:'USD/JPY',side:1,size:100,lev:3},tick:o.entry.tick,entry:o.entry,after:o.after}];
   else report.checks.nativeTrades=[];
   const all=await ack(p),heldEvents=all.filter(x=>x.event==='held'),releases=all.filter(x=>x.event==='release');
   assert.equal(heldEvents.length,1);assert.equal(releases.length,1);assert.equal(heldEvents[0].id,releases[0].id);
   assert.deepEqual(heldEvents[0].out,releases[0].out);assert.deepEqual(heldEvents[0].owner,releases[0].owner);
   assert.equal(all.some(x=>x.event==='expiry'),false);
   const tx=all.filter(x=>x.event==='request'&&['open','close'].includes(x.kind));
   if(kind==='cancel')assert.equal(tx.length,0);else assert.equal(tx.length,1);
   report.checks.realParentTicket.channelTrace=all;await shot(p,id,'real-parent-native');
  }finally{if(held)await p.evaluate(x=>window.__JUN_TICKET_PROBE.release(x),held.token).catch(()=>{});}
 };
}
module.exports={instrument,cases,flows};

