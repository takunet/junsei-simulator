// Isolate the no-event and ordinary-event waiting branches. The trip to an
// accepted shift is normal UI; only test RNG during the wait is controlled.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const html=process.env.CAREER_HTML||path.join(__dirname,'../index.html');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const event of [false,true]){
   const ctx=await b.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
   await ctx.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){
    return /^webgl/i.test(type)?null:get.call(this,type,...args);
   };});
   await ctx.route('http://localhost/**',r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   const tap=id=>p.locator('#'+id).tap(), action=id=>p.locator('[data-career-action="'+id+'"]');
   const state=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();return {day:s.day,slot:s.rpg.timeSlot,wallet:s.walletYen,hp:s.rpg.hp,
     shifts:s.rpg.neighborhoodWork?.shops?.corner?.shifts??0,booking:s.rpg.neighborhoodWork?.booking};});
   try{
    await p.goto('http://localhost/?mode=free',{waitUntil:'domcontentloaded'});
    await tap('titleNewGameBtn');await tap('wakeUpStartBtn');await tap('subViewBackBtn');
    await tap('navWarpBtn');await p.locator('.town-filters').getByText('暮らし',{exact:true}).tap();
    assert.match(await p.locator('#locHalows').innerText(),/24時間営業[\s\S]*食料品/);
    await tap('hamburgerCloseBtn');
    await tap('navPhoneBtn');await tap('phoneJobsBtn');
    for(const x of ['board','open-corner','interview','answer-1','answer-0','answer-2','reserve-1-2'])await action(x).tap();
    const before=await state();
    assert.equal(before.slot,0);assert.equal(before.booking.slot,2);
    await p.evaluate(event=>{
     window.testOriginalRandom=Math.random;Math.random=()=>event ? .03 : .99;
    },event);
    await action('wait-shift').tap();
    await p.evaluate(()=>{Math.random=window.testOriginalRandom;delete window.testOriginalRandom;});
    const after=await state();
    assert.equal(after.day,before.day);assert.equal(after.slot,event?1:2);
    assert.deepEqual(after.booking,before.booking);assert.equal(after.hp,before.hp);assert.equal(after.shifts,0);
    assert.equal(after.wallet,before.wallet+(event?100:0));
    assert.equal(await action('start').isVisible(),!event);
    assert.match(await p.locator('#subViewBody').textContent(),event?/途中で街の出来事/:/勤務の時間です/);
    assert.deepEqual(errors,[]);
    console.log('CAREER_WAIT_OK',event?'stopped after an ordinary town event':'one tap arrived at 17:00');
   }finally{await ctx.close();}
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
