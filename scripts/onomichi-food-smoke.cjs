const waitForSaveCore=require('./save-admission-ready.cjs');
// Offline Chromium smoke for the public home → food store → kitchen paths.
// Build the game first. FOOD_HTML may point to a pinned integration build;
// FOOD_CASE=new|legacy isolates a case. Optional FOOD_SHOTS saves player views.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const html=path.resolve(process.env.FOOD_HTML||path.join(__dirname,'..','index.html'));
const shots=process.env.FOOD_SHOTS;
const only=process.env.FOOD_CASE;
assert.ok(!only||['new','legacy'].includes(only),'FOOD_CASE must be new or legacy');
if(shots) fs.mkdirSync(shots,{recursive:true});
const base='http://localhost/';
const storyKey='junchan_gamble_rpg_v7', freeKey=storyKey+'::free_life_v1';
const story={version:5,lastSavedAt:70000,day:18,walletYen:54321,junDebt:713000,rpg:{career:'student',prologueSeen:true,timeSlot:0,portDays:{stock:[3,0,2,0]}}};
const prior={version:5,lastSavedAt:80000,gameMode:'free',day:400,walletYen:100000,junDebt:0,rpg:{career:'student',credits:48,timeSlot:0,prologueSeen:true,hp:62,portDays:{stock:[2,0,2,0]},onomichi:{basket:[5,1,2,3,4,0],album:[5,1,2,3,4,0],visits:1}}};
async function open(browser,initial,width=320){
  const context=await browser.newContext({offline:true,viewport:{width,height:850},hasTouch:true,locale:'ja-JP',reducedMotion:'reduce',storageState:{cookies:[],origins:[{origin:'http://localhost',localStorage:Object.entries(initial).map(([name,value])=>({name,value:JSON.stringify(value)}))}]}});
  await context.route('**/*',r=>r.request().url().startsWith(base)&&new URL(r.request().url()).pathname==='/'?r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort());
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))external.push(r.url())});
  page.setDefaultTimeout(10000);
  const get=async()=>{await waitForSaveCore(page);return page.evaluate(()=>{const c=__JUN_CORE,s=c.getSave();
    return {mode:c.mode,day:s.day,cash:s.walletYen,slot:s.rpg.timeSlot,hp:s.rpg.hp,
      basket:s.rpg.onomichi?.basket??[],stock:s.rpg.portDays?.stock??[],food:s.rpg.portDays?.food??null};})};
  const L=id=>page.locator('#'+id);
  const tap=async id=>await L(id).tap();
  const fit=async()=>assert.ok(await page.locator('#subViewBody').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  const route=async()=>{await tap('navWarpBtn');await tap('locHome');await L('port-kitchen').waitFor()};
  const sleep=async()=>{
    await tap('port-home');
    await tap('sleepNextDayBtn');
    await L('morningRiseBtn').waitFor();
    const note=await page.locator('.rpg-ev-body').last().innerText();
    await tap('morningRiseBtn');
    await page.locator('#rpgSubView.open .apt-first-actions').waitFor({state:'visible'});
    await tap('subViewBackBtn');
    return note;
  };
  const purchase=async(k,double=false)=>{
    await tap('port-buy-'+k);
    await L('port-confirm').waitFor();
    const quote=await page.locator('.port-confirm').innerText();
    if(double)await L('port-confirm').evaluate(btn=>{btn.click();btn.click()});
    else await tap('port-confirm');
    return quote;
  };
  const lot=(key,caption)=>page.locator('[data-port-food-lot]').filter({hasText:key}).filter({hasText:caption});
  const lotButton=async(key,caption)=>lot(key,caption).getByRole('button').tap();
  const assertClean=()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[])};
  const snap=async name=>{if(shots)await page.screenshot({path:path.join(shots,name+'-'+width+'.png'),animations:'disabled'});};
  return {context,page,L,get,tap,fit,route,sleep,purchase,lot,lotButton,assertClean,snap};
}
(async()=>{
 const b=await chromium.launch();
 try{
  if(!only||only==='new'){
   const t=await open(b,{[storyKey]:story});
   try{
    await t.page.goto(base+'?mode=free');
    await t.tap('titleNewGameBtn');await t.tap('wakeUpStartBtn');
    await t.tap('port-kitchen');await t.tap('port-store');await t.fit();
    const start=await t.get();
    await t.tap('port-buy-0');assert.deepEqual(await t.get(),start);
    await t.tap('port-cancel');assert.deepEqual(await t.get(),start);
    const quote=await t.purchase(0,true);assert.match(quote,/消費期限.*DAY 2/);
    const once=await t.get();assert.equal(once.cash,start.cash-120);assert.deepEqual(once.stock,[1,0,0,0]);
    await t.purchase(0);await t.purchase(1);await t.purchase(3);
    assert.equal((await t.get()).cash,start.cash-2*120-90-110);
    await t.tap('port-kitchen'); await t.fit();
    assert.match(await t.lot('炊きたてご飯','購入 DAY 1').innerText(),/残り2点/);
    await t.lotButton('わけぎ','購入 DAY 1');
    await t.tap('port-keep-room');
    assert.match(await t.lot('わけぎ','今日まで').innerText(),/常温/);
    const day1=await t.get(), note2=await t.sleep(), day2=await t.get();
    assert.match(note2,/消費期限切れ.*わけぎ/);
    assert.equal(day2.day,2); assert.equal(day2.cash,day1.cash-1000,'only the existing morning charge');
    assert.deepEqual(day2.stock,[2,1,0,0]);assert.deepEqual(day2.food.waste,{day:2,amounts:[0,0,0,1]});
    await t.route();await t.tap('port-kitchen');
    assert.match(await t.lot('炊きたてご飯','購入 DAY 1').innerText(),/今日まで/);
    assert.equal(await t.L('port-cook-1').isDisabled(),true,'expired greens cannot feed a recipe');
    await t.lotButton('炊きたてご飯','購入 DAY 1');
    assert.match(await t.L('port-keep-freeze').innerText(),/DAY 8\b/,'one of two chilled days has elapsed; only seven frozen days remain');
    await t.tap('port-keep-freeze');
    assert.match(await t.lot('炊きたてご飯','購入 DAY 1').innerText(),/DAY 8\b/);
    await t.lotButton('炊きたてご飯','購入 DAY 1');
    await t.tap('port-keep-chill');
    assert.match(await t.lot('炊きたてご飯','購入 DAY 1').innerText(),/DAY 2\b[\s\S]*今日まで/,'the round trip does not restore freshness');
    await t.tap('port-store');await t.purchase(0);await t.purchase(0);
    await t.tap('port-kitchen');
    await t.lotButton('炊きたてご飯','購入 DAY 2');
    await t.tap('port-keep-freeze');
    assert.match(await t.lot('炊きたてご飯','購入 DAY 2').innerText(),/冷凍.*[\s\S]*DAY 15/);
    assert.equal((await t.get()).slot,0);
    await t.snap('food-storage');
    await t.tap('port-cook-0');
    const cooked=await t.get();
    assert.deepEqual(cooked.stock,[3,0,0,0]);
    assert.equal(cooked.food.lots.find(l=>l.kind===0&&l.bought===1).qty,1,'cooking consumes soonest expiry rather than the frozen lot');
    await t.lotButton('炊きたてご飯','購入 DAY 2');
    await t.tap('port-lot-drop');
    assert.match(await t.L('port-drop-warning').innerText(),/元に戻せません.*返金はありません/);
    await t.tap('port-cancel');
    assert.deepEqual(await t.get(),cooked);
    await t.tap('port-lot-drop');
    await t.L('port-drop-confirm').evaluate(btn=>{btn.click();btn.click()});
    const dropped=await t.get();
    assert.equal(dropped.cash,cooked.cash);assert.deepEqual(dropped.stock,[2,0,0,0]);
    const note3=await t.sleep(), day3=await t.get();
    assert.match(note3,/消費期限切れ.*炊きたてご飯/);
    assert.equal(day3.day,3);assert.equal(day3.cash,dropped.cash-1000);
    assert.deepEqual(day3.stock,[1,0,0,0]);assert.equal(day3.food.lots[0].mode,'freeze');
    assert.deepEqual(day3.food.waste,{day:3,amounts:[1,0,0,0]});
    await t.route();await t.tap('port-kitchen');await t.snap('food-expired');
    await t.page.reload();
    assert.deepEqual(await t.get(),day3);
    await t.tap('modeStoryLink');await t.page.waitForURL(u=>!u.searchParams.has('mode'));
    const old=await t.get();
    assert.equal(old.mode,'story');assert.equal(old.day,18);assert.equal(old.cash,54321);assert.equal(old.food,null);assert.deepEqual(old.stock,[3,0,2,0]);
    t.assertClean();
    console.log('FOOD_NEW_OK: Free Life 320px taps, no-charge quote, detached double-confirm guards, three storages, inclusive date, two dawns, FIFO and free re-storage, safe one-unit discard, reload and untouched Story stock');
   }finally{await t.context.close()}
  }
  if(!only||only==='legacy'){
   const t=await open(b,{[freeKey]:prior},390);
   try{
    await t.page.goto(base+'?mode=free');
    await t.tap('titleContinueBtn'); await t.route();await t.tap('port-kitchen');await t.fit();
    const migrated=await t.get();
    assert.deepEqual(migrated.stock,[2,0,2,0]);assert.equal(migrated.food.lots[0].bought,null);
    assert.equal(migrated.food.lots[0].at,400);
    assert.match(await t.lot('炊きたてご飯','以前の在庫').innerText(),/DAY 401/);
    assert.deepEqual(migrated.basket,prior.rpg.onomichi.basket);
    await t.tap('port-cook-2');
    const cooked=await t.get();
    assert.deepEqual(cooked.stock,[2,0,1,0]);assert.deepEqual(cooked.basket,[1,2,3,4,0]);assert.equal(cooked.hp,Math.min(100,migrated.hp+19));
    assert.equal(cooked.slot,migrated.slot);assert.equal(cooked.cash,migrated.cash);
    await t.lotButton('炊きたてご飯','以前の在庫');await t.tap('port-keep-freeze');
    await t.lotButton('炊きたてご飯','以前の在庫');await t.tap('port-keep-chill');
    assert.match(await t.lot('炊きたてご飯','以前の在庫').innerText(),/DAY 401/);
    const data=await t.get();
    await t.page.reload();assert.deepEqual(await t.get(),data);
    t.assertClean();
    console.log('FOOD_LEGACY_OK: Day 400 migrated intact, date is unknown, preserved six-fish basket/oldest fish, no extra cost/time, no freezing age reset, reload');
   }finally{await t.context.close()}
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
