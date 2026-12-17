'use strict';
// Run against the built single HTML under an offline context. No live save access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const html=path.resolve(process.env.FERRY_HTML||path.join(__dirname,'../index.html'));
const shots=process.env.FERRY_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const origin='http://localhost/';
const widthCases=[
 {width:1365,height:830,wait:true},
 {width:320,height:620,still:true,noGL:true},
 {width:360,height:680,still:true},
 {width:390,height:690,story:true,still:true},
 {width:1365,height:830,bike:true},
 {width:320,height:568,bike:true,still:true},
 {width:360,height:680,bike:true,still:true},
 {width:390,height:844,bike:true}
];
async function test(b,env) {
 const {width,height,wait,still,noGL,story}=env;
 const touch=width<600;
 const ctx=await b.newContext({viewport:{width,height},offline:true,hasTouch:touch,reducedMotion:still?'reduce':'no-preference'});
 try {
  if(noGL)await ctx.addInitScript(()=>{
   const before=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...rest){return /webgl/i.test(kind)?null:before.call(this,kind,...rest);};
  });
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/'?
   r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort());
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20_000);
  const Q=id=>page.locator('#'+id);
  const hit=id=>touch?Q(id).tap():Q(id).click();
  const keyHit=async id=>{await Q(id).focus();await page.keyboard.press('Enter');};
  const phase=val=>page.locator('.ferry-local[data-phase="'+val+'"]').waitFor({state:'visible'});
  // Existing autosave writes lastSavedAt on its independent 2500 ms interval.
  const economy=()=>page.evaluate(()=>{const {lastSavedAt,...s}=__JUN_CORE.getSave();return s;});
  const shot=async name=>{
   if(shots)await page.locator('.ferry-local').screenshot({path:path.join(shots,name+'-'+width+'.jpg'),type:'jpeg',quality:89});
  };
  const fits=async()=>{
   const info=await page.locator('.ferry-local').evaluate(el=>{
    const width=el.getBoundingClientRect().width;
    const view=el.closest('#subViewBody');
    return {scroll:el.scrollWidth,width,view:window.innerWidth,button:el.querySelector('#ferryPrimary').getBoundingClientRect().height,
     drawer:view.clientWidth,viewport:document.documentElement.scrollWidth};
   });
   assert.ok(info.scroll<=info.width+2&&info.viewport<=info.view+2&&info.width<=info.drawer+2,JSON.stringify(info));
   assert.ok(info.button>=44);
  };
  await page.goto(origin);
  if(!story){await hit('modeFreeLink');await page.waitForURL('**/?mode=free');}
  await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await hit('subViewBackBtn');
  if(env.bike){
   const bike=()=>page.evaluate(()=>__JUN_3D.getBicycle());
   const station=async aboard=>{
    const b=await bike();
    assert.equal(b.dock,'station');assert.equal(b.mounted,false);
    assert.equal(b.onFerry,aboard);assert.equal(b.canBoard,!aboard);
   };
   const mount=async()=>{
    await page.locator('#junBikeToggle:not(:disabled)').waitFor({state:'visible'});
    await hit('junBikeToggle');
    assert.equal((await bike()).mounted,true);
   };
   const harbor=async()=>{
    await hit('navWarpBtn');await hit('locQuay');await hit('quayFerry');await phase('pier');
   };
   const rideBack=async()=>{
    await hit('ferryPrimary');await phase('riding');
    await hit('ferrySecondary');await phase('pier');
   };
   const click=async(id,state)=>{await hit(id);await phase(state);};
   const leave=async()=>{await click('ferryPrimary','sailing');await click('ferryPrimary','moored');await click('ferryPrimary','pier');};
   assert.equal((await bike()).dock,'home');
   await mount();
   if(!touch){
    // Cancel an actual trip with street input before reaching the station.
    await hit('navWarpBtn');await hit('locQuay');
    await page.keyboard.down('KeyA');
    await page.waitForFunction(()=>!__JUN_3D.getTownState().onArrive);
    await page.keyboard.up('KeyA');
    await page.waitForTimeout(750);
    assert.equal(await Q('quayFerry').isVisible(),false);
    assert.equal((await bike()).dock,'home');await mount();
   }
   await harbor();await station(false);await fits();
   if(width===320){
    const limits=await page.locator('.ferry-local').evaluate(el=>Array.from(el.querySelectorAll('button:not([hidden])'),btn=>{
     const b=btn.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.height>=44&&btn.scrollWidth<=btn.clientWidth+1;
    }));
    assert.deepEqual(limits,[true,true,true],'all three boarding actions fit without scrolling');
   }
   const start=await economy();
   assert.ok(await Q('ferryBicycle').isVisible());
   assert.match(await Q('ferryPrimary').innerText(),/徒歩/);
   await shot('cycle-choice');
   await click('ferryPrimary','aboard');await station(false);
   await click('ferrySecondary','pier');
   await (touch?hit:keyHit)('ferryBicycle');await phase('aboard');await station(true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'ferryPrimary');
   await shot('cycle-rack');
   await click('ferrySecondary','pier');await station(false);
   await click('ferryBicycle','aboard');await leave();await station(true);
   assert.match(await Q('ferryState').innerText(),/富浜/);
   await click('ferryPrimary','riding');await fits();
   await page.waitForTimeout(620);
   await hit('ferryPrimary');
   assert.equal(await Q('ferryPrimary').getAttribute('data-action'),'pedal');
   await page.waitForTimeout(600);
   const progress=()=>page.locator('.ferry-line i').evaluate(el=>el.style.left);
   const stopped=await progress();
   await page.waitForTimeout(220);assert.equal(await progress(),stopped);
   if(!still)assert.ok(parseFloat(stopped)>0&&parseFloat(stopped)<100);
   await shot('cycle-coast');
   await hit('ferryPrimary');
   if(touch)await hit('ferrySecondary');
   await phase('pier');await station(true);
   assert.match(await Q('ferryState').innerText(),/海峡の見晴らし/);
   await shot('cycle-lookout');
   await rideBack();await station(true);
   await click('ferrySecondary','aboard');await click('ferrySecondary','pier');await station(true);
   await click('ferrySecondary','aboard');await leave();await station(false);
   assert.deepEqual(await economy(),start,'cycling and both crossings are session-only');
   await click('ferryBicycle','aboard');await click('ferryPrimary','sailing');
   await page.keyboard.press('Escape');await page.locator('#rpgSubView.open').waitFor({state:'detached'});
   await station(false);await mount();
   await hit('junBikeToggle');await station(false);
   await harbor();await click('ferryBicycle','aboard');await leave();
   await click('ferryPrimary','riding');
   await hit('subViewBackBtn');await station(false);await mount();
   assert.deepEqual(await economy(),start,'closing the activity does not settle a second time');
   if(!touch){
    await hit('navWarpBtn');await hit('locHalows');
    await Q('junMarketCanvas').waitFor({state:'attached'});
    await station(false);
    await hit('subViewBackBtn');
   }else{
    await harbor();await click('ferryBicycle','aboard');await click('ferryPrimary','sailing');
    await page.reload();
    await page.waitForFunction(()=>window.__JUN_3D?.getBicycle?.());
    const reset=await bike(),after=await economy();
    assert.equal(reset.dock,'home');assert.equal(reset.onFerry,false);assert.equal(reset.mounted,false);
    for(const key of ['version','walletYen','day'])assert.equal(after[key],start[key]);
    assert.equal(after.rpg.timeSlot,start.rpg.timeSlot);
   }
   assert.deepEqual(errors,[]);
   console.log('FERRY_CYCLE_ENTRY_OK',JSON.stringify({width,touch,station:true,naturalRide:!touch,save:true,reload:touch}));
   return;
  }
  await hit('navWarpBtn');await hit('locQuay');
  await Q('quayFishing').waitFor({state:'visible'});
  assert.ok(await Q('stationRail').isVisible(),'existing rail remains visible');
  assert.ok(await Q('quayQuick').isVisible(),'existing simple fishing remains visible');
  if(story) {
   assert.equal(await Q('quayFerry').count(),0);
   await hit('quayFishing');await Q('fishBack').waitFor({state:'visible'});
   await hit('fishBack');await Q('stationRail').waitFor({state:'visible'});
   await hit('stationRail');await Q('goParentsTrain').waitFor({state:'visible'});
   assert.match(await Q('goParentsTrain').innerText(),/800/);
   assert.deepEqual(errors,[]); console.log('FERRY_LEGACY_OK Story harbor fishing and rail');
   return;
  }
  const startingSave=await economy();
  await hit('quayFerry');await phase('pier');await fits();
  assert.match(await Q('ferryState').innerText(),/尾道側の桟橋/);
  assert.equal(await Q('ferryBicycle').isVisible(),false);
  assert.equal(await page.locator('.ferry-local').getAttribute('data-still'),still?'1':'0');
  if(wait)await shot('ferry-onomichi-pier');
  await (wait?keyHit:hit)('ferryPrimary');await phase('aboard');
  await hit('ferrySecondary');await phase('pier');
  await hit('ferryPrimary');await phase('aboard');
  await hit('ferryPrimary');await phase('sailing');
  if(wait) {
   const first=await page.locator('.ferry-line i').evaluate(el=>el.style.left);
   const canvas=page.locator('.ferry-canvas');
   const firstFrame=await canvas.evaluate(canvas=>canvas.toDataURL('image/jpeg',.45));
   await page.waitForFunction(()=>parseFloat(document.querySelector('.ferry-line i').style.left)>=35);
   assert.notEqual(await canvas.evaluate(canvas=>canvas.toDataURL('image/jpeg',.45)),firstFrame);
   assert.ok(parseFloat(first)<parseFloat(await page.locator('.ferry-line i').evaluate(el=>el.style.left)));
   await shot('ferry-channel');
   await phase('moored'); // normal speed natural arrival, not testing with a forced time
  }else{
   if(width===320){
    const canvas=page.locator('.ferry-canvas');
    const capture=()=>canvas.evaluate(el=>el.toDataURL('image/jpeg',.4));
    // The phase label changes on click; take the reference after the new
    // phase has painted, not between that click and its first RAF.
    await canvas.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
    const first=await capture();
    await page.waitForTimeout(340);
    assert.equal(await capture(),first,'OS reduction makes the onboard scene static');
   }
   await hit('ferryPrimary');await phase('moored');
  }
  assert.match(await Q('ferryState').innerText(),/向島側に着岸/);
  await hit('ferryPrimary');await phase('pier');
  assert.equal(await page.locator('.ferry-local').getAttribute('data-side'),'1');
  assert.match(await Q('ferryState').innerText(),/向島に上陸/);
  if(width!==320)await shot('ferry-mukaishima-pier');
  await hit('ferrySecondary');
  assert.equal(await page.locator('.ferry-local').getAttribute('data-observation'),'1');
  if(width===320)await shot('ferry-overlook-touch');
  await hit('ferryPrimary');
  assert.equal(await page.locator('.ferry-local').getAttribute('data-observation'),'0');
  await hit('ferryPrimary');await phase('aboard');
  await hit('ferryPrimary');await phase('sailing');
  await hit('ferryPrimary');await phase('moored');
  assert.match(await Q('ferryState').innerText(),/尾道側に着岸/);
  await hit('ferryPrimary');await phase('pier');
  assert.equal(await page.locator('.ferry-local').getAttribute('data-side'),'0');
  assert.deepEqual(await economy(),startingSave,'entire live save other than autosave timestamp remains unchanged by a crossing');
  await hit('ferrySecondary');await Q('stationRail').waitFor({state:'visible'});
  if(wait){
   await hit('quayFerry');
   await hit('ferryPrimary');await hit('ferryPrimary');await phase('sailing');
   await page.keyboard.press('Escape');
   await page.locator('#rpgSubView.open').waitFor({state:'detached'});
   await hit('navWarpBtn');await hit('locQuay');await hit('quayFerry');await phase('pier');
   assert.equal(await page.locator('.ferry-local').getAttribute('data-side'),'0');
   assert.deepEqual(await economy(),startingSave);
  }
  assert.deepEqual(errors,[]);
  console.log('FERRY_ENTRY_OK',JSON.stringify({width,touch,reducedMotion:!!still,webgl:!noGL,normalArrival:!!wait,fullSavePreserved:true}));
 } finally {await ctx.close();}
}
(async()=>{
 const browser=await chromium.launch({args:['--disable-accelerated-2d-canvas']});
 try {for(const env of widthCases)if(!process.env.FERRY_WIDTH||Number(process.env.FERRY_WIDTH)===env.width)await test(browser,env);}
 finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
