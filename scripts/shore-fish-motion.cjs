// Isolates the presentation at a fixed hook point; the player-route
// regressions in shore-fishing-smoke.cjs exercise the real controls.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const html=process.env.SHORE_HTML||path.join(__dirname,'../index.html');
const shots=process.env.SHORE_MOTION_SHOTS;
const run=async (browser,reducedMotion)=>{
 const p=await browser.newPage({viewport:{width:590,height:620},reducedMotion,deviceScaleFactor:1});
 const faults=[];p.on('pageerror',e=>faults.push(e.message));
 try{
  await p.context().setOffline(true);
  await p.route('http://localhost/',r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
  await p.goto('http://localhost/',{waitUntil:'domcontentloaded'});
  await p.clock.install();
  await p.evaluate(()=>{
   const host=document.createElement('div');
   host.style.cssText='position:fixed;left:0;top:0;width:540px;height:440px;z-index:50000;color:#fff';
   document.body.append(host);host.id='fishMotionFixture';
   const scene=window.__JUN_FISH_SCENE.mount(host,{slot:2});
   window.testScene=scene;
   scene.update({phase:'fight',distance:.23,tension:.82,pull:.72,stamina:.69,fishId:4});
  });
  await p.clock.runFor(408);
  if(shots&&reducedMotion==='no-preference')await p.locator('#fishMotionFixture').screenshot({path:path.join(shots,'surface-540.png')});
  await p.evaluate(()=>testScene.update({phase:'landed',distance:.04,tension:.7,fishId:4}));
  await p.clock.runFor(740);
  const read=()=>p.evaluate(()=>{
   const c=document.querySelector('#fishMotionFixture canvas:last-child');
   // Main landed fish crop, with fixed-size mouth anchor and animated trunk.
   return Array.from(c.getContext('2d').getImageData(119,235,132,151).data);
  });
  const first=await read();
  await p.clock.runFor(132);
  const next=await read();
  let pixels=0;for(let i=0;i<first.length;i+=4){
   if(Math.max(...first.slice(i,i+4).map((v,j)=>Math.abs(v-next[i+j])))>10)pixels++;
  }
  if(shots&&reducedMotion==='no-preference')await p.locator('#fishMotionFixture').screenshot({path:path.join(shots,'landed-540.png')});
  assert.deepEqual(faults,[]);
  if(reducedMotion==='reduce')assert.equal(pixels,0,'reduced motion landed scene must be still');
  else assert.ok(pixels>95,'fish body must articulate at fixed hook position');
  console.log('SHORE_FISH_MOTION_OK',reducedMotion,pixels);
 }finally{await p.close();}
};
(async()=>{
 if(shots)fs.mkdirSync(shots,{recursive:true});
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{await run(b,'no-preference');await run(b,'reduce');}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
