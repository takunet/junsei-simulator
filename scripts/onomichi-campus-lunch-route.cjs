/* Normal morning lecture -> lunch -> same result. WIDTH=320 CASE=lunch|closed; CAMPUS_BASELINE enables old-path parity. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const file=process.env.CAMPUS_HTML||path.resolve(__dirname,'../index.html'),baseline=process.env.CAMPUS_BASELINE;
const width=Number(process.env.WIDTH||390),height=width===320?568:820,type=process.env.CASE||'lunch';
const day=8,slot=type==='closed'?1:0,clock=[540,780][slot];
const key='junchan_gamble_rpg_v7',fk=key+'::free_life_v1',url='http://localhost/?mode=free';
const story=JSON.stringify({version:5,day:29,walletYen:30888,rpg:{career:'student',grades:[],credits:38,prologueSeen:true}});
const free={version:5,gameMode:'free',day,walletYen:15000,clockMin:clock,
  rpg:{career:'student',credits:48,hp:89,timeSlot:slot,prologueSeen:true,diary:['いつもの大学生活'],
    townClockAt:(day-1)*1440+(clock-540),townPhotos:[{caption:'元からある写真'}],
    campusLibraryLoan:{id:'channel-light',due:day+2}}};
(async()=>{
 const browser=await chromium.launch({args:['--disable-gpu','--renderer-process-limit=1']});
 const errors=[];
 try{
  async function context(html){
    const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:width===320?'reduce':'no-preference'});
    await c.addInitScript(({key,fk,story,free,width})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,story);
      if(!localStorage.getItem(fk))localStorage.setItem(fk,JSON.stringify(free));
      Math.random=()=>.98682;
      if(width<=430){
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(t,...args){return /webgl/i.test(t)?null:get.call(this,t,...args);};
      }
    },{key,fk,story,free,width});
    await c.route('**/*',r=>r.request().url()===url?r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort());
    return c;
  }
  const loc=(p,id)=>p.locator('#'+id),hit=(p,id)=>width<768?loc(p,id).tap():loc(p,id).click();
  const go=async(p,...ids)=>{for(const id of ids)await hit(p,id);};
  const state=p=>p.evaluate(({key,fk})=>{
    const s=__JUN_CORE.getSave(),copy=JSON.parse(localStorage.getItem(fk));
    const project=x=>{const a=x.rpg;return {wallet:x.walletYen,day:x.day,clock:x.clockMin,slot:a.timeSlot,
      hp:a.hp,credits:a.credits,career:a.career,campus:a.campus,diary:a.diary,photos:a.townPhotos,loan:a.campusLibraryLoan,
      ledger:x.cashLedger??[], town:a.townClockAt, meals:a.portDays?.meals||0};};
    return {live:project(s),saved:project(copy),story:localStorage.getItem(key)};
  },{key,fk});
  async function load(c){
    const p=await c.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url);await hit(p,'titleContinueBtn');
    for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await loc(p,id).isVisible())await hit(p,id);
    if(await p.locator('#rpgSubView.open').isVisible())await hit(p,'subViewBackBtn');
    return p;
  }
  async function campus(p,gate=false){
    await go(p,'navWarpBtn','locUniv');await loc(p,'campusScheduleHeading').waitFor();
    if(gate){await go(p,'campusCommuteBtn','campusPedalBtn');
      await loc(p,'campusCommuteParkBtn').waitFor({timeout:90000});await go(p,'campusCommuteParkBtn','campusEnterRoomBtn','campusCommuteScheduleBtn');}
  }
  async function attend(p,gate=false){
    await campus(p,gate);
    const before=await state(p);assert.equal(before.live.clock,clock);
    await go(p,'campusAttendBtn','campusLectureWindowSeat','campusLectureStartBtn');
    if(width!==390||type!=='lunch')await hit(p,'campusLectureSkipBtn');
    await go(p,'campusLectureNoteBtn','campusLectureConfirmBtn');
    await loc(p,'campusLectureResultBackBtn').waitFor();
    const played=await state(p);
    assert.equal(played.live.clock,[780,1020,1260][slot]);
    assert.equal(played.live.slot,slot+1);
    assert.equal(played.live.credits,48);
    assert.equal(played.story,story);
    assert.equal(Object.values(played.live.campus.records).reduce((sum,record)=>sum+record.meetings.length,0),1);
    return played;
  }

  const id='campusLectureLunchBtn',meal='campusCafeteria';
  async function order(p,entry){
    await go(p,entry,meal+'EnterBtn',meal+'TrayBtn',meal+'-curry',meal+'PickupBtn',meal+'SeatBtn');
  }
  async function settle(p,before){
    assert.deepEqual(await state(p),before,'no charge until eating');
    await loc(p,meal+'EatBtn').evaluate(b=>{b.click();b.click();});
    await loc(p,meal+'ReturnBtn').waitFor();
    const after=await state(p);
    assert.equal(after.live.wallet,before.live.wallet-350);
    assert.equal(after.live.meals,before.live.meals+1);
    assert.equal(after.live.hp,Math.min(100,before.live.hp+20));
    assert.equal(after.live.town,before.live.town+20);
    assert.equal(after.live.clock,before.live.clock);
    assert.equal(after.live.slot,before.live.slot);
    assert.equal(after.live.day,before.live.day);
    assert.equal(after.live.credits,before.live.credits);
    assert.deepEqual(after.live.campus,before.live.campus);
    assert.deepEqual(after.live.photos,before.live.photos);
    assert.deepEqual(after.live.loan,before.live.loan);
    assert.deepEqual(after.live.ledger,[...before.live.ledger,{day:before.live.day,delta:-350,balance:after.live.wallet}]);
    assert.equal(after.story,story);
    assert.deepEqual(after.live,after.saved);
    await go(p,meal+'ReturnBtn',meal+'ExitBtn');
    assert.deepEqual(await state(p),after);
    return after;
  }
  const c=await context(file);let p=await load(c);
  const before=await attend(p,width===390&&type==='lunch');
  if(type==='lunch'){
    const result=await loc(p,'campusStatus').textContent();
    if(width===320){
      const box=await loc(p,id).evaluate(e=>({h:e.getBoundingClientRect().height,x:document.documentElement.scrollWidth,w:innerWidth}));
      assert.ok(box.h>=32&&box.x<=box.w+2,JSON.stringify(box));
      await loc(p,id).focus();await p.keyboard.press('Enter');
    }else await hit(p,id);
    assert.equal(await loc(p,meal+'ExitBtn').textContent(),'受講結果に戻る');
    await go(p,meal+'EnterBtn',meal+'TrayBtn',meal+'ExitBtn');
    assert.deepEqual(await state(p),before,'canceling preserves attendance and save');
    assert.equal(await loc(p,'campusStatus').textContent(),result);
    assert.equal(await loc(p,id).evaluate(e=>e===document.activeElement),true);
    await order(p,id);
    const after=await settle(p,before);
    assert.equal(await loc(p,'campusStatus').textContent(),result);
    await hit(p,'campusLectureResultBackBtn');
    await loc(p,'campusScheduleHeading').waitFor();
    assert.deepEqual(await state(p),after);
    if(baseline){
      const old=await context(baseline),prior=await load(old);
      assert.deepEqual(await attend(prior),before);
      assert.equal(await loc(prior,id).count(),0);
      await hit(prior,'campusLectureResultBackBtn');await order(prior,meal+'Btn');
      assert.deepEqual(await settle(prior,before),after,'existing menu and settlement parity');
      await old.close();
    }
    if(width===390){
      await p.close();p=await load(c);await campus(p);
      assert.equal(await loc(p,id).count(),0);
      assert.deepEqual(await state(p),after,'reloading cannot record attendance or charge again');
    }
  }else{
    assert.equal(await loc(p,id).count(),0);
    assert.equal(await loc(p,'campusPhotoClubBtn').isVisible(),true);
    await hit(p,'campusLectureResultBackBtn');await hit(p,meal+'Btn');
    assert.equal(await loc(p,meal+'EnterBtn').isDisabled(),true);
    assert.deepEqual(await state(p),before);
  }
  assert.deepEqual(errors,[]);
  await c.close();console.log('CAMPUS_LUNCH_ROUTE_OK',JSON.stringify({type,width,height,at:before.live.clock,baseline:!!baseline}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
