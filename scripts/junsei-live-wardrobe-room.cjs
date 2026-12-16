// Real wardrobe navigation. One clean offline profile per exit / viewport.
// WARDROBE_RETURN_HTML=... WARDROBE_RETURN_CASE=confirm|header|escape|browser-back|legacy
// WARDROBE_RETURN_WIDTH=390|1365 node wardrobe-return-playwright.cjs
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {PNG}=require('pngjs'); // evidence comparison only; no game/runtime dependency
const {createHash}=require('node:crypto');
const [ref,want]=fs.readFileSync('.dot-wardrobe-room-live','utf8').trim().split(/\s+/);
for(const sha of [ref,want])assert.match(sha,/^[a-f0-9]{40}$/);
const origin='https://takunet.github.io/junsei-simulator/';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function ready(){
 for(let i=0;i<36;i++){
  const x=await fetch(origin+'?v='+ref+'&gate='+i,{signal:AbortSignal.timeout(18000)}).catch(()=>null);
  if(x?.ok&&blob(Buffer.from(await x.arrayBuffer()))===want)return;
  await new Promise(r=>setTimeout(r,8000));
 }
 throw new Error('GitHub Pages is not serving the approved exact bundle');
}
const widths=process.env.WARDROBE_RETURN_WIDTH?[Number(process.env.WARDROBE_RETURN_WIDTH)]:[390,1365];
const scenarios=['confirm','header','escape','browser-back','legacy'];
const selected=scenarios.filter(c=>!process.env.WARDROBE_RETURN_CASE||c===process.env.WARDROBE_RETURN_CASE);
assert.ok(widths.every(w=>w===390||w===1365)&&selected.length);
function compareRoom(before,after){
 const a=PNG.sync.read(before),b=PNG.sync.read(after);
 assert.deepEqual([a.width,a.height],[b.width,b.height],'same camera canvas dimensions');
 let changed=0;
 for(let i=0;i<a.data.length;i+=4){
  if(Math.max(...[0,1,2].map(c=>Math.abs(a.data[i+c]-b.data[i+c])))>8)changed++;
 }
 // Tolerate a little renderer/compositor rounding, but not an avatar displaced
 // from the closet or a shifted scene. This compares real rendered pixels.
 assert.ok(changed/(a.width*a.height)<.003,'avatar or scene did not return to the same render position: '+changed+' pixels');
 return changed;
}
async function run(browser,width,scenario,story=false){
 const touch=width===390;
 const url=origin+'?v='+ref+'&mode='+(story?'story':'free')+'&live=wardrobe-'+width+'-'+scenario;
 const ctx=await browser.newContext({reducedMotion:'reduce',hasTouch:touch,
   serviceWorkers:'block',viewport:{width,height:touch?844:900},locale:'ja-JP'});
 const p=await ctx.newPage(), errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(24000);
 const id=x=>p.locator('#'+x), hit=x=>(typeof x==='string'?id(x):x)[touch?'tap':'click']();
 const view=p.locator('#rpgSubView.open'),room=view.locator('.apt-host[data-property="original"][data-mode="webgl"]');
 const roomTitle=id('subViewTitle').filter({hasText:/坂の上の自宅.*六畳一間/});
 const title=id('titleScreen'), back=id('subViewBackBtn'), outfit=id('avSaveCloseBtn');
 const dress=room.locator('[data-apt-action="dress"]:enabled'),canvas=room.locator('.apt-canvas');
 const dayLabel=room.locator('.apt-date');
 const appState=()=>p.evaluate(()=>{
  const c=__JUN_CORE,s=c.getSave(),r=s.rpg;
  return {mode:c.mode,day:s.day,clock:s.clockMin,slot:r.timeSlot,cash:s.walletYen,debt:c.getTotalDebt(),
    hp:r.hp,version:s.version,avatar:s.avatar,settings:s.settings};
 });
 const countHistory=()=>p.evaluate(()=>history.length);
 const frame=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
 const pins=()=>room.locator('.apt-markers .apt-marker').evaluateAll(nodes=>nodes.map(e=>{
   const hidden=e.classList.contains('apt-off');
   // A culled marker retains stale CSS in the old renderer; only the visible
   // transform participates in projection. Compare visibility for every pin.
   return [e.dataset.destination,hidden?null:e.style.transform,hidden];
 }));
 const capture=async()=>{
  await canvas.scrollIntoViewIfNeeded();await p.mouse.move(2,2);await frame();
  return canvas.screenshot({animations:'disabled'});
 };
 const readyOutfit=async contextual=>{
  await outfit.waitFor({state:'visible'});
  assert.equal(await back.innerText(),contextual?'← 自宅へ戻る':'← 街へ戻る');
 };
 const readyRoom=async source=>{
  await roomTitle.waitFor({state:'visible'});
  await room.waitFor({state:'visible'});
  assert.equal(await room.locator('.apt-canvas').count(),1);
  assert.equal(await back.innerText(),'← 街へ戻る');
  assert.match(await dayLabel.innerText(),/DAY 1\s+朝/);
  if(source==='closet'){
    assert.match(await room.locator('.apt-note strong').innerText(),/収納/);
    assert.equal(await p.evaluate(()=>document.activeElement?.dataset.aptAction),'dress');
    assert.equal(await dress.isEnabled(),true,'same selected and reached closet, without another walk');
  }
 };
 const pick=async style=>{
   await hit(view.locator('.av-tab[data-k="hat"]'));
   const option=view.locator('[data-prop="topStyle"][data-val="'+style+'"]');
   await hit(option);
   assert.equal(await option.getAttribute('aria-pressed'),'true');
 };
 const leave=async()=>{
   if(scenario==='confirm')await hit('avSaveCloseBtn');
   else if(scenario==='header')await hit(back);
   else if(scenario==='escape')await outfit.press('Escape');
   else if(scenario==='browser-back')await p.goBack({waitUntil:'commit'});
 };
 const openCloset=async()=>{
  // Observes the already active context; it does not replace any game method.
  const old=await canvas.evaluateHandle(el=>({el,gl:el.getContext('webgl')}));
  try{
   assert.ok(await old.evaluate(obj=>Boolean(obj.gl&&!obj.gl.isContextLost())));
   await hit(dress);await readyOutfit(true);
   assert.equal(await p.locator('.apt-canvas').count(),0,'old room canvas is removed');
   await p.waitForFunction(({el,gl})=>!el.isConnected&&gl.isContextLost(),old);
  }finally{await old.dispose();}
 };
 try{
  const check=await ctx.request.get(url,{timeout:90000});
  assert.equal(check.status(),200);assert.equal(blob(await check.body()),want);
  const etag=check.headers().etag;await check.dispose();
  const response=await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(response.status(),200);if(etag)assert.equal(response.headers().etag,etag);
  assert.equal(await id('titleContinueBtn').isVisible(),false,'fresh auto save in this isolated context');
  if(scenario==='legacy'){
    await hit('titleWardrobeBtn');await readyOutfit(false);
    await hit('avSaveCloseBtn');
    await title.waitFor({state:'visible'});await view.waitFor({state:'detached'});
  }
  await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await readyRoom();
  const morning=await appState();
  if(scenario==='legacy'){
    if(story){
     await hit('homeWardrobeBtn');await readyOutfit(false);
     await hit('avSaveCloseBtn');await view.waitFor({state:'detached'});
    }else{
     await hit('leaveRoomToTownBtn');await view.waitFor({state:'detached'});
    }
    await hit('navWardrobeBtn');await readyOutfit(false);
    await hit(back);await view.waitFor({state:'detached'});
    assert.deepEqual(await appState(),morning);
    assert.deepEqual(errors,[]);
    console.log('HOME_WARDROBE_LEGACY_OK',width,story?'Story home/street/title':'Free street/title');
    return;
  }
  const entries=await countHistory();
  await canvas.scrollIntoViewIfNeeded();await frame();
  const initialPins=await pins();
  assert.ok(initialPins.some(([,xy])=>xy),'room drew its projected furniture');
  await hit(room.locator('.apt-controls [data-apt="left"]'));
  await hit(room.locator('.apt-controls [data-apt="closer"]'));
  const list=room.locator('[data-apt="places"]');
  await hit(list);await hit(room.locator('.apt-places [data-destination="shelf"]'));
  await canvas.scrollIntoViewIfNeeded();await dress.waitFor({state:'visible'});await frame();
  const movedPins=await pins();
  assert.notDeepEqual(movedPins,initialPins,'change the actual 3D camera before entering wardrobe');

  // Existing rule: an explicitly selected garment is saved even when leaving
  // by Back, so each independent path must preserve that choice.
  await openCloset();await pick('tee');
  await leave();await readyRoom('closet');await canvas.scrollIntoViewIfNeeded();await frame();
  const dressed=await appState();
  assert.equal(dressed.avatar.topStyle,'tee');
  assert.deepEqual({...dressed,avatar:morning.avatar},morning,'date, time, economy and settings are unchanged');
  assert.deepEqual(await pins(),movedPins,'camera zoom, yaw and visible projections were restored');
  assert.equal(await countHistory(),entries);

  // Repeat the same exit with no edited choice. Under the reduced-motion
  // setting the in-room pose/photos at the original actual position agree.
  const atCloset=await capture();
  await openCloset();
  await leave();await readyRoom('closet');
  assert.deepEqual(await appState(),dressed,'leaving without a new edit never changes the saved outfit');
  const pixels=compareRoom(atCloset,await capture());
  assert.equal(await countHistory(),entries);
  await hit('leaveRoomToTownBtn');await view.waitFor({state:'detached'});
  assert.equal(await room.count(),0);
  await p.reload({waitUntil:'domcontentloaded'});await hit('titleContinueBtn');
  assert.deepEqual(await appState(),dressed);assert.equal(await view.count(),0);
  assert.deepEqual(errors,[]);
  console.log('HOME_WARDROBE_BROWSER_OK',JSON.stringify({width,scenario,pixels,changed:'tee',day:dressed.day,clock:dressed.clock}));
 }catch(error){
  error.message=width+' / '+scenario+(story?' / Story':'')+': '+error.message;
  throw error;
 }finally{await ctx.close();}
}
(async()=>{
 await ready();
 const b=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
 try{
  for(const w of widths)for(const scenario of selected)await run(b,w,scenario);
  if(selected.includes('legacy'))await run(b,1365,'legacy',true);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
