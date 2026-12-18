/* Normal UI. CASE=home|campus|year|closed|story WIDTH=390; optional CAMPUS_BASELINE. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const file=process.env.CAMPUS_HTML||path.resolve(__dirname,'../index.html');
const old=process.env.CAMPUS_BASELINE;
const type=process.env.CASE||'home',width=Number(process.env.WIDTH||390),height=width===320?568:820;
const day=type==='year'?365:type==='closed'?6:15,slot=type==='campus'?0:4;
const story={version:5,gameMode:'story',day:16,walletYen:83000,rpg:{career:'student',credits:38,hp:70,timeSlot:1,prologueSeen:true}};
const free={version:5,gameMode:'free',day,walletYen:15000,clockMin:slot?1380:540,
  rpg:{career:'student',credits:48,hp:64,timeSlot:slot,townClockAt:(day-1)*1440+(slot?840:0),prologueSeen:true,
    diary:['以前の生活'],campusLibraryLoan:{id:'channel-light',due:day+2}}};
const key='junchan_gamble_rpg_v7',fk=key+'::free_life_v1',url='http://localhost/'+(type==='story'?'':'?mode=free');

(async()=>{
 const b=await chromium.launch({args:['--disable-gpu','--renderer-process-limit=1']});
 const errors=[];
 try{
  async function context(html){
    const c=await b.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:width<=430?'reduce':'no-preference'});
    await c.addInitScript(({key,fk,story,free,width})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(story));
      if(!localStorage.getItem(fk))localStorage.setItem(fk,JSON.stringify(free));
      if(width<=430){const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(t,...args){return /webgl/i.test(t)?null:get.call(this,t,...args);};}
    },{key,fk,story,free,width});
    await c.route('**/*',r=>r.request().url()===url?r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort());
    return c;
  }
  const at=(p,id)=>p.locator('#'+id),hit=(p,id)=>width<768?at(p,id).tap():at(p,id).click();
  async function boot(c){
    const p=await c.newPage();p.setDefaultTimeout(24000);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url);await hit(p,'titleContinueBtn');
    for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await at(p,id).isVisible())await hit(p,id);
    if(await p.locator('#rpgSubView.open').isVisible())await hit(p,'subViewBackBtn');
    return p;
  }
  async function mainPhone(p){await hit(p,'navPhoneBtn');await hit(p,'phoneCalendarBtn');}
  const readEvents=p=>p.evaluate(()=>{
    const detail=document.querySelector('#subViewBody > .om-pocket-sheet');
    const clean=s=>s.replace(/\s+/g,' ').trim();
    return [...detail.children].filter(e=>e.id!=='phoneCampusTomorrow').slice(1).map(e=>clean(e.textContent));
  });
  const state=p=>p.evaluate(({key,fk})=>{
    const s=__JUN_CORE.getSave(),saved=JSON.parse(localStorage.getItem(fk));
    const life=x=>{const a=x.rpg;return {cash:x.walletYen,day:x.day,clock:x.clockMin,hp:a.hp,slot:a.timeSlot,town:a.townClockAt,
      credits:a.credits,campus:a.campus,loan:a.campusLibraryLoan,diary:a.diary,ledger:x.cashLedger??[]};};
    return {live:life(s),free:life(saved),story:localStorage.getItem(key)};
  },{key,fk});
  async function tomorrow(p){
    const spot=at(p,'phoneCampusTomorrow');await spot.waitFor();
    const source=await p.evaluate(day=>({rows:__JUN_CAMPUS.schedule(day).filter(r=>r.courseId),
      label:__JUN_LIFE_CALENDAR.date(day).label}),day+1);
    assert.match(await spot.locator('h3').textContent(),new RegExp(source.label.replace(/[()]/g,'\\$&')));
    assert.equal(await spot.getAttribute('data-campus-day'),String(day+1));
    assert.deepEqual(await spot.locator('li[data-course]').allTextContents(),
      source.rows.map(row=>(row.slot+1)+'限 '+row.time+'　'+row.title+' ｜ '+row.room));
    if(!source.rows.length)assert.match(await spot.textContent(),/明日は時間割に載っている講義がありません/);
    if(width===320){
      const fit=await spot.evaluate(e=>({bottom:e.getBoundingClientRect().bottom,close:document.querySelector('#pocketBack').getBoundingClientRect().bottom,
        viewport:innerHeight,w:document.documentElement.scrollWidth}));
      assert.ok(fit.bottom<=fit.viewport&&fit.close<=fit.viewport&&fit.w<=width+2,JSON.stringify(fit));
    }
  }
  const c=await context(file),p=await boot(c);
  if(type==='story'){
    await mainPhone(p);
    assert.equal(await at(p,'phoneCampusTomorrow').count(),0);
    assert.match((await readEvents(p)).join(' '),/給料日/);
  }else if(type==='campus'){
    await hit(p,'navWarpBtn');await hit(p,'locUniv');await at(p,'campusScheduleHeading').waitFor();
    await hit(p,'campusTomorrowBtn');await hit(p,'campusTomorrowBtn');
    const selected=await at(p,'campusScheduleHeading').textContent(),before=await state(p);
    await hit(p,'campusPhoneAgendaBtn');await tomorrow(p);
    assert.equal(await at(p,'phoneCampusRouteBtn').count(),0);
    await hit(p,'pocketBack');
    assert.equal(await at(p,'campusScheduleHeading').textContent(),selected);
    assert.equal(await at(p,'campusPhoneAgendaBtn').evaluate(e=>e===document.activeElement),true);
    await hit(p,'campusPhoneAgendaBtn');await p.keyboard.press('Escape');
    assert.equal(await at(p,'campusScheduleHeading').textContent(),selected);
    assert.deepEqual(await state(p),before);
  }else{
    await hit(p,'navWarpBtn');await hit(p,'locHome');const quick=at(p,'homeCampusAgendaBtn');await quick.waitFor();
    const title=await at(p,'subViewTitle').textContent(),before=await state(p);
    if(width===320){await quick.focus();await p.keyboard.press('Enter');}
    else await hit(p,'homeCampusAgendaBtn');
    await tomorrow(p);
    const existing=await readEvents(p);
    if(type==='home')assert.match(existing.join(' '),/家賃[\s\S]*給料日/);
    if(type==='closed')assert.match(await at(p,'phoneCampusTomorrow').textContent(),/講義がありません/);
    if(type==='year')assert.match(await at(p,'phoneCampusTomorrow').textContent(),/2年目 1月1日/);
    await hit(p,'pocketBack');assert.equal(await at(p,'subViewTitle').textContent(),title);
    assert.equal(await quick.evaluate(e=>e===document.activeElement),true);
    await hit(p,'homeCampusAgendaBtn');await hit(p,'subViewBackBtn');assert.equal(await at(p,'subViewTitle').textContent(),title);
    assert.deepEqual(await state(p),before);
    await hit(p,'homeCampusAgendaBtn');await hit(p,'phoneCampusRouteBtn');
    await p.locator('#hamburgerBackdrop.open').waitFor();
    assert.equal(await p.locator('#rpgSubView.open').count(),0,'the route selector does not enter a facility');
    assert.deepEqual(await state(p),before);
    await hit(p,'hamburgerCloseBtn');
    await mainPhone(p);await tomorrow(p);assert.deepEqual(await readEvents(p),existing);
    if(old){
      const prev=await context(old),q=await boot(prev);await mainPhone(q);
      assert.equal(await at(q,'phoneCampusTomorrow').count(),0);
      assert.deepEqual(await readEvents(q),existing,'old annual calendar and eight-day entries are untouched');
      await prev.close();
    }
  }
  assert.deepEqual(errors,[]);
  await c.close();console.log('CAMPUS_AGENDA_OK',JSON.stringify({type,width,height,priorCalendarCompared:Boolean(old)}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
