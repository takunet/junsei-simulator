// Offline, fixed-clock visual-pass regression. Run after node src/build.js.
// CG_HTML may select a different built artifact; CG_SHOTS and CG_PROFILE are optional.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const source = process.env.CG_HTML || path.join(__dirname, '../index.html');
const html = fs.readFileSync(source, 'utf8');
const probe = 'function renderBoard() {';
assert.equal(html.split(probe).length, 2, 'isolated pachinko observable hook');
const instrumented = html.replace(probe,
  'window.__cgPachi = { game, balls, stepPhysics, rollLottery, HESO, ATTACKER, MACHINE_SPECS }; ' + probe);
// Recorded on the unchanged 12e726d artifact using the exact same inputs.
const baseline = {
  pachinko: {
    trajectory: [
      [[34.03823, 616.15693, 1.14405, -942.46334]],
      [[34.22619, 471.46363, 1.11245, -798.13783]],
      [[34.44513, 328.9804, 1.08021, -633.0037]]
    ],
    pockets: { denom: 319.6, below: true, above: false, heso: 1, ticket: false, attacker: 15 }
  },
  slot: { payouts: [8, 0, 3], net: -143 },
  horse: { podium: '1-6-2', payout: 5300 },
  boat: { podium: '1-6-2', payout: 2100 }
};
const host = 'http://localhost/';
const mode = process.env.CG_NO_GL ? 'no-WebGL / reduced-motion' : 'WebGL';
const width = Number(process.env.CG_WIDTH || 390);
const shots = process.env.CG_SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });

async function simulate(browser) {
  const context = await browser.newContext({
    offline: true, viewport: { width, height: width <= 430 ? Math.round(width * 2.1) : 920 },
    reducedMotion: process.env.CG_NO_GL ? 'reduce' : 'no-preference',
    hasTouch: width <= 430, locale: 'ja-JP'
  });
  const p = await context.newPage();
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await context.addInitScript(noGL => {
    // Deterministic virtual RAF deltas. DOM click/press still runs native game handlers.
    let next = 0, t = 1000, planned = [], queue = new Map(), seed = 0x5fed109c;
    performance.now = () => t;
    Math.random = () => {
      if (planned.length) return planned.shift();
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    window.requestAnimationFrame = f => (queue.set(++next, f), next);
    window.cancelAnimationFrame = id => queue.delete(id);
    window.__cgClock = {
      seed(n, prefix = []) { seed = n; planned = prefix.slice(); },
      step(n = 1, ms = 1000 / 60) {
        for (let i = 0; i < n; i++) {
          t += ms;
          for (const id of [...queue.keys()]) {
            const call = queue.get(id);
            if (call) { queue.delete(id); call(t); }
          }
        }
      }
    };
    if (noGL) {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...opts) {
        return /webgl/i.test(kind) ? null : getContext.call(this, kind, ...opts);
      };
    }
  }, Boolean(process.env.CG_NO_GL));
  await p.route('**/*', route => route.request().url() === host
    ? route.fulfill({ body: instrumented, contentType: 'text/html; charset=utf-8' }) : route.abort());
  const result = {};
  try {
    const click = selector => p.locator(selector).evaluate(el => {
      if (el.disabled) throw Error('Unexpected disabled control: ' + el.id);
      el.click();
    });
    const text = selector => p.locator(selector).textContent();
    const frames = (n, ms) => p.evaluate(([n, ms]) => __cgClock.step(n, ms), [n, ms ?? 1000 / 60]);
    const seed = (n, prefix = []) => p.evaluate(args => __cgClock.seed(...args), [n, prefix]);
    const state = () => p.evaluate(() => {
      const s = __JUN_CORE.getSave(), r = s.rpg;
      return { cash: s.walletYen, day: s.day, hp: r.hp, slot: r.timeSlot, shot: s.totalBallsShot,
        balls: s.balls, invested: s.totalInvestedYen, accepted: s.sandCreditYen,
        horseProfit: r.horseProfit, boatProfit: r.boatProfit, slotProfit: r.slotProfit,
        horseRaces: r.horseRaces, boatRaces: r.boatRaces, slotSpins: r.slotSpins };
    });
    async function snapshot(name, selector) {
      const canvas = p.locator(selector);
      assert.equal(await canvas.count(), 1, name + ' canvas');
      const size = await canvas.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return { css: [rect.width, rect.height], device: [el.width, el.height], scroll: document.documentElement.scrollWidth };
      });
      assert.ok(size.css.every(x => x >= 100) && size.device.every(x => x >= 100), name + ' canvas collapsed');
      assert.ok(size.scroll <= width + 2 && size.css[0] <= width + 2, name + ' document overflow at ' + width);
      if (shots) await canvas.screenshot({ path: path.join(shots, name + '-' + width + '.png'), animations: 'disabled' });
      if (process.env.CG_PROFILE) {
        const stats = await p.evaluate(async selector => {
          const canvas = document.querySelector(selector);
          const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
          // gl.finish adds a consistent GPU fence; excludes browser composition & display.
          const now = Performance.prototype.now.bind(performance);
          const render = () => { __cgClock.step(1); gl?.finish(); };
          for (let i = 0; i < 5; i++) render();
          const values = [];
          for (let i = 0; i < 25; i++) {
            const t = now();
            render();
            values.push(now() - t);
          }
          values.sort((a, b) => a - b);
          return { method: gl ? 'RAF+GPU fence' : 'RAF (Canvas2D)', medianMs: values[12], p95Ms: values[23] };
        }, selector);
        console.log('CG_PROFILE', name, width, stats);
      }
    }

    await p.goto(host, { waitUntil: 'domcontentloaded' });
    await click('#titleNewGameBtn');
    await click('#wakeUpStartBtn');
    await p.locator('#rpgSubView.open').waitFor({ state: 'attached' });
    const closeFacility = async () => {
      await p.locator('#subViewTitle').dispatchEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true });
      await p.locator('#rpgSubView.open').waitFor({ state: 'detached' });
    };
    await closeFacility();
    const open = async (id, expected) => {
      // The visible return button uses asynchronous browser history.
      // Don't start travel while a pending popstate can close its destination.
      await p.locator('#rpgSubView.open').waitFor({ state: 'detached' });
      await click('#navWarpBtn');
      await click('#' + id);
      // WebGL travel has an arrival timer; do not guess that the view is ready.
      await frames(45);
      await p.locator(expected).waitFor({ state: 'attached' });
    };

    await seed(20);
    await open('locPachinko', '#tabPachiFloor');
    await click('#sitMachineBtn');
    const start = await state();
    await click('#insertBillBtn');
    await click('#loanBallsBtn');
    await p.waitForFunction(() => __JUN_CORE.getSave().sandCreditYen === 0, null, { polling: 25 });
    const loan = await state();
    assert.equal(loan.cash, start.cash - 1000);
    assert.equal(loan.balls, start.balls + 250);
    assert.equal(loan.invested, start.invested + 1000);
    await click('#leftPresetBtn');
    await seed(70);
    await p.locator('#shootBtn').dispatchEvent('pointerdown');
    await p.locator('#shootBtn').dispatchEvent('pointerup');
    assert.equal((await state()).shot, loan.shot + 1);
    const trajectory = [];
    for (const n of [2, 10, 12]) {
      await frames(n);
      trajectory.push(await p.evaluate(() => __cgPachi.balls.map(b =>
        [b.x, b.y, b.vx, b.vy].map(v => Math.round(v * 1e5) / 1e5))));
    }
    await snapshot('pachinko', '#gameCanvas');
    const pockets = await p.evaluate(() => {
      // Exact entry fixtures; the existing physics/payout functions handle collision and awards.
      const { game, balls, stepPhysics, rollLottery, HESO, ATTACKER, MACHINE_SPECS } = __cgPachi;
      const save = __JUN_CORE.getSave();
      assertLocal(balls.length > 0, 'missing launched ball');
      function assertLocal(ok, msg) { if (!ok) throw Error(msg); }
      const hit = pos => {
        const b = balls[0];
        Object.assign(b, { x: pos.x, y: pos.y - 1, vx: 0, vy: 35, inLane: false });
        stepPhysics(1 / 180);
      };
      const spec = MACHINE_SPECS[save.settings.spec];
      const denom = spec.denom;
      save.settings.sakibare = 'off';
      __cgClock.seed(41, [1 / denom - 1e-8, .5, .5, .5, .5, .5]);
      const below = rollLottery(false).win;
      __cgClock.seed(41, [1 / denom + 1e-8, .5, .5, .5, .5, .5]);
      const above = rollLottery(false).win;
      __cgClock.seed(41, [.99, .99, .99]);
      const at = save.balls;
      hit(HESO);
      const heso = save.balls - at, ticket = game.horyu.at(-1)?.win;
      // Start another actual launch before seeking the standard 15-ball attacker.
      // The cabinet's canvas pointer handler takes the same firing path.
      document.getElementById('gameCanvas').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      Object.assign(game, { reelState: 'bonus_rounds', attackerOpen: 1, bonusAwardedSoFar: 0, bonusTargetBalls: 300 });
      const preAttacker = save.balls;
      hit(ATTACKER);
      return { denom, below, above, heso, ticket, attacker: save.balls - preAttacker };
    });
    assert.equal(pockets.heso, 1);
    assert.equal(pockets.attacker, 15);
    assert.equal(pockets.below, true);
    assert.equal(pockets.above, false);
    assert.equal(pockets.ticket, false);
    result.pachinko = { trajectory, pockets };

    // The floor selector provides the user's production entry to the slot cabinet.
    await click('#pachiFloorBtn');
    await click('#tabSlotFloor');
    await click('#sitMachineBtn');
    const slotStart = await state();
    await click('#sBuy50Btn');
    assert.equal((await state()).cash, slotStart.cash - 1000);
    const payouts = [];
    for (const [i, draw] of [.05, .94, .18].entries()) {
      await click('#sMaxBetBtn');
      await seed(200 + i, [draw]);
      await click('#sLeverBtn');
      await frames(6);
      if (i === 0) await snapshot('slot', '#slot3dCanvas');
      // The middle stop uses the actual stop button; the other two use the reel-canvas gesture.
      await click('#slot3dCanvas');
      await click('#sStop1');
      await click('#slot3dCanvas');
      payouts.push(Number(await text('#slotPaySeg')));
      assert.ok(await p.locator('#sStop2').isDisabled());
    }
    assert.deepEqual(payouts, [8, 0, 3], 'bell, miss, replay');
    await seed(310, [.99]); // suppress unrelated, ordinary time-passage event
    await click('#sCashoutBtn');
    const slot = await state();
    assert.equal(slot.slot - slotStart.slot, 1);
    assert.equal(slot.slotSpins - slotStart.slotSpins, 3);
    assert.equal(slot.slotProfit - slotStart.slotProfit, -143);
    assert.equal(slot.cash - slotStart.cash, -143);
    result.slot = { payouts, net: slot.slotProfit - slotStart.slotProfit };

    for (const [name, fam, loc, draw] of [
      ['horse', 'h', 'locHorse', .01],
      ['boat', 'b', 'locBoat', .01]
    ]) {
      await seed(191);
      await open(loc, '#' + name + 'StartBtn');
      const betType = name === 'horse' ? 'data-htype' : 'data-btype';
      await click('#' + name + 'BetCard [' + betType + '="win"]');
      await click('#' + name + 'List [data-racer-index="0"]');
      assert.equal(await p.locator('#' + name + 'List [data-racer-index="0"]').getAttribute('aria-pressed'), 'true');
      await click('#' + fam + 'SpdBtn');
      await click('#' + fam + 'SpdBtn');
      assert.match(await text('#' + fam + 'SpdBtn'), /8×/);
      const expectedText = await text('#' + name + 'BetCard .race-ticket-summary');
      const expectedPayout = Number(expectedText.match(/¥([\d,]+)/)?.[1].replaceAll(',', ''));
      assert.ok(expectedPayout > 1000, name + ' quote');
      const before = await state();
      await seed(51, [draw]);
      await click('#' + name + 'StartBtn');
      assert.equal((await state()).cash, before.cash - 1000);
      await frames(35, 50);
      await snapshot(name, '#' + name + 'Canvas');
      // Stop stepping on settlement to retain the final result message before the next heat.
      const finalCopy = await p.evaluate(name => {
        for (let i = 0; i < 750; i++) {
          const log = document.getElementById(name + 'Log')?.textContent;
          if (log?.includes('確定')) return log;
          __cgClock.step(1, 50);
        }
        throw Error('race never settled: ' + name);
      }, name);
      const podium = finalCopy.match(/確定 (\d-\d-\d)/)?.[1];
      const after = await state();
      assert.match(podium, /^1-/);
      assert.equal(after[name + 'Profit'] - before[name + 'Profit'], expectedPayout - 1000);
      assert.equal(after[name + 'Races'] - before[name + 'Races'], 1);
      assert.equal(after.slot - before.slot, 1);
      result[name] = { podium, payout: expectedPayout };
      await closeFacility();
    }
    assert.deepEqual(errors, []);
    return result;
  } catch (failure) {
    if (errors.length) console.error('CG page errors:', errors);
    throw failure;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const result = await simulate(browser);
    assert.deepEqual(result, baseline, 'visual changes must preserve the 12e726d game outcomes');
    console.log('CG_GAMEPLAY_OK', mode, width, JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
