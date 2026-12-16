// Opt-in offline operation test. Run from a built checkout:
// FREE_OPENING_SHOTS=/tmp/intro-shots node /path/to/free-opening-playwright.cjs
// FREE_OPENING_HTML may point to an alternate built index.html.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const html = path.resolve(process.env.FREE_OPENING_HTML || 'index.html');
const shots = process.env.FREE_OPENING_SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
const origin = 'http://localhost:4179/';
async function run(browser, width, method, mode='free') {
  const mobile = width === 390;
  const ctx = await browser.newContext({ offline: true, hasTouch: mobile, viewport: {width,height:mobile?844:900},
    reducedMotion: 'reduce', locale: 'ja-JP' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(20000);
  const url=origin+(mode==='free'?'?mode=free':'');
  await page.route('**/*',route=>route.request().url()===url
    ? route.fulfill({path:html,contentType:'text/html; charset=utf-8'}) : route.abort());
  const hit = id => page.locator('#'+id)[mobile?'tap':'click']();
  const snapshot=()=>page.evaluate(()=>{
    const s=window.__JUN_CORE.getSave();
    return {mode:window.__JUN_CORE.mode,day:s.day,clock:s.clockMin,cash:s.walletYen,debt:s.junDebt,
      slot:s.rpg.timeSlot,career:s.rpg.career,hp:s.rpg.hp,avatar:s.avatar,settings:s.settings};
  });
  const photo=async(name,selector)=>{
    if(shots)await page.locator(selector).screenshot({path:path.join(shots,width+'-'+mode+'-'+method+'-'+name+'.png'),
      animations:'disabled'});
  };
  const modal=page.locator('#rpgEventModal.open');
  const title=page.locator('#titleScreen');
  const facility=page.locator('#rpgSubView.open');
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    if(mode==='free'){
      await page.locator('#lifeStartCash').selectOption('100000');
      await page.locator('#lifeStartCareer').selectOption('freeter');
      await photo('title','#titleScreen');
      // Use the existing pre-start wardrobe. No new mandatory setup screen.
      await hit('titleWardrobeBtn');
      await page.locator('[data-prop="hairStyle"][data-val="center"]')[mobile?'tap':'click']();
      await hit('avSaveCloseBtn');
      await title.waitFor({state:'visible'});
      // Title selection state is retained when returning from character creation.
      assert.equal(await page.locator('#lifeStartCash').inputValue(),'100000');
      assert.equal(await page.locator('#lifeStartCareer').inputValue(),'freeter');
    }
    await hit('titleNewGameBtn');
    await modal.waitFor({state:'visible'});
    assert.match(await modal.innerText(),/渡し船の汽笛/);
    const before=await snapshot();
    assert.equal(before.day,1);assert.equal(before.clock,mode==='story'?600:540);assert.equal(before.slot,0);
    if(mode==='story'){
      assert.equal(await page.locator('#wakeUpSkipBtn').count(),0);
      assert.match(await modal.innerText(),/借金100万円は60日目まで/);
      assert.equal(before.debt,1000000);
      await hit('wakeUpStartBtn');await facility.waitFor({state:'visible'});
      assert.deepEqual(await snapshot(),before);
      assert.deepEqual(errors,[]);
      console.log('FREE_OPENING_STORY_UNCHANGED',width);
      return;
    }
    assert.equal(before.cash,100000);assert.equal(before.debt,0);assert.equal(before.career,'freeter');
    assert.equal(before.avatar.hairStyle,'center');
    assert.equal(before.settings.flashLevel,'mild');
    const bounds=await modal.evaluate(box=>{
      const out=[...box.querySelectorAll('#wakeUpStartBtn,#wakeUpSkipBtn')].map(b=>{
        const r=b.getBoundingClientRect();return [r.left,r.right,r.width,r.height];
      });
      return {out,width:window.innerWidth};
    });
    assert.equal(bounds.out.length,2);
    assert.ok(bounds.out.every(([l,r,w,h])=>l>=0&&r<=bounds.width&&w>=44&&h>=44),'two reachable targets');
    await photo('opening','#rpgEventBox');

    if(method==='home'){
      await hit('wakeUpStartBtn');
      await modal.waitFor({state:'detached'});
      await page.locator('#leaveRoomToTownBtn').waitFor({state:'visible'});
      assert.deepEqual(await snapshot(),before);
      await photo('arrival','#rpgSubView');
      await hit('leaveRoomToTownBtn');
      await facility.waitFor({state:'detached'});
    }else{
      // The adapter must not alter preferences on entering the street.
      await page.evaluate(()=>{
        const core=window.__JUN_CORE;
        Object.assign(core.getSave().settings,{sound:false,bgm:false,ambience:false});
      });
      Object.assign(before.settings,{sound:false,bgm:false,ambience:false});
      if(method==='escape')await page.locator('#wakeUpStartBtn').press('Escape');
      else await hit('wakeUpSkipBtn');
      await modal.waitFor({state:'detached'});
      assert.equal(await facility.count(),0);
      assert.equal(await page.evaluate(()=>document.activeElement?.id),'navWarpBtn');
      assert.deepEqual(await snapshot(),before);
    }
    await page.locator('#navWarpBtn').waitFor({state:'visible'});
    await hit('navPhoneBtn');
    await facility.waitFor({state:'visible'});
    await hit('subViewBackBtn');await facility.waitFor({state:'detached'});
    // Reload and resume normally. The initial opening is not a recurring prompt.
    await page.reload();await page.locator('#titleContinueBtn').waitFor({state:'visible'});
    const stored=await snapshot();
    await hit('titleContinueBtn');
    assert.equal(await modal.count(),0);assert.equal(await facility.count(),0);
    assert.deepEqual(await snapshot(),stored);
    assert.equal(stored.avatar.hairStyle,'center');
    assert.equal(stored.day,1);assert.equal(stored.cash,100000);
    assert.deepEqual(errors,[]);
    console.log('FREE_OPENING_BROWSER_OK',width,method);
  }finally{
    await ctx.close();
  }
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  if(!process.env.FREE_OPENING_STORY_ONLY) for(const width of [390,1365]){
   await run(browser,width,'home');
   await run(browser,width,width===390?'skip':'escape');
  }
  await run(browser,390,'home','story');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
