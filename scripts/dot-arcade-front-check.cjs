// Real title and door operations only, in new offline browser contexts.
// ARCADE_BASE_HTML=<exact published html> ARCADE_NEXT_HTML=<exact candidate html>
// ARCADE_BASE_BLOB=<git blob> ARCADE_NEXT_BLOB=<git blob> ARCADE_SHOTS=<optional folder>
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root='http://localhost:4184/';
const urls=[root,root+'?mode=free'];
function load(tag){
 const file=path.resolve(process.env['ARCADE_'+tag+'_HTML']||'index.html');
 const bytes=fs.readFileSync(file);
 const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 const expected=process.env['ARCADE_'+tag+'_BLOB'];
 if(expected)assert.equal(blob,expected,'exact '+tag+' standalone HTML');
 for(const marker of ['locCenter','townEnterDoorBtn','centerCanvas','gcCraneL','gcCraneR'])
   assert.ok(bytes.includes(Buffer.from(marker)),'missing '+tag+' '+marker);
 return {tag,bytes,blob};
}
const builds=['BASE','NEXT'].filter(tag=>tag==='NEXT'||process.env.ARCADE_BASE_HTML).map(load);
if(builds.length===2)assert.notEqual(builds[0].blob,builds[1].blob,'provide distinct before and after artifacts');
if(process.argv.includes('--preflight')){
 console.log('ARCADE_ENTRANCE_INPUTS_OK',JSON.stringify(builds.map(({tag,blob,bytes})=>({tag,blob,bytes:bytes.length}))));
 process.exit(0);
}
const {chromium}=require('playwright');
const shots=process.env.ARCADE_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
async function run(browser,build,width){
 const touch=width===390;
 const ctx=await browser.newContext({offline:true,hasTouch:touch,serviceWorkers:'block',locale:'ja-JP',
   viewport:{width,height:touch?844:900},reducedMotion:'reduce'});
 const errors=[],outside=[];
 await ctx.route('**/*',r=>urls.includes(r.request().url())&&r.request().isNavigationRequest()
  ?r.fulfill({body:build.bytes,contentType:'text/html; charset=utf-8'}):r.abort());
 const p=await ctx.newPage();p.setDefaultTimeout(25000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^http/.test(r.url())&&!urls.includes(r.url()))outside.push(r.url())});
 const id=i=>p.locator('#'+i),hit=(i)=> (typeof i==='string'?id(i):i)[touch?'tap':'click']();
 const view=p.locator('#rpgSubView.open');
 const menu=p.locator('#hamburgerBackdrop.open');
 const town=p.locator('#town3dCanvas[data-town-webgl="active"]');
 const door=p.locator('#townEnterDoorBtn.show[data-loc-id="locCenter"]');
 const inside=view.locator('#centerCanvas');
 const state=()=>p.evaluate(()=>{
   const c=window.__JUN_CORE,s=c.getSave(),r=s.rpg;
   return {mode:c.mode,day:s.day,clock:s.clockMin,slot:r.timeSlot,hp:r.hp,wallet:s.walletYen,debt:c.getTotalDebt(),
      medals:r.medals??null,avatar:s.avatar,version:s.version};
 });
 const shot=async name=>{
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   if(shots)await p.screenshot({path:path.join(shots,build.tag.toLowerCase()+'-'+width+'-'+name+'.jpg'),type:'jpeg',quality:92});
 };
 let phase='title';
 try{
   await p.goto(root,{waitUntil:'domcontentloaded'});await hit('modeFreeLink');await p.waitForURL(urls[1]);
   assert.equal(await id('titleContinueBtn').isVisible(),false,'each build and viewport starts without a save');
   await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
   await view.locator('.apt-host').waitFor({state:'visible'});
   await hit('leaveRoomToTownBtn');await view.waitFor({state:'detached'});await town.waitFor({state:'visible'});
   const started=await state();
   assert.deepEqual([started.mode,started.day,started.slot,started.clock],['free',1,0,540]);

   phase='existing town directory and normal arrival';
   await hit('navWarpBtn');
   await hit(menu.locator('#locCenter'));
   await inside.waitFor({state:'visible'});
   assert.match(await id('subViewTitle').innerText(),/ドパミンゲームセンター/);
   const arrival=await state();
   // Opening the room can initialize the existing medals counter on an old
   // profile; all other state must be unaffected, and baseline/candidate must match.
   assert.deepEqual({...arrival,medals:started.medals},started);
   await hit('subViewBackBtn');await view.waitFor({state:'detached'});
   assert.equal(await menu.count(),0);
   await town.waitFor({state:'visible'});await door.waitFor({state:'visible'});
   assert.match(await door.innerText(),/ゲームセンターに入る/);
   const footprint=await p.evaluate(()=>{
     const a=window.__JUN_3D.getTownState();
     return [a.junX,a.junZ,a.camYaw,a.nearestBldg?.id];
   });
   assert.ok(Math.abs(footprint[0]+8.1)<1e-6&&Math.abs(footprint[1]-9.95)<1e-6,'original entrance position');
   assert.deepEqual(footprint.slice(2),[Math.PI,'locCenter']);
   await shot('entrance');

   phase='proximity door and uncharged arcade controls';
   if(touch)await hit(door);else await p.keyboard.press('KeyE');
   await inside.waitFor({state:'visible'});
   assert.equal(await menu.count(),0);
   await hit(view.locator('.gcTabBtn[data-tab="crane"]'));
   assert.equal(await view.locator('.gcTabBtn[data-tab="crane"]').getAttribute('aria-pressed'),'true');
   const painted=await p.waitForFunction(()=>{
     const cv=document.getElementById('centerCanvas'),c=cv?.getContext('2d');
     const rgb=c?.getImageData(Math.round(cv.width*.5),Math.round(cv.height*46/300),1,1).data;
     if(rgb&&rgb[0]>150&&rgb[1]>120&&rgb[2]<100)return cv.toDataURL();
   });
   const neutral=await painted.jsonValue();await painted.dispose();
   await hit('gcCraneL');
   await p.waitForFunction(old=>document.getElementById('centerCanvas').toDataURL()!==old,neutral);
   await hit('gcCraneR');
   await p.waitForFunction(old=>document.getElementById('centerCanvas').toDataURL()===old,neutral);
   assert.match(await id('gcCraneDrop').innerText(),/落下.*15/);
   await shot('crane-uncharged');
   assert.deepEqual(await state(),arrival,'no paid drop or reward occurred');
   await hit('subViewBackBtn');await view.waitFor({state:'detached'});
   await door.waitFor({state:'visible'});
   assert.deepEqual(await state(),arrival,'unplayed visit leaves clock, day and balances unchanged');
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
   const report={width,footprint,arrival};
   console.log('ARCADE_ENTRANCE_BROWSER_OK',build.tag,build.blob,JSON.stringify(report));
   return report;
 }catch(error){
   if(shots)await p.screenshot({path:path.join(shots,build.tag.toLowerCase()+'-'+width+'-FAILED.jpg'),type:'jpeg',quality:90}).catch(()=>{});
   error.message=build.tag+'/'+width+' '+phase+': '+error.message;
   throw error;
 }finally{await ctx.close();}
}
(async()=>{
 const b=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
 try{
  for(const width of [390,1365]){
    const results=[];
    for(const build of builds)results.push(await run(b,build,width));
    if(results.length===2)assert.deepEqual(results[0],results[1],'unchanged real entry point and gameplay state');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
