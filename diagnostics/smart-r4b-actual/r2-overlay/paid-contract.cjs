'use strict';
const A=require('node:assert/strict');
// The shipped browser validator is always strict, using exactly the same
// realm/engine as the actual save. Node independently replays every event and
// all discrete state/ID partitions. A different floating-point state digest
// remains recorded as a cross-engine portability observation, never ignored
// in browser validation and never used to authorize a save/settlement.
function replay(S,cp){
 const round=S.round.createRound();
 for(const e of cp.events){const at=round.state().ticks;A.ok(Number.isSafeInteger(e.tick)&&e.tick>=at&&e.tick<=cp.tick);round.advanceTicks(e.tick-at);A.equal(round.act(e.kind),true);}
 round.advanceTicks(cp.tick-round.state().ticks);const snapshot=round.snapshot(),state=round.state();
 const a={...snapshot},b={...cp};delete a.stateSHA;delete b.stateSHA;A.deepEqual(a,b,'independent Node event/tick/phase/complete integer-ledger mismatch');
 return {snapshot,state,digest:{browserRecorded:cp.stateSHA,nodeComputed:snapshot.stateSHA,exact:snapshot.stateSHA===cp.stateSHA,discreteExact:true}};
}
async function browserReplay(q,cp){
 const result=await q.p.evaluate(cp=>{const S=window.__JUN_SMART_PHYSICAL_V1;if(!S)throw Error('exact shipped Smart solver unavailable');const r=S.round.resume(cp),snapshot=r.snapshot(),state=r.state();return {snapshot,state,quote:cp.phase==='over'?S.economy.quote(cp):null};},cp);
 A.deepEqual(result.snapshot,cp,'actual Chrome-realm strict checkpoint mismatch');return result;
}
function ledger(S,cp,browser=null){
 const node=replay(S,cp);if(browser)A.deepEqual(browser.snapshot,cp,'browser proof differs from actual checkpoint');const s=browser?browser.state:node.state,l=cp.ledger,ids=Object.values(l.partition).flat();
 A.equal(l.issued,10+s.won,'only physically awarded IDs');A.equal(l.held+l.bank+l.consumed+l.pending,l.issued);A.equal(ids.length,l.issued);A.equal(new Set(ids).size,l.issued);A.deepEqual(ids.slice().sort((x,y)=>x-y),Array.from({length:l.issued},(_,i)=>i+1));A.equal(l.payoutBalls,l.held+l.bank);
 A.equal(l.held,s.tray.stock.length);A.equal(l.bank,s.ids.bank.length);A.equal(l.consumed,s.ids.consumed.length);A.equal(l.pending,s.returns.length);
 A.deepEqual(l.partition.held,s.tray.stock);A.deepEqual(l.partition.bank,s.ids.bank);A.deepEqual(l.partition.pending,s.returns.map(x=>x.viewId));
 A.equal(s.ids.wins.flatMap(x=>x.ids).length,s.won);A.equal(new Set(s.ids.wins.flatMap(x=>x.ids)).size,s.won);
 A.equal(s.ids.wins.reduce((n,x)=>n+S.bellDeck.wells[x.well].prize,0),s.won);
 const returned=s.won-s.pending;
 A.equal(l.held+l.bank+l.consumed,10+returned,'pending return cannot be paid or deposited');
 const view=S.bellTrayView(s);A.equal(view.balls.length+view.covered+(view.feedId?1:0),l.held,'actual returned inventory partitions');
 return {l,s,returned,view,nodeReplay:node.digest,browserStrict:!!browser};
}
function deposit(S,before,after,n,browserBefore=null,browserAfter=null){
 const a=ledger(S,before,browserBefore),b=ledger(S,after,browserAfter),bank=b.l.partition.bank,added=bank.slice(a.l.bank),awardedDuring=b.s.won-a.s.won,returnedDuring=b.returned-a.returned;
 A.deepEqual(bank.slice(0,a.l.bank),a.l.partition.bank);A.equal(added.length,n);A.equal(new Set(added).size,n);A.equal(b.l.consumed,a.l.consumed,'deposit must not fire');A.equal(b.l.held-a.l.held,returnedDuring-n);
 A.equal(b.l.payoutBalls-a.l.payoutBalls,returnedDuring,'bank is one relocation, not fresh award');A.equal(b.l.pending-a.l.pending,awardedDuring-returnedDuring);
 A.ok(added.every(x=>!b.l.partition.held.includes(x)&&!b.l.partition.pending.includes(x)&&!b.l.partition.consumed.includes(x)));
 return {before:a.l,after:b.l,added,awardedDuring,returnedDuring,nodeReplayBefore:a.nodeReplay,nodeReplayAfter:b.nodeReplay,browserStrict:a.browserStrict&&b.browserStrict};
}
function settlement(S,cp,receipt,before,start,after,browser=null){
 const z=ledger(S,cp,browser);A.equal(cp.phase,'over');A.equal(z.l.pending,0);A.equal(z.s.balls.length,0);A.equal(z.s.unresolved,0,'unresolved physical ball on paid settlement');
 const gain=Math.floor(z.l.payoutBalls*3/2),expected=receipt.shots===0?20:gain;
 A.equal(receipt.amount,expected);A.equal(receipt.payoutBalls,z.l.held+z.l.bank);A.equal(receipt.shots,z.l.consumed);A.equal(receipt.cost,20);A.equal(start,before-20);A.equal(after,start+expected);A.equal(receipt.net,expected-20);
 const independent={tariff:'2balls-3medals-v1',kind:receipt.shots===0?'unused_cancel':'played',cost:20,amount:expected,net:expected-20,payoutBalls:z.l.payoutBalls,shots:z.l.consumed,checksum:cp.stateSHA};A.deepEqual(independent,Object.fromEntries(Object.entries(receipt).filter(([k])=>k!=='id')));if(browser)A.deepEqual(browser.quote,independent,'actual strict Chrome quote vs independently recomputed integer payout');
 return {balance:{before,charged:start,settled:after},held:z.l.held,banked:z.l.bank,received:z.returned,pending:0,shots:z.l.consumed,odd:z.l.payoutBalls%2===1,integerConversion:gain,cost:20,payout:expected,unresolved:z.s.unresolved,nodeReplay:z.nodeReplay,browserStrict:z.browserStrict};
}
// Native sound APIs + actual rendered ring/count/DOM tray; these are
// observable presentation timestamps, not microphone recordings.
function sync(observations,cp,solved,{reloaded=false,requireNatural=true}={}){
 let total={bell:0,return:0,deposit:0},paired={bell:0,return:0,deposit:0},maxLag={bell:0,return:0},domRows=0,segments=[];
 for(const o of observations){
  const f=o.syncFrames.filter(x=>Number.isInteger(x.labels.received)),e=o.ev,good=[];
  let prev=null;const returnEdges=[];
  for(const x of f){if(prev!==null&&x.labels.received>prev)returnEdges.push({t:x.t,n:x.labels.received-prev,left:x.labels.received-prev,green:x.rings.some(r=>r.style==='#d2fff0'),received:x.labels.received});prev=x.labels.received;}
  for(const q of e){
   if(!['bell','return','deposit'].includes(q.kind))continue;total[q.kind]++;
   if(q.kind==='deposit'){paired.deposit++;continue;}
   if(q.kind==='bell'){
    const x=f.find(x=>x.t>=q.at-3&&x.t-q.at<=350&&x.rings.some(r=>r.style==='#ffdc78'));
    if(x){paired.bell++;maxLag.bell=Math.max(maxLag.bell,Math.abs(x.t-q.at));good.push({kind:'bell',cue:q.at,paint:x.t,deltaMs:x.t-q.at,ring:x.rings.find(r=>r.style==='#ffdc78')});}
   }else{
    const x=returnEdges.find(x=>x.left&&x.green&&x.t>=q.at-3&&x.t-q.at<=350);
    if(x){x.left--;paired.return++;maxLag.return=Math.max(maxLag.return,Math.abs(x.t-q.at));good.push({kind:'return',cue:q.at,paint:x.t,deltaMs:x.t-q.at,received:x.received});}
   }
  }
  let localDom=0;
  for(const z of o.dom){const match=z.tray?.match(/受け皿 (\d+)球、庫内 (\d+)球、装填 (\d+)球/),p=z.payout?.match(/払い出し待ち (\d+)球、受取累計 (\d+)球/);if(match&&p&&/^\d+$/.test(z.held??'')){A.equal(+match[1]+ +match[2]+ +match[3],+z.held,'actual UI tray/covered/feed count');if(z.pending!==null)A.equal(parseInt(z.pending,10),+p[1],'actual UI pending display');localDom++;}}
  domRows+=localDom;segments.push({cues:e.filter(x=>['bell','return','deposit'].includes(x.kind)).length,renderSamples:f.length,domRows:localDom,good,edges:returnEdges});
 }
 const expected={bell:solved.hits,return:solved.won,deposit:cp.events.filter(x=>x.kind==='deposit').length};
 for(const k of Object.keys(expected)){if(!reloaded)A.equal(total[k],expected[k],'native cue count '+k);else A.ok(total[k]<=expected[k],'no replay duplicate of native '+k);}
 if(requireNatural)A.ok(total.bell>0&&total.return>0,'NATURAL_COVERAGE_MISS no observed native bell/received return');
 A.ok(domRows>0,'actual tray DOM absent');
 // All observed cue-to-drawing pairs are mandatory; absence at a deliberate
 // navigation boundary is reported separately, never a repeated sound.
 A.equal(paired.bell,total.bell,'native capture cue has no corresponding actual pocket highlight');A.equal(paired.return,total.return,'native returned ball cue has no matching green tray arrival/count edge');
 return {total,expected,paired,maxLag,domRows,segments,reloaded,preNavigationUnobserved:{bell:expected.bell-total.bell,return:expected.return-total.return,deposit:expected.deposit-total.deposit}};
}
module.exports={ledger,deposit,settlement,sync,replay,browserReplay};
