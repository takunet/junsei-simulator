/* Normal lecture -> 17:00 -> visit. WIDTH=320 CASE=afternoon|morning|evening; optional CAMPUS_BASELINE. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const file=process.env.CAMPUS_HTML||path.resolve(__dirname,'../index.html'),baseline=process.env.CAMPUS_BASELINE;
const width=Number(process.env.WIDTH||390),height=width===320?568:820,type=process.env.CASE||'afternoon';
const day=type==='evening'?9:8,slot=type==='morning'?0:type==='evening'?2:1,clock=[540,780,1020][slot];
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
      ledger:x.cashLedger??[], town:a.townClockAt};};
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
    if(width!==390||type!=='afternoon')await hit(p,'campusLectureSkipBtn');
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
  const c=await context(file);let p=await load(c);
  const played=await attend(p,width===390&&type==='afternoon');
  if(type==='afternoon'){
    assert.match(await loc(p,'campusPhotoClubBtn').locator('..').textContent(),/17時台/);
    const result=await loc(p,'campusStatus').textContent();
    if(width===320){await loc(p,'campusPhotoClubBtn').focus();await p.keyboard.press('Enter');}
    else await hit(p,'campusPhotoClubBtn');
    assert.equal(await loc(p,'campusPhotoShotBtn').isDisabled(),true);
    await hit(p,'campusPhotoWindow');
    const frame=p.locator('.campus-photo-club canvas');
    const reflected=await frame.evaluate(e=>e.toDataURL());
    assert.equal(await loc(p,'campusPhotoWindow').getAttribute('aria-pressed'),'true');
    await hit(p,'campusPhotoSteps');
    assert.notEqual(await frame.evaluate(e=>e.toDataURL()),reflected);
    await loc(p,'campusPhotoShotBtn').evaluate(e=>{e.click();e.click();});
    assert.match(await loc(p,'campusPhotoFrame').textContent(),/試し撮り.*階段と影/);
    assert.match(await loc(p,'campusPhotoNotice').textContent(),/退出すると消えます/);
    if(width===320){
      const size=await loc(p,'campusPhotoExitBtn').evaluate(e=>({bottom:e.getBoundingClientRect().bottom,v:innerHeight,wide:document.documentElement.scrollWidth}));
      assert.ok(size.bottom<=size.v&&size.wide<=width+2,JSON.stringify(size));
    }
    if(process.env.CAMPUS_CLUB_SHOT)await p.screenshot({path:process.env.CAMPUS_CLUB_SHOT,animations:'disabled'});
    await go(p,'campusPhotoRetakeBtn','campusPhotoWindow','campusPhotoShotBtn');
    assert.match(await loc(p,'campusPhotoFrame').textContent(),/試し撮り.*窓の反射/);
    await hit(p,'campusPhotoExitBtn');
    assert.equal(await loc(p,'campusStatus').textContent(),result);
    assert.equal(await loc(p,'campusPhotoClubBtn').evaluate(e=>e===document.activeElement),true);
    await hit(p,'campusPhotoClubBtn');
    assert.equal(await loc(p,'campusPhotoShotBtn').isDisabled(),true);
    await go(p,'campusPhotoSteps','campusPhotoShotBtn','campusPhotoExitBtn');
    assert.deepEqual(await state(p),played);
    await p.close();p=await load(c);await campus(p);
    assert.equal(await loc(p,'campusPhotoClubBtn').count(),0);
    assert.equal(await loc(p,'campusPhotoHeading').count(),0);
    assert.deepEqual(await state(p),played);
  }else{
    assert.equal(await loc(p,'campusPhotoClubBtn').count(),0);
    assert.equal(await loc(p,'campusPhotoHeading').count(),0);
  }
  if(baseline){
    const old=await context(baseline),prior=await load(old);
    assert.deepEqual(await attend(prior),played,'normal lecture and existing save records match the released game byte-for-semantics');
    assert.equal(await loc(prior,'campusPhotoClubBtn').count(),0);
    await old.close();
  }
  assert.deepEqual(errors,[]);
  await c.close();console.log('CAMPUS_PHOTO_CLUB_OK',JSON.stringify({type,width,height,at:played.live.clock,baseline:!!baseline}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
