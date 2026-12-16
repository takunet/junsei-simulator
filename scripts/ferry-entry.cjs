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
 {width:390,height:690,story:true,still:true}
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
