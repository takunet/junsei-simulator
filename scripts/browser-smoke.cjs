// Browser-level smoke test. Run after: npm install --no-save playwright
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'));
const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

(async () => {
  let browser;
  const pageErrors = [];
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(4173, '127.0.0.1', resolve);
    });
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    page.on('pageerror', error => pageErrors.push(error.message));

    const response = await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200, 'game document should load');
    await page.waitForSelector('#titleScreen', { state: 'attached', timeout: 15000 });
    assert.match(await page.title(), /Junsei Simulator/, 'document title should be present');
    assert.equal(await page.locator('#titleNewGameBtn').count(), 1, 'new game entry should exist');
    assert.equal(await page.locator('#title3dCanvas').count(), 1, 'title 3D canvas should exist');
    assert.equal(await page.locator('#town3dCanvas').count(), 1, 'town 3D canvas should exist');
    assert.equal(await page.locator('#hamburgerOpenBtn').count(), 1, 'main menu entry should exist');

    // Allow deferred startup code and first animation frames to execute.
    await page.waitForTimeout(1200);
    assert.deepEqual(pageErrors, [], 'startup must not throw uncaught page errors');
    console.log('BROWSER_SMOKE_OK: title, entry controls, canvases, and startup');
  } catch (error) {
    console.error('BROWSER_SMOKE_FAIL:', error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})();
