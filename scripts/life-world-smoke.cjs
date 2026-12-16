// Exercise the ordinary town entrance, furniture movement, and Halows purchase path offline.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const actual=process.env.LIFE_LIVE;
const url=actual||'http://localhost/';
if(actual&&!/^https:\/\/takunet\.github\.io\/junsei-simulator\/\?v=[a-f0-9]+$/.test(actual))throw Error('not the approved production URL');
(async()=>{
 const b=await chromium.launch(actual?{proxy:{server:process.env.HTTPS_PROXY}}:{});
 try{for(const width of [390,1365,320]){
  if(actual&&width===320)continue;
  const p=await b.newPage({offline:!actual,hasTouch:width<600,viewport:{width,height:width===1365?900:820},reducedMotion:'reduce',ignoreHTTPSErrors:!!actual});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(35000);
  if(width===320)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...args){
      return /webgl/.test(k)&&(this.classList.contains('apt-canvas')||this.classList.contains('jun-market-canvas'))?null:get.apply(this,[k,...args]);
    };
  });
  if(!actual)await p.route(url,r=>r.fulfill({path:process.env.LIFE_HTML||path.resolve(__dirname,'../index.html'),contentType:'text/html'}));
  const res=await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(res.status(),200);
  const click=selector=>p.locator(selector)[width<600?'tap':'click']();
  const hit=id=>click('#'+id);
  const close=async()=>{await hit('subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'detached'})};
  const cash=()=>p.evaluate(()=>__JUN_CORE.getSave().walletYen);
  const shot=async(sel,name)=>{if(process.env.LIFE_SHOTS){fs.mkdirSync(process.env.LIFE_SHOTS,{recursive:true});await p.locator(sel).screenshot({path:process.env.LIFE_SHOTS+'/'+name+'-'+width+'.png'});}};
  await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
  const apt=p.locator('.apt-host[data-mode="'+(width===320?'fallback':'webgl')+'"]');
  await apt.waitFor();
  if(width===320) {
    await p.locator('.apt-fallback').waitFor();
    await p.locator('.apt-first-actions #leaveRoomToTownBtn').waitFor();
  } else {
    await click('.apt-marker[data-destination="kitchen"]');
    await click('[data-apt-action="kitchen"]:enabled');
    await p.locator('#port-cook-0').waitFor();
  }
  await close();
  await hit('navWarpBtn');await hit('locHalows');
  await p.locator('.jun-market').waitFor();
  if(width===320)await p.locator('.jun-market-fallback').waitFor();
  else await p.locator('#junMarketCanvas').waitFor();
  const before=await cash();
  await click('[data-station="produce"]');
  await p.locator('[data-market-item="lemon"]').waitFor();
  await shot('.jun-market','halows');
  await click('[data-market-item="lemon"]');await p.locator('#port-confirm').waitFor();
  assert.equal(await cash(),before,'opening a shelf or a quote must not charge');
  await hit('port-cancel');
  assert.equal(await cash(),before);
  await hit('port-buy-2');await hit('port-confirm');
  assert.equal(await cash(),before-150);
  assert.deepEqual(errors,[]);
  console.log('LIFE_WORLD_OK',width,'apartment kitchen or fallback, store aisle, cancel, one ¥150 payment');
  await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
