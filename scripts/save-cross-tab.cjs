'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const path=require('node:path');
const body=fs.readFileSync(process.argv[2] && require.main===module ? process.argv[2] : path.join(__dirname,'../index.html'));
const key='junchan_gamble_rpg_v7::free_life_v1';
async function verifySaveCrossTab(browser,width=390,height=844){
 const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:'reduce'});
 await c.addInitScript(()=>{const draw=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:draw.call(this,kind,...args);};});
 try{
  await c.route('**/*',r=>new URL(r.request().url()).hostname==='localhost'?r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
  const hit=(p,id)=>width<768?p.locator('#'+id).tap():p.locator('#'+id).click();
  async function boot(p,created=false){p.setDefaultTimeout(16000);await p.goto('http://localhost/?mode=free');
    await hit(p,created?'titleNewGameBtn':'titleContinueBtn');
    for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await p.locator('#'+id).isVisible())await hit(p,id);
    if(await p.locator('#rpgSubView.open').isVisible())await hit(p,'subViewBackBtn');
  }
  const snap=p=>p.evaluate(key=>{
    const s=window.__JUN_CORE.getSave(),json=JSON.parse(localStorage.getItem(key));
    const digest=o=>({cash:o.walletYen,bottle:o.rpg?.islandLemonSoda===true,
      ledger:(o.cashLedger??[]).filter(x=>x.delta===-180).length,stamp:o.lastSavedAt});
    return {live:digest(s),shared:digest(json),warning:document.getElementById('saveToast').textContent};
  },key);
  const a=await c.newPage();await boot(a,true);
  const b=await c.newPage();await boot(b);
  const baseline=await snap(b);
  assert.equal(await a.evaluate(()=>window.__JUN_CORE.persist(false)),true,'opening an equivalent tab does not lock the first tab');
  assert.equal(await b.evaluate(()=>window.__JUN_CORE.persist(false)),true,'timestamp-only progress does not lock the second tab');
  for(const id of ['navWarpBtn','locQuay','quayFerry'])await hit(a,id);
  for(let i=0;i<4;i++)await hit(a,'ferryPrimary');
  await hit(a,'ferrySecondary');await hit(a,'ferrySecondary');await a.locator('.ferry-local[data-phase="shop"]').waitFor();
  await hit(a,'ferryPrimary');await hit(a,'ferrySodaQuote');await hit(a,'ferrySodaCarry');
  await a.locator('#ferrySodaReceipt').getByText(/持ち物に1本入れました/).waitFor();
  const paid=await snap(a);
  assert.equal(paid.live.cash,baseline.live.cash-180);assert.equal(paid.live.bottle,true);
  assert.equal(paid.live.ledger,1);assert.equal(paid.shared.cash,paid.live.cash);assert.equal(paid.shared.bottle,true);
  const stale=await snap(b);assert.equal(stale.live.cash,baseline.live.cash);assert.equal(stale.live.bottle,false);
  await b.waitForFunction(()=>document.getElementById('saveToast').textContent.includes('別のタブで保存'));
  assert.equal(await b.locator('#saveToast').evaluate(el=>{
    const r=el.getBoundingClientRect(),style=getComputedStyle(el);
    return el.parentElement===document.body && style.position==='fixed' &&
      Number(style.zIndex)>Number(getComputedStyle(document.getElementById('rpgShell')).zIndex) &&
      r.width>0 && r.height>0 && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
  }),true,'conflict notice must be readable above the town layer');
  if (process.env.SAVE_GUARD_SHOT && width===320) await b.screenshot({path:process.env.SAVE_GUARD_SHOT,animations:'disabled'});
  assert.equal(await b.evaluate(()=>window.__JUN_CORE.persist(true)),false,'stale manual save is also blocked');
  assert.equal(await b.evaluate(()=>window.__JUN_CORE.resetKeepMeta()),false,'stale title reset cannot pretend to succeed');
  assert.equal(await b.evaluate(()=>window.__JUN_CORE.canReplaceSave()),false);
  if (width===390) {
    await b.evaluate(()=>window.__JUN_CORE.openDrawer('codex'));
    await b.locator('#saveCodeBox').fill(await b.evaluate(()=>JSON.stringify(window.__JUN_CORE.getSave())));
    await b.locator('#loadCodeBtn').click();
    assert.match(await b.locator('#saveMsg').textContent(),/別のタブで保存が進みました/);
    await b.evaluate(()=>window.__JUN_CORE.closeDrawer());
  }
  await a.close();
  await b.waitForTimeout(2700); // cross the real autosave and beforeunload paths
  assert.equal((await snap(b)).shared.cash,paid.live.cash);
  await b.reload();if(await b.locator('#titleContinueBtn').isVisible())await hit(b,'titleContinueBtn');
  let resumed=await snap(b);
  const test=o=>{assert.equal(o.cash,paid.live.cash);assert.equal(o.bottle,true);assert.equal(o.ledger,1);};
  test(resumed.live);test(resumed.shared);
  const third=await c.newPage();await boot(third);const later=await snap(third);test(later.live);test(later.shared);
  const idb=await third.evaluate(key=>new Promise(resolve=>{
    const req=indexedDB.open('JunchanAutoSaveDB',1);
    req.onsuccess=()=>{const r=req.result.transaction('saves').objectStore('saves').get(key);r.onsuccess=()=>{const s=JSON.parse(r.result);resolve({cash:s.walletYen,bottle:s.rpg.islandLemonSoda,ledger:s.cashLedger.filter(x=>x.delta===-180).length});};}
  }),key);test(idb);
  const story=await c.newPage();
  await story.goto('http://localhost/?mode=story');
  assert.equal(await story.evaluate(()=>window.__JUN_CORE.mode),'story');
  assert.equal(await story.evaluate(()=>window.__JUN_CORE.persist(false)),true);
  test((await snap(third)).shared);
  if (width===390) {
    await third.evaluate(()=>window.__JUN_CORE.openDrawer('codex'));
    const source = await third.evaluate(()=>JSON.stringify({...window.__JUN_CORE.getSave(),walletYen:31000}));
    await third.locator('#saveCodeBox').fill(source);
    await third.locator('#loadCodeBtn').click();
    await third.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).walletYen===31000,key);
    assert.equal((await snap(third)).shared.cash,31000,'explicit import in the current tab is preserved');
    assert.equal(await third.evaluate(()=>window.__JUN_CORE.resetKeepMeta({cash:30000,career:'student'})),true);
    assert.equal((await snap(third)).shared.cash,30000,'explicit reset in the current tab is preserved');
  }
  console.log('SAVE_GUARD_OK',JSON.stringify({width,height,before:baseline.live.cash,paid:paid.live.cash,restored:resumed.live.cash,third:later.live.cash,idb}));
 }finally{await c.close()}
}
module.exports=verifySaveCrossTab;
if (require.main===module) (async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROME || undefined,args:['--disable-dev-shm-usage']});
 try {
  const requested=process.env.SAVE_TEST_WIDTHS;
  const sizes=[[320,568],[360,740],[390,844],[430,932],[768,900],[1365,900]];
  for (const [w,h] of sizes.filter(([w])=>(requested||'390').split(',').map(Number).includes(w))) await verifySaveCrossTab(browser,w,h);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
