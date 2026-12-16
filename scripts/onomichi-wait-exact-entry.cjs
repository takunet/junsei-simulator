'use strict';
// Browser test proposal. Build the bundle first; run in a fresh offline context
// with normal controls only. No injected time, RNG, save or visibility fixtures.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const html=process.env.TOWN_CLOCK_HTML||path.join(__dirname,'../index.html');
const origin='http://localhost';
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,
   args:['--no-sandbox','--enable-unsafe-swiftshader']}:undefined);
 try{
  for(const [mode,width] of [['free',320],['free',390],['story',390]]){
   const c=await browser.newContext({offline:true,viewport:{width,height:790},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   try{
    const p=await c.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
    await c.route('**/*',r=>{
      const u=new URL(r.request().url());
      return u.origin===origin&&u.pathname==='/'?r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort();
    });
    const q=id=>p.locator('#'+id), tap=id=>q(id).tap();
    const shown=sel=>p.locator(sel).waitFor({state:'visible'});
    const closed=sel=>p.locator(sel).waitFor({state:'detached'});
    const time=()=>p.evaluate(()=>__JUN_TOWN_CLOCK.read(__JUN_CORE.getSave()));
    const unchanged=()=>p.evaluate(()=>{
     const {lastSavedAt,rpg,...s}=__JUN_CORE.getSave(),{townClockAt,...rest}=rpg;
     return {...s,rpg:rest};
    });
    const goPanel=async()=>{
      await tap('navWarpBtn');await tap('navTownWaitExactBtn');await shown('#townWaitExactForm');
    };
    const back=async()=>{await tap('subViewBackBtn');await closed('#rpgSubView.open');};
    const nextSlot=async()=>{await tap('navWarpBtn');await tap('navSkipBtn');};
    const choose=async(h,m)=>{
      await q('townWaitExactHour').selectOption(String(h));
      await q('townWaitExactMinute').selectOption(String(m));
      assert.match(await q('townWaitExactStatus').innerText(),new RegExp(String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')));
    };
    const accept=async(h,m,expectedDay)=>{
      const prior=await unchanged();await tap('townWaitExactConfirm');await closed('#rpgSubView.open');
      const t=await time();
      assert.equal(t.label,String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));assert.equal(t.day,expectedDay);
      assert.equal(await p.locator('#rpgEventModal.open').count(),0);
      assert.deepEqual(await unchanged(),prior,'only townClockAt and autosave time may change');
    };
    await p.goto(origin+'/?mode='+mode,{waitUntil:'domcontentloaded'});
    await tap('titleNewGameBtn');await tap('wakeUpStartBtn');
    if(await p.locator('#rpgSubView.open').count())await back();
    if(mode==='story'){
      await tap('navWarpBtn');
      assert.equal(await q('navTownWaitExactBtn').count(),0);assert.equal(await q('townWaitExactForm').count(),0);
      assert.match(await q('navSkipBtn').innerText(),/4時間/);assert.equal(await time(),null);
    }else{
      await goPanel();
      const panel=await q('townWaitExactForm').evaluate(el=>{
        const r=el.getBoundingClientRect(), controls=[...el.querySelectorAll('select,button')];
        return {left:r.left,right:r.right,width:innerWidth,touch:controls.map(x=>x.getBoundingClientRect().height)};
      });
      assert.ok(panel.left>=0&&panel.right<=panel.width&&panel.touch.every(n=>n>=44),JSON.stringify(panel));
      assert.match(await q('townWaitExactRange').innerText(),/DAY 1 09:00.*09:01〜12:59/);
      assert.equal(await q('townWaitExactHour').locator('option[value="13"]').count(),0);
      assert.equal(await q('townWaitExactMinute').locator('option[value="0"]').count(),0);
      await choose(12,59);await accept(12,59,1);
      await goPanel();
      assert.equal(await q('townWaitExactConfirm').isDisabled(),true);
      assert.match(await q('townWaitExactRange').innerText(),/もう指定できる時刻がありません/);
      await back();
      for(const label of ['13:00','17:00','21:00']){
        await nextSlot();assert.equal((await time()).label,label);
      }
      await goPanel();
      assert.match(await q('townWaitExactRange').innerText(),/00:00以降も同じDAY 1/);
      assert.deepEqual(await q('townWaitExactHour').locator('option').allTextContents(),['21時','22時','23時','00時']);
      assert.equal(await q('townWaitExactHour').locator('option[value="1"]').count(),0);
      await choose(0,0);await accept(0,0,1);
      await p.reload({waitUntil:'domcontentloaded'});await tap('titleContinueBtn');
      if(await p.locator('#rpgSubView.open').count())await back();
      assert.equal((await time()).label,'00:00');
      await goPanel();await choose(0,59);await accept(0,59,1);
      await nextSlot();assert.equal((await time()).label,'01:00');
      await goPanel();
      assert.match(await q('townWaitExactRange').innerText(),/01:01〜08:59/);
      assert.equal(await q('townWaitExactHour').locator('option[value="9"]').count(),0);
      await choose(8,59);await accept(8,59,1);
      await goPanel();assert.equal(await q('townWaitExactConfirm').isDisabled(),true);await back();
      // Only the existing next-slot route may settle the 09:00 rollover.
      await nextSlot();await shown('#morningRiseBtn');
      assert.deepEqual([(await time()).day,(await time()).label],[2,'09:00']);
      await tap('morningRiseBtn');await closed('#rpgEventModal.open');
    }
    assert.deepEqual(errors,[]);
   }finally{await c.close();}
  }
  console.log('ONOMICHI_EXACT_WAIT_ENTRY_OK: 320/390px, 00:00, 08:59 cap, legacy dawn, reload, Story');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
