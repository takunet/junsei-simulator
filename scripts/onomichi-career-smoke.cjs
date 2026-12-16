const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
const width=Number(process.env.CAREER_WIDTH||320),stage=process.env.CAREER_HTML||path.join(__dirname,'../index.html');
const shots=process.env.CAREER_SHOTS;if(shots)fs.mkdirSync(shots,{recursive:true});
const html=fs.readFileSync(stage,'utf8');
(async()=>{
 const b=await chromium.launch({headless:true,args:['--disable-accelerated-2d-canvas']});
 try{
 const ctx=await b.newContext({offline:true,viewport:{width,height:width<600?800:900},hasTouch:width<600,locale:'ja-JP'});
 await ctx.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args);};
 });
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(10000);
 await p.route('**/*',r=>r.request().url().startsWith('http://localhost/?')?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
 const click=sel=>p.locator(sel).click();
 const action=id=>click('[data-career-action="'+id+'"]');
 const photo=name=>!shots?null:p.locator('#rpgSubView').screenshot({path:shots+'/'+width+'-'+name+'.png',animations:'disabled'});
 const visible=sel=>p.locator(sel).waitFor({state:'visible'});
 const close=async()=>{if(await p.locator('#rpgSubView.open').count())await click('#subViewBackBtn');};
 async function start(newGame){
   await click(newGame?'#titleNewGameBtn':'#titleContinueBtn');
   if(newGame){await click('#wakeUpStartBtn');await close();}
 }
 const openCareer=async()=>{
  await close();
  await click('#navWarpBtn');await click('#locCareer');
  await visible('#rpgSubView.open');
 };
 const boardAtOffice=async()=>{await openCareer();await action('board');};
 const boardAtPhone=async()=>{
   await close();
   await click('#navPhoneBtn');
   await click('#phoneJobsBtn');await action('board');
 };
 const life=()=>p.evaluate(()=>{
  const c=__JUN_CORE,s=c.getSave(),r=s.rpg;
  return {day:s.day,slot:r.timeSlot,wallet:s.walletYen,hp:r.hp,old:[r.career,r.credits,r.gpa,r.halowsShifts,r.workDays,r.interviewsFailed,s.junDebt],
    record:r.neighborhoodWork,cash:s.cashLedger?.slice(-1)[0],note:r.diary?.[0]};
 });
 const screenshotFits=async()=>{
  const dims=await p.locator('#subViewBody').evaluate(el=>{
   const controls=[...el.querySelectorAll('[data-career-action]')].filter(el=>el.offsetWidth>0);
   return [el.clientWidth,el.scrollWidth,Math.min(...controls.map(x=>x.offsetHeight))];
  });
  assert.ok(dims[1]<=dims[0]+2&&dims[2]>=44,JSON.stringify(dims));
 };
 await p.goto('http://localhost/?mode=free');
 await start(true);
 await boardAtOffice();await screenshotFits();await photo('board');
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.careerHeading),'');
 assert.equal((await life()).record,undefined,'opening does not mutate old saves');
 const initial=await life();
 await action('open-corner');await action('interview');
 for(const bad of [0,1,0])await action('answer-'+bad);
 assert.equal((await life()).record.shops.corner.hired,false);
 assert.equal(await p.locator('[data-career-action=interview]').isDisabled(),true);
 assert.equal((await life()).wallet,initial.wallet);
 // The next game day reopens applications. No real time or files are touched.
 await p.evaluate(()=>{const c=__JUN_CORE,s=c.getSave();s.day=2;c.persist(false);});
 await boardAtOffice();await action('open-corner');await action('interview');
 for(const right of [1,0,2])await action('answer-'+right);
 await action('reserve-2-0');await photo('corner-booked');
 assert.equal((await life()).record.booking.id,'corner');
 await p.reload();await start(false);await boardAtOffice();await action('open-corner');await action('start');
 await action('scan-rice');await photo('scan');
 assert.equal((await life()).slot,0);
 const mid=await life();
 await close();await boardAtPhone();await action('open-corner');await action('start');
 const target={rice:1,tea:2,bento:1}; /* DAY2 + 09:00 -> the third printed cart. */
 for(const [k,n] of Object.entries(target))for(let i=0;i<n;i++)await action('scan-'+k);
 await action('scan-done');
 const total=160+138*2+530;
 await p.locator('[data-career-action^=task-]').filter({hasText:'¥'+(1000-total)}).click();
 await action('task-0');
 const corner=await life();await photo('corner-paid');
 assert.equal(corner.wallet,mid.wallet+4800);
 assert.equal(corner.hp,mid.hp-14);
 assert.equal(corner.slot,1);
 assert.equal(corner.record.booking,null);
 assert.equal(corner.record.shops.corner.shifts,1);
 assert.equal(corner.cash.delta,4800);
 assert.equal(corner.record.recent[0].earned,4800);
 assert.deepEqual(corner.old,initial.old);
 await action('finished');
 assert.match(await p.locator('#subViewBody').textContent(),/今日は勤務済み/);
 await action('open-cafe');await action('interview');
 for(const i of [0,1,2])await action('answer-'+i);
 assert.equal((await life()).record.shops.cafe.hired,true);
 assert.equal(await p.locator('[data-career-action^=reserve-2-]').count(),0,'once per day across stores');
 // Move a test profile to the boundary, then reserve via the phone at 01:00.
 await p.evaluate(()=>{const c=__JUN_CORE,s=c.getSave();s.day=60;s.rpg.timeSlot=4;s.clockMin=60;s.walletYen=80000;c.persist(false);});
 await boardAtPhone();await action('open-cafe');await action('reserve-61-0');
 assert.equal(await p.locator('[data-career-action=start]').count(),0,'cannot work before the reserved slot');
 await close();await click('#hamburgerOpenBtn');await click('#navSkipBtn');
 await visible('#rpgEventModal.open');await close();
 const dawn=await life();
 assert.equal(dawn.day,61);
 assert.equal(dawn.record.booking.day,61);
 const wake=p.locator('#rpgEventModal.open button').first();if(await wake.count())await wake.click();
 await close();await boardAtOffice();await action('open-cafe');await action('start');
 await action('task-1');await action('task-1');await photo('tray');
 for(const i of [0,1,2])await action('tray-'+i);
 await action('serve-next');await screenshotFits();await photo('cafe-paid');
 const cafe=await life();
 assert.equal(cafe.wallet,dawn.wallet+5200);
 assert.equal(cafe.slot,1);
 assert.equal(cafe.record.shops.cafe.shifts,1);
 assert.equal(cafe.record.recent.length,2);
 assert.equal(cafe.cash.delta,5200);
 await p.reload();await start(false);await boardAtPhone();
 assert.equal((await life()).record.shops.cafe.earnings,5200);
 assert.match(await p.locator('#subViewBody').textContent(),/DAY 61.*波止場喫茶/);
 // Protect a newer nested schema without preventing normal mode changes.
 const newer=await p.evaluate(()=>{
  const c=__JUN_CORE,s=c.getSave();s.rpg.neighborhoodWork={v:2,unrecognized:'leave unchanged'};c.persist(false);
  return JSON.stringify(s.rpg.neighborhoodWork);
 });
 await boardAtPhone();
 assert.match(await p.locator('#subViewBody').textContent(),/求人の保存形式が新しい/);
 assert.equal(await p.evaluate(()=>JSON.stringify(__JUN_CORE.getSave().rpg.neighborhoodWork)),newer);
 // Same browser and origin, separate Story slot. No module entry or data leaks.
 await p.goto('http://localhost/?mode=story');await start(true);await openCareer();
 assert.equal(await p.locator('[data-career-entry]').count(),0);
 assert.equal((await life()).record,undefined);
 assert.equal(await p.evaluate(()=>__JUN_CAREER.openBoard()),false);
 assert.equal(await p.locator('#tryRegularIv').count(),1,'existing interview');
 await close();
 await p.evaluate(()=>{
  const c=__JUN_CORE,s=c.getSave();s.day=59;s.rpg.timeSlot=4;s.rpg.credits=50;s.clockMin=60;s.junDebt=750000;c.persist(false);
 });
 await click('#hamburgerOpenBtn');await click('#navSkipBtn');
 await visible('#dlBankruptBtn');
 assert.equal((await life()).day,60,'Story deadline remains active');
 assert.deepEqual(errors,[]);
 console.log('CAREERS_OK',width,{corner:corner.record.shops.corner,cafe:cafe.record.shops.cafe,freeContinued:dawn.day,storyDeadline:60});
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
