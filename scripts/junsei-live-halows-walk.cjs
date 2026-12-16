'use strict';
// Actual game menu, keyboard and touchscreen only; no fixture, mutation or hook.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const releases={
  "50": {
    "baseRef": "4ae79ceae0ba38e2f5408825f1844de83371ad8e",
    "before": "441587d2ad876f557340325559aefee528759139",
    "after": {
      "blob": "4e7f9471c285f06ba13500d684d98ac5eda21bc8",
      "sha256": "87b066512ee8dee0aa0134f6c24d041410236aee1e039cb3f2e2706576ca3436",
      "bytes": 22119441
    }
  },
  "51": {
    "baseRef": "896a50a1efe783d8b3cdfa9b6c02c5df480e0456",
    "before": "964b5390fbffcf5859dc975daebf347e291a1191",
    "after": {
      "blob": "469138223d63d2e188a917d23dea42eadc01c04c",
      "sha256": "632ab63ceaacaa60fac588a075a2af48a445cb89ca68fb2a93c0c0bffee57d4d",
      "bytes": 22121239
    }
  }
};
const args=new Map();
for(let i=2;i<process.argv.length;i++){
  const arg=process.argv[i];assert.ok(['--baseline','--html','--output','--sizes','--verify-inputs'].includes(arg)&&!args.has(arg));
  const val=arg==='--verify-inputs'?true:process.argv[++i];assert.ok(val&&(val===true||!val.startsWith('--')));
  args.set(arg,val);
}
const number=args.get('--baseline'),release=releases[number];
assert.ok(Object.hasOwn(releases,number)&&args.has('--html'),'Use --baseline 50 or 51 and --html <candidate>');
const input=fs.readFileSync(path.resolve(args.get('--html')));
const blob=createHash('sha1').update('blob '+input.length+'\0').update(input).digest('hex');
assert.equal(blob,release.after.blob,'Exact Halows candidate for the selected baseline');
assert.equal(createHash('sha256').update(input).digest('hex'),release.after.sha256);
const out=path.resolve(args.get('--output')||'halows-walk-hosted-output');
const order=(args.get('--sizes')||'1365,390').split(',');
assert.ok(new Set(order).size===order.length&&order.every(x=>['1365','390'].includes(x)));
const origin='https://takunet.github.io/junsei-simulator/';
const ref=fs.readFileSync('.dot-halows-walk-live','utf8').trim();
assert.match(ref,/^[0-9a-f]{40}$/);
const target=origin+'?mode=free&v='+ref;
const digest=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function ready(){
 for(let i=0;i<36;i++){
  const r=await fetch(target+'&gate='+i,{signal:AbortSignal.timeout(18000)}).catch(()=>null);
  if(r?.ok&&digest(Buffer.from(await r.arrayBuffer()))===blob)return;
  await new Promise(r=>setTimeout(r,7500));
 }
 throw Error('exact Pages bundle not yet published');
}
const story=['free',1,0,540,30000,82];
const results={baseline:number,baseRef:release.baseRef,baseBlob:release.before,blob,sha256:release.after.sha256,scope:'natural first-day controls, exact published Pages, state reads only',order,results:[]};

function observeTouch(name){
  let active=true;
  const canvas=document.querySelector('#town3dCanvas');
  const snapshot=()=>{
    const s=__JUN_3D.getTownState();
    return {x:s.junX,z:s.junZ,targetX:s.targetX,targetZ:s.targetZ,walking:s.walking,
      time:s.time,joyX:s.joyX,joyY:s.joyY,riding:__JUN_3D.getBicycle?.()?.mounted??null};
  };
  const q=window.__HALOWS_TOUCH_NOTE={name,pointer:null,up:null,cancel:null,
    frames:0,initial:snapshot(),maxZ:null,firstWall:null,firstMotion:null};
  const note=(e)=>{
    const dom=e.target, rect=canvas.getBoundingClientRect();
    return {trusted:e.isTrusted,type:e.pointerType,id:e.pointerId,x:e.clientX,y:e.clientY,
      target:dom.id||dom.getAttribute('class'),pin:dom.closest('.map3d-pin')?.dataset.id??null,
      joystick:dom.closest('#joyBase')?.id==='joyBase',viewport:[innerWidth,innerHeight,rect.top,rect.width,rect.height]};
  };
  const down=e=>{if(!q.pointer)q.pointer=note(e)};
  const up=e=>{if(q.pointer?.id===e.pointerId)q.up=note(e)};
  const cancel=e=>{if(q.pointer?.id===e.pointerId)q.cancel=note(e)};
  window.addEventListener('pointerdown',down,{capture:true,passive:true});
  window.addEventListener('pointerup',up,{capture:true,passive:true});
  window.addEventListener('pointercancel',cancel,{capture:true,passive:true});
  let last=-Infinity;
  function trace(){
    if(!active)return;
    const s=snapshot();
    if(q.pointer&&last!==s.time){
      q.frames++;q.maxZ=q.maxZ===null?s.z:Math.max(s.z,q.maxZ);last=s.time;
      if(!q.firstMotion&&Math.hypot(s.x-q.initial.x,s.z-q.initial.z)>.01)q.firstMotion=s;
      if(!q.firstWall&&s.z>=2.645&&s.z<=2.662)q.firstWall=s;
    }
    requestAnimationFrame(trace);
  }
  requestAnimationFrame(trace);
  q.finish=()=>{
    active=false;
    for(const [type,handler] of [['pointerdown',down],['pointerup',up],['pointercancel',cancel]])
      window.removeEventListener(type,handler,true);
    const {finish,...r}=q;return {...r,terminal:snapshot()};
  };
}

async function run(browser,width){
  const touch=width===390,height=touch?844:900;
  const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:false,
    viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  const rec={width,height,status:'failed',files:[],observed:{},errors:[]};
  try{
    const p=await ctx.newPage();p.setDefaultTimeout(23000);
    p.on('pageerror',e=>rec.errors.push(e.message));p.on('crash',()=>rec.errors.push('page crash'));
    const q=s=>p.locator(s), hit=s=>touch?q(s).tap():q(s).click();
    const canvas='#town3dCanvas[data-town-webgl="active"]';
    const door='#townEnterDoorBtn.show';
    const snap=async n=>{
      const file=width+'-'+n+'.png';
      await q(canvas).screenshot({path:path.join(out,file),animations:'disabled',caret:'hide',scale:'css'});rec.files.push(file);
    };
    const state=()=>p.evaluate(()=>{const s=__JUN_3D.getTownState();return {x:s.junX,z:s.junZ,yaw:s.camYaw,walking:s.walking,targetZ:s.targetZ,nearest:s.nearestBldg?.id,time:s.time};});
    const save=()=>p.evaluate(()=>{const c=__JUN_CORE,s=c.getSave();return [c.mode,s.day,s.rpg.timeSlot,s.clockMin,s.walletYen,s.rpg.hp];});
    const doorIsHalows=async()=>{
      await q(door).waitFor({state:'visible'});
      assert.equal(await q(door).getAttribute('data-loc-id'),'locHalows');
    };
    const leaveShop=async()=>{
      await q('#junMarketBuy').waitFor({state:'visible'});await hit('#subViewBackBtn');
      await q('#rpgSubView.open').waitFor({state:'detached'});await q(canvas).waitFor({state:'visible'});
      await p.waitForFunction(()=>__JUN_3D.getTownState()?.nearestBldg?.id==='locHalows');
      const s=await state();
      assert.ok(Math.abs(s.x-7.5)<.01&&Math.abs(s.z-2.05)<.01&&Math.abs(s.yaw-Math.PI)<.01,'Legacy entrance position');
      await doorIsHalows();return s;
    };
    const warpShop=async()=>{await hit('#navWarpBtn');await hit('#locHalows');return leaveShop();};
    const isAtFace=s=>s.z>=2.645&&s.z<=2.662;
    const cameraState=()=>p.evaluate(()=>{
      const s=__JUN_3D.getTownState(),r=document.querySelector('#town3dCanvas').getBoundingClientRect();
      return {center:[s.smoothX,s.smoothZ],yaw:s.camYaw,zoom:s.camZoom,
        viewport:[r.left,r.top,r.width,r.height],matrix:s.lastMVP&&Array.from(s.lastMVP)};
    });
    const stableAim=()=>p.locator('#joyBase').evaluate(async el=>{
      const read=()=>{
        const r=el.getBoundingClientRect(), x=r.left+r.width*.5,y=r.top+r.height*.5-Math.min(26,r.height*.31);
        return {x,y,rect:[r.left,r.top,r.width,r.height],onBase:document.elementFromPoint(x,y)?.closest('#joyBase')===el};
      };
      const before=read();
      for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
      const after=read();
      return {before,after,stable:before.onBase&&after.onBase&&
        before.rect.every((v,i)=>Math.abs(v-after.rect[i])<.25)};
    });
    const hold=async(keys,fn,arg)=>{
      for(const k of keys)await p.keyboard.down(k);
      try{await p.waitForFunction(fn,arg,{timeout:23000});}
      finally{for(const k of keys.toReversed())await p.keyboard.up(k);}
      return state();
    };

    const check=await ctx.request.get(target,{timeout:85000});
    assert.equal(check.status(),200);assert.equal(digest(await check.body()),blob);
    const tag=check.headers().etag;await check.dispose();
    const seen=await p.goto(target,{waitUntil:'domcontentloaded',timeout:75000});
    assert.equal(seen.status(),200);if(tag)assert.equal(seen.headers().etag,tag);
    await p.evaluate(()=>document.fonts.ready.then(()=>true));
    await hit('#titleNewGameBtn');
    await q('#wakeUpSkipBtn').waitFor({state:'visible'}); // First-morning choice from #49+.
    await hit('#wakeUpStartBtn'); // Original apartment, never the street shortcut.
    await q('.apt-host[data-mode="webgl"][data-property="original"] .apt-canvas').waitFor({state:'visible'});
    assert.deepEqual(await save(),story);
    assert.equal(await p.evaluate(()=>__JUN_TOWN_CLOCK.read(__JUN_CORE.getSave()).label),'09:00');
    await hit('#leaveRoomToTownBtn');await q('#rpgSubView.open').waitFor({state:'detached'});
    await q(canvas).waitFor({state:'visible'});await q(canvas).scrollIntoViewIfNeeded();
    rec.observed.entrance=await warpShop();await snap('normal-exit');
    if(!touch){
      rec.observed.parallelRoad=await hold(['KeyD'],x=>__JUN_3D.getTownState().junX<x,6.0);
      assert.ok(rec.observed.parallelRoad.x<6.0&&Math.abs(rec.observed.parallelRoad.z-2.05)<.02);
      await snap('walk-parallel-to-road');await warpShop();
      rec.observed.frontStop=await hold(['KeyW'],start=>__JUN_3D.getTownState().time>start+.77,(await state()).time);
      assert.ok(isAtFace(rec.observed.frontStop)&&Math.abs(rec.observed.frontStop.x-7.5)<.02);
      assert.equal(rec.observed.frontStop.walking,false,'No stride when pressing straight into the wall');
      await snap('front-stop');
      await doorIsHalows();await hit(door);
      rec.observed.followupEntryAndExit=await leaveShop();
      rec.observed.sliding=await hold(['KeyW','KeyD'],x=>__JUN_3D.getTownState().junX<x,6.62);
      assert.ok(rec.observed.sliding.x>5.45&&rec.observed.sliding.x<6.62&&isAtFace(rec.observed.sliding));
      await snap('diagonal-slide');
      rec.observed.beyondCorner=await hold(['KeyW','KeyD'],()=>{
        const s=__JUN_3D.getTownState();return s.junX<4.98&&s.junZ>2.77;
      });
      assert.ok(rec.observed.beyondCorner.x<4.98&&rec.observed.beyondCorner.z>2.77);
      await snap('clear-corner');
    }else{
      // Positive control: a trusted deliberate tap on the original pin must
      // still open Halows. Do not repurpose a near-pin tap into floor motion.
      const pin='#town3dLabels .map3d-pin[data-id="locHalows"]';
      await q(pin).waitFor({state:'visible'});
      rec.observed.cameraBeforePin=await cameraState();
      await p.evaluate(observeTouch,'Halows pin');
      await hit(pin);
      await q('#junMarketBuy').waitFor({state:'visible'});
      rec.observed.normalPin=await p.evaluate(()=>window.__HALOWS_TOUCH_NOTE.finish());
      assert.equal(rec.observed.normalPin.pointer?.trusted,true);
      assert.equal(rec.observed.normalPin.pointer?.type,'touch');
      assert.equal(rec.observed.normalPin.pointer?.pin,'locHalows');
      assert.ok(await q('#junMarketBuy').isVisible(),'Normal map pin opens the shop');
      rec.observed.exitAfterPin=await leaveShop();
      rec.observed.cameraAtStart=await cameraState();
      const before=rec.observed.cameraBeforePin, start=rec.observed.cameraAtStart;
      assert.deepEqual(start.center,before.center);
      assert.equal(start.yaw,before.yaw);assert.equal(start.zoom,before.zoom);
      assert.equal(start.matrix?.length,16);

      // Actual virtual joystick on the game screen: a held, trusted touch
      // rather than a tap on the canvas near an interactive map pin.
      const aim=await stableAim();
      rec.observed.joystick={aim};
      assert.ok(aim.stable,'Joystick hit point must be stable and unobstructed');
      await p.evaluate(observeTouch,'Hold ordinary up joystick');
      const devtools=await ctx.newCDPSession(p);
      const since=(await state()).time;
      let down=false, failure=null;
      try{
        const {x,y}=aim.after;
        await devtools.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0,radiusX:1,radiusY:1}]});
        down=true;
        await p.waitForFunction(()=>{
          const s=__JUN_3D.getTownState();return s.joyY<-.45&&Math.abs(s.joyX)<.075;
        });
        await p.waitForFunction(t=>__JUN_3D.getTownState().time>t+.77,since);
        rec.observed.joystick.held=await state();
      }catch(e){failure=e;}
      finally{
        try{if(down)await devtools.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
        finally{await devtools.detach();}
      }
      if(!failure){
        try{
          // Original terminal gate and tolerance, with no extra aim retry.
          await p.waitForFunction(()=>{
            const s=__JUN_3D.getTownState();return s.junZ>2.64&&!s.walking&&Math.abs(s.junZ-s.targetZ)<.02;
          });
        }catch(e){failure=e;}
      }
      const joystick=rec.observed.joystick;
      joystick.trace=await p.evaluate(()=>window.__HALOWS_TOUCH_NOTE.finish());
      rec.observed.joyFrontStop=await state();
      rec.observed.cameraAtWall=await cameraState();
      if(failure){
        const f=width+'-joystick-failed.png';
        try{await p.screenshot({path:path.join(out,f),animations:'disabled',timeout:6000});rec.files.push(f);}catch(_){}
        throw failure;
      }
      assert.equal(joystick.trace.pointer?.trusted,true);
      assert.equal(joystick.trace.pointer?.type,'touch');
      assert.equal(joystick.trace.pointer?.joystick,true);
      assert.equal(joystick.trace.up?.joystick,true);
      assert.equal(joystick.trace.cancel,null);
      assert.equal(joystick.trace.initial.riding,false);
      assert.equal(joystick.trace.terminal.riding,false);
      assert.ok(joystick.trace.firstMotion&&joystick.trace.firstWall&&joystick.trace.maxZ<=2.662,
        'Real touch drove the walker to the wall without crossing it');
      assert.ok(isAtFace(joystick.held),'Wall still blocks while the control is held');
      assert.ok(isAtFace(rec.observed.joyFrontStop)&&Math.abs(rec.observed.joyFrontStop.x-7.5)<1.02);
      await snap('joystick-front-stop');
      await doorIsHalows();await hit(door);rec.observed.followupEntryAndExit=await leaveShop();
      rec.observed.cameraAfterEntryExit=await cameraState();
      assert.deepEqual(rec.observed.cameraAfterEntryExit.center,start.center);
      assert.equal(rec.observed.cameraAfterEntryExit.yaw,start.yaw);
      assert.equal(rec.observed.cameraAfterEntryExit.zoom,start.zoom);
    }
    assert.deepEqual(await save(),story);assert.deepEqual(rec.errors,[]);
    rec.status='passed';
  }catch(e){rec.error=String(e.stack||e);process.exitCode=1;}
  finally{await ctx.close();}
  return rec;
}

(async()=>{
  if(args.has('--verify-inputs')){console.log(JSON.stringify({...results,browser:'not started'}));return;}
  fs.mkdirSync(out,{recursive:true});assert.equal(fs.readdirSync(out).length,0,'Use empty output');
  await ready();
  const {chromium}=require('playwright');
  const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
  try{
    results.chromium=b.version();
    for(const width of order){
      const r=await run(b,Number(width));results.results.push(r);console.log(JSON.stringify(r));
      fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(results,null,2)+'\n');
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
