'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const ref=fs.readFileSync('.dot-apartment-live','utf8').trim();
assert.match(ref,/^[a-f0-9]{40}$/);
const wanted='4fbfbe3f1e69524d0b6b07c1965c8cec71bc36b3';
const base='https://takunet.github.io/junsei-simulator/';
const output=process.env.SHOTS;
assert.ok(output);fs.mkdirSync(output,{recursive:true});
const browserOpts={args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']};
async function waitForDeploy(){
 for(let i=0;i<36;i++){
   const res=await fetch(base+'?v='+ref+'&gate='+i,{signal:AbortSignal.timeout(18000)}).catch(()=>null);
   if(res?.ok){const bytes=Buffer.from(await res.arrayBuffer());
    const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if(sha===wanted)return;
   }
   await new Promise(r=>setTimeout(r,8000));
 }
 throw Error('Expected HTML never served by GitHub Pages');
}
(async()=>{
 await waitForDeploy();
 const b=await chromium.launch(browserOpts);
 try{
  for(const [width,height] of [[390,844],[1365,900]]){
   const ctx=await b.newContext({viewport:{width,height},hasTouch:width===390,locale:'ja-JP',
    timezoneId:'Asia/Tokyo',deviceScaleFactor:1,colorScheme:'dark',reducedMotion:'reduce',serviceWorkers:'block'});
   try {
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('page crashed'));p.setDefaultTimeout(25000);
    const target=base+'?v='+ref+'&mode=free&test=apartment-'+width;
    // Check the served bytes via the context request API: Chromium inspector's
    // response cache cannot retain this 22 MB embedded game for Response.body.
    const checked=await ctx.request.get(target,{timeout:90000});
    assert.equal(checked.status(),200);
    const bytes=await checked.body();
    assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),wanted);
    const expectedTag=checked.headers().etag;await checked.dispose();
    const res=await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});
    assert.equal(res.status(),200);
    if(expectedTag)assert.equal(res.headers().etag,expectedTag);
    assert.equal(new URL(p.url()).origin,new URL(base).origin);
    const hit=async id=>{const q=p.locator('#'+id);await (width===390?q.tap():q.click());};
    await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
    const canvas=p.locator('.apt-host[data-mode="webgl"] canvas');await canvas.waitFor({state:'visible'});
    const state=await p.evaluate(()=>{const c=window.__JUN_CORE,s=c.getSave();return [c.mode,s.day,s.rpg.timeSlot,s.walletYen];});
    assert.deepEqual(state,['free',1,0,30000]);
    assert.match(await p.locator('#subViewTitle').innerText(),/六畳一間/);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.screenshot({path:path.join(output,`live-room-${width}.png`),animations:'disabled',caret:'hide'});
    await hit('homeCookingQuickBtn');await p.locator('#port-kitchen[aria-current="page"]').waitFor({state:'visible'});
    assert.deepEqual(errors,[]);
    console.log('APARTMENT_LIVE_OK',width,wanted);
   }finally{await ctx.close();}
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
