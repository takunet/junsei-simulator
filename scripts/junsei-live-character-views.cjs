'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{chromium}=require('playwright');
const ref=fs.readFileSync('.dot-character-views-live','utf8').trim(),want='e404ba8c0996a2a4fe48922b0939a7d38dd0079b';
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
  const target=origin+'?v='+ref+'&mode=free&test=character-views-'+width;
  const checked=await c.request.get(target,{timeout:90000});
  assert.equal(checked.status(),200);assert.equal(blob(await checked.body()),want);
  const etag=checked.headers().etag;await checked.dispose();
  const res=await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(res.status(),200);if(etag)assert.equal(res.headers().etag,etag);
  const q=s=>p.locator(s),hit=s=>touch?q(s).tap():q(s).click();
  const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const snap=async name=>{if(out)await p.screenshot({path:path.join(out,width+'-'+name+'.png'),animations:'disabled',caret:'hide'});};
  const save=()=>p.evaluate(()=>{const c=window.__JUN_CORE,s=c.getSave();return {day:s.day,slot:s.rpg.timeSlot,mode:c.mode,wallet:s.walletYen,hair:s.avatar?.hairStyle,top:s.avatar?.topStyle};});
  await hit('#titleWardrobeBtn');
  await q('#avModel svg image').waitFor({state:'attached'});
  await hit('[data-prop="hairStyle"][data-val="center"]');
  assert.equal(await q('[data-prop="hairStyle"][data-val="center"]').getAttribute('aria-pressed'),'true');
  const full=(await q('#avModel svg').getAttribute('viewBox')).trim().split(/\s+/).map(Number);
  await hit('[data-av-frame="face"]');
  const detail=(await q('#avModel svg').getAttribute('viewBox')).trim().split(/\s+/).map(Number);
  assert.equal(detail.length,4);assert.ok(full[2]/detail[2]>2);
  await hit('[data-av-angle="2"]');assert.equal(await q('#avFacing').textContent(),'後ろ姿');
  await snap('creator-face-rear');
  await hit('[data-av-angle="0"]');await snap('creator-face-front');
  await hit('.av-tab[data-k="hat"]');
  await hit('[data-prop="topStyle"][data-val="tee"]');
  assert.equal(await q('[data-prop="topStyle"][data-val="tee"]').getAttribute('aria-pressed'),'true');
  await hit('#avSaveCloseBtn');
  await hit('#titleNewGameBtn');await hit('#wakeUpStartBtn');
  await q('.apt-host[data-mode="webgl"] canvas').waitFor({state:'visible'});
  const before=await save();assert.deepEqual(before,{day:1,slot:0,mode:'free',wallet:30000,hair:'center',top:'tee'});
  const focus=q('[data-apt="room-detail"]');assert.equal(await focus.textContent(),'窓・布団');
  await hit('[data-apt="room-detail"]');assert.equal(await focus.textContent(),'全景');await p.evaluate(frame);await snap('room-detail');
  await hit('[data-apt="room-detail"]');assert.equal(await focus.textContent(),'窓・布団');
  assert.deepEqual(await save(),before);await p.evaluate(frame);await snap('room-wide');
  await hit('#leaveRoomToTownBtn');await q('#rpgSubView.open').waitFor({state:'detached'});
  await p.reload({waitUntil:'domcontentloaded'});await hit('#titleContinueBtn');
  assert.deepEqual(await save(),before);
  assert.deepEqual(errs,[]);
  console.log('ACTUAL_CHARACTER_VIEWS_OK',width,want);
 }finally{await c.close();}
}
(async()=>{await ready();const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});try{for(const [w,h] of [[390,844],[1365,900]])await test(b,w,h);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
