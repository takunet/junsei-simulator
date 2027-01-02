/* Node 24 + Playwright. Two independent game profiles in isolated, offline browsers. */
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const waitForSaveCore=require('./save-admission-ready.cjs');
const html = path.resolve(__dirname,'../index.html');
const base = 'http://localhost/';
const storyKey = 'junchan_gamble_rpg_v7';
const freeKey = storyKey+'::free_life_v1';
const oldStory = {version:5,day:18,walletYen:123456,junDebt:713000,balls:55,totalSpins:18,rpg:{career:'student',credits:48,timeSlot:0,prologueSeen:true}};
async function make(browser,{fallback=false}={}){
  const context=await browser.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await context.route(/^http:\/\/localhost\//,r=>new URL(r.request().url()).pathname==='/'
    ? r.fulfill({path:html,contentType:'text/html; charset=utf-8'})
    : r.abort());
  // The old fallback fixture denied only save keys, leaving other shared
  // localStorage keys writable. R3c intentionally rejects that partial
  // environment. A genuinely private window.name fallback remains supported.
  if(fallback) await context.addInitScript(({kind,slotKey,freeKey})=>{
    if(location.origin!=='http://localhost')return;
    const s=Storage.prototype,local=window.localStorage,originalGet=s.getItem,originalSet=s.setItem,originalRemove=s.removeItem;
    const free=new URLSearchParams(location.search).get('mode')==='free';
    const slotRaw=JSON.stringify({version:1,slots:[null,null,null]});
    if(kind==='partial'&&free)originalSet.call(local,slotKey,slotRaw);
    const probe=window.__fallbackProbe={kind,free,localWrites:0,slotRaw,nativeLocalGet:k=>originalGet.call(local,k),nativeLocks:!!navigator.locks?.request};
    s.getItem=function(k,...args){if((free&&kind==='private'&&this===local)||String(k).includes('gamble_rpg')||String(k).includes('debt_hell_v4'))throw Error('Save storage restricted');return originalGet.call(this,k,...args)};
    s.setItem=function(k,v,...args){if(this===local&&free)probe.localWrites++;if((free&&kind==='private'&&this===local)||String(k).includes('gamble_rpg')||String(k).includes('debt_hell_v4'))throw Error('Save storage restricted');return originalSet.call(this,k,v,...args)};
    s.removeItem=function(k,...args){if(this===local&&free)probe.localWrites++;if((free&&kind==='private'&&this===local)||String(k).includes('gamble_rpg')||String(k).includes('debt_hell_v4'))throw Error('Save storage restricted');return originalRemove.call(this,k,...args)};
    Object.defineProperty(window,'indexedDB',{get:()=>undefined,configurable:true});
    if(free&&kind==='private'){
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('all shared storage denied','SecurityError')},configurable:true});
      Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});
    }
  },{kind:fallback,slotKey:'junsei_manual_save_slots_v1::free_life',freeKey});
  const page=await context.newPage();page.setDefaultTimeout(30000);
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  return {page,context,errors, get:async()=>{await waitForSaveCore(page);return page.evaluate(()=>{
    const c=window.__JUN_CORE,s=c.getSave();
    return {mode:c.mode,day:s.day,wallet:s.walletYen,life:s.gameMode??null,debt:c.getTotalDebt(),career:s.rpg.career,
      storyDeadline:!!document.querySelector('#rpgEventModal.open #dlBankruptBtn')};
  })}};
}
(async()=>{
 const browser=await chromium.launch();
 try {
   const a=await make(browser),p=a.page;
   await a.context.addInitScript(data=>{
     if(!localStorage.getItem('junchan_gamble_rpg_v7'))localStorage.setItem('junchan_gamble_rpg_v7',JSON.stringify(data));
   },oldStory);
   await p.goto(base);
   assert.equal((await a.get()).wallet,oldStory.walletYen);
   await p.tap('#modeFreeLink');
   await p.waitForURL('**/?mode=free');
   const lack=await a.get(); assert.deepEqual(lack,{mode:'free',day:1,wallet:30000,life:'free',debt:0,career:'student',storyDeadline:false});
   await p.selectOption('#lifeStartCash','100000'); await p.selectOption('#lifeStartCareer','regular');
   await p.tap('#titleNewGameBtn'); await p.tap('#wakeUpStartBtn');
   const started=await a.get(); assert.equal(started.wallet,100000);assert.equal(started.career,'regular');assert.equal(started.debt,0);
   await p.tap('#subViewBackBtn');
   await p.locator('#rpgSubView.open').waitFor({state:'detached'});
   await p.tap('#navFinanceBtn');
   await p.tap('#lifeDepositBtn');
   assert.equal((await a.get()).wallet,100000,'quote does not charge');
   await p.tap('#lifeFundsCancelBtn');
   assert.equal((await a.get()).wallet,100000,'cancel does not charge');
   await p.tap('#lifeDepositBtn');
   await p.evaluate(()=>{const b=document.getElementById('lifeFundsCommitBtn');b.click();b.click()});
   assert.equal((await a.get()).wallet,95000,'exactly one ¥5000 transfer');
   assert.equal(await p.evaluate(()=>__JUN_CORE.getSave().lifeSavings),5000);
   await p.tap('#lifeWithdrawBtn');await p.tap('#lifeFundsCommitBtn');
   assert.equal((await a.get()).wallet,100000);
   assert.equal(await p.evaluate(()=>__JUN_CORE.getSave().lifeSavings),0);
   await p.tap('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'detached'});
   await p.evaluate(()=>{
     const c=window.__JUN_CORE,s=c.getSave();
     s.day=58;s.rpg.timeSlot=0;
     s.consumer1Debt=5000;
     for(let i=0;i<13;i++)window.__JUN_RPG.advanceTimeSlot(5,{skipHappening:true});
     if(!c.persist(false)||!c.saveToSlot(1))throw Error('Local profile save failed');
   });
   const long=await a.get();assert.equal(long.day,71);assert.ok(long.debt>=5000);assert.equal(long.storyDeadline,false);
   assert.equal(await p.locator('#rpgDayBadge').textContent().then(t=>t.includes('/60')),false);
   await p.reload();
   assert.equal((await a.get()).day,71);
   await p.tap('#modeStoryLink');
   await p.waitForURL(u=>!u.searchParams.has('mode'));
   assert.deepEqual(await a.get(),{mode:'story',day:18,wallet:123456,life:null,debt:713000,career:'student',storyDeadline:false});
   assert.equal(await p.evaluate(()=>window.__JUN_CORE.getSaveSlots()[0]),null,'manual slots are separated');
   const pair=await p.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k))),[storyKey,freeKey]);
   assert.equal(pair[0].walletYen,oldStory.walletYen);assert.equal(pair[1].day,71);
   await p.evaluate(()=>window.__JUN_CORE.openDrawer('codex'));
   await p.locator('#importFileInput').setInputFiles({name:'free.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pair[1]))});
   await p.waitForFunction(()=>document.getElementById('saveMsg')?.textContent?.includes('生活モードが違います'));
   assert.equal((await a.get()).day,18,'cross-mode import is rejected without replacing Story');
   assert.deepEqual(a.errors,[]);
   await a.context.close();

   const b=await make(browser,{fallback:'private'}),q=b.page;
   await q.goto(base);
   await q.evaluate(()=>{const c=__JUN_CORE;c.getSave().walletYen=78400;c.persist(false)});
   await q.tap('#modeFreeLink');await q.waitForURL('**/?mode=free');await waitForSaveCore(q);
   assert.match(await q.locator('#junFreeOfflineSave').textContent(),/このタブ内のみ/);
   await q.evaluate(()=>{const c=__JUN_CORE;c.getSave().walletYen=64020;c.persist(false)});
   await q.tap('#modeStoryLink');await q.waitForURL(u=>!u.searchParams.has('mode'));
   assert.equal((await b.get()).wallet,78400,'fallback does not cross the profiles');
   await q.tap('#modeFreeLink');await q.waitForURL('**/?mode=free');
   assert.equal((await b.get()).wallet,64020);
   await q.evaluate(()=>{
     const c=__JUN_CORE,s=c.getSave();s.day=85;s.consumer1Debt=33333;s.lifeSavings=15000;c.doBankruptcy();
   });
   const recovered=await b.get();assert.equal(recovered.day,85);assert.equal(recovered.wallet,10000);assert.equal(recovered.debt,0);assert.equal(await q.evaluate(()=>__JUN_CORE.getSave().lifeSavings),0);
   assert.equal((await q.locator('#storyModal.open').count()),0,'free-life recovery does not force an ending');
   assert.equal(await q.evaluate(()=>__JUN_CORE.saveToSlot(1)),false,'private-only manual shared slot denied');
   assert.equal(await q.evaluate(()=>__JUN_CORE.loadFromSlot(1)),false);
   const privateProof=await q.evaluate(()=>({writes:window.__fallbackProbe.localWrites,db:typeof window.indexedDB,locks:typeof navigator.locks,shared:window.__fallbackProbe.nativeLocalGet('junchan_gamble_rpg_v7::free_life_v1'),slot:window.__fallbackProbe.nativeLocalGet('junsei_manual_save_slots_v1::free_life')}));
   assert.deepEqual(privateProof,{writes:0,db:'undefined',locks:'undefined',shared:null,slot:null},'genuinely private-only Free cannot mutate shared records');
   assert.deepEqual(b.errors,[]);
   await b.context.close();

   // The exact formerly partially-denied scope is still tested, but the new
   // safety contract blocks it rather than declaring a private save successful.
   const partial=await make(browser,{fallback:'partial'}),r=partial.page;
   await r.goto(base+'?mode=free');await r.locator('#junFreeSaveBlocked').waitFor();
   const protectedBefore=await r.evaluate(()=>({core:typeof window.__JUN_CORE,writes:window.__fallbackProbe.localWrites,free:window.__fallbackProbe.nativeLocalGet('junchan_gamble_rpg_v7::free_life_v1'),slot:window.__fallbackProbe.nativeLocalGet('junsei_manual_save_slots_v1::free_life'),seed:window.__fallbackProbe.slotRaw,nativeLocks:window.__fallbackProbe.nativeLocks}));
   assert.deepEqual(protectedBefore,{core:'undefined',writes:0,free:null,slot:protectedBefore.seed,seed:protectedBefore.seed,nativeLocks:true});
   assert.equal(protectedBefore.seed,JSON.stringify({version:1,slots:[null,null,null]}));
   await r.waitForTimeout(2700);assert.equal(await r.evaluate(()=>window.__fallbackProbe.localWrites),0);assert.equal(await r.evaluate(()=>window.__fallbackProbe.nativeLocalGet('junchan_gamble_rpg_v7::free_life_v1')),null);assert.equal(await r.locator('#ferrySodaReceipt').count()===0||!(await r.locator('#ferrySodaReceipt').isVisible()),true);
   assert.deepEqual(partial.errors,[]);await partial.context.close();
   console.log('FREE_LIFE_OK: independent old/new profiles, different cash/career, day 71, mode-safe import, slots, genuine private window-name fallback/recovery, partial storage protection');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
