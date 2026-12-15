const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async()=>{
  const browser=await chromium.launch();
  try{
    const width=Number(process.env.WIDTH||360);
    const page=await browser.newPage({viewport:{width,height:800},hasTouch:true,ignoreHTTPSErrors:true});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    if(!process.argv[2]){
      await page.context().setOffline(true);
      await page.route('http://localhost/',route=>route.fulfill({path:require.resolve('../index.html'),contentType:'text/html'}));
    }
    const tap=id=>page.tap('#'+id);
    const snap=async name=>{
      if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+name+width+'.png'});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    };
    const state=()=>page.evaluate(()=>{
      const s=window.__JUN_CORE.getSave();
      return [s.walletYen,s.rpg.hp];
    });
    await page.goto(process.argv[2]||'http://localhost/');
    for(const id of ['titleNewGameBtn','wakeUpStartBtn','subViewBackBtn'])await tap(id);
    await snap('street');
    await tap('navWarpBtn');
    await snap('list');
    await page.tap('.town-filters button:nth-child(3)');
    assert.equal(await page.locator('#locParents').isVisible(),false);
    await page.tap('.town-filters button:nth-child(2)');
    await tap('locParents');
    await page.waitForSelector('#goParentsTrain');
    const [money,hp]=await state();
    await snap('ticket');
    await tap('goParentsTrain');
    await page.waitForSelector('.rail-stops');
    await snap('train');
    await page.waitForSelector('.rail-sign');
    await snap('okayama');
    await page.waitForSelector('#momDinnerBtn');
    await snap('minami');
    assert.deepEqual(await state(),[money-800,hp]);
    await tap('subViewBackBtn');
    await page.waitForSelector('#townEnterDoorBtn.show[data-loc-id="locQuay"]');
    await tap('townEnterDoorBtn');await tap('stationRail');
    await tap('goParentsTrain');await tap('subViewBackBtn');
    await tap('navWarpBtn');await tap('locParents');
    await tap('helpAtStation');await tap('skipRail');
    await page.waitForSelector('#momDinnerBtn');
    assert.deepEqual(await state(),[money-800,hp-26]);
    assert.deepEqual(errors,[]);
    console.log('RAIL_OK',width);
  }finally{await browser.close()}
})();
