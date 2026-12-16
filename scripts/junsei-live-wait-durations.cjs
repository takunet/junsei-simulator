// Ordinary public Pages UI only. No time or save fixture.
const assert=require('node:assert/strict'),fs=require('node:fs'),{createHash}=require('node:crypto'),{chromium}=require('playwright');
const sha=fs.readFileSync('.dot-wait-live','utf8').trim().split(/\r?\n/);
assert.equal(sha.length,2);for(const v of sha)assert.match(v,/^[0-9a-f]{40}$/);
const [release,wanted]=sha, base='https://takunet.github.io/junsei-simulator/';
async function ensureRelease(){
 for(let i=0;i<36;i++){
   const r=await fetch(base+'?v='+release+'&gate='+i,{signal:AbortSignal.timeout(16000)}).catch(()=>null);
   if(r?.ok){const b=Buffer.from(await r.arrayBuffer());if(blob(b)===wanted)return;}
   await new Promise(r=>setTimeout(r,8000));
 }
 throw new Error('Published bundle does not match the tested version');
}
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
(async()=>{
 await ensureRelease();
 const b=await chromium.launch();
 try{
  for(const [mode,width] of [['free',390],['free',320],['story',390]]){
   const ctx=await b.newContext({serviceWorkers:'block',viewport:{width,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   try{
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
    const q=id=>p.locator('#'+id),tap=id=>q(id).tap();
    const state=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),r=s.rpg;return {mode:__JUN_CORE.mode,day:s.day,slot:r.timeSlot,minutes:r.townClockAt,clock:s.clockMin,wallet:s.walletYen,hp:r.hp};});
    const target=base+'?v='+release+'&mode='+mode+'&live=wait-'+width;
    const check=await ctx.request.get(target,{timeout:80000});
    assert.equal(check.status(),200);assert.equal(blob(await check.body()),wanted);
    const etag=check.headers().etag;await check.dispose();
    const res=await p.goto(target,{waitUntil:'domcontentloaded',timeout:80000});
    assert.equal(res.status(),200);if(etag)assert.equal(res.headers().etag,etag);
    await tap('titleNewGameBtn');await tap('wakeUpStartBtn');
    if(await p.locator('#rpgSubView.open').count())await tap('subViewBackBtn');
    const prev=await state();assert.equal(prev.mode,mode);await tap('navWarpBtn');
    if(mode==='story'){
     assert.equal(await q('navTownWaitBtn').count(),0);
     assert.equal(await q('navTownWaitDuration').count(),0);
     assert.match(await q('navSkipBtn').innerText(),/4時間/);
     assert.equal((await state()).minutes,undefined);
    }else{
     assert.match(await q('rpgDayBadge').innerText(),/09:00/);
     assert.match(await q('navTownWaitBtn').innerText(),/15分待つ/);await tap('navTownWaitBtn');
     assert.match(await q('rpgDayBadge').innerText(),/09:15/);
     const now=await state();assert.deepEqual({...now,minutes:prev.minutes},prev,'short wait does not touch wallet, slot, HP or the cabinet clock');
     await tap('navPhoneBtn');
     assert.equal(await p.locator('.om-watch strong').innerText(),'09:15');
     await tap('subViewBackBtn');
     await p.reload({waitUntil:'domcontentloaded'});await tap('titleContinueBtn');
     if(await p.locator('#rpgSubView.open').count())await tap('subViewBackBtn');
     assert.match(await q('rpgDayBadge').innerText(),/09:15/);
     assert.deepEqual(await state(),now);
     await tap('navWarpBtn');
     const pick=q('navTownWaitDuration');
     assert.deepEqual(await pick.locator('option').allTextContents(),['15分','30分','60分']);
     assert.equal(await pick.inputValue(),'15');
     const rect=await pick.evaluate(n=>{
       const a=n.getBoundingClientRect(),b=document.getElementById('navTownWaitBtn').getBoundingClientRect();
       return {left:a.left,right:b.right,bottom:Math.max(a.bottom,b.bottom),heights:[a.height,b.height],window:[innerWidth,innerHeight]};
     });
     assert.ok(rect.left>=0&&rect.right<=rect.window[0]&&rect.bottom<=rect.window[1],JSON.stringify(rect));
     assert.ok(rect.heights.every(h=>h>=44),JSON.stringify(rect));
     await pick.selectOption('30');assert.equal(await q('navTownWaitBtn').innerText(),'30分待つ');
     await tap('navTownWaitBtn');assert.match(await q('rpgDayBadge').innerText(),/09:45/);
     await tap('navWarpBtn');await pick.selectOption('60');
     await tap('navTownWaitBtn');assert.match(await q('rpgDayBadge').innerText(),/10:45/);
     const exact=await state();
     assert.deepEqual({...exact,minutes:prev.minutes},prev);
     // An ordinary player can reach 12:45 by two more 60-minute waits.
     for (const label of ['11:45','12:45']) {
      await tap('navWarpBtn');await tap('navTownWaitBtn');
      assert.match(await q('rpgDayBadge').innerText(),new RegExp(label));
     }
     await tap('navWarpBtn');
     assert.equal(await pick.inputValue(),'60');
     assert.equal(await q('navTownWaitBtn').innerText(),'15分待つ');
     await tap('navTownWaitBtn');
     assert.match(await q('rpgDayBadge').innerText(),/13:00/);
     assert.equal((await state()).slot,1);
    }
    assert.deepEqual(errors,[]);
   }finally{await ctx.close();}
  }
  console.log('TOWN_CLOCK_ENTRY_OK 320/390px clock, 15/30/60-minute waits, first boundary, reload and Story isolation');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
