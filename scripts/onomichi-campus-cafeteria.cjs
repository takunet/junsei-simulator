/* Free-life campus cafeteria through the public UI; no WebGL needed. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const base='http://localhost/';
const file=process.env.CAFETERIA_HTML||path.join(__dirname,'../index.html');
const keys=['junchan_gamble_rpg_v7','junchan_gamble_rpg_v7::free_life_v1'];
const button='campusCafeteria';
const widths=process.env.CAFETERIA_WIDTH?[Number(process.env.CAFETERIA_WIDTH)]:[320,360,390,430,768,1365];
const state=page=>page.evaluate(()=>{
 const s=__JUN_CORE.getSave(),r=s.rpg,stamp=__JUN_TOWN_CLOCK.read(s);
 return {mode:s.gameMode,wallet:s.walletYen,hp:r.hp,day:s.day,slot:r.timeSlot,time:stamp?.label,clockMin:s.clockMin,
 campus:r.campus,meal:r.portDays?.meals||0,lastMeal:r.portDays?.lastMeal||0,ledger:s.cashLedger||[],
 diary:r.diary.filter(t=>t.includes('大学の学食で'))};
});
const loc=(p,id)=>p.locator('#'+id);
const click=(p,id)=>loc(p,id).click();
async function visit(page,{mode='free'}={}){
 await page.goto(base+(mode==='free'?'?mode=free':''));
 await click(page,'titleContinueBtn');
 for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await loc(page,id).isVisible())await click(page,id);
 if(await page.locator('#rpgSubView.open').count())await click(page,'subViewBackBtn');
 await click(page,'navWarpBtn');await click(page,'locUniv');
}
async function choose(p,{width=390,meal='curry',entry=button+'Btn'}={}){
 const press=width===320?id=>loc(p,id).press('Enter'):width<600?id=>loc(p,id).tap():id=>click(p,id);
 await press(entry);await press(button+'EnterBtn');await press(button+'TrayBtn');
 await loc(p,button+'-'+meal).waitFor();
 assert.equal(await p.locator('[id^=campusCafeteria-]').count(),3);
 await press(button+'-'+meal);
}
async function ready(p){
 await click(p,button+'PickupBtn');await click(p,button+'SeatBtn');
 await loc(p,button+'EatBtn').waitFor();
}
async function context(browser,width,{video=false}={}){
 const c=await browser.newContext({offline:true,viewport:{width,height:width===320?568:844},
  hasTouch:width<600,reducedMotion:width===320?'reduce':'no-preference',
  ...(video?{recordVideo:{dir:process.env.CAFETERIA_VIDEO,size:{width,height:844}}}:{})});
 await c.addInitScript(({keys,width})=>{
  const seed=(mode,wallet)=>({version:5,gameMode:mode,day:7,walletYen:wallet,rpg:{timeSlot:1,career:'student',credits:48,hp:53,
    prologueSeen:true,diary:['旧形式の日記']},settings:{bgm:false}});
  keys.forEach((k,i)=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(seed(i?'free':'story',i?1500:2000)));});
  if(width===320){
    const native=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:native.call(this,type,...args);};
  }
 },{keys,width});
 let outside=0;
 await c.route('**/*',r=>{
  if(new URL(r.request().url()).hostname==='localhost')return r.fulfill({path:file,contentType:'text/html; charset=utf-8'});
  outside++;return r.abort();
 });
 return {c,outside:()=>outside};
}
(async()=>{
 const b=await chromium.launch(process.env.CAFETERIA_CHROME?{executablePath:process.env.CAFETERIA_CHROME,args:['--no-sandbox']}:{});
 try{
  for(const width of widths){
   const video=!!process.env.CAFETERIA_VIDEO&&width===390;
   const {c,outside}=await context(b,width,{video});const p=await c.newPage(), errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await visit(p);
   const before=await state(p);assert.equal(before.time,'13:00');
   assert.equal(await loc(p,'campusLibraryBtn').isVisible(),true);await loc(p,'campusScheduleHeading').waitFor();
   const dish=width===320?{id:'udon',price:230,hp:12}:width===430?{id:'chicken',price:480,hp:24}:{id:'curry',price:350,hp:20};
   await choose(p,{width,meal:dish.id});
   if(width===390&&!video){
     await click(p,button+'ExitBtn');
     assert.deepEqual(await state(p),before,'uncollected tray has no impact');
     await choose(p,{width,meal:dish.id});
   }
   await ready(p);assert.deepEqual(await state(p),before,'receiving a tray still costs nothing');
   assert.equal(await p.locator('.cf-room').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
   if(video)await p.waitForTimeout(1100);
   if(process.env.CAFETERIA_SHOT&&width===390)await p.screenshot({path:process.env.CAFETERIA_SHOT});
   await click(p,button+'EatBtn');
   await loc(p,button+'ReturnBtn').waitFor();
   const after=await state(p);
   assert.equal(after.wallet,before.wallet-dish.price);assert.equal(after.hp,before.hp+dish.hp);
   assert.equal(after.time,'13:20');assert.equal(after.clockMin,before.clockMin);assert.equal(after.slot,before.slot);
   assert.equal(after.meal,before.meal+1);assert.equal(after.diary.length,before.diary.length+1);
   assert.deepEqual(after.campus,before.campus);
   assert.deepEqual(after.ledger,[...before.ledger,{day:before.day,delta:-dish.price,balance:after.wallet}]);
   await click(p,button+'ReturnBtn');await loc(p,button+'ExitBtn').waitFor();
   if(video)await p.waitForTimeout(1400);
   await click(p,button+'ExitBtn');await loc(p,button+'Btn').waitFor();
   assert.deepEqual(await state(p),after,'returning a tray cannot charge twice');
   if(width===390&&!video){
    await visit(p);
    assert.deepEqual(await state(p),after,'reload preserves the same receipt');
    await click(p,'campusLibraryBtn');await loc(p,'campusLibraryHeading').waitFor();
    await click(p,'campusLibraryExitBtn');await loc(p,button+'Btn').waitFor();
    await p.evaluate(()=>{const s=__JUN_CORE.getSave();s.rpg.townClockAt=(s.day-1)*1440+360;});
    const closed=await state(p);assert.equal(closed.time,'15:00');
    await click(p,button+'Btn');
    assert.equal(await loc(p,button+'EnterBtn').isDisabled(),true);
    assert.deepEqual(await state(p),closed,'closed hours do not charge');
    await click(p,button+'ExitBtn');
    await visit(p,{mode:'story'});
    assert.equal(await loc(p,button+'Btn').count(),0);
    assert.equal((await state(p)).wallet,2000);
   }
   assert.equal(outside(),0);assert.deepEqual(errors,[]);
   await c.close();console.log('CAFETERIA_OK',width,after.wallet,after.time);
  }
  if(process.env.CAFETERIA_GATE){
    const {c}=await context(b,390);const p=await c.newPage();await visit(p);
    const before=await state(p);
    await click(p,'campusCommuteBtn');await click(p,'campusPedalBtn');
    await loc(p,'campusCommuteParkBtn').waitFor({timeout:90000});await click(p,'campusCommuteParkBtn');
    assert.equal(await loc(p,'campusCommuteLibraryBtn').isVisible(),true);
    assert.equal(await loc(p,'campusEnterRoomBtn').isVisible(),true);
    await choose(p,{entry:'campusCommuteCafeteriaBtn'});await ready(p);
    assert.deepEqual(await state(p),before,'a visit from the gate is free until eating');
    await click(p,button+'ExitBtn');assert.deepEqual(await state(p),before);
    await c.close();console.log('CAFETERIA_GATE_OK');
  }
  if(widths.includes(390)&&!process.env.CAFETERIA_VIDEO){
    const {c}=await context(b,390);const p=await c.newPage(),stale=await c.newPage();
    await visit(p);await choose(p);await ready(p);
    await visit(stale);await choose(stale);await ready(stale);
    const before=await state(p),other=await state(stale);
    await p.evaluate(id=>{const b=document.getElementById(id);b.click();b.click();b.click();},button+'EatBtn');
    await loc(p,button+'ReturnBtn').waitFor();await click(stale,button+'EatBtn');
    await stale.getByText('このタブでは会計できません。再読み込みしてください。',{exact:true}).waitFor();
    assert.deepEqual(await state(stale),other,'old tab is not charged');
    const receipt=await state(p);assert.equal(receipt.wallet,before.wallet-350);
    await visit(stale);assert.deepEqual(await state(stale),receipt);
    await c.close();console.log('CAFETERIA_STALE_TAB_OK');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
