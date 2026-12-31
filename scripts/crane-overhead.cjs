// Ordinary offline game-center entry. The previous standalone HTML is optional.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const shots=process.env.CRANE_SHOTS;
const origin='http://localhost/?mode=free';
async function check(browser,width,height,before){
  const touch=width<600,tag=width+(before?'-before':'-after');
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,offline:true,
    reducedMotion:width===320?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const el=s=>page.locator(s);
  const click=(s,opts)=>el(s)[touch?'tap':'click'](opts);
  const shot=name=>shots&&page.screenshot({path:path.join(shots,tag+'-'+name+'.png')});
  const save=()=>page.evaluate(()=>{
    const {lastSavedAt,...state}=__JUN_CORE.getSave();
    return state;
  });
  try{
    await page.route('**/*',r=>r.request().url()===origin?r.fulfill({
      path:before?process.env.CRANE_BEFORE:path.resolve(__dirname,'../index.html'),
      contentType:'text/html'}):r.abort());
    await page.goto(origin);
    for(const id of ['titleNewGameBtn','wakeUpStartBtn','leaveRoomToTownBtn','navWarpBtn','locCenter'])await click('#'+id);
    await click('.gcTabBtn[data-tab="crane"]');
    const initial=await save();
    assert.equal(initial.version,5);
    assert.equal(initial.rpg.medals,100);
    await click('#gcCranePhysicsPractice');
    const canvas='#cranePreviewCanvas', top='#craneTop',drop='#cranePreviewDrop';
    await el(canvas).waitFor();
    await page.waitForTimeout(250);
    await shot('entry');
    const dropY=(await el(drop).boundingBox()).y;
    if(before){
      for(let i=0;i<3;i++)await click('[data-x="1"][data-z="0"]');
      for(let i=0;i<4;i++)await click('[data-x="0"][data-z="1"]');
    }else{
      await click(top);
      assert.equal(await el(top).getAttribute('aria-pressed'),'true');
      await page.waitForTimeout(180);
      await shot('top');
      const {width:w,height:h}=await el(canvas).boundingBox();
      const scale=Math.min((w-22)/1.68,(h-42)/1.28);
      // One tap at the same 3-right, 4-forward target as the button sequence.
      await click(canvas,{position:{x:w/2-1+.135*scale,y:h/2-1+.18*scale}});
      for(const id of [top,drop,'#cranePreviewBack','#craneInspectOpen']){
        const box=await el(id).boundingBox();
        assert(box.width>=44&&box.height>=44&&box.y+box.height<=height,JSON.stringify({id,box}));
      }
    }
    await el('#cranePreviewStatus').filter({hasText:'狙いが止まりました'}).waitFor();
    await shot('aim');
    if(!before)assert.equal((await el(drop).boundingBox()).y,dropY,'drop button moved');
    await click(drop);
    if(!before){
      assert.equal(await el(top).getAttribute('aria-pressed'),'false');
      assert(await el(top).isDisabled());
    }
    await el('#cranePreviewCount').filter({hasText:'景品 1'}).waitFor();
    await el('#cranePreviewDrop[aria-disabled="false"]').waitFor();
    const prize=await el('#craneLastResult').innerText();
    assert.match(prize,/獲得：はちみつ色のクマ/);
    if(!before){
      await click(top);
      await page.waitForTimeout(180);
      await shot('receipt');
      await click('#craneInspectOpen');
      await click('#craneInspectClose');
      await el(canvas).press('Shift+ArrowLeft');
      await el('#cranePreviewStatus').filter({hasText:'狙いが止まりました'}).waitFor();
    }
    await click('#cranePreviewBack');
    assert.deepEqual(await save(),initial);
    await click('#gcCranePhysicsPractice');
    assert.equal(await el('#cranePreviewCount').innerText(),'景品 0');
    if(!before)assert.equal(await el(top).getAttribute('aria-pressed'),'false');
    await click('#cranePreviewBack');
    assert.deepEqual(await save(),initial);
    assert.deepEqual(errors,[]);
    console.log(tag,prize,initial.walletYen,initial.rpg.medals,'V5 OK');
  }catch(e){await shot('failure'); console.error(errors,await el('#cranePreviewStatus').allTextContents());throw e}
  finally{await page.close()}
}
(async()=>{
  if(shots)fs.mkdirSync(shots,{recursive:true});
  const browser=await chromium.launch();
  try{
    if(process.env.CRANE_BEFORE)await check(browser,390,844,true);
    for(const [w,h] of [[320,568],[390,844],[1365,900]])await check(browser,w,h,false);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
