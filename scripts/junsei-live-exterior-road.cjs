'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{chromium}=require('playwright');
const ref=fs.readFileSync('.dot-exterior-road-live','utf8').trim(),want='6946b6ebbfe2ad3256f5c9d1abcc796847289805';
assert.match(ref,/^[a-f0-9]{40}$/);
const origin='https://takunet.github.io/junsei-simulator/';
const out=process.env.SHOTS;if(out)fs.mkdirSync(out,{recursive:true});
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function ready(){
 for(let i=0;i<36;i++){
  const x=await fetch(origin+'?v='+ref+'&gate='+i,{signal:AbortSignal.timeout(18000)}).catch(()=>null);
  if(x?.ok&&blob(Buffer.from(await x.arrayBuffer()))===want)return;
  await new Promise(r=>setTimeout(r,8000));
 }
 throw new Error('GitHub Pages is not serving the approved exact bundle');
}
async function test(b,width,height){
 const touch=width===390;
 const c=await b.newContext({viewport:{width,height},hasTouch:touch,locale:'ja-JP',timezoneId:'Asia/Tokyo',
   deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 try {
  const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('crash',()=>errs.push('tab crashed'));
  p.setDefaultTimeout(26000);
  const target=origin+'?v='+ref+'&mode=free&test=exterior-road-'+width;
  const checked=await c.request.get(target,{timeout:90000});
  assert.equal(checked.status(),200);assert.equal(blob(await checked.body()),want);
  const etag=checked.headers().etag;await checked.dispose();
  const res=await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(res.status(),200);if(etag)assert.equal(res.headers().etag,etag);
  const q=s=>p.locator(s),hit=s=>touch?q(s).tap():q(s).click();
  const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const snap=async name=>{if(out)await p.screenshot({path:path.join(out,width+'-'+name+'.png'),animations:'disabled',caret:'hide'});};
  const read=()=>p.evaluate(()=>{const c=window.__JUN_CORE,s=c.getSave();return [c.mode,s.day,s.rpg.timeSlot,s.walletYen,s.rpg.hp];});
  await hit('#titleNewGameBtn');await hit('#wakeUpStartBtn');
  await q('.apt-host[data-mode="webgl"]').waitFor({state:'visible'});
  const baseline=await read();
  assert.deepEqual(baseline,['free',1,0,30000,82]);
  await hit('#leaveRoomToTownBtn');
  await q('#rpgSubView.open').waitFor({state:'detached'});
  await q('#town3dCanvas[data-town-webgl="active"]').waitFor({state:'visible'});
  await p.evaluate(frame);await snap('house-outside');
  await hit('#navWarpBtn');await hit('#locHalows');
  await q('#junMarketBuy').waitFor({state:'visible'});await snap('market-entry');
  await hit('#subViewBackBtn');await q('#rpgSubView.open').waitFor({state:'detached'});
  await hit('#navWarpBtn');await hit('#locHome');
  await q('.apt-host[data-mode="webgl"]').waitFor({state:'visible'});
  assert.deepEqual(await read(),baseline);
  assert.deepEqual(errs,[]);
  console.log('ACTUAL_HOME_EXTERIOR_ROAD_OK',width,want);
 }finally{await c.close();}
}
(async()=>{await ready();const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});try{for(const [w,h] of [[390,844],[1365,900]])await test(b,w,h);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
