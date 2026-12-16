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
      const point=await p.locator(canvas).evaluate(el=>{
        const r=el.getBoundingClientRect();
        for(const y of [.25,.33,.2,.38])for(const x of [.5,.46,.54]){
          const p={x:r.left+x*r.width,y:r.top+y*r.height};
          if(document.elementFromPoint(p.x,p.y)===el)return p;
        }
        return null;
      });
      assert.ok(point,'No exposed ground-tap point at the selected mobile angle');
      await p.touchscreen.tap(point.x,point.y);
      await p.waitForFunction(()=>{
        const s=__JUN_3D.getTownState();return s.junZ>2.64&&!s.walking&&Math.abs(s.junZ-s.targetZ)<.02;
      });
      rec.observed.groundTap=await state();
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
