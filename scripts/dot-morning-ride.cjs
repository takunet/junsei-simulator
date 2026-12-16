// Opt-in integrated smoke using only visible game controls and real browser input.
// From a built tree: MORNING_RIDE_HTML=./index.html node /path/to/this.cjs
// Optional: MORNING_RIDE_CASE=390-reduce|1365-reduce|390-default|1365-default|1365-day2
// MORNING_RIDE_SHOTS=dir, MORNING_RIDE_WARDROBE=return-home, MORNING_RIDE_BLOB=<expected git blob>.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const file=path.resolve(process.env.MORNING_RIDE_HTML||'index.html');
const bytes=fs.readFileSync(file);
const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const expected=process.env.MORNING_RIDE_BLOB;
if(expected)assert.equal(sha,expected,'serve the exact reviewed build');
const checked=['modeFreeLink','wakeUpStartBtn','morningRiseBtn','apt-places','dataset.aptAction',
 'avSaveCloseBtn','town3dCanvas','junBikeToggle','junBikeBrake','townEnterDoorBtn','junMarketCanvas'];
for(const id of checked)assert.ok(bytes.includes(Buffer.from(id)),'missing built checkpoint '+id);
if(process.argv.includes('--preflight')){
 console.log('MORNING_RIDE_PREFLIGHT_OK',JSON.stringify({blob:sha,bytes:bytes.length,markers:checked.length}));
 process.exit(0);
}
const {chromium}=require('playwright');
const root='http://localhost:4182/';
const own=[root,root+'?mode=free'];
const shots=process.env.MORNING_RIDE_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});

async function run(browser,test){
 const {width,reducedMotion,day2=false,key}=test;
 const touch=width===390;
 const ctx=await browser.newContext({offline:true,serviceWorkers:'block',locale:'ja-JP',hasTouch:touch,
   viewport:{width,height:touch?844:900},reducedMotion});
 const errors=[],external=[],notes=[];
 await ctx.route('**/*',r=>own.includes(r.request().url())&&r.request().isNavigationRequest()
  ? r.fulfill({body:bytes,contentType:'text/html; charset=utf-8'}) : r.abort());
 const p=await ctx.newPage();
 p.setDefaultTimeout(24000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!own.includes(r.url()))external.push(r.url())});
 const id=i=>p.locator('#'+i);
 const hit=l=>(typeof l==='string'?id(l):l)[touch?'tap':'click']();
 const view=p.locator('#rpgSubView.open'),event=p.locator('#rpgEventModal.open');
 const room=view.locator('.apt-host[data-property="original"][data-mode="webgl"]');
 const roomCanvas=room.locator('.apt-canvas');
 const hud=id('junBikeHUD');
 const mount=p.locator('#junBikeToggle:enabled');
 const town=()=>p.evaluate(()=>{
   const a=window.__JUN_3D.getTownState();
   return {x:a.junX,z:a.junZ,yaw:a.camYaw,subdued:a.subdued};
 });
 const bike=()=>p.evaluate(()=>window.__JUN_3D.getBicycle());
 const read=()=>p.evaluate(()=>{
   const c=window.__JUN_CORE,s=c.getSave(),r=s.rpg;
   return {mode:c.mode,day:s.day,slot:r.timeSlot,clock:s.clockMin,cash:s.walletYen,health:r.hp,
      debt:c.getTotalDebt(),version:s.version,avatar:s.avatar,flash:s.settings.flashLevel};
 });
 const storyStorage=()=>p.evaluate(()=>[localStorage,sessionStorage].map(s=>
   s.getItem('dopamine_pachinko_debt_hell_v4')));
 let phase='title';
 const photograph=async label=>{
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),
    'unexpected page horizontal overflow: '+key+' / '+label);
   if(shots)await p.screenshot({path:path.join(shots,key+'-'+label+'.jpg'),type:'jpeg',quality:89});
 };
 async function atHome(day){
   await id('subViewTitle').filter({hasText:/坂の上の自宅.*六畳一間/}).waitFor({state:'visible'});
   await room.waitFor({state:'visible'});
   assert.match(await room.locator('.apt-date').innerText(),new RegExp('DAY '+day+'\\s+朝'));
   await roomCanvas.scrollIntoViewIfNeeded();
   await photograph('room-day'+day);
 }
 // The room's native alternative destination list avoids guessing the location
 // of partially overlapped 3D pins. Scrolling back to the visible canvas lets
 // its real IntersectionObserver run the walk on short screens.
 async function chooseRoom(destination,action,name){
   const tools=room.locator('[data-apt="places"]');
   if(await tools.getAttribute('aria-expanded')!=='true')await hit(tools);
   const place=room.locator('.apt-places [data-destination="'+destination+'"]');
   await hit(place);
   assert.equal(await place.getAttribute('aria-pressed'),'true');
   await roomCanvas.scrollIntoViewIfNeeded();
   const actionButton=room.locator('[data-apt-action="'+action+'"]:enabled');
   await actionButton.waitFor({state:'visible'});
   assert.match(await actionButton.innerText(),name);
   if(destination==='door')await photograph('entry-ready');
   await hit(actionButton);
 }
 let session=null, finger=null, eastKey=null;
 async function beginEast(throttle){
   const {yaw}=await town();
   assert.ok(Math.abs(Math.sin(yaw))<.04,'unexpected camera direction before eastbound input: '+yaw);
   if(touch){
     await id('joyBase').waitFor({state:'visible'});
     const box=await id('joyBase').boundingBox();
     assert.ok(box?.width>=44&&box.height>=44,'real on-screen joystick');
     finger={x:box.x+box.width/2+Math.cos(yaw)*throttle,y:box.y+box.height/2-Math.sin(yaw)*throttle,id:11};
     session||=await ctx.newCDPSession(p);
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
   }else{
     eastKey=Math.cos(yaw)<0?'KeyA':'KeyD';
     await p.keyboard.down(eastKey);
   }
 }
 async function stopEast(){
   if(touch){
     if(finger)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     finger=null;
   }else if(eastKey){
     await p.keyboard.up(eastKey);eastKey=null;
   }
 }
 try{
   await p.goto(root,{waitUntil:'domcontentloaded'});
   await hit('modeFreeLink');await p.waitForURL(own[1]);
   await id('titleNewGameBtn').waitFor({state:'visible'});
   assert.equal(await id('titleContinueBtn').isVisible(),false,'fresh browser context, no seeded auto save');
   const storyBefore=await storyStorage();
   await id('lifeStartCash').selectOption('100000');
   await hit('titleNewGameBtn');
   await event.locator('#wakeupRoomCanvas').waitFor({state:'visible'});
   await photograph('first-wake');
   await hit('wakeUpStartBtn');
   await event.waitFor({state:'detached'});
   await atHome(1);
   let day=1;
   if(day2){
     phase='sleep and actual next-morning futon';
     await hit('sleepNextDayBtn');
     await event.locator('#morningRiseBtn').waitFor({state:'visible'});
     assert.match(await event.innerText(),/DAY 2/);
     assert.match(await id('morningRiseBtn').innerText(),/布団から起き上がる/);
     await photograph('day2-futon');
     await hit('morningRiseBtn');await event.waitFor({state:'detached'});
     day=2;await atHome(day);
   }
   const morning=await read();
   assert.deepEqual([morning.mode,morning.day,morning.clock,morning.slot,morning.cash,morning.debt],
               ['free',day,540,0,day===2?99000:100000,0]);
   assert.equal(morning.flash,reducedMotion==='reduce'?'mild':'max');
   assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),reducedMotion==='reduce');
   phase='actual closet and garment';
   await chooseRoom('shelf','dress',/着替え/);
   await id('subViewTitle').filter({hasText:'順ちゃんの着替え'}).waitFor({state:'visible'});
   await hit(view.locator('.av-tab[data-k="hat"]'));
   await hit(view.locator('[data-prop="topStyle"][data-val="tee"]'));
   assert.equal(await view.locator('[data-prop="topStyle"][data-val="tee"]').getAttribute('aria-pressed'),'true');
   await hit('avSaveCloseBtn');
   const dressed=await read();
   assert.equal(dressed.avatar.topStyle,'tee');
   assert.deepEqual({...dressed,avatar:morning.avatar},morning,'clothing does not spend money/time or alter health');

   phase='wardrobe return, then actual genkan';
   if(!(await room.isVisible())){
     assert.notEqual(process.env.MORNING_RIDE_WARDROBE,'return-home','home wardrobe should return to the original apartment');
     await view.waitFor({state:'detached'});
     notes.push('wardrobe confirmation currently lands outside; reopened home through the normal directory');
     await hit('navWarpBtn');await hit('locHome');await atHome(day);
   }
   await chooseRoom('door','town',/玄関から街へ出る/);
   await view.waitFor({state:'detached'});
   await p.locator('#town3dCanvas[data-town-webgl="active"]').waitFor({state:'visible'});
   await hud.waitFor({state:'visible'});
   assert.equal(await p.locator('#hamburgerBackdrop.open').count(),0);
   assert.equal((await town()).subdued,reducedMotion==='reduce');
   assert.deepEqual(await read(),dressed);
   notes.push('genkan uses the existing transition; no playable upper floor, landing or stair traversal asserted');
   await photograph('street-arrival');
   phase='reach and mount the home loan bicycle';
   if(!(await mount.isVisible())){
     await beginEast(touch?24:30);
     try{await mount.waitFor({state:'visible'});}finally{await stopEast();}
   }
   const mountBox=await mount.boundingBox();
   assert.ok(mountBox?.width>=44&&mountBox.height>=44,'mount targets are touch size');
   assert.match(await mount.innerText(),/自転車に乗る/);
   await hit(mount);
   const start=await bike();
   assert.deepEqual([start.mounted,start.dock,start.speed],[true,'home',0]);
   assert.equal(await hud.getAttribute('data-riding'),'true');
   await photograph('bike-mounted');

   phase='pedal continuously east and brake';
   let moving, stopped;
   await beginEast(touch?15:30);
   try{
     await p.waitForFunction(x=>{const b=window.__JUN_3D.getBicycle();return b?.mounted&&b.x>x+1.05&&b.speed>2;},start.x);
     moving=await bike();
     assert.ok(moving.spin>0&&moving.crank>0,'physical ride advances wheel and pedals');
     assert.ok(await p.evaluate(()=>{
      const b=window.__JUN_3D.getBicycle(),s=window.__JUN_3D.getTownState();
      return b.x===s.junX&&b.z===s.junZ;
     }),'rider position is the bicycle, not a fake camera move');
     await p.waitForFunction(x=>window.__JUN_3D.getBicycle()?.x>=x,touch?4.95:2);
     if(touch){
       const box=await id('junBikeBrake').boundingBox();
       assert.ok(box?.height>=44&&box.width>=44,'visible touch brake');
       const lever={x:box.x+box.width/2,y:box.y+box.height/2,id:12};
       await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger,lever]});
       try{
         await p.locator('#junBikeBrake[aria-pressed="true"]').waitFor({state:'visible'});
         await p.waitForFunction(()=>window.__JUN_3D.getBicycle()?.speed===0);
         stopped=await bike();
       }finally{await stopEast();}
     }else{
       await p.keyboard.down('Space');
       try{
         await stopEast();
         await p.waitForFunction(()=>window.__JUN_3D.getBicycle()?.speed===0);
         stopped=await bike();
       }finally{await p.keyboard.up('Space');}
     }
   }finally{await stopEast();}
   assert.ok(stopped.x>4.3&&stopped.x<7.38&&stopped.x-moving.x>2,'stopped at the eastern rack: '+JSON.stringify(stopped));
   assert.equal(await hud.getAttribute('data-dock'),'shops');
   assert.match(await hud.locator('[role="status"]').innerText(),/商店街の駐輪場/);
   assert.match(await mount.innerText(),/降りて駐輪/);
   await hit(mount);
   const parked=await bike();
   assert.deepEqual([parked.mounted,parked.dock,parked.speed],[false,'shops',0]);
   assert.deepEqual(await read(),dressed,'riding and parking preserve time, wallet, health, avatar and flash setting');
   await photograph('shops-bike-parked');

   phase='enter the local shop without fast travel';
   const door=p.locator('#townEnterDoorBtn.show[data-loc-id="locHalows"]');
   await door.waitFor({state:'visible'});
   assert.match(await door.innerText(),/ハローズに入る/);
   assert.equal(await p.locator('#hamburgerBackdrop.open').count(),0);
   if(touch)await hit(door);else await p.keyboard.press('KeyE');
   await view.locator('#junMarketCanvas').waitFor({state:'visible'});
   assert.match(await id('subViewTitle').innerText(),/ハローズ/);
   assert.deepEqual(await read(),dressed);
   assert.equal((await bike()).mounted,false);
   await photograph('market');
   phase='normal reload in the same isolated profile';
   await p.reload({waitUntil:'domcontentloaded'});
   await hit('titleContinueBtn');await view.waitFor({state:'detached'});
   assert.equal(await event.count(),0);
   assert.deepEqual(await read(),dressed);
   assert.deepEqual(await storyStorage(),storyBefore,'separate Story stores are unchanged');
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('MORNING_RIDE_BROWSER_OK',JSON.stringify({key,day,movement:touch?'joystick+touch-brake':'WASD+Space',
      x:[start.x,moving.x,stopped.x],district:'商店街・ハローズ',blob:sha,notes}));
 }catch(error){
   if(shots)await p.screenshot({path:path.join(shots,key+'-FAILED.jpg'),type:'jpeg',quality:83}).catch(()=>{});
   error.message=key+' / '+phase+': '+error.message;
   throw error;
 }finally{await ctx.close();}
}
const cases=[{key:'390-reduce',width:390,reducedMotion:'reduce'},
 {key:'1365-reduce',width:1365,reducedMotion:'reduce'},
 {key:'390-default',width:390,reducedMotion:'no-preference'},
 {key:'1365-default',width:1365,reducedMotion:'no-preference'},
 {key:'1365-day2',width:1365,reducedMotion:'reduce',day2:true}];
(async()=>{
 const selected=cases.filter(c=>!process.env.MORNING_RIDE_CASE||process.env.MORNING_RIDE_CASE===c.key);
 assert.ok(selected.length,'unknown MORNING_RIDE_CASE');
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
 try{for(const c of selected)await run(browser,c);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
