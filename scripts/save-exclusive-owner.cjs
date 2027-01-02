'use strict';
// R3c intentional contract: one writable Free tab; peers are viewers until the
// owner releases. Historical save-cross-tab.cjs is not changed or re-labelled.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const key='junchan_gamble_rpg_v7::free_life_v1',backup=key+'::backup',lock='junsei.free.save.v1:'+key,story='junchan_gamble_rpg_v7',origin='http://localhost';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),oldSHA='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065';
const norm=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const body=x=>{const y=JSON.parse(JSON.stringify(x));delete y.lastSavedAt;return norm(y)};
const account=(s,c,b,l)=>{assert.equal(s?.walletYen,c);assert.equal(!!s?.rpg?.islandLemonSoda,b);assert.equal((s?.cashLedger||[]).filter(v=>v.delta===-180).length,l)};
const historical=()=>{const old=fs.readFileSync(path.join(__dirname,'save-cross-tab.cjs'));assert.equal(sha(old),oldSHA);assert.ok(old.toString().split('\n')[34].includes('assert.equal(paid.shared.cash,paid.live.cash)'));};
async function verifySaveExclusiveOwner(browser,width=390,height=844){
 historical();
 const file=process.argv[2]&&require.main===module?process.argv[2]:path.join(__dirname,'../index.html'),html=fs.readFileSync(file);
 const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[],external=[],failed=[];
 await c.addInitScript(()=>{if(location.origin!=='http://localhost')return;const draw=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...rest){return /webgl/i.test(kind)?null:draw.call(this,kind,...rest)};
  const local=window.localStorage,shared=k=>/^(junchan_gamble_rpg_v7|junsei_manual_save_slots_v1|dopamine_pachinko_debt_hell_v4)/.test(String(k)),probe=window.__saveOwnerProof={localWrites:0,idbWrites:0},s=Storage.prototype,set=s.setItem,remove=s.removeItem,clear=s.clear;
  s.setItem=function(k,v){if(this===local&&shared(k))probe.localWrites++;return set.apply(this,arguments)};s.removeItem=function(k){if(this===local&&shared(k))probe.localWrites++;return remove.apply(this,arguments)};s.clear=function(){if(this===local)probe.localWrites++;return clear.apply(this,arguments)};
  const st=IDBObjectStore.prototype,put=st.put,del=st.delete,cl=st.clear;st.put=function(v,k){if(this.transaction.db.name==='JunchanAutoSaveDB'&&shared(k))probe.idbWrites++;return put.apply(this,arguments)};st.delete=function(k){if(this.transaction.db.name==='JunchanAutoSaveDB'&&shared(k))probe.idbWrites++;return del.apply(this,arguments)};st.clear=function(){if(this.transaction.db.name==='JunchanAutoSaveDB')probe.idbWrites++;return cl.apply(this,arguments)}
 });
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.push(u.href);return r.abort()}if(u.pathname==='/__owner-observer/')return r.fulfill({body:'<!doctype html><title>read-only observer</title>',contentType:'text/html'});return r.fulfill({body:html,contentType:'text/html; charset=utf-8'})});
 c.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>failed.push(r.failure()?.errorText))});
 const app=origin+'/?mode=free',hit=(p,id)=>width<768?p.locator('#'+id).tap():p.locator('#'+id).click();
 const ready=p=>p.waitForFunction(()=>window.__JUN_CORE?.mode==='free'&&!document.getElementById('junFreeSaveAdmission'),null,{timeout:16000});
 const boot=async(p,created=false,navigate=true)=>{p.setDefaultTimeout(16000);if(navigate)await p.goto(app);await ready(p);await hit(p,created?'titleNewGameBtn':'titleContinueBtn');for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await p.locator('#'+id).isVisible())await hit(p,id);if(await p.locator('#rpgSubView.open').isVisible())await hit(p,'subViewBackBtn')};
 // Original line35 is an immediate synchronous live+local observation.
 const snap=p=>p.evaluate(k=>({live:JSON.parse(JSON.stringify(window.__JUN_CORE.getSave())),shared:JSON.parse(localStorage.getItem(k))}),key);
 const locks=p=>p.evaluate(async name=>(await navigator.locks.query()).held.filter(x=>x.name===name),lock);
 const holder=async p=>{const held=await locks(p);assert.equal(held.length,1);assert.equal(held[0].mode,'exclusive');return held[0].clientId};
 const spectator=async(p,navigate=true)=>{if(navigate)await p.goto(app);await p.locator('#junFreeSaveBlocked').waitFor();await p.locator('#junFreeReadOnlySnapshot').waitFor();assert.equal(await p.evaluate(()=>typeof window.__JUN_CORE),'undefined');assert.deepEqual(await p.evaluate(()=>window.__saveOwnerProof),{localWrites:0,idbWrites:0});const button=p.locator('#junFreeSaveBlocked').getByRole('button',{name:/操作を引き継ぐ/});const r=await button.boundingBox();assert.ok(r&&r.height>=44&&r.x>=0&&r.x+r.width<=width+1);return button};
 const all8=async p=>{
  const until=Date.now()+10000;let m;
  while(Date.now()<until){
   m=await p.evaluate(async ({key,backup})=>{
    const live=JSON.parse(JSON.stringify(window.__JUN_CORE.getSave())),ls=localStorage.getItem(key),lb=localStorage.getItem(backup),ss=sessionStorage.getItem(key),sb=sessionStorage.getItem(backup);
    const prefix='__JUN_PROFILES_V1__:';let f=null;if(window.name.startsWith(prefix))f=JSON.parse(window.name.slice(prefix.length)).free;
    const idb=await new Promise((resolve,reject)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('saves','readonly'),s=tx.objectStore('saves'),a=s.get(key),b=s.get(backup);tx.oncomplete=()=>{db.close();resolve([a.result??null,b.result??null])};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error)}}});
    return {live,heads:[ls,ss,f?.latest,idb[0]],backs:[lb,sb,f?.backup,idb[1]]};
   },{key,backup});
   if(m.heads.every(v=>typeof v==='string'&&v===m.heads[0])&&m.backs.every(v=>typeof v==='string'&&v===m.backs[0])&&body(JSON.parse(m.heads[0]))===body(m.live)){
    const h=JSON.parse(m.heads[0]),g=JSON.parse(m.backs[0]);assert.equal(h.version,5);assert.equal(h.freeSaveHeadVersion,1);assert.deepEqual(Object.keys(g).sort(),['format','previousFreeV5','version']);assert.equal(g.version,6);assert.equal(g.format,'junsei:linked-free:previous-v5:1');assert.ok(typeof g.previousFreeV5==='string');const prev=JSON.parse(g.previousFreeV5);assert.equal(prev.version,5);assert.ok(prev.lastSavedAt>0&&prev.lastSavedAt<h.lastSavedAt);return h
   }
   await p.waitForTimeout(100)
  }assert.fail('exact four Free heads and four prior backups did not settle')
 };
 try{
  const a=await c.newPage();await boot(a,true);const h=await holder(a),baseline=await snap(a);account(baseline.live,30000,false,0);
  const b=await c.newPage();await spectator(b);assert.equal(await holder(b),h);await b.reload();await spectator(b,false);assert.equal(await holder(b),h);assert.equal(await a.evaluate(()=>window.__JUN_CORE.persist(false)),true,'owner stays writable while viewer reloads');
  if(process.env.SAVE_GUARD_SHOT&&width===320)await b.screenshot({path:process.env.SAVE_GUARD_SHOT,animations:'disabled'});
  await b.evaluate(k=>{window.__exclusiveNativeEvents=[];window.addEventListener('storage',e=>{if(e.key===k)window.__exclusiveNativeEvents.push({trusted:e.isTrusted,raw:e.newValue})})},key);
  for(const id of ['navWarpBtn','locQuay','quayFerry'])await hit(a,id);for(let i=0;i<4;i++)await hit(a,'ferryPrimary');await hit(a,'ferrySecondary');await hit(a,'ferrySecondary');await a.locator('.ferry-local[data-phase="shop"]').waitFor();await hit(a,'ferryPrimary');await hit(a,'ferrySodaQuote');await hit(a,'ferrySodaCarry');
  await a.locator('#ferrySodaReceipt').getByText(/持ち物に1本入れました/).waitFor();
  const paid=await snap(a);account(paid.live,baseline.live.walletYen-180,true,1);account(paid.shared,paid.live.walletYen,true,1);assert.equal(paid.shared.walletYen,paid.live.walletYen);
  await b.waitForFunction(c=>window.__exclusiveNativeEvents.some(e=>e.trusted&&JSON.parse(e.raw).walletYen===c&&JSON.parse(e.raw).rpg.islandLemonSoda===true&&(JSON.parse(e.raw).cashLedger||[]).filter(x=>x.delta===-180).length===1),paid.live.walletYen);
  assert.equal(await b.evaluate(()=>typeof window.__JUN_CORE),'undefined');assert.deepEqual(await b.evaluate(()=>window.__saveOwnerProof),{localWrites:0,idbWrites:0});account(await all8(a),paid.live.walletYen,true,1);
  // Cross the original 2.5s autosave interval while the viewer is still open.
  await b.waitForTimeout(2700);assert.equal(await b.evaluate(()=>typeof window.__JUN_CORE),'undefined');assert.deepEqual(await b.evaluate(()=>window.__saveOwnerProof),{localWrites:0,idbWrites:0});account((await snap(a)).shared,paid.live.walletYen,true,1);
  await a.goto(origin+'/__owner-observer/');await b.waitForFunction(async n=>!(await navigator.locks.query()).held.some(x=>x.name===n),lock,{timeout:16000});
  await b.locator('#junFreeSaveBlocked').getByRole('button',{name:/操作を引き継ぐ/}).click();await boot(b,false,false);assert.notEqual(await holder(b),h);const resumed=await snap(b);account(resumed.live,paid.live.walletYen,true,1);account(resumed.shared,paid.live.walletYen,true,1);account(await all8(b),paid.live.walletYen,true,1);
  const third=await c.newPage();await spectator(third);assert.equal(await holder(third),await holder(b));
  const s=await c.newPage();await s.goto(origin+'/?mode=story');await s.waitForFunction(()=>window.__JUN_CORE?.mode==='story');const storySaved=await s.evaluate(()=>{const re=window.__JUN_CORE.persist(false);return {re,mode:window.__JUN_CORE.mode,live:JSON.parse(JSON.stringify(window.__JUN_CORE.getSave())),shared:JSON.parse(localStorage.getItem('junchan_gamble_rpg_v7'))}});assert.equal(storySaved.re,true);assert.equal(storySaved.mode,'story');assert.equal(body(storySaved.live),body(storySaved.shared));account(await all8(b),paid.live.walletYen,true,1);
  assert.equal(await b.evaluate(()=>window.__JUN_CORE.saveToSlot(1)),true);assert.equal(await b.evaluate(()=>window.__JUN_CORE.getSaveSlots()[0].walletYen),paid.live.walletYen);
  assert.equal(await b.evaluate(()=>{const c=window.__JUN_CORE;return c.setSave({...c.getSave(),walletYen:31000})}),true);assert.equal(await b.evaluate(()=>window.__JUN_CORE.loadFromSlot(1)),true);account((await snap(b)).live,paid.live.walletYen,true,1);assert.equal(await b.evaluate(()=>window.__JUN_CORE.deleteSaveSlot(1)),true);
  await b.evaluate(()=>window.__JUN_CORE.openDrawer('codex'));await b.locator('#saveCodeBox').fill(await b.evaluate(()=>JSON.stringify({...window.__JUN_CORE.getSave(),walletYen:31000})));await b.locator('#loadCodeBtn').click();await b.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).walletYen===31000,key);assert.equal((await snap(b)).live.walletYen,31000);await b.evaluate(()=>window.__JUN_CORE.closeDrawer());
  assert.equal(await b.evaluate(()=>window.__JUN_CORE.resetKeepMeta({cash:30000,career:'student'})),true);assert.equal((await snap(b)).shared.walletYen,30000);assert.equal((await snap(b)).live.walletYen,30000);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(failed,[]);console.log('SAVE_EXCLUSIVE_OWNER_OK',JSON.stringify({width,height,before:baseline.live.walletYen,paid:paid.live.walletYen,restored:resumed.live.walletYen,secondCore:false,thirdCore:false,oldOriginalUnchanged:true}));
 }finally{await c.close()}
}
module.exports=verifySaveExclusiveOwner;
if(require.main===module)(async()=>{const {chromium}=require('playwright'),b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROME||undefined,args:['--disable-dev-shm-usage']});try{const view=[[320,568],[360,740],[390,844],[430,932],[768,900],[1365,900]],requested=(process.env.SAVE_TEST_WIDTHS||'390').split(',').map(Number);for(const [w,h]of view.filter(([w])=>requested.includes(w)))await verifySaveExclusiveOwner(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
