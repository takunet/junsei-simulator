// Browser smoke and save-integrity regression tests.
// Run after: npm install --no-save --no-package-lock playwright
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const verifySaveExclusiveOwner = require('./save-exclusive-owner.cjs');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'));
const origin = 'http://127.0.0.1:4173';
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
  let recoveryContext;
  let futureContext;
  const pageErrors = [];
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(4173, '127.0.0.1', resolve);
    });
    browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROME || undefined });
    await verifySaveExclusiveOwner(browser);
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    page.on('pageerror', error => pageErrors.push(error.message));

    const response = await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200, 'game document should load');
    await page.waitForSelector('#titleScreen', { state: 'attached', timeout: 15000 });
    assert.match(await page.title(), /Junsei Simulator/, 'document title should be present');
    assert.equal(await page.locator('#titleNewGameBtn').count(), 1, 'new game entry should exist');
    assert.equal(await page.locator('#title3dCanvas').count(), 1, 'title 3D canvas should exist');
    assert.equal(await page.locator('#town3dCanvas').count(), 1, 'town 3D canvas should exist');
    assert.equal(await page.locator('#hamburgerOpenBtn').count(), 1, 'main menu entry should exist');

    // A wizard on either team used to throw in drawUnit3D and stop the match loop.
    // Render both deterministically without touching the deck, RNG, or save.
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:fixed;visibility:hidden;width:180px;height:240px';
      document.body.appendChild(canvas);
      let renderer;
      try {
        renderer = window.__JUN_3D.createDopaRoyale3DRenderer(canvas);
        const gl = canvas.getContext('webgl');
        if (!gl) throw new Error('Wizard regression requires WebGL');
        const wizard = { kind: 'wizard', hp: 135, r: 0.68, anim: 0, x: 0 };
        renderer.render({ towers: [], units: [
          { ...wizard, side: 'player', z: 5, yaw: 1.2 },
          { ...wizard, side: 'enemy', z: -5, yaw: -1.2 }
        ] });
        if (gl.getError() !== gl.NO_ERROR) throw new Error('Wizard frame failed WebGL validation');
      } finally {
        renderer?.destroy();
        canvas.remove();
      }
    });

    // Shared design system: theme tokens, touch sizes and narrow-screen containment.
    await page.setViewportSize({ width: 360, height: 740 });
    const uiMetrics = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const title = document.querySelector('#titleNewGameBtn');
      const nav = document.querySelector('.rpg-nav-btn');
      const subBack = document.querySelector('.sub-back-btn');
      const probe = document.createElement('button');
      probe.className = 'action-pill';
      probe.textContent = 'probe';
      document.querySelector('#app').appendChild(probe);
      const actionHeight = getComputedStyle(probe).minHeight;
      probe.remove();
      return {
        surface: root.getPropertyValue('--ui-surface-raised').trim(),
        titleHeight: parseFloat(getComputedStyle(title).minHeight),
        navHeight: parseFloat(getComputedStyle(nav).minHeight),
        subBackHeight: parseFloat(getComputedStyle(subBack).minHeight),
        actionHeight: parseFloat(actionHeight),
        screenWidth: document.querySelector('#titleScreen').clientWidth,
        screenScrollWidth: document.querySelector('#titleScreen').scrollWidth
      };
    });
    assert.ok(uiMetrics.surface, 'shared design tokens should load');
    assert.ok(uiMetrics.titleHeight >= 52, 'title primary action should meet touch target');
    assert.ok(uiMetrics.navHeight >= 48, 'bottom navigation should meet touch target');
    assert.ok(uiMetrics.subBackHeight >= 44, 'subview back control should meet touch target');
    assert.ok(uiMetrics.actionHeight >= 44, 'drawer actions should meet touch target');
    assert.ok(uiMetrics.screenScrollWidth <= uiMetrics.screenWidth + 2,
      'title screen should not overflow horizontally at 360px');


    // The settings panel groups only real, wired options and keeps them usable on a phone.
    const settingsState = await page.evaluate(() => {
      const core = window.__JUN_CORE;
      core.openDrawer('custom');
      const groups = Array.from(document.querySelectorAll('#drawerBody .settings-group'));
      const labels = groups.map(group => group.querySelector('.settings-group-title')?.textContent.trim());
      const settings = core.getSave().settings;
      const originalSpec = settings.spec;
      const originalAutoRight = settings.autoRightRush;
      const targetSpec = originalSpec === 'p319' ? 'p199' : 'p319';
      document.querySelector('.settings-group [data-key="spec"] [data-val="' + targetSpec + '"]').click();
      const specChanged = core.getSave().settings.spec === targetSpec;
      document.querySelector('.settings-group [data-key="spec"] [data-val="' + originalSpec + '"]').click();
      document.querySelector('#cfgRightBtn').click();
      const autoRightChanged = core.getSave().settings.autoRightRush !== originalAutoRight;
      document.querySelector('#cfgRightBtn').click();
      const buttonLabel = document.querySelector('#cfgRightBtn').textContent.trim();
      const drawerBody = document.querySelector('#drawerBody');
      const buttonMinHeight = parseFloat(getComputedStyle(document.querySelector('.settings-group .seg-btn')).minHeight);
      return {
        labels, specChanged, autoRightChanged, buttonLabel, buttonMinHeight,
        scrollWidth: drawerBody.scrollWidth, clientWidth: drawerBody.clientWidth
      };
    });
    assert.equal(settingsState.labels.length, 3, 'settings should have three clear groups');
    assert.equal(settingsState.specChanged, true, 'machine spec selector should update the save data');
    assert.equal(settingsState.autoRightChanged, true, 'auto-right setting should toggle the saved preference');
    assert.ok(settingsState.buttonMinHeight >= 40, 'settings choices should be touch friendly');
    assert.ok(settingsState.scrollWidth <= settingsState.clientWidth + 2,
      'settings panel should not overflow horizontally at 360px');
    await page.evaluate(() => window.__JUN_CORE.closeDrawer());

    // Facility dialog accessibility: labeled modal, initial focus, Escape, and focus return.
    await page.evaluate(() => {
      document.querySelector('#titleNewGameBtn').focus();
      window.__JUN_RPG.openSubView('アクセシビリティ検証施設', body => {
        body.innerHTML = '<div class="mg-card"><strong>表示テスト</strong><div class="mg-row4">' +
          '<button class="mg-btn dark">項目 A</button><button class="mg-btn dark">項目 B</button>' +
          '<button class="mg-btn dark">項目 C</button><button class="mg-btn dark">項目 D</button></div></div>';
      });
    });
    await page.waitForFunction(() => document.activeElement?.id === 'subViewTitle');
    const dialogState = await page.evaluate(() => {
      const view = document.querySelector('#rpgSubView');
      const title = document.querySelector('#subViewTitle');
      const back = document.querySelector('#subViewBackBtn');
      const body = document.querySelector('#subViewBody');
      return {
        role: view.getAttribute('role'),
        modal: view.getAttribute('aria-modal'),
        labelledBy: view.getAttribute('aria-labelledby'),
        titleRole: title.getAttribute('role'),
        focusId: document.activeElement.id,
        backHeight: parseFloat(getComputedStyle(back).minHeight),
        bodyWidth: body.clientWidth,
        bodyScrollWidth: body.scrollWidth
      };
    });
    assert.equal(dialogState.role, 'dialog', 'facility view should expose dialog semantics');
    assert.equal(dialogState.modal, 'true', 'facility view should be modal');
    assert.equal(dialogState.labelledBy, 'subViewTitle', 'facility dialog should have an accessible name');
    assert.equal(dialogState.titleRole, 'heading', 'facility title should be exposed as a heading');
    assert.equal(dialogState.focusId, 'subViewTitle', 'opening a facility should move focus to its heading');
    assert.ok(dialogState.backHeight >= 44, 'facility return action should meet the touch target');
    assert.ok(dialogState.bodyScrollWidth <= dialogState.bodyWidth + 2, 'facility content should fit narrow screens');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#rpgSubView').classList.contains('open'));
    assert.equal(await page.evaluate(() => document.activeElement.id), 'titleNewGameBtn',
      'closing a facility should restore focus to its opener');

    // Exercise the real game-center screen and its six compact activity tabs at 360px.
    await page.evaluate(() => window.__JUN_CENTER.openCenter());
    await page.waitForSelector('#centerCanvas', { state: 'attached' });
    const centerMetrics = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const tabs = Array.from(body.querySelectorAll('.gcTabBtn'));
      const canvas = body.querySelector('#centerCanvas');
      return {
        tabCount: tabs.length,
        tabHeights: tabs.map(el => parseFloat(getComputedStyle(el).minHeight)),
        bodyWidth: body.clientWidth,
        bodyScrollWidth: body.scrollWidth,
        canvasWidth: canvas.getBoundingClientRect().width,
        innerWidth: body.clientWidth
      };
    });
    assert.equal(centerMetrics.tabCount, 6, 'game center should retain all six activity tabs');
    assert.ok(centerMetrics.tabHeights.every(height => height >= 44), 'game center tabs should be touch friendly');
    assert.ok(centerMetrics.bodyScrollWidth <= centerMetrics.bodyWidth + 2, 'game center should not overflow at 360px');
    assert.ok(centerMetrics.canvasWidth <= centerMetrics.innerWidth + 2, 'game center canvas should fit its viewport');
    await page.evaluate(() => window.__JUN_RPG.closeSubView());

    // Exercise the real pachinko/slot floor selector and its responsive machine grid.
    await page.evaluate(() => window.__JUN_GAMBLE.openParlorHall('pachi'));
    await page.waitForSelector('#parlorGrid', { state: 'attached' });
    const parlorMetrics = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const grid = body.querySelector('#parlorGrid');
      const tabs = body.querySelectorAll('#tabPachiFloor, #tabSlotFloor');
      const cards = grid.children;
      return {
        tabCount: tabs.length,
        cardCount: cards.length,
        bodyWidth: body.clientWidth,
        bodyScrollWidth: body.scrollWidth,
        gridWidth: grid.clientWidth,
        gridScrollWidth: grid.scrollWidth
      };
    });
    assert.equal(parlorMetrics.tabCount, 2, 'parlor should retain both machine-floor tabs');
    assert.equal(parlorMetrics.cardCount, 6, 'parlor should render six machines on the selected floor');
    assert.ok(parlorMetrics.bodyScrollWidth <= parlorMetrics.bodyWidth + 2, 'parlor floor should not overflow at 360px');
    assert.ok(parlorMetrics.gridScrollWidth <= parlorMetrics.gridWidth + 2, 'parlor machine grid should fit its container');
    await page.evaluate(() => window.__JUN_RPG.closeSubView());

    // Real slot cabinet: deposit flow order, touch targets, keyboard-operable data panel.
    const originalSlotSave = await page.evaluate(() => JSON.stringify(window.__JUN_CORE.getSave()));
    await page.evaluate(() => window.__JUN_GAMBLE.openSlot());
    await page.waitForSelector('#slotCabEl', { state: 'attached' });
    const slot360 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const sand = document.querySelector('#slotSandUnit');
      const cabinet = document.querySelector('#slotCabEl');
      const rules = document.querySelector('#slotRulesCard');
      const rect = el => {
        const r = el.getBoundingClientRect();
        return { top: r.top, width: r.width, height: r.height };
      };
      const targets = [
        ...Array.from(document.querySelectorAll('#slotCabEl .slot-stop-btn')),
        document.querySelector('#slotCabEl #sFast10Btn'),
        ...Array.from(document.querySelectorAll('#slotSandUnit .sand-insert-btn'))
      ].map(el => {
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height, minHeight: parseFloat(getComputedStyle(el).minHeight) };
      });
      return {
        sand: rect(sand), cabinet: rect(cabinet), rules: rect(rules),
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        targets,
        toggleRole: document.querySelector('#slotTopDataBar').getAttribute('role'),
        stopLabels: Array.from(document.querySelectorAll('#slotCabEl .slot-stop-btn')).map(el => el.getAttribute('aria-label')),
        statusRole: document.querySelector('#slotMsg').getAttribute('role')
      };
    });
    assert.ok(slot360.sand.top < slot360.cabinet.top, 'mobile bill acceptor should appear before the slot cabinet');
    assert.ok(slot360.cabinet.top < slot360.rules.top, 'slot cabinet should appear before its safety / shortcut panel');
    assert.ok(slot360.bodyScrollWidth <= slot360.bodyWidth + 2, 'slot screen should not overflow at 360px');
    assert.ok(slot360.targets.every(t => t.width >= 44 && t.height >= 44 && t.minHeight >= 44),
      'slot stop, fast-play, and cash-in controls should meet 44px touch targets');
    assert.equal(slot360.toggleRole, 'button', 'machine-data toggle should expose a button role');
    assert.deepEqual(slot360.stopLabels, ['左リールを停止', '中リールを停止', '右リールを停止'],
      'stop controls should have explicit accessible names');
    assert.equal(slot360.statusRole, 'status', 'slot result messages should be announced as status updates');
    await page.locator('#slotTopDataBar').press('Enter');
    assert.equal(await page.locator('#slotTopDataBar').getAttribute('aria-expanded'), 'true',
      'machine-data panel should expand via Enter');
    assert.equal(await page.locator('#slotTopDataDetail').getAttribute('aria-hidden'), 'false',
      'expanded machine-data panel should be exposed to assistive technology');
    await page.locator('#slotTopDataBar').press('Space');
    assert.equal(await page.locator('#slotTopDataBar').getAttribute('aria-expanded'), 'false',
      'machine-data panel should collapse via Space');

    await page.setViewportSize({ width: 320, height: 740 });
    const slot320 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const deck = document.querySelector('#slotHwDeck');
      const sand = document.querySelector('#slotSandUnit');
      const targets = [
        ...Array.from(document.querySelectorAll('#slotCabEl .slot-stop-btn')),
        document.querySelector('#slotCabEl #sFast10Btn'),
        ...Array.from(document.querySelectorAll('#slotSandUnit .sand-insert-btn'))
      ];
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        deckWidth: deck.clientWidth, deckScrollWidth: deck.scrollWidth,
        sandWidth: sand.clientWidth, sandScrollWidth: sand.scrollWidth,
        targetSizes: targets.map(el => {
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height };
        })
      };
    });
    assert.ok(slot320.bodyScrollWidth <= slot320.bodyWidth + 2, 'slot screen should not overflow at 320px');
    assert.ok(slot320.deckScrollWidth <= slot320.deckWidth + 2, 'slot control deck should fit at 320px');
    assert.ok(slot320.sandScrollWidth <= slot320.sandWidth + 2, 'slot bill acceptor should fit at 320px');
    assert.ok(slot320.targetSizes.every(t => t.width >= 44 && t.height >= 44),
      'slot touch controls should stay at least 44px at 320px');
    await page.evaluate(original => {
      window.__JUN_RPG.closeSubView();
      window.__JUN_CORE.setSave(JSON.parse(original));
      window.__JUN_CORE.persist(true);
    }, originalSlotSave);

    // Direct slot tests can leave the opening scene above the next facility.
    // Complete its normal action before exercising actual pointer input in WINS.
    const raceWakeup = page.locator('#rpgEventModal.open #wakeUpStartBtn');
    if (await raceWakeup.count()) {
      await raceWakeup.click();
      await page.locator('#rpgEventModal.open').waitFor({ state: 'detached' });
      await page.locator('#subViewBackBtn').click();
      await page.locator('#rpgSubView.open').waitFor({ state: 'detached' });
    }
    assert.equal(await page.locator('#rpgEventModal.open').count(), 0, 'the WINS controls should be unobstructed');
    const originalRaceSave = await page.evaluate(() => JSON.stringify(window.__JUN_CORE.getSave()));
    await page.setViewportSize({ width: 360, height: 740 });
    await page.evaluate(() => window.__JUN_GAMBLE.openHorse());
    await page.waitForSelector('#horseCanvas', { state: 'attached' });
    const horse360 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const card = document.querySelector('#horseBetCard');
      const row = document.querySelector('#horseList .racer-row');
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        rows: body.querySelectorAll('#horseList .racer-row').length,
        rowTag: row.tagName,
        betTabs: card.querySelectorAll('.race-bet-tab').length,
        stakeCount: card.querySelectorAll('.race-stake-options button').length,
        cardWidth: card.clientWidth, cardScrollWidth: card.scrollWidth,
        targets: Array.from(body.querySelectorAll('#horseBetCard .race-bet-tab, #horseBetCard .race-stake-options button, #horseStartBtn')).map(el => {
          const r = el.getBoundingClientRect(); return { width: r.width, height: r.height };
        })
      };
    });
    assert.equal(horse360.rows, 6, 'horse race should list all six runners');
    assert.equal(horse360.rowTag, 'BUTTON', 'horse selections should be keyboard-operable native buttons');
    assert.equal(horse360.betTabs, 6, 'horse screen should retain all six ticket types');
    assert.equal(horse360.stakeCount, 5, 'horse screen should retain four stakes and MAX');
    assert.ok(horse360.bodyScrollWidth <= horse360.bodyWidth + 2, 'horse screen should fit at 360px');
    assert.ok(horse360.cardScrollWidth <= horse360.cardWidth + 2, 'horse bet card should fit at 360px');
    assert.equal(horse360.targets.length, 12, 'all ticket, stake and start controls should be measured');
    assert.ok(horse360.targets.every(t => t.width >= 44 && t.height >= 44), 'horse bet and start controls should be touch friendly');
    const ticket = page.locator('#horseStartBtn');
    assert.match(await ticket.textContent(), /単勝1番¥1,000/, 'the default ticket must be visible before buying');
    await page.locator('#horseList .racer-row[data-racer-index="1"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
    const horseKeyboardSelection = await page.evaluate(() => ({
      activeIndex: document.activeElement?.dataset?.racerIndex || '',
      activePressed: document.activeElement?.getAttribute('aria-pressed') || '',
      selected: document.querySelector('#horseList .racer-row[data-racer-index="1"]')?.getAttribute('aria-pressed') || ''
    }));
    assert.equal(horseKeyboardSelection.selected, 'true', 'Enter should select the focused horse');
    assert.equal(horseKeyboardSelection.activeIndex, '1', 'horse selection should retain keyboard focus');
    assert.equal(horseKeyboardSelection.activePressed, 'true', 'focused horse should expose its selected state');
    assert.equal(await page.locator('#horseBetCard .race-ticket-summary').getAttribute('aria-live'), 'polite',
      'horse ticket summary should announce selection changes');

    await page.setViewportSize({ width: 320, height: 740 });
    const horse320 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const card = document.querySelector('#horseBetCard');
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        cardWidth: card.clientWidth, cardScrollWidth: card.scrollWidth,
        tabs: Array.from(card.querySelectorAll('.race-bet-tab')).map(el => {
          const r = el.getBoundingClientRect(); return { width: r.width, height: r.height };
        })
      };
    });
    assert.ok(horse320.bodyScrollWidth <= horse320.bodyWidth + 2, 'horse screen should fit at 320px');
    assert.ok(horse320.cardScrollWidth <= horse320.cardWidth + 2, 'horse betting controls should fit at 320px');
    assert.ok(horse320.tabs.every(t => t.width >= 44 && t.height >= 44), 'horse ticket tabs should remain tappable at 320px');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.locator('[data-htype="trifecta"]').click();
    await page.locator('#horseList [data-racer-index="1"]').click();
    assert.match(await ticket.textContent(), /あと1頭必要/, 'incomplete tickets should indicate the missing pick');
    await page.locator('#horseList [data-racer-index="5"]').click();
    await page.locator('.hBetBtn[data-v="3000"]').click();
    assert.match(await ticket.textContent(), /3連単1番 → 3番 → 6番¥3,000/, 'the ticket must show picks in finish order and the stake');
    assert.match(await ticket.getAttribute('aria-label'), /3連単、1着1番、2着3番、3着6番、3,000円/);
    assert.ok(await ticket.evaluate(btn => {
      const view = document.querySelector('.horse-race-layout').getBoundingClientRect();
      const r = btn.getBoundingClientRect();
      return view.bottom <= r.top && r.bottom <= innerHeight && btn.scrollWidth <= btn.clientWidth + 2;
    }), 'the ticket must fit below the runners without covering them at 320×568');
    assert.equal(await page.evaluate(() => window.__JUN_CORE.getSave().walletYen), JSON.parse(originalRaceSave).walletYen,
      'editing a ticket must not spend cash');
    await page.evaluate(() => window.__JUN_RPG.closeSubView());
    await page.evaluate(original => {
      window.__JUN_CORE.setSave(JSON.parse(original));
      window.__JUN_CORE.persist(true);
    }, originalRaceSave);

    await page.setViewportSize({ width: 360, height: 740 });
    await page.evaluate(() => window.__JUN_GAMBLE.openBoat());
    await page.waitForSelector('#boatCanvas', { state: 'attached' });
    const boat360 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const card = document.querySelector('#boatBetCard');
      const row = document.querySelector('#boatList .racer-row');
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        rows: body.querySelectorAll('#boatList .racer-row').length,
        rowTag: row.tagName,
        betTabs: card.querySelectorAll('.race-bet-tab').length,
        stakeCount: card.querySelectorAll('.race-stake-options button').length,
        cardWidth: card.clientWidth, cardScrollWidth: card.scrollWidth,
        tabSizes: Array.from(card.querySelectorAll('.race-bet-tab')).map(el => {
          const r = el.getBoundingClientRect(); return { width: r.width, height: r.height };
        }),
        touchTargets: Array.from(card.querySelectorAll('.race-stake-options button, #boatStartBtn')).map(el => {
          const r = el.getBoundingClientRect(); return { width: r.width, height: r.height };
        })
      };
    });
    assert.equal(boat360.rows, 6, 'boat race should list all six lanes');
    assert.equal(boat360.rowTag, 'BUTTON', 'boat selections should be keyboard-operable native buttons');
    assert.equal(boat360.betTabs, 5, 'boat screen should retain all five ticket types');
    assert.equal(boat360.stakeCount, 5, 'boat screen should retain four stakes and MAX');
    assert.ok(boat360.bodyScrollWidth <= boat360.bodyWidth + 2, 'boat screen should fit at 360px');
    assert.ok(boat360.cardScrollWidth <= boat360.cardWidth + 2, 'boat betting card should fit at 360px');
    assert.ok(boat360.tabSizes.every(t => t.width >= 44 && t.height >= 44), 'boat ticket tabs should be touch friendly');
    assert.ok(boat360.touchTargets.every(t => t.width >= 44 && t.height >= 44), 'boat stake and start buttons should be touch friendly');
    await page.locator('#boatList .racer-row[data-racer-index="2"]').focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(120);
    const boatKeyboardSelection = await page.evaluate(() => ({
      activeIndex: document.activeElement?.dataset?.racerIndex || '',
      activePressed: document.activeElement?.getAttribute('aria-pressed') || '',
      selected: document.querySelector('#boatList .racer-row[data-racer-index="2"]')?.getAttribute('aria-pressed') || ''
    }));
    assert.equal(boatKeyboardSelection.selected, 'true', 'Space should select the focused boat');
    assert.equal(boatKeyboardSelection.activeIndex, '2', 'boat selection should retain keyboard focus');
    assert.equal(boatKeyboardSelection.activePressed, 'true', 'focused boat should expose its selected state');

    await page.setViewportSize({ width: 320, height: 740 });
    const boat320 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const card = document.querySelector('#boatBetCard');
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        cardWidth: card.clientWidth, cardScrollWidth: card.scrollWidth,
        betColumns: getComputedStyle(card.querySelector('.boat-bet-tabs')).gridTemplateColumns
      };
    });
    assert.ok(boat320.bodyScrollWidth <= boat320.bodyWidth + 2, 'boat screen should fit at 320px');
    assert.ok(boat320.cardScrollWidth <= boat320.cardWidth + 2, 'boat betting card should fit at 320px');
    assert.equal(boat320.betColumns.split(' ').length, 3, 'boat ticket tabs should use three columns on phones');
    await page.evaluate(() => window.__JUN_RPG.closeSubView());
    await page.evaluate(original => {
      window.__JUN_CORE.setSave(JSON.parse(original));
      window.__JUN_CORE.persist(true);
    }, originalRaceSave);


    // Black Rose casino: exercise every real game view without dealing or placing a bet.
    const originalCasinoSave = await page.evaluate(() => JSON.stringify(window.__JUN_CORE.getSave()));
    await page.setViewportSize({ width: 360, height: 740 });
    await page.evaluate(() => window.__JUN_GAMBLE.openCasino());
    await page.waitForSelector('#casinoGamePanel', { state: 'attached' });
    // Direct facility APIs intentionally bypass the title flow. Complete the
    // first-run wake-up prologue through its real primary action before testing
    // pointer-based casino navigation behind modal overlays.
    const wakeupStart = page.locator('#rpgEventModal.open #wakeUpStartBtn');
    if (await wakeupStart.count()) {
      await wakeupStart.click();
      await page.waitForFunction(() => !document.querySelector('#rpgEventModal')?.classList.contains('open'));
      await page.evaluate(() => window.__JUN_GAMBLE.openCasino());
      await page.waitForSelector('#casinoGamePanel', { state: 'attached' });
    }
    assert.equal(await page.locator('#rpgEventModal.open').count(), 0,
      'casino pointer tests should run with modal overlays dismissed through their real flow');
    const poker360 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const tabs = Array.from(document.querySelectorAll('.casino-game-tab'));
      const deal = document.querySelector('#pkDealBtn');
      const r = el => {
        const rect = el.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      };
      return {
        tabs: tabs.map(el => ({ pressed: el.getAttribute('aria-pressed'), ...r(el) })),
        selectedTab: tabs.filter(el => el.getAttribute('aria-pressed') === 'true').length,
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        stageWidth: r(document.querySelector('#pokerStageWrap')).width,
        deal: deal && r(deal),
        statusRole: document.querySelector('#casinoLog')?.getAttribute('role'),
        statusLive: document.querySelector('#casinoLog')?.getAttribute('aria-live'),
        canvasRole: document.querySelector('#poker3dCanvas')?.getAttribute('role')
      };
    });
    assert.equal(poker360.tabs.length, 4, 'casino should expose all four games');
    assert.equal(poker360.selectedTab, 1, 'exactly one casino game tab should be selected');
    assert.ok(poker360.tabs.every(t => t.width >= 44 && t.height >= 44), 'casino game tabs should be touch friendly');
    assert.ok(poker360.bodyScrollWidth <= poker360.bodyWidth + 2, 'poker should fit at 360px');
    assert.ok(poker360.stageWidth <= poker360.bodyWidth + 2, 'poker table should fit at 360px');
    assert.ok(poker360.deal && poker360.deal.width >= 44 && poker360.deal.height >= 44, 'poker deal button should be touch friendly');
    assert.equal(poker360.statusRole, 'status', 'poker result log should be announced as a status');
    assert.equal(poker360.statusLive, 'polite', 'poker result announcements should be polite');
    assert.equal(poker360.canvasRole, 'img', '3D poker canvas should have an accessible description');

    await page.locator('#casTabBj').press('Enter');
    await page.waitForFunction(() => document.querySelector('#casTabBj')?.getAttribute('aria-pressed') === 'true');
    const blackjack360 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const targets = Array.from(document.querySelectorAll('#casinoTable #bjDealBtn, .casBetBtn'));
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        selectedTabs: Array.from(document.querySelectorAll('.casino-game-tab')).filter(el => el.getAttribute('aria-pressed') === 'true').length,
        activeTabFocused: document.activeElement?.id === 'casTabBj',
        deal: document.querySelector('#bjDealBtn')?.getBoundingClientRect().toJSON(),
        targetSizes: targets.map(el => {
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height };
        }),
        rateCount: document.querySelectorAll('.casBetBtn').length,
        handGroups: Array.from(document.querySelectorAll('#casinoTable .card-hand')).map(el => el.getAttribute('aria-label')),
        rateStateCount: document.querySelectorAll('.casBetBtn[aria-pressed="true"]').length,
        statusRole: document.querySelector('#casinoLog')?.getAttribute('role')
      };
    });
    assert.equal(blackjack360.selectedTabs, 1, 'keyboard activation should update the active casino tab');
    assert.equal(blackjack360.activeTabFocused, true, 'keyboard casino tab activation should retain focus on the selected tab');
    assert.ok(blackjack360.bodyScrollWidth <= blackjack360.bodyWidth + 2, 'blackjack should fit at 360px');
    assert.ok(blackjack360.deal.height >= 44, 'blackjack deal action should meet the touch target');
    assert.ok(blackjack360.targetSizes.every(t => t.width >= 44 && t.height >= 44), 'blackjack rate controls should be touch friendly');
    assert.equal(blackjack360.handGroups.length, 2, 'blackjack should expose both hands as named groups');
    assert.equal(blackjack360.rateCount, 5, 'blackjack should expose the default 1000 yen rate plus four preset rates');
    assert.equal(blackjack360.rateStateCount, 1, 'blackjack should expose exactly one selected stake');
    assert.equal(blackjack360.statusRole, 'status', 'blackjack results should use a live status region');

    await page.locator('#casTabBac').click();
    const baccarat360 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const bets = Array.from(document.querySelectorAll('.casino-baccarat-bets .mg-btn'));
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        betSizes: bets.map(el => {
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height, label: el.getAttribute('aria-label') };
        }),
        hands: Array.from(document.querySelectorAll('.casino-baccarat-hands .card-hand')).map(el => el.getAttribute('aria-label')),
        statusRole: document.querySelector('#casinoLog')?.getAttribute('role')
      };
    });
    assert.ok(baccarat360.bodyScrollWidth <= baccarat360.bodyWidth + 2, 'baccarat should fit at 360px');
    assert.equal(baccarat360.betSizes.length, 3, 'baccarat should retain player, tie, and banker bets');
    assert.ok(baccarat360.betSizes.every(t => t.width >= 44 && t.height >= 44), 'baccarat bet choices should be touch friendly');
    assert.ok(baccarat360.betSizes.every(t => t.label), 'baccarat bet choices should have explicit accessible names');
    assert.deepEqual(baccarat360.hands, ['PLAYERの手札', 'BANKERの手札'], 'baccarat hands should be named groups');
    assert.equal(baccarat360.statusRole, 'status', 'baccarat results should use a live status region');

    await page.setViewportSize({ width: 320, height: 740 });
    const baccarat320 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const tabs = Array.from(document.querySelectorAll('.casino-game-tab'));
      const bets = Array.from(document.querySelectorAll('.casino-baccarat-bets .mg-btn'));
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        tabs: tabs.map(el => {
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height };
        }),
        bets: bets.map(el => {
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height };
        }),
        tableWidth: document.querySelector('#casinoTable').clientWidth,
        tableScrollWidth: document.querySelector('#casinoTable').scrollWidth
      };
    });
    assert.ok(baccarat320.bodyScrollWidth <= baccarat320.bodyWidth + 2, 'baccarat should fit at 320px');
    assert.ok(baccarat320.tableScrollWidth <= baccarat320.tableWidth + 2, 'baccarat table should not overflow at 320px');
    assert.ok(baccarat320.tabs.every(t => t.width >= 44 && t.height >= 44), 'casino tabs should stay touch friendly at 320px');
    assert.ok(baccarat320.bets.every(t => t.width >= 44 && t.height >= 44), 'baccarat bets should stay touch friendly at 320px');

    await page.locator('#casTabPoker').click();
    const poker320 = await page.evaluate(() => {
      const body = document.querySelector('#subViewBody');
      const stage = document.querySelector('#pokerStageWrap');
      const deal = document.querySelector('#pkDealBtn');
      const rates = Array.from(document.querySelectorAll('.pkUnitBtn'));
      const r = el => {
        const rect = el.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      };
      return {
        bodyWidth: body.clientWidth, bodyScrollWidth: body.scrollWidth,
        stageWidth: stage.getBoundingClientRect().width,
        stageScrollWidth: stage.scrollWidth,
        deal: r(deal),
        rates: rates.map(r),
        rateStateCount: rates.filter(el => el.getAttribute('aria-pressed') === 'true').length
      };
    });
    assert.ok(poker320.bodyScrollWidth <= poker320.bodyWidth + 2, 'poker should fit at 320px');
    assert.ok(poker320.stageScrollWidth <= poker320.stageWidth + 2, 'poker stage should not overflow at 320px');
    assert.ok(poker320.deal.width >= 44 && poker320.deal.height >= 44, 'poker deal action should stay touch friendly at 320px');
    assert.ok(poker320.rates.every(t => t.width >= 44 && t.height >= 44), 'poker rate controls should stay touch friendly at 320px');
    assert.equal(poker320.rateStateCount, 1, 'poker should expose exactly one selected coin rate');
    await page.evaluate(() => window.__JUN_RPG.closeSubView());
    await page.evaluate(original => {
      window.__JUN_CORE.setSave(JSON.parse(original));
      window.__JUN_CORE.persist(true);
    }, originalCasinoSave);

    await page.setViewportSize({ width: 1365, height: 900 });


    await page.waitForFunction(() => {
      const core = window.__JUN_CORE;
      return core && typeof core.saveToSlot === 'function' &&
        typeof core.loadFromSlot === 'function' &&
        typeof core.getDiagnostics === 'function';
    }, null, { timeout: 10000 });

    const slotSaved = await page.evaluate(() => {
      const core = window.__JUN_CORE;
      const original = JSON.parse(JSON.stringify(core.getSave()));
      core.setSave({ ...original, walletYen: 54321 });
      return core.saveToSlot(1);
    });
    assert.equal(slotSaved, true, 'manual slot should save');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__JUN_CORE && typeof window.__JUN_CORE.loadFromSlot === 'function');
    const slotResult = await page.evaluate(() => {
      const core = window.__JUN_CORE;
      const slot = core.getSaveSlots()[0];
      core.setSave({ ...JSON.parse(JSON.stringify(core.getSave())), walletYen: 1 });
      const loaded = core.loadFromSlot(1);
      const wallet = core.getSave().walletYen;
      const removed = core.deleteSaveSlot(1);
      return { slot, loaded, wallet, removed };
    });
    assert.equal(slotResult.slot.walletYen, 54321, 'manual slot should persist across reload');
    assert.equal(slotResult.loaded, true, 'manual slot should restore');
    assert.equal(slotResult.wallet, 54321, 'restored slot should preserve player cash');
    assert.equal(slotResult.removed, true, 'manual slot should delete');

    await page.evaluate(() => {
      window.dispatchEvent(new ErrorEvent('error', {
        message: 'browser-smoke-diagnostic-probe',
        filename: 'browser-smoke.cjs',
        lineno: 1,
        colno: 1
      }));
    });
    const diagnostics = await page.evaluate(() => window.__JUN_CORE.getDiagnostics());
    assert.ok(diagnostics.some(item => item.message === 'browser-smoke-diagnostic-probe'),
      'global error listener should record a local diagnostic');
    await page.evaluate(() => window.__JUN_CORE.clearDiagnostics());

    const primaryKey = 'junchan_gamble_rpg_v7';
    const backupKey = primaryKey + '::backup';
    const legacyKey = 'dopamine_pachinko_debt_hell_v4';

    // The periodic save creates a valid v5 primary and rotates a prior copy to backup.
    await page.waitForFunction((key) => {
      try {
        const raw = localStorage.getItem(key);
        const saved = raw && JSON.parse(raw);
        return saved && saved.version === 5;
      } catch (_) { return false; }
    }, primaryKey, { timeout: 10000 });
    const firstSave = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), primaryKey);
    assert.equal(firstSave.version, 5, 'new saves should use schema v5');

    await page.waitForFunction((key) => {
      try {
        const raw = localStorage.getItem(key);
        const saved = raw && JSON.parse(raw);
        return saved && saved.version === 5;
      } catch (_) { return false; }
    }, backupKey, { timeout: 10000 });

    // Use an isolated browser context to simulate an abrupt close without
    // firing beforeunload/pagehide handlers from the original page.
    const recoveryData = { ...firstSave, walletYen: 123456, lastSavedAt: Date.now() + 60000 };
    recoveryContext = await browser.newContext({
      storageState: {
        cookies: [],
        origins: [{
          origin,
          localStorage: [
            { name: primaryKey, value: '{corrupt-json' },
            { name: backupKey, value: JSON.stringify(recoveryData) }
          ]
        }]
      }
    });
    const recoveryPage = await recoveryContext.newPage({ viewport: { width: 1365, height: 900 } });
    recoveryPage.on('pageerror', error => pageErrors.push(error.message));
    await recoveryPage.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    await recoveryPage.waitForFunction(({ primaryKey }) => {
      try {
        const raw = localStorage.getItem(primaryKey);
        const saved = raw && JSON.parse(raw);
        return saved && saved.walletYen === 123456 && saved.version === 5;
      } catch (_) { return false; }
    }, { primaryKey }, { timeout: 10000 });

    // A valid v4 save on the old key should migrate to v5 without losing progress.
    const legacyData = { ...recoveryData, version: 4, walletYen: 654321, lastSavedAt: Date.now() + 120000 };
    await recoveryPage.evaluate(({ primaryKey, backupKey, legacyKey, legacyData }) => {
      localStorage.removeItem(primaryKey);
      localStorage.removeItem(backupKey);
      localStorage.setItem(legacyKey, JSON.stringify(legacyData));
    }, { primaryKey, backupKey, legacyKey, legacyData });
    await recoveryPage.reload({ waitUntil: 'domcontentloaded' });
    await recoveryPage.waitForFunction(({ primaryKey }) => {
      try {
        const raw = localStorage.getItem(primaryKey);
        const saved = raw && JSON.parse(raw);
        return saved && saved.walletYen === 654321 && saved.version === 5;
      } catch (_) { return false; }
    }, { primaryKey }, { timeout: 10000 });

    // A newer schema is never downgraded by this client’s autosave timer.
    const futureData = {
      version: 99,
      day: 9,
      walletYen: 777777,
      totalSpins: 100,
      lastSavedAt: Date.now() + 300000
    };
    const futureRaw = JSON.stringify(futureData);
    futureContext = await browser.newContext({
      storageState: {
        cookies: [],
        origins: [{ origin, localStorage: [{ name: primaryKey, value: futureRaw }] }]
      }
    });
    const futurePage = await futureContext.newPage({ viewport: { width: 1365, height: 900 } });
    futurePage.on('pageerror', error => pageErrors.push(error.message));
    await futurePage.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    await futurePage.waitForFunction(() => window.__JUN_CORE && typeof window.__JUN_CORE.persist === 'function');
    await futurePage.waitForTimeout(3200);
    const protectedRaw = await futurePage.evaluate(key => localStorage.getItem(key), primaryKey);
    assert.equal(protectedRaw, futureRaw, 'future-version save must not be overwritten');

    // Follow the same route as a new player, including the return to the storefront.
    const street = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true });
    street.on('pageerror', error => pageErrors.push(error.message));
    await street.goto(origin);
    assert.ok(await street.locator('.title-street').evaluate(img => img.naturalWidth > 0));
    await street.evaluate(() => {
      const sfx = window.__JUN_CORE.sfx;
      const play = sfx.playSceneBgm.bind(sfx);
      sfx.playSceneBgm = name => {
        window.lastTrack = name;
        play(name);
      };
    });
    for (const id of ['titleNewGameBtn', 'wakeUpStartBtn', 'subViewBackBtn', 'navWarpBtn', 'locCenter']) {
      await street.tap('#' + id);
    }
    await street.waitForSelector('#gcDrop');
    assert.equal(await street.evaluate(() => window.lastTrack), 'arcade');
    await street.tap('#subViewBackBtn');
    await street.waitForSelector('#townEnterDoorBtn.show[data-loc-id="locCenter"]');
    assert.equal(await street.evaluate(() => window.lastTrack), 'town_day');
    assert.equal(await street.locator('.map3d-pin[data-id="navFinanceBtn"]').count(), 1);
    assert.ok(await street.evaluate(() => document.querySelector('#joyBase').getBoundingClientRect().right
      <= document.querySelector('#townEnterDoorBtn').getBoundingClientRect().left));
    await street.tap('#townEnterDoorBtn');
    await street.tap('[data-tab="air"]');
    await street.tap('#gcAirStart');
    await street.press('#centerCanvas', 'ArrowRight');
    await street.tap('[data-tab="peak"]');
    await street.tap('#peakPlus');
    assert.equal(await street.innerText('#peakBet'), 'BET 11');
    await street.press('#peakMinus', 'Enter');
    assert.equal(await street.innerText('#peakBet'), 'BET 10');
    await street.tap('#peakFire');
    await street.waitForFunction(() => !document.querySelector('#peakFire').disabled);
    assert.match(await street.textContent('#gcMsg'), /差引/);
    await street.tap('[data-tab="air"]');
    assert.ok(await street.isDisabled('#gcAirStart'), 'returning to an active match must not charge again');

    // Use an isolated wallet. Zero loses even-money bets and pays a straight bet once.
    await street.emulateMedia({ reducedMotion: 'reduce' });
    const totals = await street.evaluate(() => {
      window.__JUN_GAMBLE.openCasino();
      document.querySelector('#casTabWheel').click();
      const save = window.__JUN_CORE.getSave();
      const original = Math.random;
      const balances = [];
      try {
        Math.random = () => 0;
        save.walletYen = 2000;
        for (const choice of ['偶数', '0']) {
          const bet = document.querySelector('#wheelBet');
          bet.value = choice;
          bet.dispatchEvent(new Event('change'));
          document.querySelector('#wheelSpin').click();
          balances.push(save.walletYen);
        }
      } finally { Math.random = original; }
      return balances;
    });
    assert.deepEqual(totals, [1000, 36000]);
    await street.close();

    assert.deepEqual(pageErrors, [], 'startup, recovery, and migration must not throw uncaught page errors');
    console.log('BROWSER_SMOKE_OK: startup, wizard WebGL rendering, responsive UI, grouped settings, facility dialog focus/keyboard behavior, game-center and parlor layouts, 320px/360px slot cabinet and horse/boat race screens, race runner/lane keyboard selection and focus retention, Black Rose casino poker/blackjack/baccarat layouts at 320px/360px, casino tab keyboard activation and focus retention, selectable default 1000 yen rate, hand semantics, live result regions and mobile bet targets, slot data-panel keyboard access, save slots, diagnostics, backup recovery, v4 migration, and future-schema protection');
  } catch (error) {
    console.error('BROWSER_SMOKE_FAIL:', error);
    process.exitCode = 1;
  } finally {
    if (recoveryContext) await recoveryContext.close();
    if (futureContext) await futureContext.close();
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})();
