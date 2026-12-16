const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [[320, 680], [1365, 900]]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.context().setOffline(true);
      await page.route('http://localhost/', route => route.fulfill({
        path: path.resolve(__dirname, '../index.html'), contentType: 'text/html; charset=utf-8'
      }));
      await page.goto('http://localhost/');
      await page.locator('#titleNewGameBtn').click();
      await page.locator('#wakeUpStartBtn').click();
      await page.locator('#homeQuay').waitFor();
      await page.locator('#subViewBackBtn').click();
      await page.locator('#navPhoneBtn').click();
      await page.locator('#phoneMapBtn').click();
      const view = page.locator('.onomichi-map');
      await view.waitFor();
      assert.equal(await view.locator('.om-pin').count(), 12);
      assert.equal(await view.locator('.om-current').count(), 1);
      const horizontalFit = await view.evaluate(el => el.scrollWidth <= el.clientWidth + 2);
      assert.equal(horizontalFit, true, 'map fits at width ' + width);
      const funds = () => page.evaluate(() => {
        const s = window.__JUN_CORE.getSave();
        return [s.walletYen, s.day, s.rpg.timeSlot];
      });
      const before = await funds();
      const pin = view.locator('.om-pin[data-place="locQuay"]');
      const row = view.locator('.om-index [data-place="locQuay"]');
      await pin.click();
      assert.equal(await row.getAttribute('aria-pressed'), 'true');
      assert.match(await view.locator('.om-name').textContent(), /海岸通り/);
      await view.locator('.om-route').click();
      await page.locator('#quayFishing').waitFor();
      assert.deepEqual(await funds(), before, 'map travel should not change existing travel price or time');
      assert.deepEqual(errors, []);
      await page.close();
    }
    const fallback = await browser.newPage({viewport:{width:390,height:820},hasTouch:true});
    const fallbackErrors = [];
    fallback.on('pageerror', e => fallbackErrors.push(e.message));
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
        return /webgl/i.test(kind) ? null : original.call(this, kind, ...args);
      };
    });
    await fallback.context().setOffline(true);
    await fallback.route('http://localhost/', route => route.fulfill({
      path: path.resolve(__dirname, '../index.html'), contentType:'text/html; charset=utf-8'
    }));
    await fallback.goto('http://localhost/');
    await fallback.locator('#titleNewGameBtn').click();
    await fallback.locator('#wakeUpStartBtn').click();
    await fallback.locator('#homeQuay').waitFor();
    await fallback.locator('#subViewBackBtn').click();
    await fallback.locator('#omFallbackMapBtn').click();
    assert.equal(await fallback.locator('.om-current').count(),0,'no false precise position in scenic fallback');
    await fallback.locator('.om-index [data-place="locQuay"]').click();
    await fallback.locator('.om-route').click();
    await fallback.locator('#quayFishing').waitFor();
    assert.deepEqual(fallbackErrors,[]);
    await fallback.close();
    console.log('ONOMICHI_MAP_OK');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
