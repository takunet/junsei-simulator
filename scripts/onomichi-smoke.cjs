const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,ignoreHTTPSErrors:true});
    const errors=[];
    page.on('pageerror', e=>{errors.push(e.message);console.error(e.message)});
    if(!process.argv[2]){
      await page.context().setOffline(true);
      await page.route('http://localhost/', route=>route.fulfill({path:require.resolve('../index.html'),contentType:'text/html'}));
    }
    page.setDefaultTimeout(60000);
    await page.goto(process.argv[2]||'http://localhost/');
    const tap=id=>page.tap('#'+id);
    const shot=async name=>{
      await page.waitForTimeout(400);
      if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    };
    await shot('title');
    await tap('titleNewGameBtn');await tap('wakeUpStartBtn');
    await page.locator('#homeQuay').waitFor();await shot('flat');
    await tap('homeQuay');await page.locator('#quayFishing').waitFor();await page.locator('#quayQuick summary').tap();await page.locator('#castLine').waitFor();await shot('sea');
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now()+1500));
    for(let i=0;i<2;i++){
      await page.evaluate(()=>document.querySelector('#castLine').click());
      await page.clock.runFor(672);
      await page.evaluate(()=>document.querySelector('#castLine').click());
      assert.equal(await page.evaluate(()=>window.__JUN_CORE.getSave().rpg.onomichi.basket.at(-1)),5);
      if(i===0)await page.evaluate(()=>document.querySelector('#shareFish').click());
    }
    await page.clock.resume();
    await tap('subViewBackBtn');await shot('station');
    await tap('navWarpBtn');await tap('locHome');await tap('cookFish');
    const life=await page.evaluate(()=>window.__JUN_CORE.getSave().rpg.onomichi);
    assert.equal(life.visits,1);assert.equal(life.basket.length,0);assert.deepEqual(life.album,[5]);
    await page.reload();
    await page.locator('#titleContinueBtn').waitFor();
    assert.deepEqual(await page.evaluate(()=>window.__JUN_CORE.getSave().rpg.onomichi),life);
    assert.deepEqual(errors,[]);console.log('ONOMICHI_OK');
  }finally{await browser.close()}
})();
