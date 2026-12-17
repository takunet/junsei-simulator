const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const html = require('node:fs').readFileSync(path.resolve(__dirname,'../index.html'));

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320,390,1365]) {
      const p = await browser.newPage({viewport:{width,height:844},hasTouch:true,
        reducedMotion:width===320?'reduce':'no-preference'});
      p.setDefaultTimeout(10000);
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      await p.route('http://localhost/', r => r.fulfill({body:html,contentType:'text/html'}));
      await p.goto('http://localhost/');
      for(const id of ['titleNewGameBtn','wakeUpStartBtn','leaveRoomToTownBtn','navWarpBtn','locCenter']) await p.tap('#'+id);
      await p.tap('[data-tab="smart"]');
      const medals = async () => Number((await p.textContent('#gcMedals')).match(/\d+/)[0]);
      const before = await medals();
      await p.tap('#gcSbStart');
      assert.equal(await medals(),before-20);
      const rail = p.locator('#gcSpring');
      await rail.scrollIntoViewIfNeeded();
      const {x,y,width:w} = await rail.boundingBox();
      const session = await p.context().newCDPSession(p);
      const touch = (type,dx) => session.send('Input.dispatchTouchEvent',{type,
        touchPoints:dx===undefined?[]:[{x:x+20+dx,y:y+20}]});
      for (const end of ['touchCancel','touchEnd']) {
        await touch('touchStart',0);
        await touch('touchMove',w-36);
        await touch(end);
        assert.match(await p.textContent('#gcSbLaunch'),end==='touchCancel'?/残10/:/残9/);
        assert.equal(await p.inputValue('#gcPower'),end==='touchCancel'?'62':'100');
      }
      for(let i=0;i<9;i++) await p.press('#gcSbLaunch','Enter');
      await p.waitForFunction(()=>!document.querySelector('#gcSbStart').disabled);
      const result = await p.textContent('#gcMsg');
      const score = Number(result.match(/(\d+)点/)[1]);
      await p.waitForTimeout(1000);
      assert.equal(await medals(),before-20+Math.floor(score/12));
      assert.deepEqual(errors,[]);
      if(process.env.SHOT) await p.locator('#centerCanvas').screenshot({path:process.env.SHOT+width+'.png'});
      console.log(width,result);
      await p.close();
    }
  } finally { await browser.close(); }
})();
