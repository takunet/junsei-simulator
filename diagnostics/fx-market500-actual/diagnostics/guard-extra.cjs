'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{prepare}=require('./precondition-old-market.cjs'),Storage=require('./storage-browser.cjs'),{norm,proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs'),{offlineMarket}=require('./offline-proof.cjs');
const a=s=>s.junTradeV1,sleep=ms=>new Promise(r=>setTimeout(r,ms)),action=(M,s,c)=>M.applyReviewed(s,M.token(a(s)),c,c.type==='tick'?null:M.review(s,c)),tick=(M,s)=>action(M,s,{type:'tick'}),linked=s=>({...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567});
function sources(gameRoot){return {E:require(path.join(gameRoot,'on/src/jun-finance-lifecycle-engine.js')),H:require(path.join(gameRoot,'on/src/v5-finance-host.js')),O2:require(path.join(gameRoot,'legacy/src/jun-finance-lifecycle-engine.js')),O3:require('./diagnostic-only-446-engine.js'),T:require('./tape-v4.cjs'),pre:require('./diagnostic-only-pre397-engine.js')}}
function migrationFixture(gameRoot,fixt){const {E,O2,O3,T}=sources(gameRoot),{source,expected}=prepare({tag:'pc-397-500-ster49',old397:O2,old446:O3,candidate:E,tape:T,free:fixt});return {state:linked(source),expected}}
async function heldQuote(E,f,p,pair){
 const fmt=x=>(x/10**E.digits(pair)).toFixed(E.digits(pair));
 for(let i=0;i<65;i++){const x=await p.evaluate(()=>structuredClone(__JUN_CORE.getSave())),z=a(x),d=await f.evaluate(()=>({pair:document.getElementById('pair').value,bid:document.getElementById('bid').textContent,ask:document.getElementById('ask').textContent,mid:document.getElementById('last').textContent,indices:Array.from({length:8},(_,i)=>document.getElementById('mIndexValue'+i).textContent),indexNames:Array.from({length:8},(_,i)=>document.getElementById('mIndexName'+i).textContent),indicesShown:!document.getElementById('marketIndices').hidden&&Array.from({length:8},(_,i)=>['mIndexName'+i,'mIndexValue'+i]).flat().map(id=>document.getElementById(id)).every(e=>!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).display!=='none'),indexHeading:document.querySelector('#marketIndices h3').textContent})),y=await p.evaluate(()=>structuredClone(__JUN_CORE.getSave()));
  if(z.rev===a(y).rev&&d.pair===pair){const v=E.forAccount(z),q=v.quote(z.seed,z.tick,pair,z.scenario),n=v.news(z.seed,z.tick);if(d.bid===fmt(q.bid)&&d.ask===fmt(q.ask)&&d.mid===fmt(q.mid)){A.deepEqual(d.indices,n.indices.map(x=>x.value.toFixed(2)+(x.unit==='%'?'%':'')));A.deepEqual(d.indexNames,n.indices.map(x=>x.name.replace('（ゲーム）','')));A.ok(d.indicesShown&&/ゲーム内/.test(d.indexHeading));return {tick:z.tick,rev:z.rev,revAfter:a(y).rev,quote:q,indices:n.indices,ui:d}}}await sleep(80)}
 throw Error('canonical price or eight indices not rendered')
}
async function extra(args){
 const {tag,width,p,ctx,url,origin,funs,fixt,gameRoot,report,offline}=args,{save,tap,frame,seed,enter,foreign,fullFinance,sameAssets,F}=funs,{E,H,O2,O3,T,pre}=sources(gameRoot),validate=x=>H.validateIntegrated(E,x),observer=await Storage.installOwnerObserver(p,F,report);
 if(tag==='legacy-active'){
  let s=pre.create({...structuredClone(fixt),walletYen:1500000,lifeSavings:220000,cashLedger:[]},391,'123456789012345678901234');s=action(pre,s,{type:'deposit',amount:300000});s=action(pre,s,{type:'scenario',id:pre.SNB_ID});
  const original=a(s).scenario,end=original.armedAt+pre.SNB_WAIT+pre.SNB_RECOVERY;
  while(a(s).tick<end-24)s=tick(pre,s);A.equal(a(s).v,4);const old=linked(s);
  await seed(p,old);const initial=await Storage.initialFixture({p,F,report,expected:old,validate}),other0=await foreign(p);
  await enter(p,url);const f=await frame(p);A.equal(await f.locator('#armSNB').count(),0);const first=await save(p);A.equal(a(first).v,4);A.match(await f.locator('#snbBanner').innerText(),/旧SNB進行/);
  await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.v===6,{},{timeout:60000});const migrated=await save(p);A.equal(a(migrated).marketEpoch.alg,4);A.equal(a(migrated).marketEpoch.since,end);A.deepEqual(a(migrated).scenario,original);A.deepEqual(a(migrated).journal,a(old).journal);A.equal(migrated.walletYen,old.walletYen);A.equal(a(migrated).cash,a(old).cash);A.ok(!await f.locator('#snbBanner').isVisible());
  await tap(p,'subViewBackBtn',width);const strict=await Storage.proveClosedReload({p,F,url,report,observer,initial,save,enter,foreign,foreign0:other0,sameAssets,initialGame:old,validate});
  report.market={oldNativeVersion:4,priorManualScenarioComplete:true,migratedOnce:true,epoch:a(migrated).marketEpoch,raw4OwnerAndReload:true,normalizedV5:strict.reload.normalizedCompleteV5Equal};return
 }
 A.equal(tag,'offline-reload');const {state:old,expected}=migrationFixture(gameRoot,fixt);
 await seed(p,old);const initial=await Storage.initialFixture({p,F,report,expected:old,validate}),other0=await foreign(p);
 await enter(p,url);let f=await frame(p);A.equal(await f.locator('#armSNB').count(),0);
 await p.waitForFunction(b=>{const z=__JUN_CORE.getSave().junTradeV1;return z.tick>=b+4&&z.marketEpoch.extension?.alg===4&&z.marketEpoch.extension?.since===b},expected.boundary,{timeout:65000});
 await f.locator('#pair').selectOption('USD/JPY');const beforeQuote=await heldQuote(E,f,p,'USD/JPY');await tap(p,'subViewBackBtn',width);
 const before=await Storage.stableFour(p,F,report,'before actual origin-off'),saved=JSON.parse(before.raw[0]);validate(saved);A.equal(a(saved).marketEpoch.extension.alg,4);A.equal(a(saved).marketEpoch.extension.since,expected.boundary);
 A.deepEqual(norm(saved),norm(await save(p)));A.deepEqual(await foreign(p),other0);
 const owner=verifyOwnerChain({before:initial,after:before,trace:observer.trace,key:F,validate});report.market500MigrationOwnerProof=owner;A.ok(owner.pass,JSON.stringify(owner.issues));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const outcome=await offlineMarket({p,ctx,url,origin,offline,saved,gameRoot,report,check:async()=>{
  await enter(p,url);const mid=await Storage.stableFour(p,F,report,'true offline reloaded before opening market'),reloaded=await save(p),proof=proveReload({before,after:mid,trace:observer.trace,live:reloaded,key:F,validate});
  report.market500ReloadProof=proof;A.ok(proof.pass&&!observer.malformed.length,JSON.stringify(proof.issues));A.deepEqual(fullFinance(reloaded),fullFinance(saved));
  const child=await frame(p);await child.locator('#pair').selectOption('USD/JPY');const first=await save(p);await p.waitForFunction(t=>__JUN_CORE.getSave().junTradeV1.tick>=t+3,a(first).tick);
  const after=await save(p);let expectedState=structuredClone(saved);while(a(expectedState).tick<a(after).tick)expectedState=tick(E,expectedState);
  A.deepEqual(a(after),a(expectedState));A.equal(after.walletYen,saved.walletYen);A.equal(after.lifeSavings,saved.lifeSavings);A.deepEqual(after.cashLedger,saved.cashLedger);const activeQuote=await heldQuote(E,child,p,'USD/JPY');
  await tap(p,'subViewBackBtn',width);const final=await Storage.stableFour(p,F,report,'offline continued and closed market'),durable=JSON.parse(final.raw[0]);validate(durable);A.deepEqual(norm(durable),norm(await save(p)));
  const continuation=verifyOwnerChain({before:mid,after:final,trace:observer.trace,key:F,validate});report.market500OfflineOwnerProof=continuation;A.ok(continuation.pass,JSON.stringify(continuation.issues));
  A.deepEqual(await foreign(p),other0);sameAssets(old,durable);A.equal(a(durable).marketEpoch.extension.alg,4);A.equal(a(durable).seq,a(saved).seq);A.deepEqual(a(durable).journal,a(saved).journal);A.equal(durable.walletYen,saved.walletYen);A.equal(durable.lifeSavings,saved.lifeSavings);A.equal(a(durable).cash,a(saved).cash);
  return {offlineLiveAdvance:a(after).tick-a(first).tick,offlineQuotesExact:true,reloadedExactV5:true,strictFourRaw:true,activeQuote,saved:fullFinance(saved),durable:fullFinance(durable)}
 }});
 report.market={beforeQuote,old397NativeMigration:true,...outcome,strictFourAndActualOwnerTrace:true};return
}
module.exports=extra;module.exports.migrationFixture=migrationFixture;module.exports.sources=sources;
