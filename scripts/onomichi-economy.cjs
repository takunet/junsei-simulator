// Sixty-day no-gambling accounting regression. Run after node src/build.js.
// An isolated student fixture is already academically eligible at day 1.
// Only the hub advances time. Morning, collector, home and store actions
// use their real event handlers. This is not a 60-day human usability test.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function scenario(browser, optional) {
  const page = await browser.newPage({ offline:true, viewport:{width:360,height:800}, hasTouch:true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route('http://localhost/', r => r.fulfill({
      path:require.resolve('../index.html'), contentType:'text/html; charset=utf-8'
    }));
    await page.goto('http://localhost/');
    for (const id of ['titleNewGameBtn','wakeUpStartBtn','subViewBackBtn','rpgSoundBtn'])
      await page.tap('#' + id);

    const rows = await page.evaluate(active => {
      const core = window.__JUN_CORE, hub = window.__JUN_RPG;
      const s = core.getSave();
      s.rpg.credits = 50; // keep the student path, not the expulsion branch
      const click = id => {
        const control = document.getElementById(id);
        if (!control || control.disabled || !control.getClientRects().length)
          throw Error('DAY ' + s.day + ': unavailable ' + id);
        control.click();
      };
      const log = [];
      for (let day = 1; day <= 60; day++) {
        if (day > 1 && day < 60) {
          click('morningRiseBtn');
          if (day % 10 === 0) click('colDogezaBtn');
        }
        if (active && day < 60) {
          window.__JUN_PORT.open('room');
          if (day === 1) {
            click('port-buy-4'); click('port-confirm'); click('port-spot-0');
          }
          click('port-move-0'); click('port-spot-' + (day % 3));
          click('port-clean');
          if (s.walletYen >= 210) {
            click('port-store');
            for (const i of [0,1]) { click('port-buy-' + i); click('port-confirm'); }
            click('port-kitchen'); click('port-cook-0');
          }
          click('port-contacts'); click('port-reply-0'); click('port-walk-0');
          hub.closeSubView();
        }
        const d = s.rpg.portDays;
        log.push({
          day:s.day, slot:s.rpg.timeSlot, cash:s.walletYen, arrears:s.rentArrears,
          debt:core.getTotalDebt(), spins:s.totalSpins, visits:s.rpg.collectorVisits,
          spent:d?.spent || 0, trust:d?.contacts?.[0]?.trust || 0
        });
        if (day < 60) hub.advanceTimeSlot(5 - s.rpg.timeSlot);
      }
      click('dlBankruptBtn');
      if (core.getTotalDebt() !== 0) throw Error('Residual debt after bankruptcy');
      return log;
    }, optional);
    assert.deepEqual(errors, []);
    assert.equal(rows.length, 60);
    // Independent ledger: no cash generated from socializing, interior design
    // or cooking. The original morning expenses and rounding order still apply.
    let cash = 3500, principal = 1000000, arrears = 0, spent = 0, meals = 0;
    for (const [i,row] of rows.entries()) {
      const day = i + 1;
      if (day > 1 && cash >= 1000) cash -= 1000;
      if ([16,31,46].includes(day)) cash += 50000;
      if (day > 1 && i % 7 === 0) {
        arrears += Math.max(0, 28000 - cash);
        cash = Math.max(0, cash - 28000);
        principal += Math.round(principal * 0.006);
      }
      if (day < 60 && day % 10 === 0) principal += 30000;
      if (optional && day < 60) {
        if (day === 1) { cash -= 480; spent += 480; }
        if (cash >= 210) { cash -= 210; spent += 210; meals++; }
      }
      assert.deepEqual(row, {
        day, slot:optional && day < 60 ? 1 : 0, cash, arrears, debt:principal + arrears,
        spins:0, visits:Math.min(5, Math.floor(day / 10)), spent,
        trust:optional ? Math.min(3,day) : 0
      }, 'Accounting mismatch on DAY ' + day);
    }
    console.log('ECONOMY_OK', JSON.stringify({ optional, meals, ...rows.at(-1) }));
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await scenario(browser, false);
    await scenario(browser, true);
  } finally {
    await browser.close();
  }
})();
