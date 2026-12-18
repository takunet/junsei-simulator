'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const width=Number(process.env.WIDTH||390),height=width===320?568:844;
const url='http://localhost/?mode=free',fk='junchan_gamble_rpg_v7::free_life_v1';
const full=process.env.CAMPUS_ROUND_TRIP==='1';
const legacy={version:5,gameMode:'free',day:8,walletYen:15000,rpg:{career:'student',credits:48,hp:83,timeSlot:0,prologueSeen:true,diary:['以前の日記']}};
(async()=>{
 const b=await chromium.launch({args:['--disable-gpu','--renderer-process-limit=1']});
 const c=await b.newContext({viewport:{width,height},hasTouch:width<768,reducedMotion:width===320?'reduce':'no-preference'});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(25000);
 try{
  await c.route('**/*',r=>r.request().url()===url?r.fulfill({path:path.join(__dirname,'../index.html'),contentType:'text/html; charset=utf-8'}):r.abort());
  await c.addInitScript(({fk,legacy,width})=>{
   if(!localStorage.getItem(fk))localStorage.setItem(fk,JSON.stringify(legacy));
   if(width===320){const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...a){return /webgl/i.test(type)?null:native.call(this,type,...a)};}
  },{fk,legacy,width});
  const at=id=>p.locator('#'+id);
  async function go(...ids){for(const id of ids)width<768?await at(id).tap():await at(id).click()}
  const sub=p.locator('#rpgSubView');
  const snap=()=>p.evaluate(k=>{
   const s=__JUN_CORE.getSave(),r=s.rpg,t=__JUN_3D?.getTownState?.();
   const fields=x=>x?{day:x.day,clock:x.clockMin,wallet:x.walletYen,slot:x.rpg.timeSlot,hp:x.rpg.hp,credits:x.rpg.credits,
    records:x.rpg.campus,loan:x.rpg.campusLibraryLoan,photos:x.rpg.townPhotos,diary:x.rpg.diary}:null;
   return {state:fields(s),saved:fields(JSON.parse(localStorage.getItem(k))),position:t?[t.junX,t.junZ]:null};
  },fk);
  async function open(){
   await p.goto(url);await go('titleContinueBtn');
   for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await at(id).isVisible())await go(id);
   if(await sub.evaluate(e=>e.classList.contains('open')))await go('subViewBackBtn');
   await go('navWarpBtn','locUniv');await at('campusScheduleHeading').waitFor();
   assert.equal(await at('campusReturnBikeBtn').count(),0);
  }
  await open();const before=await snap();
  await go('campusCommuteBtn','campusPedalBtn');
  await at('campusCommuteParkBtn').waitFor({timeout:120000});await go('campusCommuteParkBtn');
  assert.equal(await at('campusEnterRoomBtn').isVisible(),true);
  if(full){
    await go('campusEnterRoomBtn','campusCommuteScheduleBtn','campusAttendBtn','campusLectureWindowSeat','campusLectureStartBtn','campusLectureNoteBtn','campusLectureConfirmBtn');
    await at('campusLectureLunchBtn').waitFor();await go('campusLectureResultBackBtn');await at('campusReturnBikeBtn').waitFor();
    await go('campusLibraryBtn','campusLibraryEnterBtn','campusLibraryShelfBtn','campusLibraryBook-0','campusLibraryTakeLoanBtn','campusLibraryIssueLoanBtn');
    await at('campusLibraryHeading').filter({hasText:'貸出票'}).waitFor();
    await go('campusLibraryExitBtn');
    await go('campusReturnBikeBtn','campusExitRideBtn'); // Cancel the ride from its parked departure screen.
    assert.equal(await at('campusReturnBikeBtn').isVisible(),true);
    await go('campusReturnBikeBtn');
  }else await go('campusRideBackBtn');
  const gate=await snap();
  if(!full)assert.deepEqual(gate,before,'outbound ride uses the unchanged ledger and clock');
  else {assert.equal(gate.state.clock,780);assert.equal(gate.state.credits,48);assert.deepEqual(gate.state.loan,{id:'channel-light',due:11});}
  await go('campusDownhillStartBtn');const progress=p.locator('.om-campus progress');
  assert.equal(await progress.evaluate(e=>e.value),0);
  if(width===320){
   const fits=await at('campusPedalBtn').evaluate(e=>({h:e.getBoundingClientRect().height,y:e.getBoundingClientRect().bottom,w:document.documentElement.scrollWidth,v:innerHeight}));
   assert.ok(fits.h>=44&&fits.y<=fits.v&&fits.w<=320+2,JSON.stringify(fits));
  }
  await go('campusPedalBtn');
  await p.waitForFunction(()=>document.querySelector('.om-campus progress').value>=7);
  if(full){
    await go('campusPedalBtn'); // Release the pedals on the grade; the same physical integration still applies.
    assert.equal(await at('campusPedalBtn').getAttribute('aria-pressed'),'false');
    const coasting=await progress.evaluate(e=>e.value);
    await p.waitForFunction(n=>document.querySelector('.om-campus progress').value>=n+1,coasting);
  }
  await go('campusBrakeBtn');await p.getByText('停車中。ペダルで再開できます。',{exact:true}).waitFor();
  const stopped=await progress.evaluate(e=>e.value);
  await p.waitForTimeout(420);assert.equal(await progress.evaluate(e=>e.value),stopped);
  assert.deepEqual(await snap(),gate,'braking does not advance time or change accounts');
  await go('campusPedalBtn');await at('campusDownhillTownBtn').waitFor({timeout:120000});
  assert.match(await at('campusCommuteTitle').textContent(),/坂の麓.*停車中/);
  await go('campusDownhillTownBtn');await p.waitForFunction(()=>!document.querySelector('#rpgSubView').classList.contains('open'));
  assert.deepEqual(await snap(),gate,'return ends in the same original town position with no persistence changes');
  if(full){await go('navWarpBtn','locHome');await at('homeCampusAgendaBtn').waitFor();assert.deepEqual((await snap()).state,gate.state);await open();}
  assert.deepEqual(errors,[]);console.log('CAMPUS_DESCENT_OK',JSON.stringify({width,height,full,stopped,position:gate.position,time:gate.state.clock,loan:gate.state.loan}));
 }finally{await c.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
