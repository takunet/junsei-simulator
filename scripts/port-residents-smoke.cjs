// Isolated offline regression for the Onomichi resident directory.
// Rebuild index.html before running. SHOTS=/absolute/directory is optional.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const address = 'http://localhost/';
const html = process.env.PORT_RESIDENT_HTML || path.join(__dirname, '..', 'index.html');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    offline: true, viewport: { width: 320, height: 740 }, hasTouch: true,
    locale: 'ja-JP', reducedMotion: 'reduce'
  });
  const p = await context.newPage();
  p.setDefaultTimeout(30000);
  const errors = [];
  const unexpected = [];
  p.on('pageerror', error => errors.push(error.message));
  p.on('request', req => {
    if (!req.url().startsWith(address) && !req.url().startsWith('data:')) unexpected.push(req.url());
  });
  await p.route('http://localhost/**', route => route.fulfill({ path: html, contentType: 'text/html; charset=utf-8' }));
  const tap = id => p.tap('#' + id);
  const state = () => p.evaluate(() => {
    const s = __JUN_CORE.getSave();
    return {
      version: s.version, cash: s.walletYen, debt: s.junDebt, hp: s.rpg.hp, day: s.day, slot: s.rpg.timeSlot,
      legacy: s.rpg.portDays?.contacts, mem: s.rpg.portResidentMemory,
      rentArrears: s.rentArrears, spins: s.totalSpins
    };
  });
  const openPhone = async () => {
    await p.locator('#rpgSubView.open').waitFor({ state: 'hidden' });
    await tap('navPhoneBtn');
    await tap('phoneContactsBtn');
    await p.waitForSelector('#port-person-9');
  };
  const close = async () => {
    await p.locator('#subViewTitle').press('Escape');
    await p.locator('#rpgSubView.open').waitFor({ state: 'hidden' });
  };
  const look = async (id, label) => {
    await tap('port-person-' + id);
    assert.equal(await p.locator('#port-person-' + id).getAttribute('aria-pressed'), 'true');
    assert.match(await p.innerText('#port-npc-name'), label);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'port-npc-name');
  };
  const screenshot = async name => {
    if (!process.env.SHOTS) return;
    fs.mkdirSync(process.env.SHOTS, { recursive: true });
    await p.screenshot({ path: path.join(process.env.SHOTS, name + '.png'), animations: 'disabled' });
  };

  try {
    await p.goto(address);
    await tap('titleNewGameBtn');
    await tap('wakeUpStartBtn');
    await p.waitForSelector('#port-contacts');
    const start = await state();
    await tap('port-contacts');
    assert.equal(await p.locator('.port-npc-grid button').count(), 10);
    assert.equal(await p.locator('.port-npc-grid button[aria-pressed="true"]').count(), 1);
    assert.deepEqual(await state(), start, 'opening the directory does not create or alter a save');

    const schedule = await p.evaluate(() => {
      const port = __JUN_PORT;
      const roster = new Map();
      for (let day = 1; day <= 7; day++) for (let slot = 0; slot < 5; slot++) {
        for (const person of port.neighbors(day, slot)) roster.set(person.id, [
          person.name, person.work, person.age, person.hairStyle, person.accessory, person.top
        ]);
      }
      const loc = (id,day,slot) => port.neighbors(day,slot).find(row=>row.id===id)?.loc||null;
      return { roster: [...roster.values()], mono:loc('koharu',1,0), off:loc('koharu',2,0),
        clearMio:loc('mio',1,0), rainMio:loc('mio',3,0), late:loc('nao',1,4) };
    });
    assert.equal(schedule.roster.length, 10);
    assert.equal(new Set(schedule.roster.map(row => row[1])).size, 10, 'distinct occupations');
    assert.equal(new Set(schedule.roster.map(row => row[2])).size, 10, 'distinct ages');
    assert.equal(new Set(schedule.roster.map(row => row[5].join(','))).size, 10, 'individual shirt palettes');
    assert.deepEqual([schedule.mono,schedule.off,schedule.clearMio,schedule.rainMio,schedule.late],
      ['locHalows','locHome','locQuay','locHome',null]);

    for (const width of [320,360,390,1365]) {
      await p.setViewportSize({width,height:width===1365?900:740});
      assert.ok(await p.evaluate(() => {
        const body=document.getElementById('subViewBody');
        return body.scrollWidth<=body.clientWidth+2 &&
          [...body.querySelectorAll('.port-npc-grid button')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.height>=44 && r.width>=44;
          });
      }), 'directory controls should be readable/tappable at '+width);
      if (width===320 || width===1365) await screenshot('residents-'+width);
    }
    await p.setViewportSize({width:390,height:820});
    await look(3,/小春/);
    await p.locator('.port-npc-contact summary').first().click();
    assert.match(await p.locator('.port-npc-schedule').innerText(),/ハローズ前/);
    await tap('port-ask-3');
    assert.match(await p.locator('.port-npc-contact .port-chat').last().innerText(),/レモンの皮/);
    assert.equal(await p.locator('#port-ask-3').count(),0);
    assert.deepEqual((await state()).mem.people.koharu.history,[{day:1,topic:1,stage:0}]);
    assert.equal((await state()).cash,start.cash);
    await tap('port-walk-3');
    const one = await state();
    assert.equal(one.mem.people.koharu.trust,1);
    assert.equal(one.slot,start.slot+1);
    assert.equal(one.cash,start.cash);
    assert.equal(one.hp,start.hp);
    assert.equal(await p.locator('#port-walk-3').count(),0);
    assert.equal(one.legacy.length,3);
    assert.deepEqual(one.legacy.map(row=>row.trust),[0,0,0]);

    async function nextDay() {
      await close();
      await tap('navWarpBtn');
      await tap('locHome');
      await tap('sleepNextDayBtn');
      await tap('morningRiseBtn');
      await openPhone();
      await look(3,/小春/);
    }
    await nextDay();
    assert.match(await p.locator('.port-npc-memory').innerText(),/レモンの試作/);
    assert.equal((await state()).day,2);
    await tap('port-reply-3');
    assert.match(await p.locator('.port-npc-contact .port-chat').last().innerText(),/時計よりも手/);
    await tap('port-walk-3');
    assert.equal((await state()).mem.people.koharu.trust,2);
    await nextDay();
    const before = await state();
    assert.equal(before.day,3);
    assert.equal(before.cash,start.cash-2000,'only existing daily food charges applied');
    await tap('port-event-market-open');
    assert.match(await p.locator('.port-confirm').innerText(),/約4時間。参加費・報酬なし/);
    await tap('port-cancel');
    assert.deepEqual(await state(),before,'declining a story spends nothing and changes no save');
    await tap('port-event-market-open');
    // Two activations on the same now-detached element must not advance time twice.
    await p.evaluate(()=>{
      const btn=document.getElementById('port-event-confirm');
      btn.click();
      btn.click();
    });
    const finished = await state();
    assert.equal(finished.mem.events['market-open'],3);
    assert.equal(finished.mem.people.koharu.trust,2);
    assert.equal(finished.slot,before.slot+1);
    assert.equal(finished.cash,before.cash);
    assert.equal(finished.hp,before.hp);
    assert.equal(finished.debt,start.debt);
    assert.equal(finished.rentArrears,start.rentArrears);
    assert.equal(finished.spins,start.spins);
    assert.equal(await p.locator('#port-event-market-open').count(),0);
    assert.match(await p.locator('.port-npc-events').innerText(),/記録 1\/6/);
    await screenshot('resident-event-390');

    await p.reload();
    await tap('titleContinueBtn');
    await openPhone();
    await look(3,/小春/);
    assert.deepEqual(await state(),finished,'branch and event memory survives an actual reload');
    assert.match(await p.locator('.port-npc-events').innerText(),/DAY 3に体験しました/);
    assert.match(await p.locator('.port-npc-contact').innerText(),/過去の便り（2件）/);
    await p.evaluate(()=>{
      const copy=__JUN_PORT.catalog();
      copy[2].price=0;
      if (__JUN_PORT.catalog()[2].price!==150) throw Error('shopping metadata leak');
      __JUN_PORT.open('store',{item:'lemon'});
    });
    assert.match(await p.locator('#port-quote').innerText(),/瀬戸田レモンを購入/);
    assert.deepEqual(await state(),finished,'shop preselection only displays the canonical quote');
    await tap('port-cancel');
    assert.deepEqual(await state(),finished);
    assert.deepEqual(unexpected,[]);
    assert.deepEqual(errors,[]);
    console.log('PORT_RESIDENTS_OK: 10 profiles, 10 schedules, 320/360/390/1365, rain and weekdays, branch memory, opt-in story & cancel, duplicate guard, legacy unchanged, reload and read-only market handoff');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
