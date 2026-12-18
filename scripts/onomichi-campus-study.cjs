/* Normal UI on exact generated HTML. WIDTH=320 STUDY_FILE=1; STUDY_LOAN=1 on composed candidate. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const file=process.env.CAMPUS_HTML||path.resolve(__dirname,'../index.html');
const width=Number(process.env.WIDTH||390),height=width===320?568:820;
const local=process.env.STUDY_FILE==='1',withLoan=process.env.STUDY_LOAN==='1';
const url=local?'file://'+file+'?mode=free':'http://localhost/?mode=free';
const key='junchan_gamble_rpg_v7',freeKey=key+'::free_life_v1';
const story=JSON.stringify({version:5,day:29,walletYen:123456,rpg:{credits:38,career:'student'}});
const free={version:5,gameMode:'free',day:7,walletYen:1500,lifeSavings:2800,clockMin:780,
  rpg:{career:'student',credits:48,hp:53,timeSlot:1,prologueSeen:true,diary:['以前の生活']}};
(async()=>{
 const b=await chromium.launch({args:['--disable-gpu','--renderer-process-limit=1']});
 const reduced=width!==390&&width!==1365,errors=[];
 const c=await b.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:reduced?'reduce':'no-preference'});
 try{
  await c.addInitScript(({key,freeKey,story,free,reduced})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,story);
    if(!localStorage.getItem(freeKey))localStorage.setItem(freeKey,JSON.stringify(free));
    if(reduced){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return /webgl/i.test(t)?null:get.call(this,t,...args);};}
  },{key,freeKey,story,free,reduced});
  await c.route('**/*',r=>r.request().url().startsWith('file://')?r.continue():
    r.request().url()===url?r.fulfill({path:file,contentType:'text/html; charset=utf-8'}):r.abort());
  let p;
  const loc=id=>p.locator('#'+id),hit=id=>width<768?loc(id).tap():loc(id).click();
  const go=async(...ids)=>{for(const id of ids)await hit(id)};
  async function boot(){
    if(p)await p.close();
    p=await c.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url);await hit('titleContinueBtn');
    for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await loc(id).isVisible())await hit(id);
    if(await p.locator('#rpgSubView.open').isVisible())await hit('subViewBackBtn');
  }
  async function gate(ride=false){
    await go('navWarpBtn','locUniv');await loc('campusScheduleHeading').waitFor();
    if(ride){await go('campusCommuteBtn','campusPedalBtn');await loc('campusCommuteParkBtn').waitFor({timeout:90000});
      await go('campusCommuteParkBtn','campusCommuteLibraryBtn');}
    else await hit('campusLibraryBtn');
    await hit('campusLibraryEnterBtn');
  }
  const state=()=>p.evaluate(({key,freeKey})=>{
    const s=__JUN_CORE.getSave(),a=s.rpg,stored=JSON.parse(localStorage.getItem(freeKey));
    const snap=(x,r)=>({cash:x.walletYen,hp:r.hp,savings:x.lifeSavings,day:x.day,slot:r.timeSlot,clock:x.clockMin,
      townClock:r.townClockAt,credit:r.credits,campus:r.campus,gpa:r.gpa,career:r.career,loan:r.campusLibraryLoan,
      meal:r.portDays?.meals,diary:r.diary,ledger:x.cashLedger??[]});
    return {life:snap(s,a),saved:snap(stored,stored.rpg),story:localStorage.getItem(key)};
  },{key,freeKey});
  await boot();await gate(width===390&&process.env.NO_GATE!=='1');
  if(withLoan){
    await go('campusLibraryShelfBtn','campusLibraryBook-0','campusLibraryTakeLoanBtn','campusLibraryIssueLoanBtn');
    await loc('campusLibraryHeading').filter({hasText:'貸出票'}).waitFor();
    const loan=(await state()).life.loan;assert.equal(loan.id,'channel-light');
    await hit('campusLibraryExitBtn');
    await hit('campusCafeteriaBtn');await go('campusCafeteriaEnterBtn','campusCafeteriaTrayBtn','campusCafeteria-curry',
      'campusCafeteriaPickupBtn','campusCafeteriaSeatBtn','campusCafeteriaEatBtn');
    await loc('campusCafeteriaReturnBtn').waitFor();await go('campusCafeteriaReturnBtn','campusCafeteriaExitBtn');
    const purchased=await state();assert.equal(purchased.life.cash,1150);assert.equal(purchased.life.meal,1);
    assert.deepEqual(purchased.life.loan,loan);assert.deepEqual(purchased.saved.loan,loan);
    await go('campusLibraryBtn','campusLibraryEnterBtn');
  }
  const before=await state();
  if(width===320){await loc('campusLibraryStudyBtn').focus();await p.keyboard.press('Enter');}
  else await hit('campusLibraryStudyBtn');
  await loc('campusStudyHeading').waitFor();
  assert.equal(await loc('campusLibraryShelfBtn').isVisible(),false);
  await go('campusStudySitBtn','campusStudyClass-2');
  assert.match(await loc('campusStudyNotice').textContent(),/もう一度/);
  assert.equal(await loc('campusStudyNextBtn').count(),0);
  await hit('campusStudyClass-0');
  assert.equal(await loc('campusStudyClass-0').isDisabled(),true);
  await loc('campusStudyNextBtn').evaluate(n=>{n.click();n.click();});
  assert.match(await loc('campusStudyPaper').textContent(),/2 \/ 3/);
  await go('campusStudyClass-1','campusStudyNextBtn','campusStudyClass-2','campusStudyNextBtn');
  assert.match(await loc('campusStudyHeading').textContent(),/下書き/);
  assert.equal(await loc('campusStudyPaper').locator('dd').count(),3);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
  if(width===320){
    const clip=await p.evaluate(()=>{
      const r=document.querySelector('#campusStudyExitBtn').getBoundingClientRect();
      return {bottom:r.bottom,viewport:innerHeight,parts:[...document.querySelector('.campus-study').children].filter(e=>e.tagName!=='STYLE').map(e=>[e.tagName,e.getBoundingClientRect().height]),reduced:getComputedStyle(document.querySelector('#campusStudyPaper')).animationName};
    });
    assert.ok(clip.bottom<=clip.viewport,JSON.stringify(clip));assert.equal(clip.reduced,'none');
  }
  assert.deepEqual(await state(),before);
  await hit('campusStudyExitBtn');await loc('campusLibraryStudyBtn').waitFor();
  assert.equal(await loc('campusLibraryStudyBtn').evaluate(el=>el===document.activeElement),true);
  await go('campusLibraryStudyBtn','campusStudySitBtn');
  assert.match(await loc('campusStudyPaper').textContent(),/1 \/ 3/);
  await hit('subViewBackBtn');assert.deepEqual(await state(),before);
  await boot();await gate();await go('campusLibraryStudyBtn','campusStudySitBtn','campusStudyExitBtn');
  assert.deepEqual(await state(),before);
  if(withLoan){
    await go('campusLibraryLoanDeskBtn','campusLibraryBringBackBtn','campusLibraryFinishLoanBtn');
    await loc('campusLibraryHeading').filter({hasText:'館外返却完了'}).waitFor();
    const expected=structuredClone(before);expected.life.loan=undefined;expected.saved.loan=undefined;
    assert.deepEqual(await state(),expected);
  }
  assert.deepEqual(errors,[]);
  console.log('CAMPUS_STUDY_OK',JSON.stringify({width,height,reduced,local,withLoan}));
 }finally{await c.close();await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
