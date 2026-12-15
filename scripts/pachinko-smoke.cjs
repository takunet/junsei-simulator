// Run after build with the same Playwright installation as browser-smoke.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    // Expose the simulation only in this isolated, in-memory copy.
    const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(
      'function renderBoard() {',
      'window.fixture = { game, balls, spawnBall, stepPhysics, buildPegs, pegs }; function renderBoard() {'
    );
    await page.route('http://localhost/**', route => route.fulfill({ body: html, contentType: 'text/html' }));
    await page.goto('http://localhost/');
    const layouts = await page.evaluate(() => {
      const { game, balls, spawnBall, stepPhysics, buildPegs, pegs } = window.fixture;
      const layouts = [];
      for (const name of ['P大工の順ちゃん', 'P大工の順ちゃんBLACK', 'P大工の順ちゃん　超韋駄天']) {
        window.__JUN_PACHI_MACHINE = { name };
        buildPegs();
        layouts.push(JSON.stringify(pegs.map(p => [p.x, p.y])));
        for (let x = 31; x <= 54; x++) {
          const ball = spawnBall();
          Object.assign(ball, { x, y: 168, vx: 0, vy: 390, inLane: false });
          for (let frame = 0; frame < 35; frame++) {
            stepPhysics(1 / 60);
            if (ball.y > 178 && ball.x < 48) throw Error(name + ' returned to chute at ' + x);
          }
          balls.length = 0;
        }
        // Start each probe with a real launch, then place it on a known path.
        function passage(power, x, y, current = power, rush = false, bonus = false) {
          Object.assign(game, { power, inRush: rush, reelState: bonus ? 'bonus_rounds' : 'idle', rightWarnCooldown: 0 });
          const b = spawnBall();
          Object.assign(b, { x, y, inLane: false, vx: 0, vy: 240 });
          Object.assign(game, { power: current, inRush: false, reelState: 'idle' });
          stepPhysics(1 / 60);
          balls.length = 0;
          return game.rightWarnCooldown > 0;
        }
        if (passage(.5, 312, 677)) throw Error('left OUT triggered right alarm');
        if (passage(.69, 395, 394, 1)) throw Error('left launch deflection');
        if (passage(1, 395, 394, .5)) throw Error('handle already corrected');
        if (passage(1, 395, 394, 1, true) || passage(1, 395, 394, 1, false, true)) throw Error('late rush ball');
        if (!passage(.70, 395, 394)) throw Error('right launch not detected');
        if (passage(1, 395, 505)) throw Error('repeated warning below sensor');
        const shot = spawnBall();
        for (let frame = 0; frame < 120 && shot.inLane; frame++) stepPhysics(1 / 60);
        if (shot.inLane) throw Error(name + ' launch blocked');
        balls.length = 0;
      }
      return layouts;
    });
    assert.equal(new Set(layouts).size, 3);
    console.log('PACHINKO_OK');
  } finally {
    await browser.close();
  }
})();
