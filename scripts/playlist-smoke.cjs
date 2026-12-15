const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:360,height:810},hasTouch:true,ignoreHTTPSErrors:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(90000);
    if (!process.argv[2]) {
      await page.context().setOffline(true);
      await page.route('http://localhost/', r => r.fulfill({path:require.resolve('../index.html'),contentType:'text/html'}));
    }
    await page.goto(process.argv[2] || 'http://localhost/');
    for (const id of ['titleNewGameBtn','wakeUpStartBtn','subViewBackBtn','navWarpBtn','locPachinko']) await page.tap('#'+id);
    const seen = new Set();
    for (const [no,normal,reach,rush] of [
      [101,['M32','M29','M30'],'M21','M01'],
      [102,['M07','M31','M10'],'M25','M03'],
      [103,['M09','M33'],'M08','M01']
    ]) {
      await page.tap('[data-no="'+no+'"]');
      await page.tap('#sitMachineBtn');
      for (const [mode,id] of [
        ...normal.map((id,i)=>[i?'next':'start',id]), ['reach',reach],['rush',rush],
        ['lt','M04'],['bonus','M20'],['ending','M19']
      ]) {
        await page.evaluate(mode=>{
          const sfx=window.__JUN_CORE.sfx;
          if(mode==='next') sfx.activeCustomBgm.stop();
          else if(mode!=='start') sfx.setBgm(mode);
        },mode);
        await page.waitForFunction(id=>{
          const s=window.__JUN_CORE.sfx;
          return s.trackId===id && s.activeCustomBgm.buffer.duration>(id==='M20'?6:13);
        },id);
        seen.add(id);
      }
      await page.tap('#soundToggleBtn');
      assert(await page.evaluate(()=>!window.__JUN_CORE.sfx.activeCustomBgm));
      await page.tap('#soundToggleBtn');
      await page.tap('#pachiFloorBtn');
      await page.waitForTimeout(500);
      assert(await page.evaluate(()=>!window.__JUN_CORE.sfx.activeCustomBgm && !window.__JUN_CORE.sfx.musicRequest));
      console.log(no,'OK');
    }
    assert.equal(seen.size,16);
    assert(await page.evaluate(()=>['S57','S61','S76','S100'].every(id=>window.__JUN_CORE.sfx.samples[id]?.duration>0)));
    assert.deepEqual(errors,[]);
    console.log('PLAYLIST_OK');
  } finally { await browser.close() }
})();
