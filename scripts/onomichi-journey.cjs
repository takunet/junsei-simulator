// Offline migration and routing through the same controls as the player.
// node scripts/onomichi-journey.cjs [--webkit] [360 1365]
// SHOTS=<directory> saves comparison images. PROFILE=1 adds a short rAF sample.
// Browser timings describe the local machine; they are not hardware benchmarks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const sizes = new Map([[320,640],[360,800],[390,844],[430,932],[768,1024],[1365,900]]);
const args = process.argv.slice(2);
const engine = args.includes('--webkit') ? webkit : chromium;
const widths = args.filter(x => x !== '--webkit').map(Number);
const shots = process.env.SHOTS;
const root = path.resolve(__dirname, '..');
const url = 'http://localhost/';
if (shots) fs.mkdirSync(shots, { recursive:true });

async function journey(browser, width) {
  assert(sizes.has(width), 'Unexpected test width: ' + width);
  const touch = width !== 1365;
  const page = await browser.newPage({
    viewport: { width, height:sizes.get(width) }, hasTouch:touch, locale:'ja-JP',
    offline:engine !== webkit, reducedMotion:width === 320 ? 'reduce' : 'no-preference'
  });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const use = selector => page.locator(selector)[touch ? 'tap' : 'click']();
  const visible = selector => page.locator(selector).waitFor({ state:'visible' });
  const check = async (name, selector) => {
    await visible(selector);
    if (shots) {
      await page.waitForTimeout(450);
      await page.screenshot({path:path.join(shots, name + width + '.png')});
    }
    const layout = await page.evaluate(sel => {
      const el = document.querySelector(sel);
      return {
        documentOverflow: document.documentElement.scrollWidth - innerWidth,
        panelOverflow: el.scrollWidth - el.clientWidth
      };
    }, selector);
    for (const [key, delta] of Object.entries(layout))
      assert(delta <= 2, width + 'px ' + name + ' ' + key + ' by ' + delta + 'px');
  };
  const balances = () => page.evaluate(() => {
    const core = window.__JUN_CORE;
    const s = core.getSave();
    return [s.day, s.rpg.timeSlot, s.walletYen, core.getTotalDebt(), s.totalSpins];
  });
  try {
    // WPE rejects even a fulfilled main document in offline mode. Block every
    // other request as well as using an isolated context with no existing saves.
    await page.route('**/*', route => route.request().url() !== url ? route.abort() : route.fulfill({
      path:path.join(root, 'junsei-simulator.html'), contentType:'text/html; charset=utf-8'
    }));
    await page.goto(url);
    const navMs = await page.evaluate(() => Math.round(performance.now()));
    await check('title', '#titleScreen');
    await use('#titleNewGameBtn');
    await use('#wakeUpStartBtn');
    await visible('#homeQuay');
    await check('flat', '#subViewBody');
    const initial = await balances();
    assert.deepEqual(initial, [1,0,3500,1000000,0]);
    await use('#subViewBackBtn');
    await page.waitForSelector('.map3d-pin:not([hidden])');
    await check('street', '#rpgShell');
    const map = await page.evaluate(() => {
      const gl = document.querySelector('#town3dCanvas').getContext('webgl');
      return {
        gl: !!gl && !gl.isContextLost() && gl.getError() === gl.NO_ERROR,
        buildings: window.__JUN_3D.BUILDINGS.map(b => b.id),
        pins: [...document.querySelectorAll('.map3d-pin')].map(p => p.dataset.id),
      };
    });
    assert(map.gl, 'WebGL unavailable or failed on street at ' + width);
    assert.deepEqual(map.pins.sort(), map.buildings.sort());
    for (const id of ['locHome','locQuay','locCenter','locPachinko','locCasino','navFinanceBtn'])
      assert(map.pins.includes(id), 'Lost map destination: ' + id);
    let timing;
    if (process.env.PROFILE === '1') {
      timing = await page.evaluate(() => new Promise(resolve => {
        const ticks = [];
        function measure(t) {
          ticks.push(t);
          if (ticks.length < 25) return requestAnimationFrame(measure);
          const samples = ticks.slice(1).map((time,i) => time - ticks[i]).sort((a,b) => a-b);
          resolve({ frames:samples.length, medianMs:+((samples[11]+samples[12])/2).toFixed(1),
            p95Ms:+samples[22].toFixed(1) });
        }
        requestAnimationFrame(measure);
      }));
    }
    await use('#navWarpBtn');
    await check('list', '#hamburgerBackdrop .ham-body');
    await use('.town-filters button:nth-child(3)');
    assert(!await page.locator('#locParents').isVisible());
    await use('#locCenter');
    await visible('#gcDrop');
    await use('[data-tab="peak"]');
    assert.equal(await page.innerText('#peakBet'),'BET 10');
    await use('#peakPlus');
    assert.equal(await page.innerText('#peakBet'),'BET 11');
    await page.locator('#peakMinus').press('Enter');
    assert.equal(await page.innerText('#peakBet'),'BET 10');
    await use('#subViewBackBtn');
    await visible('#townEnterDoorBtn.show[data-loc-id="locCenter"]');
    await check('arcade', '#rpgShell');
    await use('#navWarpBtn');
    await use('#locParents');
    await visible('#goParentsTrain');
    await check('ticket','#subViewBody');
    await use('#subViewBackBtn');
    await visible('#townEnterDoorBtn.show[data-loc-id="locQuay"]');
    await check('station', '#rpgShell');
    // Changing a bet, browsing and leaving before purchase are free.
    assert.deepEqual(await balances(), initial);
    await page.reload();
    await use('#titleContinueBtn');
    await visible('#navWarpBtn');
    assert.deepEqual(await balances(), initial);
    assert.deepEqual(errors, []);
    console.log('JOURNEY_OK', JSON.stringify({ width, navMs, timing }));
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await engine.launch(engine === webkit ? { executablePath:webkit.executablePath() } : {});
  try {
    console.log('JOURNEY', engine.name(), browser.version());
    for (const width of widths.length ? widths : sizes.keys()) await journey(browser, width);
  } finally {
    await browser.close();
  }
})();
