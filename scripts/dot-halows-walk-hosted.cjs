'use strict';
// Actual game menu, keyboard and touchscreen only; no fixture, mutation or hook.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const want='738ae3b48347d2d452a20907d677df40cd3316f9';
const args=new Map();
for(let i=2;i<process.argv.length;i++){
  const arg=process.argv[i];assert.ok(['--html','--output','--sizes','--verify-inputs'].includes(arg)&&!args.has(arg));
  const val=arg==='--verify-inputs'?true:process.argv[++i];assert.ok(val&&(val===true||!val.startsWith('--')));
  args.set(arg,val);
}
const input=fs.readFileSync(path.resolve(args.get('--html')||'index.html'));
const blob=createHash('sha1').update('blob '+input.length+'\0').update(input).digest('hex');
assert.equal(blob,want,'Expected the exact isolated Halows collision candidate');
const out=path.resolve(args.get('--output')||'halows-walk-hosted-output');
const order=(args.get('--sizes')||'1365,390').split(',');
assert.ok(new Set(order).size===order.length&&order.every(x=>['1365','390'].includes(x)));
const target='http://localhost/?mode=free';
const story=['free',1,0,540,30000,82];
const results={blob,scope:'natural first-day controls, isolated offline page, state reads only',order,results:[]};

// Observes trusted browser input and existing engine state only. The event is
// not canceled, intercepted, redispatched, nor set on the production renderer.
function watchGroundTap(){
  const canvas=document.querySelector('#town3dCanvas'), started=performance.now(), points=[];
  const sample=()=>{
    const s=__JUN_3D.getTownState();
    return {at:+(performance.now()-started).toFixed(1),tick:s.time,x:s.junX,z:s.junZ,
      targetX:s.targetX,targetZ:s.targetZ,walking:s.walking,yaw:s.camYaw,zoom:s.camZoom,
      riding:__JUN_3D.getBicycle?.()?.mounted??null,hidden:document.hidden,subViewOpen:!!document.querySelector('#rpgSubView.open')};
  };
  const rect=()=>{
    const {left,top,width,height}=canvas.getBoundingClientRect();
    return {left,top,width,height};
  };
  const d=window.__HALOWS_TAP_DIAGNOSTIC={before:sample(),rect:rect(),points,pointer:null,afterPointer:null,
    contact:null,firstMovement:null,maxZ:null,insidePhysical:null,stop:null,done:false,cancel:null,
    viewport:[innerWidth,innerHeight,visualViewport?.offsetLeft??0,visualViewport?.offsetTop??0,visualViewport?.scale??1]};
  const element=e=>e&&{id:e.id,node:e.tagName,cls:e.getAttribute?.('class')};
  window.addEventListener('pointerdown',e=>{
    const r=rect(), u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
    const before=sample(), sx=(u-.5)*16*before.zoom, sz=(v-.5)*16*before.zoom;
    const co=Math.cos(before.yaw),si=Math.sin(before.yaw);
    const project={x:Math.max(-11.2,Math.min(11.2,before.x+sx*co-sz*si)),
      z:Math.max(-10.2,Math.min(11.2,before.z+sx*si+sz*co))};
    d.pointer={trusted:e.isTrusted,type:e.pointerType,button:e.button,id:e.pointerId,element:element(e.target),
      hitTest:element(document.elementFromPoint(e.clientX,e.clientY)),x:e.clientX,y:e.clientY,u,v,rect:r,project,before};
    setTimeout(()=>{d.afterEventTask=sample();},0);
  },{capture:true,once:true,passive:true});
  window.addEventListener('pointerdown',e=>{
    d.afterPointer={...sample(),defaultPrevented:e.defaultPrevented};
  },{once:true,passive:true});
  window.addEventListener('pointercancel',e=>{
    d.cancel={at:+(performance.now()-started).toFixed(1),target:element(e.target)};
  },{once:true,passive:true});
  let sampled=-Infinity;
  function trace(){
    if(d.done)return;
    const q=sample();d.last=q;
    if(d.pointer){
      d.maxZ=d.maxZ===null?q.z:Math.max(d.maxZ,q.z);
      if(!d.insidePhysical&&q.x>5.4&&q.x<9.6&&q.z>2.9&&q.z<6.1)d.insidePhysical=q;
      if(!d.firstMovement&&Math.hypot(q.x-d.before.x,q.z-d.before.z)>.01)d.firstMovement=q;
      if(!d.contact&&q.z>=2.645&&q.z<=2.662)d.contact=q;
      if(d.contact&&!d.stop&&!q.walking&&Math.abs(q.z-q.targetZ)<.02)d.stop=q;
      if(q.tick-sampled>=.10){
        points.push(q);sampled=q.tick;if(points.length>40)points.shift();
      }
    }
    requestAnimationFrame(trace);
  }
  requestAnimationFrame(trace);
}
function classifyGroundTap(d){
  if(!d?.pointer)return 'no-pointerdown-observed';
  if(d.pointer.element?.id!=='town3dCanvas')return 'pointer-diverted-from-canvas';
  if(d.pointer.type!=='touch'||!d.pointer.trusted)return 'unexpected-input-path';
  const {x,z}=d.pointer.project;
  if(!(z>2.86&&x>5.4&&x<9.6))return 'test-coordinate-does-not-aim-through-front';
  const first=d.afterPointer||d.afterEventTask;
  if(!first||Math.hypot(first.targetX-x,first.targetZ-z)>.025)return 'canvas-input-did-not-set-expected-target';
  if(d.insidePhysical)return 'avatar-crossed-physical-front-after-target-accepted';
  if(d.contact&&!d.stop)return 'wall-held-but-stride-did-not-settle';
  if(!d.contact)return 'target-accepted-but-face-not-reached';
  return 'face-reached-and-steady';
}

async function run(browser,width){
  const touch=width===390,height=touch?844:900;
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:false,
    viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  const rec={width,height,status:'failed',files:[],observed:{},errors:[]};
  try{
    const p=await ctx.newPage();p.setDefaultTimeout(23000);
    p.on('pageerror',e=>rec.errors.push(e.message));p.on('crash',()=>rec.errors.push('page crash'));
    let used=false;
    await ctx.route('**/*',r=>{
      if(!used&&r.request().isNavigationRequest()&&r.request().url()===target){
        used=true;return r.fulfill({body:input,contentType:'text/html; charset=utf-8'});
      }
      return r.abort();
    });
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
    const hold=async(keys,fn,arg)=>{
      for(const k of keys)await p.keyboard.down(k);
      try{await p.waitForFunction(fn,arg,{timeout:23000});}
      finally{for(const k of keys.toReversed())await p.keyboard.up(k);}
      return state();
    };

    await p.goto(target,{waitUntil:'domcontentloaded',timeout:75000});
    await p.evaluate(()=>document.fonts.ready.then(()=>true));
    await hit('#titleNewGameBtn');await hit('#wakeUpStartBtn');
    await q('.apt-host[data-mode="webgl"][data-property="original"] .apt-canvas').waitFor({state:'visible'});
    assert.deepEqual(await save(),story);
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
      // Find an exposed point on the canvas rather than clicking a DOM label.
      // These normalized points all aim through the front within the shop width.
      const chosen=await p.locator(canvas).evaluate(el=>{
        const r=el.getBoundingClientRect(), tried=[];
        let point=null;
        for(const y of [.25,.33,.2,.38]){
          for(const x of [.5,.46,.54]){
            const p={x:r.left+x*r.width,y:r.top+y*r.height};
            const hit=document.elementFromPoint(p.x,p.y);
            tried.push({...p,fx:x,fy:y,hit:hit?.id||hit?.getAttribute?.('class')||hit?.tagName||null});
            if(hit===el){point=p;break;}
          }
          if(point)break;
        }
        return {point,tried};
      });
      rec.observed.tapping={...chosen};
      assert.ok(chosen.point,'No exposed ground-tap point at the selected mobile angle');
      await p.evaluate(watchGroundTap);
      let failure=null;
      try{
        await p.touchscreen.tap(chosen.point.x,chosen.point.y);
        // The same time limit and terminal predicate as the original gate.
        await p.waitForFunction(()=>{
          const s=__JUN_3D.getTownState();return s.junZ>2.64&&!s.walking&&Math.abs(s.junZ-s.targetZ)<.02;
        });
      }catch(e){failure=e;}
      const diag=await p.evaluate(()=>{
        const d=window.__HALOWS_TAP_DIAGNOSTIC,s=__JUN_3D.getTownState();d.done=true;
        d.terminal={x:s.junX,z:s.junZ,targetX:s.targetX,targetZ:s.targetZ,
          walking:s.walking,tick:s.time,hidden:document.hidden,subViewOpen:!!document.querySelector('#rpgSubView.open')};
        // Sample once after the assertion as well: adjacent rAF callbacks can
        // observe a different frame order. This does not change the old gate.
        if(!d.stop&&d.terminal.z>=2.645&&d.terminal.z<=2.662&&!d.terminal.walking&&
            Math.abs(d.terminal.z-d.terminal.targetZ)<.02)d.stop=d.terminal;
        if(!d.contact&&d.stop)d.contact=d.stop;
        return d;
      });
      rec.observed.tapping.trace=diag;
      rec.observed.tapping.classification=classifyGroundTap(diag);
      rec.observed.groundTap=await state();
      if(failure){
        const file=width+'-touch-diagnostic-failed.png';
        try{
          await p.screenshot({path:path.join(out,file),animations:'disabled',caret:'hide',scale:'css',timeout:6000});
          rec.files.push(file);
        }catch(e){rec.observed.tapping.failureScreenshot=String(e);}
        throw failure;
      }
      assert.equal(rec.observed.tapping.classification,'face-reached-and-steady',
        'Original position must have come from the intended touch/target route');
      assert.ok(isAtFace(rec.observed.groundTap)&&Math.abs(rec.observed.groundTap.x-7.5)<1.02);
      await snap('touch-front-stop');
      await doorIsHalows();await hit(door);rec.observed.followupEntryAndExit=await leaveShop();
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
