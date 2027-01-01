// Run against a generated Web release or the standalone build served from localhost.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2] || '.');
const origin = 'http://localhost/junsei-simulator/';
const types = {'.js':'text/javascript','.html':'text/html','.png':'image/png','.bin':'application/octet-stream'};
async function visit(browser,width,height) {
  const touch = width < 600;
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,serviceWorkers:'block',offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const url = new URL(r.request().url());
    if (!url.href.startsWith(origin)) return r.abort();
    const name = url.pathname.slice('/junsei-simulator/'.length)||'index.html';
    const file = path.resolve(dir,name);
    if (!file.startsWith(dir+path.sep)||!fs.existsSync(file)) return r.abort();
    return r.fulfill({path:file,contentType:types[path.extname(name)]||'application/json'});
  });
  const at = id=>page.locator('#'+id);
  const tap = l => l[touch?'tap':'click']();
  const press = id=>tap(at(id));
  const tab = name=>tap(page.locator('.gcTabBtn[data-tab="'+name+'"]'));
  const state = ()=>page.evaluate(()=>{
    const {lastSavedAt,...s}=__JUN_CORE.getSave();
    return s;
  });
  const shot = async name=>{
    if(process.env.ARC_SHOTS)await page.screenshot({path:path.join(process.env.ARC_SHOTS,width+'-'+name+'.png')});
  };
  try {
    await page.goto(origin+'?mode=free');
    for(const id of ['titleNewGameBtn','wakeUpStartBtn','leaveRoomToTownBtn','navWarpBtn','locCenter'])await press(id);
    await tab('smart');
    const before=await state();
    assert.equal(before.rpg.medals,100);
    await press('gcSmartPaid');
    assert.equal(await at('bellCabinet').getAttribute('data-paid'),'true');
    await press('bellTimed');
    await at('bellMedals').filter({hasText:'80枚'}).waitFor();
    assert.equal((await state()).rpg.medals,80);
    await page.locator('#bellShoot[aria-disabled="false"]').waitFor();
    await at('bellShoot').scrollIntoViewIfNeeded();
    if(touch){
      const cdp=await page.context().newCDPSession(page);
      const box=await at('bellShoot').boundingBox();
      const pt={x:box.x+box.width/2,y:box.y+box.height/2};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
      await page.waitForTimeout(420);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else await at('bellShoot').press('Space',{delay:420});
    await at('bellLeft').filter({hasText:/^9$/}).waitFor();
    await press('bellBack');
    await at('bellHeading').filter({hasText:'精算完了'}).waitFor();
    const receipt=await at('bellSummary').innerText();
    const [,credit]=receipt.match(/投入 20枚 . 受取 (\d+)枚/);
    const total=80+Number(credit);
    await shot('settled');
    await press('bellBack');
    await at('gcSmartPaid').waitFor();
    const paid=await state();
    assert.equal(paid.rpg.medals,total);
    assert.equal(paid.walletYen,before.walletYen);
    await tab('medal');
    await press('gcPinOpen');
    await press('pinLaunch');
    await at('harborPin').filter({has:page.locator('#pinLaunch:disabled')}).waitFor();
    await press('pinPause');
    await press('pinBack');
    assert.deepEqual(await state(),paid);
    await tab('crane');
    await press('gcCranePhysicsPractice');
    await press('craneTop');
    await press('cranePreviewCanvas');
    await press('cranePreviewBack');
    assert.deepEqual(await state(),paid);
    await tab('smart');
    await press('gcSmartTrial');
    assert.equal(await at('bellMedals').count(),0);
    await press('bellBack');
    await press('gcSmartPaid');
    await at('bellTimed').waitFor();
    assert.equal(await at('bellMedals').innerText(),total+'枚');
    await shot('return');
    await press('bellBack');
    assert.deepEqual(await state(),paid);
    assert.deepEqual(errors,[]);
    console.log('ARCADE_ROUNDTRIP_OK',width,before.rpg.medals,'→ 80 →',total,receipt);
  } catch(e) {
    await shot('failure');
    console.error(errors,(await page.locator('body').innerText()).slice(-500));
    throw e;
  } finally {await page.close()}
}
(async()=>{
  const browser=await chromium.launch();
  try{for(const [w,h] of [[390,844],[320,568],[1365,900]])await visit(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
