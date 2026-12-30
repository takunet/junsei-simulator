'use strict';
// Related regression on both exact market/campus products. Uses only actual user UI,
// natural market ticks and read-only snapshots. No seed/time/payout changes.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{snap}=require('./route.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),amount=20000,pair='USD/JPY';
const acct=s=>s.junTradeV1,equity=s=>s.walletYen+s.lifeSavings+acct(s).cash-acct(s).debt;
function valid(E,s){A.equal(s.version,5);A.equal(s.gameMode,'free');A.equal(s.junTradeLinkV1,2);A.ok(Number.isSafeInteger(s.junTradeTickWall)&&s.junTradeTickWall>=0);const a=E.validate(s);A.equal(a.v,6);A.equal(a.marketEpoch.alg,2);A.deepEqual(a.marketEpoch,a.anchor.marketWitness);A.equal(a.marketEpoch.seed,a.seed);A.equal(a.marketEpoch.run,a.run);return a}
const holdFields=['run','seed','seq','cash','debt','funding','realized','position','pending','journal','anchor','nativeMarketVersion','marketEpoch','orderStart'];
function hold(E,a,b,{wallet=true,exactTick=false}={}){
 const x=valid(E,a),y=valid(E,b);for(const k of holdFields)A.deepEqual(x[k],y[k],k);
 if(wallet){A.equal(a.walletYen,b.walletYen);A.equal(a.lifeSavings,b.lifeSavings);A.deepEqual(a.cashLedger,b.cashLedger);}
 A.ok(y.tick>=x.tick);if(exactTick){A.equal(y.tick,x.tick);A.equal(y.rev,x.rev);A.equal(a.junTradeTickWall,b.junTradeTickWall);}
}
function transfer(E,a,b,kind){
 const x=valid(E,a),y=valid(E,b),delta=kind==='deposit'?-amount:amount;
 A.ok(['deposit','withdraw'].includes(kind));A.equal(b.walletYen,a.walletYen+delta);A.equal(a.lifeSavings,b.lifeSavings);A.equal(y.cash,x.cash-delta);A.equal(y.funding,x.funding-delta);A.equal(y.debt,x.debt);A.equal(y.realized,x.realized);A.equal(equity(a),equity(b));A.equal(y.seq,x.seq+1);A.equal(y.journal.at(-1).kind,kind);A.equal(y.journal.at(-1).amount,amount);A.deepEqual(y.journal.slice(0,-1),x.journal);A.deepEqual(b.cashLedger,[...a.cashLedger,{day:b.day,delta,balance:b.walletYen}].slice(-24));A.deepEqual(y.marketEpoch,x.marketEpoch);A.deepEqual(y.position,x.position);A.deepEqual(y.pending,x.pending);
}
function pending(E,a,b){
 const x=valid(E,a),y=valid(E,b),d=y.pending;A.equal(y.nativeMarketVersion,5);A.equal(y.seq,x.seq+1);
 A.ok(d&&d.id===y.seq);A.equal(d.kind,'limit');A.equal(d.intent,'entry');A.equal(d.pair,pair);A.equal(d.side,1);A.equal(d.size,100);A.equal(d.lev,5);A.equal(d.target,1);A.equal(d.expires-d.created,240);A.equal(y.journal.at(-1).kind,'reserve');A.deepEqual(y.journal.slice(0,-1),x.journal);A.deepEqual(y.position,x.position);A.equal(b.walletYen,a.walletYen);A.equal(b.lifeSavings,a.lifeSavings);A.deepEqual(b.cashLedger,a.cashLedger);A.equal(y.cash,x.cash);A.equal(y.debt,x.debt);A.equal(y.funding,x.funding);A.deepEqual(y.marketEpoch,x.marketEpoch);
}
function cancelled(E,a,b){
 const x=valid(E,a),y=valid(E,b);A.ok(x.pending);A.equal(y.pending,null);A.equal(y.seq,x.seq+1);A.equal(y.journal.at(-1).kind,'cancel-reserve');A.equal(y.journal.at(-1).order,x.pending.id);A.deepEqual(y.journal.slice(0,-1),x.journal);A.equal(a.walletYen,b.walletYen);A.equal(a.lifeSavings,b.lifeSavings);A.deepEqual(a.cashLedger,b.cashLedger);A.equal(x.cash,y.cash);A.equal(x.debt,y.debt);A.equal(x.funding,y.funding);A.deepEqual(x.position,y.position);A.deepEqual(x.marketEpoch,y.marketEpoch);
}
function classifies(E,pre,post,streetDelta){
 hold(E,pre,post,{wallet:false,exactTick:true});
 A.equal(post.walletYen-pre.walletYen,streetDelta);A.equal(post.lifeSavings,pre.lifeSavings);
}
function scope(E,p,click,hooks,out,tag){
 const t=async(f,id)=>{const el=f.locator('#'+id);await el.waitFor({state:'visible'});await el.tap()};
 async function open(){
  await click('navFinanceBtn');await p.locator('#repayAllBtn').waitFor({state:'visible'});await click('openJunTradeBtn');
  const el=await p.locator('#junTradeFrame').elementHandle();A.equal(await el.getAttribute('sandbox'),'allow-scripts allow-popups allow-popups-to-escape-sandbox');
  const f=await el.contentFrame();A.ok(f);await f.waitForFunction(()=>/\d/.test(document.getElementById('headWallet')?.textContent||''));
  const geo=await f.evaluate(()=>{let opaque=false;try{void localStorage.length}catch{opaque=true}return {opaque,inner:innerWidth,scroll:document.documentElement.scrollWidth,chart:document.getElementById('chart').getBoundingClientRect().width}});A.ok(geo.opaque&&geo.scroll<=geo.inner+1&&geo.chart>40);return f
 }
 async function close(){
  await click('subViewBackBtn');await p.locator('#junTradeFrame').waitFor({state:'detached'});
  if(await p.locator('#rpgSubView.open').isVisible())await click('subViewBackBtn');
  await p.locator('#rpgSubView.open').waitFor({state:'hidden'});return snap(p)
 }
 async function confirm(f,id){
  await t(f,id);await f.locator('#confirm[open]').waitFor({state:'visible'});
  for(let i=0;i<12;i++){await t(f,'approve');if(!await f.locator('#confirm').isVisible())return;await f.waitForTimeout(90)}
  throw Error('confirmation did not finish '+id)
 }
 async function natural(start,n){await p.waitForFunction(({tick,n})=>window.__JUN_CORE.getSave().junTradeV1?.tick>=tick+n,{tick:start,n},{timeout:20000});return snap(p)}
 async function quote(f){
  await f.locator('#pair').selectOption(pair);
  for(let i=0;i<40;i++){
   const s=await snap(p),a=valid(E,s),v=await f.evaluate(()=>({pair:document.querySelector('#pair').value,bid:document.querySelector('#bid').textContent,ask:document.querySelector('#ask').textContent,mid:document.querySelector('#last').textContent,dockBid:document.querySelector('#dockBid').textContent,dockAsk:document.querySelector('#dockAsk').textContent})),n=await snap(p);
   if(a.rev===acct(n).rev&&v.pair===pair){const q=E.forAccount(a).quote(a.seed,a.tick,pair,a.scenario),fmt=x=>(x/1000).toFixed(3);
    if(v.bid===fmt(q.bid)&&v.ask===fmt(q.ask)&&v.mid===fmt(q.mid)){A.equal(v.dockBid,v.bid);A.equal(v.dockAsk,v.ask);return {tick:a.tick,quote:q,view:v}}}
   await f.waitForTimeout(100);
  }
  throw Error('no canonical held market quote')
 }
 async function picture(label){const name=tag+'-fx-'+label+'.png',b=await p.screenshot({path:path.join(out,name)});return {name,bytes:b.length,sha256:hash(b)}}
 async function enterReserve(f){if(!await f.locator('#reservePanel').evaluate(x=>x.open))await f.locator('#reservePanel summary').tap();await f.locator('#reserveTarget').waitFor({state:'visible'})}
 let origin,closed,proof;
 return {
  before:async()=>{
   origin=await snap(p);A.ok(!origin.junTradeV1,'must create through normal UI; fixture has no FX account');
   const f=await open();await p.waitForFunction(()=>window.__JUN_CORE.getSave().junTradeV1?.v===6,{},{timeout:20000});
   const epochBase=await snap(p),first=valid(E,epochBase);const live=await natural(first.tick,3);hold(E,epochBase,live);A.equal(live.walletYen,origin.walletYen);A.equal(live.lifeSavings,origin.lifeSavings);A.equal(acct(live).cash,0);A.equal(acct(live).seq,0);
   const q0=await quote(f);
   await f.locator('#amount').fill(String(amount));await f.locator('#pocket').selectOption('wallet');const preDeposit=await snap(p);await confirm(f,'deposit');
   await p.waitForFunction(seq=>window.__JUN_CORE.getSave().junTradeV1.seq===seq+1,acct(preDeposit).seq);const deposited=await snap(p);transfer(E,preDeposit,deposited,'deposit');
   await enterReserve(f);await f.locator('#pair').selectOption(pair);await f.locator('#size').selectOption('100');await f.locator('#lev').selectOption('5');await f.locator('#reserveKind').selectOption('limit');await f.locator('#reserveTTL').selectOption('240');await f.locator('#reserveTarget').fill('0.001');
   const preReserve=await snap(p);await confirm(f,'reserveBuy');await p.waitForFunction(seq=>window.__JUN_CORE.getSave().junTradeV1.pending?.id===seq+1,acct(preReserve).seq);
   const registered=await snap(p);pending(E,preReserve,registered);const moving=await natural(acct(registered).tick,3);hold(E,registered,moving);const q1=await quote(f);
   await f.locator('#reserveStatus').waitFor({state:'visible'});const label=await f.locator('#reserveStatus').innerText();A.ok(label.includes('USD/JPY')&&label.includes('0.001')&&label.includes('買い'));
   const reserveImage=await picture('reserved');closed=await close();hold(E,moving,closed);
   const save=await hooks.strictSave(p,'FX-wallet-funded-pending-before-campus',closed);
   proof={origin,epochBase,live,q0,preDeposit,deposited,preReserve,registered,moving,q1,label,reserveImage,closed,save};return proof
  },
  after:async row=>{
   const university=row.route.at(-1).after;classifies(E,closed,university,row.route.reduce((s,x)=>s+x.streetDelta,0));A.deepEqual(await snap(p),university);
   // Exit re-entered campus; existing full V5/backup checks in runRoute proved actual reload.
   await click('subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});A.deepEqual(await snap(p),university);
   const f=await open();await enterReserve(f);const opened=await snap(p);hold(E,university,opened);
   const q2=await quote(f),pendingText=await f.locator('#reserveStatus').innerText();A.ok(pendingText.includes('0.001')&&pendingText.includes('USD/JPY'));
   const preCancel=await snap(p);await confirm(f,'reserveCancel');await p.waitForFunction(x=>window.__JUN_CORE.getSave().junTradeV1.pending===null&&window.__JUN_CORE.getSave().junTradeV1.seq===x+1,acct(preCancel).seq);const canceled=await snap(p);cancelled(E,preCancel,canceled);
   await f.locator('#amount').fill(String(amount));await f.locator('#pocket').selectOption('wallet');const preWithdraw=await snap(p);await confirm(f,'withdraw');await p.waitForFunction(x=>window.__JUN_CORE.getSave().junTradeV1.seq===x+1,acct(preWithdraw).seq);
   const withdrawn=await snap(p);transfer(E,preWithdraw,withdrawn,'withdraw');A.equal(acct(withdrawn).cash,0);A.equal(acct(withdrawn).pending,null);A.equal(withdrawn.walletYen,origin.walletYen+row.route.reduce((s,x)=>s+x.streetDelta,0));const walletImage=await picture('withdrawn');
   const final=await close();hold(E,withdrawn,final);A.deepEqual(final.rpg.campus,university.rpg.campus);A.equal(final.rpg.credits,university.rpg.credits);A.equal(final.rpg.timeSlot,university.rpg.timeSlot);A.equal(final.rpg.hp,university.rpg.hp);
   const finalSave=await hooks.strictSave(p,'FX-cancelled-withdrawn-after-campus',final),finalReload=await hooks.exitAndReload(p,final);A.ok(finalReload.sameBody);await hooks.assertClean(p);
   return {...proof,university,opened,q2,pendingText,preCancel,canceled,preWithdraw,withdrawn,walletImage,final,finalSave,finalReload,scope:'real UI fresh account, naturally advanced V6 then wallet funding and limit pending, campus grade and exact V5 reload, reservation cancelled and funds withdrawn, second exact reload; synthetic game only',allPassed:true}
  }
 }
}
module.exports={scope,hold,transfer,pending,cancelled,classifies,valid,equity,amount};
