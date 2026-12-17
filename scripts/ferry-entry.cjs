'use strict';
// Run against the built single HTML under an offline context. No live save access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const {chromium} = require('playwright');
const html=path.resolve(process.env.FERRY_HTML||path.join(__dirname,'../index.html'));
const shots=process.env.FERRY_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const origin='http://localhost/';
const widthCases=[
 {width:1365,height:830,wait:true},
 {width:320,height:620,still:true,noGL:true},
 {width:320,height:568,still:true,noGL:true,noCanvas:true},
 {width:360,height:680,still:true},
 {width:390,height:690,story:true,still:true},
 {width:1365,height:830,bike:true},
 {width:320,height:568,bike:true,still:true},
 {width:360,height:680,bike:true,still:true},
 {width:390,height:844,bike:true}
];
async function test(b,env) {
 const {width,height,wait,still,noGL,noCanvas,story}=env;
 const touch=width<600;
 const ctx=await b.newContext({viewport:{width,height},offline:true,hasTouch:touch,reducedMotion:still?'reduce':'no-preference'});
 try {
  if(noGL||noCanvas)await ctx.addInitScript(({noGL,noCanvas})=>{
   const before=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...rest){
    if(noGL&&/webgl/i.test(kind)||noCanvas&&kind==='2d'&&this.classList.contains('ferry-canvas'))return null;
    return before.call(this,kind,...rest);
   };
  },{noGL,noCanvas});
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
  const browseShop=async carrying=>{
   const canvas=page.locator('.ferry-canvas');
   const frame=async()=>createHash('sha256').update(await canvas.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(el.toDataURL('image/png'))))))).digest('hex');
   const selected=()=>Q('ferryPrimary').getAttribute('aria-pressed');
   const side=()=>page.locator('.ferry-local').getAttribute('data-side');
   const atLookout=()=>page.locator('.ferry-local').getAttribute('data-observation');
   const before=await economy();
   const opening=touch?hit:keyHit;
   assert.equal(await Q('ferrySecondary').getAttribute('data-action'),'visitShop');
   await opening('ferrySecondary');await phase('shop');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'ferryPrimary');
   assert.equal(await side(),'1');assert.equal(await atLookout(),'1');
   assert.equal(await canvas.isVisible(),!noCanvas);
   assert.match(await Q('ferryState').innerText(),/凪のよろず店/);
   await fits();
   const controls=await page.locator('.ferry-actions').evaluate(el=>Array.from(el.querySelectorAll('button:not([hidden])'),node=>{
    const r=node.getBoundingClientRect();return r.height>=44&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&node.scrollWidth<=node.clientWidth+1;
   }));
   assert.deepEqual(controls,[true,true,true],JSON.stringify({width,height,noCanvas,carrying}));
   const room=noCanvas?null:await frame();
   await shot('shop-room-'+(noCanvas?'text':carrying?'cycle':'foot'));
   if(!noCanvas){await page.waitForTimeout(180);assert.equal(await frame(),room,'shop has no idle camera or animation');}
   await opening('ferryPrimary');
   assert.match(await Q('ferryState').innerText(),/島レモン/);
   assert.equal(await selected(),'true');assert.equal(await Q('ferrySecondary').getAttribute('aria-pressed'),'false');
   const soda=noCanvas?null:await frame();if(!noCanvas)assert.notEqual(soda,room);
   if(width===390||width===1365)await shot('shop-soda-'+(carrying?'cycle':'foot'));
   await opening('ferrySecondary');
   assert.match(await Q('ferryState').innerText(),/帆布/);
   assert.equal(await selected(),'false');assert.equal(await Q('ferrySecondary').getAttribute('aria-pressed'),'true');
   if(!noCanvas)assert.notEqual(await frame(),soda);
   assert.equal(await Q('ferryBicycle').isVisible(),false);
   if(width===320||width===390)await shot('shop-tote-'+(noCanvas?'text':carrying?'cycle':'foot'));
   await opening('ferrySecondary');
   assert.match(await Q('ferryState').innerText(),/凪のよろず店/);
   assert.equal(await Q('ferrySecondary').getAttribute('aria-pressed'),'false');
   if(!noCanvas)assert.equal(await frame(),room,'closing the item view returns to the same room');
   await opening('ferryShopBack');
   await phase('pier');assert.equal(await atLookout(),'1');assert.equal(await side(),'1');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'ferrySecondary');
   assert.equal(await selected(),null);assert.deepEqual(await economy(),before);
   console.log('FERRY_SHOP_ENTRY_OK',JSON.stringify({width,height,touch,carrying,canvas:!noCanvas,focus:true,save:true}));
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
   await browseShop(true);await station(true);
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
   if(width===320){
    await click('ferrySecondary','pier');
    await click('ferrySecondary','shop');
   }
   await hit('subViewBackBtn');await station(false);await mount();
   assert.deepEqual(await economy(),start,'closing the activity does not settle a second time');
   if(!touch){
    await hit('navWarpBtn');await hit('locHalows');
    await Q('junMarketCanvas').waitFor({state:'attached'});
    await station(false);
    await hit('subViewBackBtn');
   }else{
    await harbor();await click('ferryBicycle','aboard');
    if(width===390){
      await leave();await click('ferryPrimary','riding');await click('ferrySecondary','pier');await click('ferrySecondary','shop');
    }else await click('ferryPrimary','sailing');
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
   if(width===320&&!noCanvas){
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
  await browseShop(false);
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
