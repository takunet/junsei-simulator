const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const html=process.env.TOWN_HTML||path.join(__dirname,'../index.html');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:780,height:760},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('http://localhost/',r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
  await p.goto('http://localhost/',{waitUntil:'domcontentloaded'});
  for(const id of ['titleNewGameBtn','wakeUpStartBtn','subViewBackBtn'])await p.locator('#'+id).click();
  await p.locator('#rpgSubView.open').waitFor({state:'detached'});
  const get=()=>p.evaluate(()=>{
    const s=__JUN_3D.getTownState();return {x:s.junX,z:s.junZ,phase:s.walkPhase,walking:s.walking,t:s.time};
  });
  const spawn=await get();
  await p.keyboard.down('KeyW');
  await p.waitForFunction(z=>Math.abs(__JUN_3D.getTownState().junZ-z)>.9,spawn.z);
  const loose=await get();assert.ok(loose.walking);assert.ok(loose.phase>spawn.phase);
  await p.waitForFunction(()=>{const s=__JUN_3D.getTownState();return (s.junZ===-10.5||s.junZ===11.5)&&!s.walking;});
  const stuck=await get();
  await p.waitForFunction(t=>__JUN_3D.getTownState().time>t+.4,stuck.t);
  const held=await get();assert.equal(held.phase,stuck.phase);assert.equal(held.z,stuck.z);assert.equal(held.walking,false);
  await p.keyboard.down('KeyD');
  await p.waitForFunction(x=>Math.abs(__JUN_3D.getTownState().junX-x)>.75,stuck.x);
  const slide=await get();assert.ok(slide.walking);assert.ok(slide.phase>held.phase);assert.equal(slide.z,held.z);
  await p.keyboard.up('KeyD');await p.keyboard.up('KeyW');assert.deepEqual(errors,[]);
  console.log('TOWN_SHORE_BOUNDARY_OK',JSON.stringify({shore:held.z,heldPhase:held.phase,newPhase:slide.phase}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
