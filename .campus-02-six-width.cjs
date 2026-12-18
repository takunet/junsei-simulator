const {chromium}=require('playwright'),assert=require('node:assert/strict');
const file=process.env.HTML||require('node:path').resolve('index.html'), widths=process.env.WIDTH?[Number(process.env.WIDTH)]:[320,360,390,430,768,1365];
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{for(const w of widths){
   const normal=w===390||w===1365,timed=normal||w===768,h=w===320?568:820;
   const c=await b.newContext({offline:true,viewport:{width:w,height:h},hasTouch:w<=430,reducedMotion:normal?'no-preference':'reduce'});
   await c.addInitScript(g=>{
     Math.random=()=>.9868;
     if(!g){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return /webgl/i.test(n)?null:get.call(this,n,...a);};}
   },normal);
   await c.route('**/*',r=>r.request().url().startsWith('file://')?r.continue():r.abort());
   const p=await c.newPage(), errors=[];p.setDefaultTimeout(27000);p.on('pageerror',e=>errors.push(e.message));
   const loc=id=>p.locator('#'+id), click=id=>w<=430?loc(id).tap():loc(id).click();
   const state=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();return {clock:s.rpg.timeSlot,credits:s.rpg.credits,hp:s.rpg.hp,wallet:s.walletYen,campus:s.rpg.campus,story:localStorage.getItem('junchan_gamble_rpg_v7')};});
   const enter=async()=>{await click('navWarpBtn');await click('locUniv');await loc('campusScheduleHeading').waitFor();};
   const start=async (seat,keyboard=false)=>{
     await click('campusAttendBtn');assert.equal(await loc('campusLectureStartBtn').isEnabled(),false);
     await click(seat);assert.equal(await loc(seat).getAttribute('aria-pressed'),'true');
     assert.ok((await loc('campusLectureStartBtn').boundingBox()).height>=44);
     if(keyboard){await loc('campusLectureStartBtn').focus();await p.keyboard.press('Enter');}
     else await click('campusLectureStartBtn');
     for(const id of [seat,'campusLectureConfirmBtn','campusLectureQuestionBtn'])assert.equal(await loc(id).isVisible(),false);
   };
   try{
     await p.goto('file://'+file+'?mode=free');await click('titleNewGameBtn');await click('wakeUpStartBtn');await click('subViewBackBtn');
     await enter();const before=await state();
     await start('campusLectureAisleSeat');await click('campusLectureExitBtn');assert.deepEqual(await state(),before);
     await start('campusLectureWindowSeat');await click('subViewBackBtn');assert.deepEqual(await state(),before);await enter();
     await start('campusLectureWindowSeat',w===320||w===1365);const t=Date.now();
     if(!timed)await click('campusLectureSkipBtn');
     await loc('campusLectureNoteBtn').waitFor();await click('campusLectureNoteBtn');
     assert.match(await loc('campusLectureDetail').textContent(),/ノート/);
     await loc('campusLectureQuestionBtn').waitFor();await click('campusLectureQuestionBtn');
     assert.match(await loc('campusLectureDetail').textContent(),/先生/);
     await loc('campusLectureConfirmBtn').waitFor();const elapsed=Date.now()-t;
     if(timed)assert.ok(elapsed>=7600,'natural progression was not skipped');
     assert.deepEqual(await state(),before);
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
     if(process.env.SCREEN)await p.screenshot({path:'lecture-'+w+'-question.png'});
     await loc('campusLectureConfirmBtn').evaluate(btn=>{btn.click();btn.click();});
     assert.match(await loc('campusStatus').textContent(),/出席.*ノート.*質問/);
     const after=await state();
     assert.equal(after.campus.records.hillside.meetings.length,1);
     assert.equal(after.clock,before.clock+1);assert.equal(after.hp,before.hp-10);
     for(const field of ['wallet','credits','story'])assert.equal(after[field],before[field]);
     await click('campusLectureResultBackBtn');await p.reload();await click('titleContinueBtn');
     if(await loc('wakeUpStartBtn').isVisible())await click('wakeUpStartBtn');
     assert.deepEqual(await state(),after);assert.deepEqual(errors,[]);
     console.log('CAMPUS_LECTURE_OK',JSON.stringify({width:w,height:h,realMs:elapsed,reduced:!normal,mode:timed?'timed':'fastForward',hp:after.hp-before.hp,clock:after.clock-before.clock}));
   }finally{await c.close();}
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
