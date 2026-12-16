// Opt-in: from the built checkout, NODE_PATH=/path/to/node_modules node /path/to/this.cjs
// AVATAR_HTML defaults to ./index.html; AVATAR_SHOTS optionally saves local PNGs.
// This runs only an isolated file-backed synthetic game session, with no external requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const source = path.resolve(process.env.AVATAR_HTML || 'index.html');
const shots = process.env.AVATAR_SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
const origin = 'http://localhost:4198';

async function inspect(browser, width) {
  const mobile = width === 390;
  const ctx = await browser.newContext({
    offline: true, viewport: { width, height: mobile ? 844 : 900 },
    hasTouch: mobile, reducedMotion: 'reduce', locale: 'ja-JP'
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(20000);
  await page.route('**/*', route => route.request().url() === origin + '/?mode=free'
    ? route.fulfill({ path: source, contentType: 'text/html; charset=utf-8' })
    : route.abort());
  const press = selector => page.locator(selector)[mobile ? 'tap' : 'click']();
  const frame = value => '[data-av-frame="' + value + '"]';
  const angle = index => '[data-av-angle="' + index + '"]';
  const view = () => page.locator('#avFacing').textContent();
  const shot = async name => {
    if (shots) await page.locator('#rpgSubView').screenshot({
      path: path.join(shots, width + '-' + name + '.png'), animations: 'disabled'
    });
  };
  const size = async () => {
    const record = await page.evaluate(() => {
      const body = document.getElementById('subViewBody');
      const buttons = [...document.querySelectorAll(
        '[data-av-frame],[data-av-angle],#avRotateBtn,#avPoseSelect,#avSaveCloseBtn'
      )].map(el => {
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height, left: r.left, right: r.right };
      });
      return { visible: body.clientWidth, content: body.scrollWidth, buttons };
    });
    assert.ok(record.content <= record.visible + 2, 'wardrobe overflows at ' + width);
    assert.ok(record.buttons.length >= 9);
    assert.ok(record.buttons.every(b => b.width >= 43.9 && b.height >= 43.9
      && b.left >= 0 && b.right <= width + 1), 'touch targets at ' + width + ': ' + JSON.stringify(record));
  };
  const art = () => page.locator('#avModel svg image').getAttribute('href');
  try {
    await page.goto(origin + '/?mode=free', { waitUntil: 'domcontentloaded' });
    await press('#titleWardrobeBtn');
    await page.locator('#avModel svg image').waitFor({ state: 'attached' });
    const initial = await page.evaluate(() => {
      const core = window.__JUN_CORE;
      // Monitor UI-triggered persistence, not the engine's unrelated autosave.
      const original = core.persist;
      window.__previewPersistCalls = 0;
      core.persist = function (...args) {
        window.__previewPersistCalls++;
        return original.apply(this, args);
      };
      return JSON.parse(JSON.stringify(core.getSave().avatar));
    });
    assert.equal(await view(), '正面');
    assert.equal(await page.locator(frame('full')).getAttribute('aria-pressed'), 'true');
    const defaultBox = (await page.locator('#avModel svg').getAttribute('viewBox')).trim().split(/\s+/).map(Number);
    const idle = await art();
    await size();
    await shot('full-front');

    // Test the old sequential dial as well as the new direct choices.
    for (const label of ['右向き', '後ろ姿', '左向き', '正面']) {
      await press('#avRotateBtn');
      assert.equal(await view(), label);
    }
    await press(angle(2));
    assert.equal(await view(), '後ろ姿');
    assert.equal(await page.locator(angle(2)).getAttribute('aria-pressed'), 'true');
    await press(angle(0));
    assert.equal(await view(), '正面');

    await page.locator('#avPoseSelect').selectOption('walk');
    const walking = await art();
    assert.notEqual(walking, idle, 'the existing pose picker changed the figure');
    await press(frame('face'));
    assert.equal(await page.locator(frame('face')).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#avPoseSelect').isDisabled(), true);
    assert.equal(await art(), idle, 'face crop uses the standing figure and existing raster cache');
    const closeBox = (await page.locator('#avModel svg').getAttribute('viewBox')).trim().split(/\s+/).map(Number);
    assert.ok(defaultBox.length === 4 && closeBox.length === 4 && [...defaultBox, ...closeBox].every(Number.isFinite), 'four finite SVG viewBox values');
    assert.ok(closeBox[0] > 0 && closeBox[1] > 0 && defaultBox[2] / closeBox[2] > 2, 'face crop is more than twice as close');
    await size();
    await shot('face-front');
    await press(angle(2));
    assert.equal(await view(), '後ろ姿');
    assert.notEqual(await art(), idle, 'rear view rerendered');
    await shot('face-back');
    await press(angle(0));
    await press(frame('full'));
    const pose = page.locator('#avPoseSelect');
    assert.equal(await pose.isDisabled(), false);
    assert.equal(await pose.inputValue(), 'walk');
    assert.equal(await art(), walking, 'returning to full body restores the same pose and view');
    await shot('full-walk-restored');
    assert.deepEqual(await page.evaluate(() => ({
      avatar: window.__JUN_CORE.getSave().avatar, saves: window.__previewPersistCalls
    })), { avatar: initial, saves: 0 }, 'previewing does not change or write the wardrobe');
    assert.deepEqual(errors, []);
    console.log('AVATAR_PREVIEW_BROWSER_OK', width);
  } finally {
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [390, 1365]) await inspect(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
