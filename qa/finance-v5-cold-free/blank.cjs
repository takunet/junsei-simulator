'use strict';const assert=require('node:assert/strict');
module.exports=async function({tag,p,url,funs,fixt,gameRoot,report}){
 const {F,seed,foreign,fullFinance}=funs,isLinked=tag==='empty-idb-linked',nil=tag==='empty-cold';let s=structuredClone(fixt);
 s.rpg.onomichi={basket:[2,4],album:[2,4],visits:6,fed:2};s.rpg.campus={graduatedOn:372};s.rpg.credits=50;
 if(isLinked){const E=require(gameRoot+'/on/src/jun-finance-lifecycle-engine.js');s=E.create(s,391,'1234567890abcdef01234567');s=E.apply(s,E.token(s.junTradeV1),{type:'deposit',amount:20000});s=E.apply(s,E.token(s.junTradeV1),{type:'open',pair:'EUR/USD',side:1,size:100,lev:10});Object.assign(s,{freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Date.now(),lastSavedAt:987654});}
 await seed(p,s);const side=await foreign(p);
 await p.evaluate(async({F,nil})=>{for(const st of [localStorage,sessionStorage])for(const k of [F,F+'::backup'])st.removeItem(k);window.name='';if(nil)await new Promise((ok,no)=>{const q=indexedDB.open('JunchanAutoSaveDB');q.onsuccess=()=>{const db=q.result,t=db.transaction('saves','readwrite');t.objectStore('saves').delete(F);t.objectStore('saves').delete(F+'::backup');t.oncomplete=()=>{db.close();ok()};t.onerror=()=>no(t.error)}})}, {F,nil});
 await p.addInitScript(()=>{let go;const latch=new Promise(r=>go=r);window.__releaseFreeReading=go;const n=navigator.locks.request.bind(navigator.locks);navigator.locks.request=(...args)=>String(args[0]).startsWith('junsei.free.save.')?latch.then(()=>n(...args)):n(...args)});
 await p.goto(url,{waitUntil:'load'});
 const immediate=await p.evaluate(F=>({mode:__JUN_CORE.mode,wallet:__JUN_CORE.getSave().walletYen,fish:__JUN_CORE.getSave().rpg?.onomichi?.basket||[],financial:!!__JUN_CORE.getSave().junTradeV1,head:localStorage.getItem(F),backup:localStorage.getItem(F+'::backup')}),F);
 assert.equal(immediate.mode,'free');assert.deepEqual(immediate.fish,[]);assert.equal(immediate.financial,false);assert.equal(immediate.head,null);assert.equal(immediate.backup,null);
 assert.equal(await p.evaluate(()=>__JUN_CORE.saveToSlot(1)),false);
 await p.evaluate(()=>__releaseFreeReading());if(!nil){await p.waitForFunction(day=>__JUN_CORE.getSave().day===day,s.day);const x=await p.evaluate(()=>structuredClone(__JUN_CORE.getSave()));assert.equal(x.walletYen,s.walletYen);assert.equal(x.rpg.campus.graduatedOn,372);assert.equal(x.rpg.credits,50);assert.deepEqual(x.rpg.onomichi.basket,[2,4]);if(isLinked){assert.deepEqual(fullFinance(x),fullFinance(s));assert.equal(x.junTradeV1.position.pair,'EUR/USD')}}
 else{await p.waitForFunction(()=>navigator.locks.query().then(v=>v.held.some(x=>x.name.startsWith('junsei.free.save.'))));const orig=await p.evaluate(()=>__JUN_CORE.getSave().walletYen);assert.equal(orig,immediate.wallet);assert.equal(await p.evaluate(()=>!!__JUN_CORE.getSave().junTradeV1),false)}
 assert.deepEqual(await foreign(p),side);report.evidence={nativeCoreImmediatelyUsable:true,heldLeaseUntilVerified:true,noSynchronousHead:true,postRead:isLinked?'restored DB-only position and wallet':nil?'fresh untouched wallet':'restored fish, university and wallet from DB only',storyAndOtherLedgerUnchanged:true};
}
