const waitForSaveCore=require('./save-admission-ready.cjs');
/* Node + Playwright, after node src/build.js.
 * Optional: CAL_HTML=<built HTML> CAL_SHOTS=<directory> CAL_WIDTHS=320,360,1200.
 * Exercise the real phone and home controls with fresh isolated old-format saves.
 */
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
const html=process.env.CAL_HTML||path.join(__dirname,'../index.html');
const out=process.env.CAL_SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
const widths=(process.env.CAL_WIDTHS || '320,360,1200').split(',').map(Number);
assert.ok(widths.length>0 && widths.every(w=>Number.isInteger(w)&&w>=240&&w<=2400));
const start={version:5,gameMode:'free',day:365,walletYen:123456,lifeSavings:10500,rpg:{career:'regular',timeSlot:3,prologueSeen:true,diary:['古い自由生活の日記']}};
const old={version:5,day:18,walletYen:75456,junDebt:651000,balls:55,totalSpins:18,rpg:{career:'student',credits:48,timeSlot:0,prologueSeen:true}};
const route='http://localhost/';
(async()=>{
 const b=await chromium.launch();
 try {
 for(const width of widths){
  const context=await b.newContext({offline:true,viewport:{width,height:width<600?780:900},reducedMotion:'reduce',hasTouch:width<600});
  await context.addInitScript(({start,old})=>{
    const key='junchan_gamble_rpg_v7';
    if(!localStorage.getItem(key+'::free_life_v1'))localStorage.setItem(key+'::free_life_v1',JSON.stringify(start));
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(old));
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){return /webgl/i.test(kind)?null:original.call(this,kind,...rest)};
  },{start,old});
  const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.route(/^http:\/\/localhost\//,r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
  const loc=id=>page.locator('#'+id);
  const tap=id=>loc(id).click();
  const save=async()=>{await waitForSaveCore(page);return page.evaluate(()=>{
    const core=__JUN_CORE,s=core.getSave();return {day:s.day,mode:core.mode,wallet:s.walletYen,savings:s.lifeSavings,
      slot:s.rpg.timeSlot,weather:__JUN_PORT.calendar(s.day),diary:s.rpg.diary};
  })};
  const waitClose=()=>page.locator('#rpgSubView.open').waitFor({state:'detached'});
  const close=async()=>{await tap('subViewBackBtn');await waitClose()};
  await page.goto(route+'?mode=free');
  assert.equal((await save()).day,365,'legacy free save reads before calendar display');
  assert.equal((await save()).wallet,start.walletYen);
  assert.equal((await save()).savings,start.lifeSavings);
  await tap('titleContinueBtn');
  const wake=loc('wakeUpStartBtn');
  if(await wake.isVisible())await wake.click();
  if(await page.locator('#rpgSubView.open').count())await close();
  await tap('navPhoneBtn');
  await tap('phoneWeatherBtn');
  const header=page.locator('.om-pocket-sheet h2');
  await header.waitFor({state:'visible'});
  const future=await page.locator('[data-forecast-day="366"]').getAttribute('data-weather-id');
  assert.ok(future);
  assert.match(await page.locator('[data-forecast-day="366"]').textContent(),/1月1日/);
  if(out)await page.screenshot({path:out+'/weather-'+width+'.png'});
  await tap('pocketBack');
  await tap('phoneCalendarBtn');
  assert.equal(await page.locator('[data-calendar-month="12"][data-calendar-year="1"]').count(),1);
  assert.equal(await page.locator('[data-day="365"][aria-current="date"]').count(),1);
  await tap('phoneCalendarNext');
  assert.equal(await page.locator('[data-calendar-month="1"][data-calendar-year="2"]').count(),1);
  assert.match(await page.locator('[data-day="366"]').textContent(),/1/);
  if(out)await page.screenshot({path:out+'/year-'+width+'.png'});
  await tap('phoneCalendarPrev');
  const oldSave=await save();
  assert.equal(oldSave.weather.event.id,'winter-hours');
  await tap('phoneCalendarVisitBtn');
  const windowBtn=loc('port-season-window');
  await windowBtn.waitFor({state:'visible'});
  if(out)await page.screenshot({path:out+'/event-'+width+'.png'});
  await tap('port-season-window');
  assert.equal(await windowBtn.isDisabled(),true,'daily event is not repeatable');
  const noted=await save();
  assert.equal(noted.day,oldSave.day);
  assert.equal(noted.slot,oldSave.slot);
  assert.equal(noted.wallet,oldSave.wallet);
  assert.equal(noted.diary.filter(t=>t.includes('季節の一景「冬の窓灯り」')).length,1);
  const quick=page.locator('.apt-quick');
  if(await quick.count() && (await quick.getAttribute('open'))===null) await quick.locator('summary').click();
  await tap('sleepNextDayBtn');
  await waitClose();
  const sunrise=await save();
  assert.equal(sunrise.day,366);
  assert.equal(sunrise.weather.weatherId,future,'displayed next-day forecast became the actual weather');
  assert.equal(sunrise.weather.date.weekday,'火');
  assert.equal(sunrise.weather.event.id,'first-ferry');
  const scroll=await page.evaluate(()=>document.documentElement.scrollWidth);
  assert.ok(scroll<=width+2);
  await page.reload();
  const loaded=await save();
  assert.equal(loaded.day,366);assert.equal(loaded.weather.weatherId,future);
  assert.ok(loaded.diary.some(t=>t.includes('季節の一景')));
  await page.goto(route);
  const story=await save();
  assert.equal(story.mode,'story');
  assert.equal(story.day,old.day);
  assert.equal(story.wallet,old.walletYen);
  assert.deepEqual(story.weather,{season:'夏',weekday:'木',weather:'晴れ'});
  assert.deepEqual(errors,[]);
  console.log('CALENDAR_ENTRY_OK',width,'day365→366',future,'unchanged story day18, legacy free save and diary reload, event no cost');
  await context.close();
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
