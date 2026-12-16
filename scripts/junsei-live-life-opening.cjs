'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{chromium}=require('playwright');
const [ref,want]=fs.readFileSync('.dot-life-opening-live','utf8').trim().split(/\s+/);
for(const sha of [ref,want])assert.match(sha,/^[a-f0-9]{40}$/);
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
async function test(b,width,method){
 const touch=width===390,mode=method==='story'?'story':'free';
 const c=await b.newContext({viewport:{width,height:touch?844:900},hasTouch:touch,locale:'ja-JP',timezoneId:'Asia/Tokyo',
  deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 try {
  const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('crash',()=>errs.push('tab crashed'));
  p.setDefaultTimeout(26000);
  const target=origin+'?v='+ref+'&mode='+mode+'&live=life-'+width+'-'+method;
  const checked=await c.request.get(target,{timeout:90000});
  assert.equal(checked.status(),200);assert.equal(blob(await checked.body()),want);
  const etag=checked.headers().etag;await checked.dispose();
  const res=await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(res.status(),200);if(etag)assert.equal(res.headers().etag,etag);
  const q=id=>p.locator('#'+id),hit=id=>touch?q(id).tap():q(id).click();
  const close=()=>p.locator('#rpgSubView.open').waitFor({state:'detached'});
  const show=selector=>p.locator(selector).waitFor({state:'visible'});
  const shot=async name=>{if(out)await p.screenshot({path:path.join(out,width+'-'+method+'-'+name+'.png'),animations:'disabled',caret:'hide'});};
  const state=()=>p.evaluate(()=>{const c=__JUN_CORE,s=c.getSave(),t=__JUN_TOWN_CLOCK.read(s);
   return {mode:c.mode,day:s.day,clock:s.clockMin,cash:s.walletYen,hp:s.rpg.hp,slot:s.rpg.timeSlot,time:t?.label??null};});
  await hit('titleNewGameBtn');await show('#rpgEventModal.open');
  if(method==='story'){
   assert.equal(await q('wakeUpSkipBtn').count(),0);
   await hit('wakeUpStartBtn');await show('#rpgSubView.open');
   assert.equal((await state()).mode,'story');
   await hit('subViewBackBtn');await close();await hit('navWarpBtn');
   assert.equal(await q('navTownWaitExactBtn').count(),0);
  } else {
   await show('#wakeUpSkipBtn');await shot('opening');
   if(method==='home'){await hit('wakeUpStartBtn');await show('#leaveRoomToTownBtn');await hit('leaveRoomToTownBtn');}
   else await hit('wakeUpSkipBtn');
   await close();await show('#town3dCanvas[data-town-webgl="active"]');
   const before=await state();assert.deepEqual(before,{mode:'free',day:1,clock:540,cash:30000,hp:82,slot:0,time:'09:00'});
   await hit('navWarpBtn');await hit('navTownWaitExactBtn');await show('#townWaitExactForm');
   await q('townWaitExactHour').selectOption('10');await q('townWaitExactMinute').selectOption('42');
   await shot('specific-time');await hit('townWaitExactConfirm');await close();
   const after=await state();assert.deepEqual(after,{...before,time:'10:42'});
   await p.reload({waitUntil:'domcontentloaded'});await hit('titleContinueBtn');assert.equal(await q('wakeUpSkipBtn').count(),0);
   assert.deepEqual(await state(),after);
  }
  assert.deepEqual(errs,[]);
  console.log('ACTUAL_LIFE_OPENING_AND_EXACT_WAIT_OK',width,method,want);
 }finally{await c.close();}
}
(async()=>{await ready();const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
try{for(const width of [390,1365])for(const m of ['home','skip','story'])await test(b,width,m);}
finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
