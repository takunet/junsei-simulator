// Offline browser smoke for working phone apps and a photograph from the live street renderer.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const url='http://localhost/';
(async()=>{
 const b=await chromium.launch();
 try {for(const width of [320,1365]){
  const p=await b.newPage({offline:true,hasTouch:width===320,viewport:{width,height:width===320?700:900},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(35000);
  await p.route(url,r=>r.fulfill({path:path.resolve(__dirname,'../index.html'),contentType:'text/html'}));
  await p.goto(url);
  const hit=id=>p.locator('#'+id)[width===320?'tap':'click']();
  await hit('titleNewGameBtn'); await hit('wakeUpStartBtn');
  await hit('subViewBackBtn');
  await p.locator('#rpgSubView.open').waitFor({state:'detached'});
  await p.evaluate(()=>{const c=__JUN_CORE;c.getSave().walletYen+=700;c.persist(false)});
  await hit('navPhoneBtn');
  for(const [id,match] of [['phoneCalendarBtn',/DAY 8/],['phoneWeatherBtn',/今日/],['phoneLedgerBtn',/¥700/],['phoneJobsBtn',/面接センター/]]){
    await hit(id);const view=p.locator('.om-pocket-sheet');
    assert.match(await view.innerText(),match);
    assert.ok(await view.evaluate(el=>el.scrollWidth<=el.clientWidth+2),id+' spills at '+width);
    await hit('pocketBack');
  }
  await hit('phoneLockBtn');await hit('pocketTheme-dusk');await hit('pocketBack');
  assert.equal(await p.locator('.om-phone').getAttribute('data-wallpaper'),'dusk');
  if(await p.locator('#town3dCanvas').getAttribute('data-town-webgl')==='active'){
    await hit('phonePhotosBtn'); await hit('pocketSnapTown');
    await p.waitForFunction(()=>__JUN_CORE.getSave().rpg.townPhotos?.length===1);
    await hit('navPhoneBtn');await hit('phonePhotosBtn');
    await p.locator('.om-pocket-photo img').waitFor();
    assert.match(await p.locator('.om-pocket-photo img').getAttribute('src'),/^data:image\/jpeg;base64,/);
    if(process.env.PHONE_SHOTS)await p.locator('.om-pocket-sheet').screenshot({path:process.env.PHONE_SHOTS+'/album-'+width+'.png'});
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log('OM_PHONE_TOOLS_OK',width,'calendar, weather, ledger, jobs, wallpaper and WebGL photo when available');
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
