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
      'window.fixture = { game, balls, spawnBall, stepPhysics, buildPegs, pegs, tulips, queueHoryu, stepLottery, stepAutoShot, sfx, saveData }; function renderBoard() {'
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
        // Regression: the former x=94 nail pinned a descending ball against the LCD at x=104.8.
        for (const dt of [1/120, 1/60, .035, .055]) {
          const b = spawnBall();
          Object.assign(b, { x: 104.8, y: 269, vx: 0, vy: 20, inLane: false });
          for (let t = 0; t < 1 && b.y < 300; t += dt) stepPhysics(dt);
          if (b.y < 300) throw Error(name + ' LCD entry blocked at ' + dt);
          balls.length = 0;
        }
        const shot = spawnBall();
        for (let frame = 0; frame < 120 && shot.inLane; frame++) stepPhysics(1 / 60);
        if (shot.inLane) throw Error(name + ' launch blocked');
        balls.length = 0;
      }
      return layouts;
    });
    assert.equal(new Set(layouts).size, 3);
    await page.evaluate(() => {
      const { game, balls, tulips, queueHoryu, stepLottery, stepAutoShot, saveData, sfx } = window.fixture;
      if (tulips.length !== 1) throw Error('expected one +3 pocket');
      Object.assign(game, { autoShoot: true, shootCooldown: 0, reelState: 'idle', inRush: false });
      saveData.balls = 100;
      saveData.settings.sakibare = 'off';
      for (let i = 0; i < 10; i++) queueHoryu(false);
      const order = game.horyu.slice();
      const rng = Math.random;
      Math.random = () => { throw Error('overflow rolled a ticket'); };
      try { queueHoryu(false); queueHoryu(true); } finally { Math.random = rng; }
      stepAutoShot(.05);
      if (game.horyu.length !== 10 || balls.length || saveData.balls !== 100 || !game.stockPaused) throw Error('full auto');
      for (const spin of order) Object.assign(spin, {
        win: false, color: 'white', reachType: 'none', gijiren: 0, isRevival: false,
        revabull: false, goldCutin: false, timerSec: 0, shutterEvolve: false, horde: false
      });
      order[1].sakibare = true;
      for (let i = 0; i < 10; i++) {
        stepLottery(.01);
        if (game.currentSpin !== order[i] || game.horyu.length !== 9-i) throw Error('ticket order');
        if (!i) {
          stepAutoShot(.05);
          if (game.stockPaused || balls.length !== 1 || saveData.balls !== 99) throw Error('auto resume');
          balls.length = 0;
        }
        const seconds = i === 1 ? 13 : 10;
        for (let frame = 1; frame < seconds * 20; frame++) stepLottery(.05);
        if (game.reelState !== 'spinning') throw Error('early stop');
        stepLottery(.051);
        if (game.reelState !== 'idle') throw Error('late stop');
      }
      sfx.init();
    });
    // Every startup SE bundled offline must decode, and the expected bank is exact.
    // Music is lazily decoded and does not belong in the startup sample cache.
    const expectedSamples = ['S100', 'S57', 'S61', 'S76', 'clink2', 'smart-pocket-bell'];
    const bundledSamples = await page.evaluate(() => Object.keys(window.fixture.sfx.bundled)
      .filter(name => !name.startsWith('M')).sort());
    assert.deepEqual(bundledSamples, expectedSamples, 'exact offline startup SE bank');
    await page.waitForFunction(names => names.every(name => window.fixture.sfx.samples[name] instanceof AudioBuffer),
      expectedSamples);
    const decoded = await page.evaluate(() => Object.keys(window.fixture.sfx.samples).sort().map(name => {
      const sample = window.fixture.sfx.samples[name];
      return { name, frames: sample.length, channels: sample.numberOfChannels, duration: sample.duration };
    }));
    assert.deepEqual(decoded.map(sample => sample.name), expectedSamples, 'exact decoded startup SE bank');
    assert.ok(decoded.every(sample => sample.frames > 0 && sample.channels > 0 && sample.duration > 0),
      'every bundled SE must decode to a non-empty AudioBuffer');
    const bell = decoded.find(sample => sample.name === 'smart-pocket-bell');
    assert.ok(bell.channels === 1 && bell.duration >= .30 && bell.duration <= .37, 'expected short mono Smart Ball bell');
    // A Playwright locator would silently wait for an overlapping toast to fade.
    // Hit the actual button once while the seat notification is still visible.
    const hall = await browser.newPage({ offline: true, viewport: { width: 320, height: 568 }, hasTouch: true });
    await hall.route('http://localhost/**', route => route.fulfill({ path: require.resolve('../index.html'), contentType: 'text/html' }));
    await hall.goto('http://localhost/?mode=free');
    for (const selector of ['#titleNewGameBtn', '#wakeUpStartBtn', '#subViewBackBtn', '#navWarpBtn',
      '#locPachinko', '.parlor-mach-card[data-no="101"]', '#sitMachineBtn']) await hall.tap(selector);
    const point = await hall.locator('#pachiFloorBtn').evaluate(button => {
      const r = button.getBoundingClientRect();
      button.addEventListener('pointerdown', e => {
        const notice = document.getElementById('pachiSeatNotice');
        window.seatTap = e.isTrusted && notice.textContent.includes('101番台') && notice.offsetHeight > 0 &&
          getComputedStyle(notice).visibility === 'visible' && getComputedStyle(notice).opacity === '1';
      }, { once: true });
      return [r.x + r.width / 2, r.y + r.height / 2];
    });
    await hall.touchscreen.tap(...point);
    assert.ok(await hall.evaluate(() => window.seatTap), 'button receives the tap while the seat number is visible');
    assert.ok(await hall.locator('#rpgSubView.open #tabPachiFloor').isVisible(), 'first tap returns to the floor');
    // Only an explicit move from a seated cabinet returns to that number.
    for (const [no, move, seated] of [[102, '#pachiFloorBtn', '#pachiSeatNotice'], [202, '#sFloorMoveBtn', '#subViewTitle']]) {
      if (no === 202) {
        await hall.tap('#tabSlotFloor');
        assert.match(await hall.innerText('#sitMachineBtn'), /201番台/);
      }
      await hall.tap('.parlor-mach-card[data-no="' + no + '"]');
      await hall.tap('#sitMachineBtn');
      await hall.tap(move);
      assert.ok((await hall.innerText('#sitMachineBtn')).includes(no + '番台'));
      await hall.tap('#sitMachineBtn');
      assert.ok((await hall.innerText(seated)).includes(no + '番台'));
      await hall.tap(move);
    }
    await hall.tap('#tabPachiFloor');
    assert.match(await hall.innerText('#sitMachineBtn'), /101番台/);
    // A single loan tap with an empty sand inserts one bill but loans only one
    // batch. A second explicit tap is a second loan, not a second bill.
    await hall.tap('.parlor-mach-card[data-no="103"]');
    await hall.tap('#sitMachineBtn');
    const loanState = () => hall.evaluate(() => {
      const save = window.__JUN_CORE.getSave();
      return [save.walletYen, save.sandCreditYen, save.balls, save.totalInvestedYen];
    });
    const [wallet, credit, tray, invested] = await loanState();
    assert.equal(credit, 0, 'fresh Free mode must reach the sand empty');
    assert.equal(tray, 0, 'fresh Free mode must reach the tray empty');
    await hall.tap('#loanBallsBtn');
    await hall.waitForFunction(() => window.__JUN_CORE.getSave().balls >= 125);
    await hall.waitForTimeout(250); // Account for both prior asynchronous loan attempts.
    assert.deepEqual(await loanState(), [wallet - 1_000, 500, 125, invested + 1_000]);
    await hall.tap('#loanBallsBtn');
    assert.deepEqual(await loanState(), [wallet - 1_000, 0, 250, invested + 1_000]);
    await hall.close();

    // Use the actual DAIPAN button while a bonus and a drawn hold are pending.
    const arrest = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 }, hasTouch: true });
    const arrestedHtml = html.replace('function renderBoard() {',
      'function renderBoard() { window.fixture.frames = (window.fixture.frames || 0) + 1;');
    await arrest.route('http://localhost/**', route => route.fulfill({ body: arrestedHtml, contentType: 'text/html' }));
    await arrest.goto('http://localhost/?mode=free');
    for (const selector of ['#titleNewGameBtn', '#wakeUpStartBtn', '#subViewBackBtn', '#navWarpBtn',
      '#locPachinko', '.parlor-mach-card[data-no="101"]', '#sitMachineBtn']) await arrest.tap(selector);
    await arrest.waitForFunction(() => window.fixture.sfx.activeCustomBgm?.buffer?.duration > 0);
    // Free-life may start without any balls. Fund this isolated profile without
    // introducing a loan timer that could refill the tray during the check.
    await arrest.evaluate(() => { window.__JUN_CORE.getSave().balls = 50; });
    await arrest.tap('#autoBtn');
    await arrest.waitForFunction(() => window.fixture.balls.length > 0);
    const oldTrack = await arrest.evaluateHandle(() => window.fixture.sfx.activeCustomBgm);
    await oldTrack.evaluate(source => { source.addEventListener('ended', () => { window.trackStopped = true; }); });
    await arrest.evaluate(() => {
      const { game, queueHoryu, sfx } = window.fixture;
      // User-imported cabinet effects may be arbitrarily long, not just short built-ins.
      const buffer = sfx.ctx.createBuffer(1, sfx.ctx.sampleRate * 10, sfx.ctx.sampleRate);
      buffer.getChannelData(0).fill(.025);
      sfx.customBuffers.jackpotSe = buffer;
      sfx.playCustomSlot('jackpotSe');
      const source = [...sfx.cabinetSamples].find(sample => sample.buffer === buffer);
      source.addEventListener('ended', () => { window.cabinetEffectStopped = true; });
      window.__JUN_CORE.getSave().rpg.parlorHeat = 70;
      queueHoryu(false);
      Object.assign(game, {
        reelState: 'bonus_rounds', bonusRoundsTotal: 3, bonusRoundNow: 1, bonusTargetBalls: 450,
        bonusAwardedSoFar: 0, bonusRoundTimer: 0, bonusPendingRush: false, bonusPendingLT: false
      });
    });
    await arrest.tap('#pachiDaipanBtn');
    await arrest.locator('#arrestAckBtn').waitFor();
    await arrest.waitForFunction(() => window.trackStopped && window.cabinetEffectStopped, null, { timeout: 3000 });
    const stopped = await arrest.evaluate(() => {
      const { game, sfx, balls, frames } = window.fixture;
      const save = window.__JUN_CORE.getSave();
      return { frames, clock: game.time, auto: game.autoShoot, airborne: balls.length, holds: game.horyu.length,
        state: game.reelState, seated: !!sfx.seated, bgm: sfx.bgmMode, track: !!sfx.activeCustomBgm,
        stock: save.balls, banDays: save.rpg.parlorBanUntilDay - save.day };
    });
    assert.deepEqual(stopped, { frames: stopped.frames, clock: stopped.clock, auto: false, airborne: 0,
      holds: 0, state: 'idle', seated: false, bgm: 'none', track: false, stock: 0, banDays: 10 });
    await arrest.tap('#arrestAckBtn');
    await arrest.waitForTimeout(1100);
    assert.ok(await arrest.evaluate(({ frames, clock }) => {
      const f = window.fixture;
      return f.frames === frames && f.game.time === clock && window.__JUN_CORE.getSave().balls === 0 && f.sfx.bgmMode === 'none';
    }, stopped), 'the ejected cabinet must not draw, play music or credit a pending bonus');
    assert.match(await arrest.locator('#locPachinko').textContent(), /出禁.*10日/);
    await arrest.close();
    console.log('PACHINKO_OK');
  } finally {
    await browser.close();
  }
})();
