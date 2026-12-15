// npm install --no-save --no-package-lock playwright; node src/build.js; node scripts/onomichi-ui-smoke.cjs
// A fresh browser context. No production requests or existing player data.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 360, height: 760}, hasTouch: true, reducedMotion: 'reduce'});
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.context().setOffline(true);
    await page.route('http://localhost/', route => route.fulfill({path: path.resolve(__dirname, '../index.html'), contentType: 'text/html'}));
    await page.goto('http://localhost/');
    const item = id => page.locator('#' + id);
    const enter = id => item(id).press('Enter');
    const tap = id => item(id).tap();
    const isActive = id => page.waitForFunction(id => document.activeElement.id === id, id);
    const escape = () => page.keyboard.press('Escape');
    const balance = () => page.evaluate(() => [window.__JUN_CORE.getSave().walletYen, window.__JUN_CORE.getTotalDebt()]);
    const measure = async selector => {
      const errors = await page.evaluate(selector => [...document.querySelectorAll(selector)].filter(node =>
        node.offsetWidth && node.scrollWidth > node.clientWidth + 3
      ).map(node => [node.id || node.className, node.clientWidth, node.scrollWidth]), selector);
      assert.deepEqual(errors, [], 'no horizontal overflow in ' + selector);
    };

    await enter('titleEndingsBtn');
    await isActive('subViewTitle');
    assert.equal(await item('journal-endings').isVisible(), true);
    await escape();
    await isActive('titleEndingsBtn');
    assert.equal(await item('titleScreen').isVisible(), true);
    await enter('titleNewGameBtn');
    await isActive('wakeupRoomCanvas');
    await page.keyboard.press('Space');
    assert.match(await item('wakeUpStartBtn').innerText(), /布団/);
    await tap('wakeUpStartBtn');
    await isActive('subViewTitle');
    await tap('subViewBackBtn');
    await item('rpgSubView').waitFor({state:'hidden'});
    const initial = await balance();

    await enter('rpgDayBadge');
    assert.equal(await item('omSpeech').isVisible(), true);
    await enter('rpgDayBadge');
    assert.equal(await item('omSpeech').isVisible(), false);
    await page.keyboard.press('m');
    await item('hamburgerCloseBtn').waitFor({state:'visible'});
    await escape();
    await isActive('hamburgerOpenBtn');
    await tap('navPhoneBtn');
    await isActive('subViewTitle');
    for (const [width,height] of [[320,640], [390,844], [430,932], [768,1024], [844,390], [1365,900], [360,760]]) {
      await page.setViewportSize({width,height});
      await measure('#rpgShell,.rpg-topbar,.rpg-bottom-nav,.rpg-nav-btn,#rpgSubView,.sub-header,.sub-body,.om-phone,.om-app');
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('.om-app,.rpg-nav-btn')].every(node=>node.offsetHeight>=44)), 'touch targets at ' + width);
      assert.ok(await page.evaluate(() => document.querySelector('.rpg-bottom-nav').getBoundingClientRect().bottom <= window.innerHeight+1), 'reachable nav at ' + width);
    }
    await enter('phoneBagBtn');
    await isActive('phoneHomeBtn');
    await measure('.om-inventory,.om-statement');
    await enter('phoneHomeBtn');
    await isActive('phoneBagBtn');
    await enter('phoneSettingsBtn');
    await item('cfgRightBtn').waitFor({state:'visible'});
    const before = await item('cfgRightBtn').getAttribute('aria-pressed');
    await enter('cfgRightBtn');
    await isActive('cfgRightBtn');
    assert.notEqual(await item('cfgRightBtn').getAttribute('aria-pressed'), before);
    await escape();
    await isActive('navPhoneBtn');
    await enter('navPhoneBtn');
    await enter('phoneSaveBtn');
    const slot = page.locator('#manualSaveSlots > div').first();
    await slot.locator('button').first().press('Enter');
    assert.match(await slot.innerText(), /DAY 1/);
    await slot.locator('button').first().press('Enter');
    assert.match(await slot.innerText(), /再タップで上書き/);
    await measure('#drawerBody,#manualSaveSlots,#manualSaveSlots button');
    await escape();
    await isActive('navPhoneBtn');
    await enter('navDiaryBtn');
    await isActive('subViewTitle');
    assert.equal(await item('journal-log').isVisible(), true);
    await enter('diary-profile');
    assert.equal(await item('journal-profile').isVisible(), true);
    await enter('diary-endings');
    assert.equal(await item('journal-endings').isVisible(), true);
    await escape();
    await isActive('navDiaryBtn');
    assert.deepEqual(await balance(), initial);
    await enter('navFinanceBtn');
    await isActive('subViewTitle');
    await enter('repayAllBtn');
    assert.deepEqual(await balance(), initial, 'first repayment press only confirms');
    await enter('repayAllBtn');
    assert.deepEqual(await balance(), [0,initial[1]-initial[0]], 'second press repays once');
    await escape();
    await isActive('navFinanceBtn');
    assert.deepEqual(errors, []);
    console.log('ONOMICHI_UI_OK: offline title, gallery, wake-up, HUD, fast travel, phone, bag, settings, save slot, diary, repayment, keyboard focus and seven viewport sizes');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
