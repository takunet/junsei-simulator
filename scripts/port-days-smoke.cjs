// Offline-first daily life loop. Local or public URL; all saves in isolated contexts.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    const url = process.argv[2] || 'http://localhost/';
    async function start(options = {}) {
      const context = await browser.newContext({
        viewport:{width:360,height:800}, hasTouch:true, ...options
      });
      const page = await context.newPage();
      page.setDefaultTimeout(60000);
      page.on('pageerror', e => {errors.push(e.message); console.error(e.message)});
      if (!process.argv[2]) {
        await context.setOffline(true);
        await page.route(url, route=>route.fulfill({path:require.resolve('../index.html'),contentType:'text/html'}));
      }
      await page.goto(url);
      await page.waitForSelector('#titleNewGameBtn');
      return page;
    }
    const p = await start();
    const hit = id => p.tap('#'+id);
    const state = () => p.evaluate(() => {
      const s=window.__JUN_CORE.getSave();
      return {wallet:s.walletYen, day:s.day, hp:s.rpg.hp, slot:s.rpg.timeSlot, debt:s.junDebt, d:s.rpg.portDays};
    });
    const check = async (name) => {
      const width = p.viewportSize().width;
      const check = await p.evaluate(() => {
        const body=document.querySelector('#subViewBody');
        return {
          fits:body.scrollWidth<=body.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1,
          small:[...body.querySelectorAll('.port-nav button, .port-days button')].filter(b=>b.getBoundingClientRect().height<44).map(b=>b.id)
        };
      });
      assert.ok(check.fits, name+' overflow at '+width);
      assert.deepEqual(check.small,[],name+' undersized controls at '+width);
      if (process.env.SHOTS) {
        fs.mkdirSync(process.env.SHOTS,{recursive:true});
        await p.screenshot({path:path.join(process.env.SHOTS,'port-'+name+'-'+width+'.png')});
      }
    };
    // A full fridge of a single ingredient used to block every recipe forever.
    const fridge=await start({viewport:{width:320,height:640},reducedMotion:'reduce'});
    const touch=id=>fridge.tap('#'+id);
    const inventory=()=>fridge.evaluate(()=>{
      const s=window.__JUN_CORE.getSave(), d=s.rpg.portDays;
      return [s.walletYen,d.spent,d.stock,s.day,s.rpg.timeSlot,s.rpg.hp];
    });
    for (const id of ['titleNewGameBtn','wakeUpStartBtn','port-store']) await touch(id);
    await fridge.evaluate(()=>{
      for(let i=0;i<12;i++){
        document.getElementById('port-buy-0').click();
        document.getElementById('port-confirm').click();
      }
    });
    assert.equal(await fridge.locator('[id^="port-buy-"]:enabled').count(),0);
    await fridge.reload();
    for (const id of ['titleContinueBtn','navPhoneBtn','phoneKitchenBtn']) await touch(id);
    assert.equal(await fridge.locator('[id^="port-cook-"]:enabled').count(),0);
    const fullFridge=await inventory();
    assert.deepEqual(fullFridge,[2060,1440,[12,0,0,0],1,0,82]);
    await touch('port-drop-0');
    assert.match(await fridge.innerText('#port-drop-warning'),/元に戻せません。返金はありません/);
    await touch('port-cancel');
    assert.deepEqual(await inventory(),fullFridge);
    await fridge.press('#port-drop-0','Enter');
    await fridge.evaluate(()=>{
      const drop=document.getElementById('port-drop-confirm');
      drop.click();drop.click();
    });
    assert.deepEqual(await inventory(),[2060,1440,[11,0,0,0],1,0,82],'one discard, no refund or clock change');
    for(const id of ['port-store','port-buy-1','port-confirm','port-kitchen','port-cook-0']) await touch(id);
    await fridge.reload();
    await touch('titleContinueBtn');
    assert.deepEqual(await inventory(),[1970,1530,[10,0,0,0],1,0,91],'cooking works again and persists');
    await fridge.context().close();
    console.log('PORT_FRIDGE_OK: full fridge, reload, cancel, single discard, no refund, purchase, cook, reload');

    for (const id of ['titleNewGameBtn','wakeUpStartBtn']) await hit(id);
    await p.waitForSelector('.port-home');
    await check('home');
    const before=await state();
    await hit('port-store');
    await hit('port-buy-0');
    await check('quote');
    await hit('port-cancel');
    assert.deepEqual(await state(),before,'browsing and cancelled orders cannot change state');
    for (const i of [0,1]) {
      await hit('port-buy-'+i);
      await hit('port-confirm');
    }
    let snapshot=await state();
    assert.deepEqual(snapshot.d.stock,[1,1,0,0]);
    assert.equal(snapshot.wallet,before.wallet-210);
    await hit('port-kitchen');
    await check('cooking');
    await hit('port-cook-0');
    snapshot=await state();
    assert.equal(snapshot.hp,Math.min(100,before.hp+9));
    assert.equal(snapshot.slot,before.slot);
    assert.deepEqual(snapshot.d.stock,[0,0,0,0]);
    assert.equal(snapshot.d.meals,1);
    assert.ok(await p.isDisabled('#port-cook-0'));
    await hit('port-room');
    await hit('port-buy-4');
    await hit('port-confirm');
    await hit('port-spot-0');
    await hit('port-move-0');
    await hit('port-spot-1');
    await hit('port-buy-5');
    await hit('port-confirm');
    await hit('port-spot-1');
    snapshot=await state();
    assert.deepEqual(snapshot.d.spots,[-1,1,-1]);
    assert.ok(await p.locator('#port-move-0').isEnabled(),'displaced item still owned');
    await hit('port-move-0');
    await hit('port-spot-0');
    await hit('port-clean');
    assert.ok(await p.isDisabled('#port-clean'));
    await check('decorated');
    await hit('port-contacts');
    await hit('port-reply-0');
    await hit('port-walk-0');
    await check('friends');
    assert.equal(await p.locator('#port-walk-0').count(),0);
    snapshot=await state();
    assert.equal(snapshot.wallet,before.wallet-1470);
    assert.equal(snapshot.d.spent,1470);
    assert.equal(snapshot.d.contacts[0].trust,1);
    assert.equal(snapshot.slot,before.slot+1);
    assert.equal(snapshot.debt,before.debt);
    assert.ok(await p.evaluate(()=>window.__JUN_CORE.saveToSlot(1)));
    await p.reload();
    await hit('titleContinueBtn');
    assert.deepEqual(await state(),snapshot,'autosave retains room, purchases, meal and contacts');
    for (const id of ['navWarpBtn','locHalows','junMarketWork','port-aisle']) await hit(id);
    await p.waitForSelector('#port-work');
    for (const [width,height] of [[320,640],[360,800],[390,844],[430,932],[768,1024],[1365,900]]) {
      await p.setViewportSize({width,height});
      for (const name of ['store','kitchen','room','contacts']) {
        await hit('port-'+name);
        await check(name);
      }
    }
    console.log('PORT_SCREEN_OK: 320/360/390/430/768/1365');
    await p.press('#port-store','Enter');
    await p.press('#port-buy-2','Enter');
    await p.press('#port-confirm','Enter');
    assert.equal((await state()).wallet,snapshot.wallet-150);
    await p.press('#subViewBackBtn','Escape');
    await p.waitForSelector('#rpgSubView.open',{state:'hidden'});
    assert.ok(await p.evaluate(()=>window.__JUN_CORE.loadFromSlot(1)));
    assert.deepEqual(await state(),snapshot,'slot restores previous spending and inventory');

    // Grow the relationship via the normal day transition. No casino, RNG, or work needed.
    for (const day of [2,3]) {
      for (const id of ['navWarpBtn','locHome','sleepNextDayBtn','morningRiseBtn','navWarpBtn','locHome','port-contacts','port-reply-0','port-walk-0']) await hit(id);
      assert.equal((await state()).d.contacts[0].trust,day);
      if (day===2) await hit('subViewBackBtn');
    }
    assert.equal((await state()).wallet,snapshot.wallet-2000,'unchanged daily living charge');
    await hit('port-room');
    assert.equal(await p.locator('.port-scene [data-keepsake="0"]').count(),1,'earned keepsake');
    await check('keepsake');
    assert.ok(await p.isDisabled('#port-buy-6'),'cannot spend above available cash');

    // Isolated controlled fixtures for boundaries requiring many days or a particular catch.
    const cases=await p.evaluate(()=>{
      const core=window.__JUN_CORE, hub=window.__JUN_RPG, port=window.__JUN_PORT;
      const s=core.getSave(), r=s.rpg;
      const click=id=>document.getElementById('port-'+id).click();
      r.portDays={stock:[99,-1,'x',3], owned:[true,false,true], spots:[0,0,1]};
      port.open('store');
      const full=port.summary().stock===12 && document.getElementById('port-buy-1').disabled;
      s.walletYen=160; r.portDays={};
      port.open('store'); click('buy-2');
      const confirm=document.getElementById('port-confirm');
      confirm.click();confirm.click();
      const once=s.walletYen===10 && port.summary().stock===1;
      r.hp=95;r.onomichi={basket:[0],album:[0],visits:1};port.open('kitchen');click('cook-2');
      const cap=r.hp===100 && !r.onomichi.basket.length && port.summary().stock===0;
      s.walletYen=1000;port.open('store');click('buy-0');s.walletYen=300;click('confirm');
      const stale=s.walletYen===300 && port.summary().stock===0;
      hub.closeSubView();
      r.timeSlot=4;s.day=7;s.walletYen=30000;s.junDebt=1000000;r.momFoodDays=0;
      hub.advanceTimeSlot(1);
      const rent=s.day===8 && s.walletYen===1000 && s.junDebt===1006000;
      return {full,once,cap,stale,rent};
    });
    assert.deepEqual(cases,{full:true,once:true,cap:true,stale:true,rent:true});
    const seed=await p.evaluate(()=>window.__JUN_CORE.getSave());
    await p.context().close();
    delete seed.rpg.portDays;
    seed.version=4;
    const legacy=await start({storageState:{cookies:[],origins:[{origin:new URL(url).origin,localStorage:[
      {name:'dopamine_pachinko_debt_hell_v4',value:JSON.stringify(seed)}
    ]}]}});
    await legacy.tap('#titleContinueBtn');
    for (const id of ['navWarpBtn','locHome','port-room','port-clean']) await legacy.tap('#'+id);
    assert.deepEqual(await legacy.evaluate(()=>{
      const s=window.__JUN_CORE.getSave();
      return [s.version,s.walletYen,s.junDebt,s.rpg.portDays.clean,s.rpg.onomichi.visits];
    }),[5,1000,1006000,8,1]);
    assert.deepEqual(errors,[]);
    console.log('PORT_DAYS_OK: purchase confirmation, kitchen, room, social walk, reload, slots, 3 days, old-save migration, HP/cash/inventory boundaries, rent & weekly interest');
  } finally {await browser.close()}
})();
