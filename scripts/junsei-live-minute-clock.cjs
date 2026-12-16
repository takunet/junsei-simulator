// Ordinary UI only. No time or save fixtures and no external requests.
const assert=require('node:assert/strict'),path=require('node:path'), {chromium}=require('playwright');
const target=process.env.JUNSEI_PAGES_URL; if(!target?.startsWith('https://takunet.github.io/junsei-simulator/'))throw Error('Expected the official Pages URL');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const mode of ['free','story']){
   const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   try{
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
     const q=id=>p.locator('#'+id),tap=id=>q(id).tap();
    const state=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),r=s.rpg;return {mode:__JUN_CORE.mode,day:s.day,slot:r.timeSlot,minutes:r.townClockAt,clock:s.clockMin,wallet:s.walletYen,hp:r.hp};});
    const url=new URL(target); url.searchParams.set('mode',mode); const res=await p.goto(url.toString(),{waitUntil:'domcontentloaded',timeout:90000}); assert.equal(res.status(),200);
    await tap('titleNewGameBtn');await tap('wakeUpStartBtn');
    if(await p.locator('#rpgSubView.open').count())await tap('subViewBackBtn');
    const prev=await state();assert.equal(prev.mode,mode);await tap('navWarpBtn');
    if(mode==='story'){
     assert.equal(await q('navTownWaitBtn').count(),0);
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
    }
    assert.deepEqual(errors,[]);
   }finally{await ctx.close();}
  }
  console.log('TOWN_CLOCK_ENTRY_OK 390px clock, 15-minute wait, reload, slot/cash/cabinet isolation and Story');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
