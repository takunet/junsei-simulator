'use strict';
// Optional hosted capture; --verify-inputs never starts a browser. Every
// browser run uses an isolated offline context serving pinned HTML bytes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto'),{parseArgs}=require('node:util');
const {values:o}=parseArgs({options:{
  base:{type:'string'},'base-sha256':{type:'string'},
  candidate:{type:'string'},'candidate-sha256':{type:'string'},
  profile:{type:'string',default:'all'},output:{type:'string'},
  executable:{type:'string'},'verify-inputs':{type:'boolean'}
}});
const profiles={
  mobile:{viewport:{width:390,height:844},hasTouch:true,isMobile:true},
  desktop:{viewport:{width:1365,height:900},hasTouch:false,isMobile:false}
};
const poses={
  side:{targetX:-8.05,targetZ:4.45,yaw:2.12,zoom:.75,actorX:-10.82,actorZ:3.66,heading:-1.15},
  landing:{targetX:-9.12,targetZ:4.73,yaw:2.11,zoom:.45,actorX:-10.9,actorZ:3.11,heading:-1.15}
};
const target='http://localhost/?mode=free';
const sha=b=>createHash('sha256').update(b).digest('hex');
function load(tag){
  assert.ok(o[tag]&&/^[a-f0-9]{64}$/.test(o[tag+'-sha256']||''),'pin raw '+tag+' HTML SHA256');
  const file=path.resolve(o[tag]),bytes=fs.readFileSync(file);
  assert.equal(sha(bytes),o[tag+'-sha256'],'unexpected '+tag+' HTML bytes');
  assert.ok(bytes.length>1e6&&bytes.length<64*1024*1024,'standalone HTML must be bounded');
  for(const marker of ['titleNewGameBtn','wakeUpStartBtn','townEnterDoorBtn','getTownState','townRenderer.render(dt, now)'])
    assert.ok(bytes.includes(marker),'missing '+tag+' app marker '+marker);
  return {tag,file,sha256:sha(bytes),size:bytes.length,bytes};
}
assert.ok(o.profile==='all'||Object.hasOwn(profiles,o.profile),'bad profile');
const use=o.profile==='all'?Object.keys(profiles):[o.profile], builds=['base','candidate'].map(load);
assert.notEqual(builds[0].sha256,builds[1].sha256,'input builds must differ');
const inputs=builds.map(({bytes,...r})=>r);

// Installed only in the framing contexts, not the ordinary interaction run.
// Keep canvas clock at an identical frame during both captures. No save
// references, private input hooks or persistent timeline modifications.
function installFramer(){
  const native=window.requestAnimationFrame.bind(window), loops=new WeakMap();
  const driver=window.__aptShot={time:null,freeze:false,frames:0};
  window.requestAnimationFrame=(fn)=>{
    if(!loops.has(fn))loops.set(fn,fn.name==='loop'&&String(fn).includes('townRenderer.render(dt, now)'));
    if(!loops.get(fn))return native(fn);
    return native(now=>{
      driver.time=driver.time===null?now:driver.time+(driver.freeze?0:1000/60);
      driver.frames++;
      fn(driver.time);
    });
  };
}
function verifyFramer(){
  const q=[],window={requestAnimationFrame:f=>q.push(f)},vm=require('node:vm'),seen=[];
  vm.runInNewContext('('+installFramer.toString()+')()',{window});
  const townRenderer={render:(_dt,now)=>seen.push(now)};
  const loop=now=>{const dt=0;townRenderer.render(dt, now);};
  window.requestAnimationFrame(loop);q.shift()(100);
  window.requestAnimationFrame(loop);q.shift()(450);
  window.__aptShot.freeze=true;window.requestAnimationFrame(loop);q.shift()(660);
  window.requestAnimationFrame(n=>seen.push(n));q.shift()(804);
  assert.deepEqual(seen,[100,100+1000/60,100+1000/60,804]);
  assert.equal(window.__aptShot.frames,3);
}
if(o['verify-inputs']){
  verifyFramer();
  console.log(JSON.stringify({inputs,profiles:use,poses,fixtureClock:'PASS',browser:'not started'},null,2));
  process.exit(0);
}

const {chromium}=require('playwright');
const folder=path.resolve(o.output||'');
assert.ok(o.output,'set an empty --output folder');
fs.mkdirSync(folder,{recursive:true});assert.deepEqual(fs.readdirSync(folder),[],'will not overwrite captures');
const manifest={inputs,poses,ordinary:'fresh UI only; actual move, local locHome entrance, close to street',
  framing:'different fresh context; only renderer time, actor draw pose & camera state changed; original save timeline',
  published:false,runs:[],pairs:[]};
const write=()=>fs.writeFileSync(path.join(folder,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const state=p=>p.evaluate(()=>{
  const t=window.__JUN_3D.getTownState(),s=window.__JUN_CORE.getSave(),canvas=document.querySelector('#town3dCanvas');
  const rect=canvas.getBoundingClientRect(),clock=window.__JUN_TOWN_CLOCK.read(s);
  return {x:t.junX,z:t.junZ,heading:t.heading,yaw:t.camYaw,zoom:t.camZoom,
    smoothX:t.smoothX,smoothZ:t.smoothZ,clock:clock.label,day:s.day,slot:s.rpg.timeSlot,cash:s.walletYen,hp:s.rpg.hp,
    light:t.light,weather:t.weatherKey,webgl:canvas.dataset.townWebgl,dpr:devicePixelRatio,
    clockMin:s.clockMin,dimensions:[canvas.width,canvas.height,rect.width,rect.height],
    viewMVP:Array.from(t.lastMVP||[]),sceneTime:t.sceneryTime};
});
const moneyTime=s=>[s.day,s.slot,s.clock,s.clockMin,s.cash,s.hp];
async function run(browser,build,name,kind) {
  const r={build:build.tag,profile:name,kind,status:'failed',errors:[],blocked:[],shots:[]};
  manifest.runs.push(r);write();
  const ctx=await browser.newContext({...profiles[name],offline:true,serviceWorkers:'block',reducedMotion:'reduce',
    deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo',colorScheme:'dark'});
  try {
    let served=false;
    await ctx.route('**/*',route=>{
      const req=route.request();
      if(!served&&req.isNavigationRequest()&&req.method()==='GET'&&req.url()===target){
        served=true;return route.fulfill({status:200,body:build.bytes,contentType:'text/html; charset=utf-8'});
      }
      r.blocked.push(req.url());return route.abort();
    });
    if(kind==='camera')await ctx.addInitScript(installFramer);
    const p=await ctx.newPage();
    p.on('pageerror',e=>r.errors.push(e.message));
    p.on('crash',()=>r.errors.push('renderer crashed'));
    p.setDefaultTimeout(25000);
    const tap=sel=>name==='mobile'?p.locator(sel).tap():p.locator(sel).click();
    const town=()=>p.locator('#town3dCanvas[data-town-webgl="active"]').waitFor({state:'visible'});
    const room=()=>p.locator('#rpgSubView.open #homeCookingQuickBtn').waitFor({state:'visible'});
    const exit=async()=>{await tap('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'detached'});await town()};
    const savePng=async(label,exact)=>{
      const dir=path.join(folder,build.tag,name,kind);fs.mkdirSync(dir,{recursive:true});
      const file=path.join(dir,label+'.png'), before=await state(p);
      await p.screenshot({path:file,animations:'disabled',caret:'hide',scale:'css'});
      if(exact)assert.deepEqual(await state(p),before,'framing advanced during capture');
      r.shots.push({label,file:path.relative(folder,file),sha256:sha(fs.readFileSync(file)),state:before});
    };
    await p.goto(target,{waitUntil:'domcontentloaded'});
    await p.evaluate(()=>document.fonts.ready);
    await tap('#titleNewGameBtn');await tap('#wakeUpStartBtn');
    await room();await exit();
    const start=await state(p);
    assert.deepEqual([start.day,start.slot,start.clock,start.webgl,start.dpr],[1,0,'09:00','active',1],'expected unseeded morning 3D');
    if(kind==='ordinary'){
      const moved=()=>p.waitForFunction(([x,z])=>{
        const s=window.__JUN_3D.getTownState();
        return Math.hypot(s.junX-x,s.junZ-z)>.86;
      },[start.x,start.z]);
      // Walk physically toward the home from the live initial view. Map the
      // world vector onto the camera's current local controls.
      const dx=-7.50-start.x,dz=2.2-start.z,theta=start.yaw;
      const ux=Math.cos(theta)*dx+Math.sin(theta)*dz,uy=Math.cos(theta)*dz-Math.sin(theta)*dx;
      if(name==='mobile'){
        const joy=p.locator('#joyBase');await joy.waitFor({state:'visible'});
        const box=await joy.boundingBox(), x=box.x+box.width/2,y=box.y+box.height/2;
        const norm=Math.hypot(ux,uy)||1,cdp=await ctx.newCDPSession(p);
        try{
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+26*ux/norm,y:y+26*uy/norm}]});
          await moved();
        }finally{
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          await cdp.detach();
        }
      }else{
        const key=Math.abs(ux)>Math.abs(uy)?(ux>0?'ArrowRight':'ArrowLeft'):(uy>0?'ArrowDown':'ArrowUp');
        await p.keyboard.down(key);try{await moved()}finally{await p.keyboard.up(key)}
      }
      r.walk={input:name==='mobile'?'touch joystick':'arrow key',start,after:await state(p)};
      await savePng('normal-walk',false);
      // No teleport or test selector that invokes the destination handler:
      // require the contextual door action from proximity in the real town.
      const door='#townEnterDoorBtn.show[data-loc-id="locHome"]';
      await p.locator(door).waitFor({state:'visible'});await tap(door);await room();
      await exit();r.walk.returned=await state(p);
      assert.ok(Math.abs(r.walk.returned.x+7.5)<.06&&Math.abs(r.walk.returned.z-2.15)<.06,
        'original entry endpoint did not preserve its coordinates');
      for(const s of [r.walk.after,r.walk.returned])assert.deepEqual(moneyTime(s),moneyTime(start),'walk/entry changed finance or time');
      await savePng('ordinary-return',false);
    }else{
      await p.waitForFunction(()=>window.__aptShot.frames>=5);
      for(const [label,pose] of Object.entries(poses)){
        const frame=await p.evaluate(q=>{
          const s=window.__JUN_3D.getTownState();const driver=window.__aptShot;
          driver.freeze=true;
          Object.assign(s,{junX:q.actorX,junZ:q.actorZ,targetX:q.actorX,targetZ:q.actorZ,
            smoothX:q.targetX,smoothZ:q.targetZ,camYaw:q.yaw,camZoom:q.zoom,heading:q.heading,
            joyX:0,joyY:0,keyX:0,keyY:0,walkPhase:0,walking:false,onArrive:null,
            time:0,sceneryTime:0,trainX:-28,nearestBldg:null});
          s.cars.forEach((c,i)=>{c.pos=[-12,10,-11][i]});
          s.npcs.forEach((n,i)=>{n.pos=[-8,7,-7,8][i]});
          return driver.frames;
        },pose);
        await p.waitForFunction(n=>window.__aptShot.frames>=n+2,frame);
        const actual=await state(p);
        assert.deepEqual(moneyTime(actual),moneyTime(start),'only the camera/actor draw state is allowed to differ');
        assert.deepEqual([actual.smoothX,actual.smoothZ,actual.yaw,actual.zoom,actual.sceneTime,actual.webgl],
          [pose.targetX,pose.targetZ,pose.yaw,pose.zoom,0,'active']);
        await savePng(label,true);
      }
    }
    assert.deepEqual(r.errors,[]);
    r.status='passed';
  }catch(e){r.error=e.stack||String(e);process.exitCode=1}
  finally{await ctx.close();write();}
  console.log(r.status,build.tag,name,kind,r.error||'');
  return r;
}
(async()=>{
  let b;
  try{
    const launch={headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']};
    if(o.executable)launch.executablePath=path.resolve(o.executable);
    b=await chromium.launch(launch);manifest.chromium=b.version();write();
    for(const profile of use){
      for(const v of builds)await run(b,v,profile,'ordinary');
      const pair=[];
      for(const v of builds)pair.push(await run(b,v,profile,'camera'));
      const comparison={profile,status:'failed'};
      try{
        assert.ok(pair.every(r=>r.status==='passed'&&r.shots.length===2),'missing close angles');
        assert.deepEqual(pair[0].shots.map(s=>s.state),pair[1].shots.map(s=>s.state),'compare different camera/time/lighting/resolution');
        assert.ok(pair[0].shots.some((s,i)=>s.sha256!==pair[1].shots[i].sha256),'geometry not visible in either view');
        comparison.status='matched-conditions';comparison.files=pair.map(r=>r.shots.map(s=>s.file));
      }catch(e){comparison.error=e.message;process.exitCode=1}
      manifest.pairs.push(comparison);write();
    }
  }catch(e){console.error(e);process.exitCode=1}
  finally{await b?.close()}
})();
