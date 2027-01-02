const waitForSaveCore=require('./save-admission-ready.cjs');
/* Run after node src/build.js. Offline role-enrollment and calendar entry.
 * Optional: CAMPUS_HTML, CAMPUS_WIDTH, CAMPUS_SHOTS.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const file=process.env.CAMPUS_HTML||path.join(__dirname,'../index.html');
const width=Number(process.env.CAMPUS_WIDTH||360);
const shots=process.env.CAMPUS_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const host='http://localhost/';
const free={version:5,gameMode:'free',day:365,walletYen:150000,lifeSavings:9500,
  rpg:{career:'student',credits:48,hp:93,timeSlot:0,prologueSeen:true,diary:['以前の自由生活の日記']}};
const story={version:5,day:29,walletYen:123456,junDebt:650000,
  rpg:{career:'student',credits:38,timeSlot:0,prologueSeen:true,gpa:1.15,hp:82,univAttended:0,diary:[]}};

(async()=>{
 const b=await chromium.launch();
 try{
  const ctx=await b.newContext({offline:true,viewport:{width,height:820},hasTouch:width<600,reducedMotion:'reduce'});
  await ctx.addInitScript(({free,story})=>{
    const key='junchan_gamble_rpg_v7';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(story));
    if(!localStorage.getItem(key+'::free_life_v1'))localStorage.setItem(key+'::free_life_v1',JSON.stringify(free));
    const context=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      return /webgl/i.test(name)?null:context.call(this,name,...args);
    };
    // Isolate ordinary chance encounters from the academic-only assertion;
    // the real life clock still charges expenses and records its calendar.
    Math.random=()=>.9868;
  },{free,story});
  await ctx.route(/^http:\/\/localhost\//,r=>r.fulfill({path:file,contentType:'text/html; charset=utf-8'}));
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  const loc=id=>p.locator('#'+id);
  const click=id=>loc(id).click();
  const state=async()=>{await waitForSaveCore(p);return p.evaluate(()=>{
    const c=__JUN_CORE,s=c.getSave();
    return {mode:c.mode,wallet:s.walletYen,day:s.day,slot:s.rpg.timeSlot,hp:s.rpg.hp,
      credits:s.rpg.credits,career:s.rpg.career,lifeSavings:s.lifeSavings,
      campus:s.rpg.campus,storyEnding:Boolean(s.unlockedEndings.end_expelled)};
  })};
  const capture=async name=>{if(shots)await p.screenshot({path:path.join(shots,name+'-'+width+'.png')});};
  const close=async()=>{
    if(await p.locator('#rpgSubView.open').count()){
      await click('subViewBackBtn');
      await p.locator('#rpgSubView.open').waitFor({state:'detached'});
    }
  };
  const dismissMorning=async()=>{if(await loc('morningRiseBtn').isVisible())await click('morningRiseBtn')};
  const loadGame=async mode=>{
    await p.goto(host+(mode==='free'?'?mode=free':''));
    await click('titleContinueBtn');
    if(await loc('wakeUpStartBtn').isVisible())await click('wakeUpStartBtn');
    await close();
  };
  const warp=async id=>{await click('navWarpBtn');await click(id)};
  const enter=async()=>{await warp('locUniv');await loc('campusScheduleHeading').waitFor({state:'visible'})};
  const setClock=async(day,slot)=>p.evaluate(({day,slot})=>{
    const s=__JUN_CORE.getSave();s.day=day;s.rpg.timeSlot=slot;__JUN_RPG.renderHub();
  },{day,slot});
  const academic=()=>p.locator('#subViewBody [data-campus-status]');
  const openLecture=async()=>{
    await click('campusAttendBtn');
    await loc('campusLectureHeading').waitFor();
    assert.equal(await loc('campusLectureStartBtn').isEnabled(),false);
    await click('campusLectureWindowSeat');
    assert.equal(await loc('campusLectureWindowSeat').getAttribute('aria-pressed'),'true');
    await loc('campusLectureStartBtn').focus();await p.keyboard.press('Enter');
    assert.equal(await loc('campusLectureConfirmBtn').isVisible(),false);
  };
  const attend=async()=>{
    const before=await state();
    await openLecture();
    await click('campusLectureSkipBtn');
    await click('campusLectureNoteBtn');
    assert.match(await loc('campusLectureDetail').textContent(),/ノート/);
    await click('campusLectureQuestionBtn');
    assert.match(await loc('campusLectureDetail').textContent(),/先生/);
    assert.deepEqual(await state(),before,'seat, fast-forward, note and question are not attendance');
    await loc('campusLectureConfirmBtn').evaluate(btn=>{btn.click();btn.click();});
    assert.match(await loc('campusStatus').textContent(),/出席.*ノート.*質問/);
    await click('campusLectureResultBackBtn');
  };
  const submit=async choices=>{
    await click('campusAssessment-hillside');
    for(const [i,value] of choices.entries())await p.locator(`[name="campus-answer-${i}"][value="${value}"]`).check();
    await click('campusSubmitBtn');
  };

  await loadGame('free');
  assert.equal((await state()).campus,undefined);
  await enter();
  assert.equal(await academic().getAttribute('data-campus-status'),'active');
  assert.match(await loc('campusScheduleHeading').textContent(),/1年目 12月31日/);
  assert.doesNotMatch(await loc('subGuideSlot').textContent(),/DAY30/);
  // The new route also works offline with WebGL disabled. Exercise the
  // actual controls and use the real life save as the regression oracle.
  const beforeCommute=await state();
  await click('campusCommuteBtn');
  await loc('campusPedalBtn').focus();
  await p.keyboard.press('Enter');
  assert.equal(await loc('campusPedalBtn').getAttribute('aria-pressed'),'true');
  await loc('campusCommuteParkBtn').waitFor({state:'visible',timeout:90000});
  assert.match(await loc('campusCommuteTitle').textContent(),/駐輪場/);
  await click('campusCommuteParkBtn');
  assert.match(await loc('campusCommuteTitle').textContent(),/正門/);
  await click('campusEnterRoomBtn');
  assert.match(await loc('campusCommuteTitle').textContent(),/E棟 講義室/);
  await capture('physical-classroom');
  await click('campusCommuteScheduleBtn');
  assert.deepEqual(await state(),beforeCommute,'ride, parking and room must not charge or attend');
  await click('campusLibraryBtn');
  assert.match(await loc('campusLibraryHeading').textContent(),/入口/);
  await click('campusLibraryEnterBtn');
  await click('campusLibraryShelfBtn');
  await click('campusLibraryBook-0');
  await click('campusLibraryDeskBtn');
  assert.equal(await loc('campusLibraryPrevBtn').isEnabled(),false);
  await click('campusLibraryNextBtn');
  assert.match(await loc('campusLibraryPaper').textContent(),/2 \/ 3頁/);
  await click('campusLibraryReturnBtn');
  await click('campusLibraryResumeBtn');
  assert.match(await loc('campusLibraryPaper').textContent(),/2 \/ 3頁/);
  await click('campusLibraryReturnBtn');
  await loc('campusLibraryRestoreBtn').evaluate(b=>{b.click();b.click();});
  assert.match(await loc('campusLibraryHeading').textContent(),/返却完了/);
  await click('campusLibraryExitBtn');
  assert.deepEqual(await state(),beforeCommute,'browsing, reading and return must not change life or academics');
  await click('campusTomorrowBtn');
  assert.match(await loc('campusScheduleHeading').textContent(),/2年目 1月1日/);
  await capture('future-timetable');
  await click('campusYesterdayBtn');
  const before=await state();
  await openLecture();
  await click('campusLectureExitBtn');
  await loc('campusScheduleHeading').waitFor();
  assert.deepEqual(await state(),before,'leaving an unfinished lecture is free');
  await openLecture();
  await close();
  await enter();
  assert.deepEqual(await state(),before,'closing the campus cancels the old lecture');
  await attend();
  const first=await state();
  assert.equal(first.slot,before.slot+1);
  assert.equal(first.wallet,before.wallet);
  assert.equal(first.hp,before.hp-10);
  assert.equal(first.campus.records.hillside.meetings.length,1);
  assert.equal(first.credits,48);
  await close();

  // Cross the year via the original in-game bed action, not a fabricated date.
  await warp('locHome');
  const quick=p.locator('.apt-quick');
  if (await quick.count() && await quick.getAttribute('open')===null) await quick.locator('summary').click();
  await click('sleepNextDayBtn');
  await dismissMorning();
  await close();
  assert.equal((await state()).day,366);
  await enter();
  assert.match(await loc('campusScheduleHeading').textContent(),/2年目 1月1日/);
  assert.equal((await state()).campus.records.hillside.meetings.length,1);
  await close();

  // Select the study windows without running four unrelated life days.
  await setClock(368,1);
  await enter();await attend();
  assert.equal((await state()).campus.records.hillside.meetings.length,2);
  await capture('attended');
  await close();await setClock(369,0);await enter();
  await submit([1,0,0]);
  assert.match(await loc('campusStatus').textContent(),/不合格/);
  assert.ok(await loc('campusAssessment-hillside').isDisabled());
  assert.equal((await state()).credits,48);
  await close();await setClock(370,1);await enter();
  await submit([0,1,2]);
  const passed=await state();
  assert.equal(passed.credits,50);
  assert.equal(passed.campus.records.hillside.score,3);
  assert.equal(passed.campus.records.hillside.lastTry,370);
  assert.ok(await loc('campusGraduationReviewBtn').isDisabled(),'Saturday registrar closed');
  await close();await setClock(372,0);await enter();
  const preDegree=await state();
  await click('campusGraduationReviewBtn');await click('campusGraduateCancelBtn');
  assert.equal((await state()).campus.graduatedOn,0);
  await click('campusGraduationReviewBtn');await click('campusGraduateBtn');
  const degree=await state();
  assert.equal(degree.campus.graduatedOn,372);
  assert.equal(degree.slot,preDegree.slot);
  assert.equal(degree.wallet,preDegree.wallet);
  assert.equal(degree.career,preDegree.career);
  assert.equal(degree.lifeSavings,preDegree.lifeSavings);
  assert.equal(degree.storyEnding,false);
  await loc('campusDiploma').waitFor({state:'visible'});
  await capture('diploma');
  await click('campusCareerBtn');
  await p.locator('#subViewTitle').filter({hasText:'面接'}).waitFor({state:'visible'});
  assert.equal(await loc('dropoutBtn').count(),0);
  await close();
  assert.equal(await p.evaluate(()=>__JUN_CORE.saveToSlot(2)),true);
  await p.reload();
  assert.equal((await state()).campus.graduatedOn,372);
  const restored=await p.evaluate(()=>{
    const c=__JUN_CORE;
    c.getSave().rpg.campus=null;
    const ok=c.loadFromSlot(2);
    return {ok,degree:c.getSave().rpg.campus?.graduatedOn,career:c.getSave().rpg.career};
  });
  assert.equal(restored.degree,372);
  assert.equal(restored.career,'student');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));

  await loadGame('story');
  const old=await state();
  assert.equal(old.day,29);assert.equal(old.wallet,story.walletYen);
  await warp('locUniv');
  await loc('attendClassBtn').waitFor({state:'visible'});
  assert.equal(await academic().count(),0);
  await close();
  await setClock(29,4);
  await p.evaluate(()=>__JUN_RPG.advanceTimeSlot(1,{skipHappening:true,skipHospitalCheck:true}));
  const ended=await state();
  assert.equal(ended.day,30);assert.equal(ended.campus,undefined);
  assert.equal(ended.storyEnding,true,'legacy university expulsion still applies to Story');
  assert.equal(ended.career,'freeter');
  assert.deepEqual(errors,[]);
  console.log('CAMPUS_ENTRY_OK',width,'attendance, year rollover, fail/retry, graduate, manual slot and legacy Story dismissal');
  await ctx.close();
 }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
