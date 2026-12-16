// Ordinary UI only. No time or save fixtures and no external requests.
const assert=require('node:assert/strict'),path=require('node:path'), {chromium}=require('playwright');
const html=process.env.TOWN_CLOCK_HTML||path.join(__dirname,'../index.html');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [mode,width] of [['free',390],['free',320],['story',390]]){
   const ctx=await b.newContext({offline:true,viewport:{width,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   try{
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
    await ctx.route('http://localhost/**',r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
    const q=id=>p.locator('#'+id),tap=id=>q(id).tap();
    const state=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),r=s.rpg;return {mode:__JUN_CORE.mode,day:s.day,slot:r.timeSlot,minutes:r.townClockAt,clock:s.clockMin,wallet:s.walletYen,hp:r.hp};});
    await p.goto('http://localhost/?mode='+mode,{waitUntil:'domcontentloaded'});
    await tap('titleNewGameBtn');await tap('wakeUpStartBtn');
    if(await p.locator('#rpgSubView.open').count())await tap('subViewBackBtn');
    const prev=await state();assert.equal(prev.mode,mode);await tap('navWarpBtn');
    if(mode==='story'){
     assert.equal(await q('navTownWaitBtn').count(),0);
     assert.equal(await q('navTownWaitDuration').count(),0);
     assert.match(await q('navSkipBtn').innerText(),/4時間/);
     assert.equal((await state()).minutes,undefined);
    }else{
     assert.match(await q('rpgDayBadge').innerText(),/09:00/);
     assert.match(await q('navTownWaitBtn').innerText(),/15分待つ/);await tap('navTownWaitBtn');
     assert.match(await q('rpgDayBadge').innerText(),/09:15/);
     const now=await state();assert.deepEqual({...now,minutes:prev.minutes},prev,'short wait does not touch wallet, slot, HP or the cabinet clock');
     await tap('navPhoneBtn');
     assert.equal(await p.locator('.om-watch strong').innerText(),'09:15');
     await tap('subViewBackBtn');
     await p.reload({waitUntil:'domcontentloaded'});await tap('titleContinueBtn');
     if(await p.locator('#rpgSubView.open').count())await tap('subViewBackBtn');
     assert.match(await q('rpgDayBadge').innerText(),/09:15/);
     assert.deepEqual(await state(),now);
     await tap('navWarpBtn');
     const pick=q('navTownWaitDuration');
     assert.deepEqual(await pick.locator('option').allTextContents(),['15分','30分','60分']);
     assert.equal(await pick.inputValue(),'15');
     const rect=await pick.evaluate(n=>{
       const a=n.getBoundingClientRect(),b=document.getElementById('navTownWaitBtn').getBoundingClientRect();
       return {left:a.left,right:b.right,bottom:Math.max(a.bottom,b.bottom),heights:[a.height,b.height],window:[innerWidth,innerHeight]};
     });
     assert.ok(rect.left>=0&&rect.right<=rect.window[0]&&rect.bottom<=rect.window[1],JSON.stringify(rect));
     assert.ok(rect.heights.every(h=>h>=44),JSON.stringify(rect));
     await pick.selectOption('30');assert.equal(await q('navTownWaitBtn').innerText(),'30分待つ');
     await tap('navTownWaitBtn');assert.match(await q('rpgDayBadge').innerText(),/09:45/);
     await tap('navWarpBtn');await pick.selectOption('60');
     await tap('navTownWaitBtn');assert.match(await q('rpgDayBadge').innerText(),/10:45/);
     const exact=await state();
     assert.deepEqual({...exact,minutes:prev.minutes},prev);
     // An ordinary player can reach 12:45 by two more 60-minute waits.
     for (const label of ['11:45','12:45']) {
      await tap('navWarpBtn');await tap('navTownWaitBtn');
      assert.match(await q('rpgDayBadge').innerText(),new RegExp(label));
     }
     await tap('navWarpBtn');
     assert.equal(await pick.inputValue(),'60');
     assert.equal(await q('navTownWaitBtn').innerText(),'15分待つ');
     await tap('navTownWaitBtn');
     assert.match(await q('rpgDayBadge').innerText(),/13:00/);
     assert.equal((await state()).slot,1);
    }
    assert.deepEqual(errors,[]);
   }finally{await ctx.close();}
  }
  console.log('TOWN_CLOCK_ENTRY_OK 320/390px clock, 15/30/60-minute waits, first boundary, reload and Story isolation');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
