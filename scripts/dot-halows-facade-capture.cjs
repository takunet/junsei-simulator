'use strict';
// Private A/B capture. Route one exact local HTML document; no live navigation or persistent profile.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const TARGET = 'http://localhost/?mode=free';
const PROFILES = {
  mobile: { viewport: {width:390,height:844}, hasTouch:true, isMobile:true },
  desktop: { viewport: {width:1365,height:900}, hasTouch:false, isMobile:false }
};
const SCOPE = { locale:'ja-JP', timezoneId:'Asia/Tokyo', offline:true, serviceWorkers:'block',
  deviceScaleFactor:1, reducedMotion:'reduce', colorScheme:'dark', acceptDownloads:false };
// Day 49 is rain in the game's own deterministic winter calendar, not a weather override.
const CONDITIONS = {
  day:   { day:1, slot:1, clock:'13:00', sinceWake:240, weather:'clear' },
  night: { day:1, slot:3, clock:'21:00', sinceWake:720, weather:'clear' }
};
const PLACES = {
  approach: {x:7.32,z:3.70,yaw:2.74,zoom:.76,heading:2.8,actorX:6.62,actorZ:1.82},
  details:  {x:7.23,z:3.22,yaw:2.68,zoom:.53,heading:2.8,actorX:6.32,actorZ:1.71}
};
const { values: opts } = parseArgs({options:{
  base:{type:'string'}, 'base-blob':{type:'string'}, candidate:{type:'string'}, 'candidate-blob':{type:'string'},
  output:{type:'string'}, executable:{type:'string'},
  profile:{type:'string',default:'all'}, condition:{type:'string',default:'all'},
  'verify-inputs':{type:'boolean'}
}});
function choose(option, table) {
  const one=opts[option];
  assert.ok(one==='all'||Object.hasOwn(table,one),'Unknown --'+option+': '+one);
  return one==='all'?Object.keys(table):[one];
}
const profiles=choose('profile',PROFILES), conditions=choose('condition',CONDITIONS);
function load(tag) {
  const input=opts[tag], blob=opts[tag+'-blob']?.toLowerCase();
  assert.ok(input&&/^[0-9a-f]{40}$/.test(blob||''),'Supply --'+tag+' and its 40-hex --'+tag+'-blob');
  const file=path.resolve(input), bytes=fs.readFileSync(file);
  assert.ok(bytes.length>0&&bytes.length<=64*1024*1024,'Expected a standalone HTML build under 64 MiB');
  const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(actual,blob,tag+' bytes do not match the supplied Git blob');
  for(const marker of ['titleNewGameBtn','town3dCanvas','getTownState','__JUN_TOWN_CLOCK'])
    assert.ok(bytes.includes(Buffer.from(marker)),tag+' missing app marker '+marker);
  return {tag,file,blob,size:bytes.length,bytes,sha256:createHash('sha256').update(bytes).digest('hex')};
}
const builds=['base','candidate'].map(load);
assert.notEqual(builds[0].blob,builds[1].blob,'Before and after must be distinct HTML');
const inputs=builds.map(({bytes,...summary})=>summary);
const ready={inputs,profiles,conditions,places:PLACES};
// These functions are passed to Playwright by value and have no module-scope dependencies.
function installCaptureDriver() {
  const nativeRaf=window.requestAnimationFrame.bind(window);
  const driver={
    frames:0, paused:false, time:null, view:null,
    prepare(wx,save) {
      // No alias with live saveData: saving during this scenario must still write 09:00.
      const view=structuredClone(save);
      view.day=wx.day;
      view.rpg.timeSlot=wx.slot;
      view.rpg.townClockAt=(wx.day-1)*1440+wx.sinceWake;
      this.view=view;
    },
    withView(callback) {
      if(!this.view)return callback();
      const core=window.__JUN_CORE, liveGetter=core.getSave, view=this.view;
      core.getSave=()=>view;
      // Only synchronous rendering can access the scene date. No timers, event-loop wait,
      // saveData replacement, storage interception or writes through the fixture.
      try{return callback();}
      finally{core.getSave=liveGetter;}
    }
  };
  window.__roadCaptureDriver=driver;
  const frames=new WeakMap();
  window.requestAnimationFrame=callback=>{
    if(!frames.has(callback))frames.set(callback,callback.name==='loop'&&
      Function.prototype.toString.call(callback).includes('townRenderer.render(dt, now)'));
    if(!frames.get(callback))return nativeRaf(callback);
    return nativeRaf(now=>{
      driver.time=driver.time===null?now:driver.time+(driver.paused?0:1000/60);
      driver.frames++;
      driver.withView(()=>callback(driver.time));
    });
  };
}
function verifyDriverWithoutBrowser() {
  const pending=[];
  const save={day:1,walletYen:30000,rpg:{timeSlot:0,townClockAt:0}};
  let persisted=null;
  const core={getSave:()=>save,persist:()=>{persisted=JSON.parse(JSON.stringify(save));}};
  const window={__JUN_CORE:core,requestAnimationFrame:callback=>pending.push(callback)};
  const context=require('node:vm').createContext({window,structuredClone});
  require('node:vm').runInContext('('+installCaptureDriver.toString()+')()',context);
  const d=window.__roadCaptureDriver, originalGetter=core.getSave;
  d.prepare({day:49,slot:3,sinceWake:720},save);
  assert.equal(d.view.day,49);
  assert.equal(d.view.rpg.townClockAt,69840);
  assert.notEqual(d.view,save);
  assert.notEqual(d.view.rpg,save.rpg);
  const townRenderer={render:(_dt,now)=>{
    assert.equal(now,100);
    assert.equal(core.getSave().day,49);
    assert.equal(core.getSave().rpg.timeSlot,3);
    core.persist(); // Models the real lexical save path even when the renderer owns getSave.
  }};
  const loop=now=>{const dt=0;townRenderer.render(dt, now);};
  window.requestAnimationFrame(loop);
  pending.shift()(100);
  assert.equal(d.frames,1);
  assert.equal(core.getSave,originalGetter);
  window.requestAnimationFrame(now=>{
    assert.equal(now,117);
    assert.equal(core.getSave().day,1);
  });
  pending.shift()(117);
  assert.throws(()=>d.withView(()=>{throw new Error('render exception');}),/render exception/);
  assert.equal(core.getSave,originalGetter);
  assert.deepEqual(persisted,save);
}

if(opts['verify-inputs']) {
  verifyDriverWithoutBrowser();
  console.log(JSON.stringify({...ready,captureDriver:'isolated view verified',browser:'not started'},null,2));
  process.exit(0);
}

const { chromium } = require('playwright');
const launch={headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']};
if(opts.executable)launch.executablePath=path.resolve(opts.executable);

async function open(browser, build, profile, fixture, result, work) {
  const context=await browser.newContext({...SCOPE,...PROFILES[profile]});
  const page=await context.newPage();
  const tap=PROFILES[profile].hasTouch;
  let served=false;
  try {
    await context.route('**/*',route=>{
      const request=route.request();
      if(!served&&request.isNavigationRequest()&&request.method()==='GET'&&request.url()===TARGET){
        served=true;
        return route.fulfill({status:200,body:build.bytes,contentType:'text/html; charset=utf-8'});
      }
      result.blocked.push(request.url());
      return route.abort();
    });
    // No init script, renderer override, storage inspection or seeding in an ordinary run.
    if(fixture)await context.addInitScript(installCaptureDriver);
    page.setDefaultTimeout(24000);
    page.on('pageerror',e=>result.errors.push(e.message));
    page.on('crash',()=>result.errors.push('page crashed'));
    const hit=id=>tap?page.locator('#'+id).tap():page.locator('#'+id).click();
    const visible=selector=>page.locator(selector).waitFor({state:'visible'});
    const town=()=>visible('#town3dCanvas[data-town-webgl="active"]');
    const close=async()=>{
      await hit('subViewBackBtn');
      await page.locator('#rpgSubView.open').waitFor({state:'detached'});
      await town();
    };
    await page.goto(TARGET,{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>document.fonts.ready);
    await visible('#modeFreeLink[aria-current="page"]');
    await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
    await visible('#homeCookingQuickBtn');
    await work({page,context,hit,visible,close});
    assert.deepEqual(result.errors,[],'Uncaught app errors');
  } finally { await context.close(); }
}

// Read-only instrumentation, after real desktop/touch input in an unseeded profile.
const regularState=page=>page.evaluate(()=>{
  const {mode,getSave}=window.__JUN_CORE;
  const s=getSave(), t=window.__JUN_3D.getTownState();
  const stamp=window.__JUN_TOWN_CLOCK.read(s);
  return {mode,day:s.day,slot:s.rpg.timeSlot,clock:stamp.label,wallet:s.walletYen,hp:s.rpg.hp,
    cabinetClock:s.clockMin, town:[t.junX,t.junZ], yaw:t.camYaw, zoom:t.camZoom};
});
async function normal({page,context,hit,visible,close},profile,result) {
  const begin=await regularState(page);
  assert.deepEqual([begin.mode,begin.day,begin.slot,begin.clock],['free',1,0,'09:00']);
  await close();
  const start=await regularState(page);
  const touch=profile==='mobile';
  const cdp=touch?await context.newCDPSession(page):null;
  const controls=touch?page.locator('#joyBase'):null;
  if(touch)await controls.waitFor({state:'visible'});
  async function moveTo(target){
    for(let leg=0;leg<26;leg++){
      const before=await regularState(page), [x,z]=before.town;
      const dx=target[0]-x,dz=target[1]-z,distance=Math.hypot(dx,dz);
      if(distance<.55)return;
      const c=Math.cos(before.yaw),s=Math.sin(before.yaw);
      const ux=c*dx+s*dz,uy=c*dz-s*dx;
      const moved=()=>page.waitForFunction(([x,z,goal])=>{
        const t=window.__JUN_3D.getTownState();
        return Math.hypot(t.junX-goal[0],t.junZ-goal[1])<.46
          || Math.hypot(t.junX-x,t.junZ-z)>.86;
      },[x,z,target],{timeout:7000});
      if(touch){
        const box=await controls.boundingBox(), px=box.x+box.width/2,py=box.y+box.height/2;
        try{
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px,y:py}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:
            [{x:px+26*ux/distance,y:py+26*uy/distance}]});
          await moved();
        }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
      }else{
        const key=Math.abs(ux)>Math.abs(uy)?(ux>0?'ArrowRight':'ArrowLeft'):(uy>0?'ArrowDown':'ArrowUp');
        await page.keyboard.down(key);
        try{await moved();}finally{await page.keyboard.up(key);}
      }
    }
    throw new Error('Could not reach the entrance lane through ordinary input: '+target);
  }
  try{
    await moveTo([start.town[0],1.93]);
    await moveTo([6.56,1.93]);
  }finally{await cdp?.detach();}
  const near=await regularState(page);
  const door=page.locator('#townEnterDoorBtn.show[data-loc-id="locHalows"]');
  await door.waitFor({state:'visible'});
  if(touch)await door.tap();else await door.click();
  await visible('#rpgSubView.open #junMarketCanvas');
  assert.equal((await page.locator('#junMarketHere').textContent()).trim(),'入口');
  const inMarket=await regularState(page);
  const produce=page.locator('.jun-market-places [data-station="produce"]');
  if(touch)await produce.tap();else await produce.click();
  await visible('#junMarketPanel');
  const products=(await page.locator('#junMarketPanel').textContent()).replace(/\s+/g,' ');
  assert.match(products,/瀬戸田レモン/);
  assert.match(products,/¥150/);
  assert.match(products,/わけぎ/);
  assert.match(products,/¥110/);
  await close();
  const after=await regularState(page);
  assert.ok(Math.abs(after.town[0]-7.5)<.04&&Math.abs(after.town[1]-2.05)<.04,'original Halows exit moved');
  const finance=({mode,day,slot,clock,wallet,hp,cabinetClock})=>({mode,day,slot,clock,wallet,hp,cabinetClock});
  for(const data of [start,near,inMarket,after])assert.deepEqual(finance(data),finance(begin),'walk/visit changed balance, HP or time without a purchase');
  result.normal={begin,start,near,inMarket,after,products,input:touch?'real touch joystick':'arrow keys'};
}
const rendered=page=>page.evaluate(()=>{
  const s=window.__roadCaptureDriver.view,t=window.__JUN_3D.getTownState();
  const c=document.querySelector('#town3dCanvas'),r=c.getBoundingClientRect();
  return {day:s.day,slot:t.timeSlot,clock:window.__JUN_TOWN_CLOCK.read(s).label,
    cabinetClock:s.clockMin,wallet:s.walletYen,season:t.season,weather:c.dataset.townWeather,
    webgl:c.dataset.townWebgl,look:[t.smoothX,t.smoothZ,t.camYaw,t.camZoom],light:t.light,
    sceneryTime:t.sceneryTime,dpr:devicePixelRatio,backing:[c.width,c.height],
    rect:[r.x,r.y,r.width,r.height],viewport:[innerWidth,innerHeight]};
});
async function capture({page,close},condition,result,dir) {
  const wx=CONDITIONS[condition];
  await close(); // Real UI takes us outside; the true save stays at DAY 1 / 09:00.
  const trueClock=await page.evaluate(wx=>{
    const core=window.__JUN_CORE, live=core.getSave(), driver=window.__roadCaptureDriver;
    const calendar=window.__JUN_LIFE_CALENDAR.weather(wx.day);
    if(calendar.id!==wx.weather)throw new Error('Unexpected fixture weather: '+calendar.id);
    driver.prepare(wx,live);
    driver.withView(()=>window.__JUN_RPG.renderHub()); // Stock HUD, using the same isolated view.
    if(core.getSave()!==live)throw new Error('Fixture replaced live save');
    const clock=window.__JUN_TOWN_CLOCK.read(live);
    return [clock.day,clock.slot,clock.label,clock.stamp,live.clockMin];
  },wx);
  assert.deepEqual(trueClock,[1,0,'09:00',0,540],'camera fixture modified the live timeline');
  await page.waitForFunction(wx=>{
    const t=window.__JUN_3D.getTownState();
    const c=document.querySelector('#town3dCanvas');
    return window.__roadCaptureDriver.frames>=3&&t.timeSlot===wx.slot&&c.dataset.townWeather===wx.weather;
  },wx);
  const hud=await page.locator('#rpgDayBadge').textContent();
  assert.ok(hud.includes('DAY '+wx.day+'　')&&hud.includes(wx.clock),'Fixture HUD did not update: '+hud);
  await page.evaluate(()=>{window.__roadCaptureDriver.paused=true;});
  for(const [name,p] of Object.entries(PLACES)){
    const frame=await page.evaluate(({x,z,yaw,zoom,heading,actorX,actorZ})=>{
      const t=window.__JUN_3D.getTownState();
      Object.assign(t,{junX:actorX,junZ:actorZ,targetX:actorX,targetZ:actorZ,smoothX:x,smoothZ:z,camYaw:yaw,camZoom:zoom,
        heading,joyX:0,joyY:0,keyX:0,keyY:0,walking:false,onArrive:null,walkPhase:0,
        time:0,sceneryTime:0,trainX:-28,nearestBldg:null});
      // Match engine spawn for traffic/pedestrians, while leaving calendar NPCs to the real game.
      t.cars.forEach((car,i)=>{car.pos=[-12,10,-11][i];});
      t.npcs.forEach((person,i)=>{person.pos=[-8,7,-7,8][i];});
      return window.__roadCaptureDriver.frames;
    },p);
    await page.waitForFunction(f=>window.__roadCaptureDriver.frames>=f+2,frame);
    const state=await rendered(page);
    assert.deepEqual([state.day,state.slot,state.clock,state.weather,state.webgl,state.dpr,state.sceneryTime],
      [wx.day,wx.slot,wx.clock,wx.weather,'active',1,0],name+' fixture or WebGL state differs');
    assert.deepEqual(state.look,[p.x,p.z,p.yaw,p.zoom]);
    assert.equal(state.cabinetClock,540,'fixture must not move the separate cabinet clock');
    assert.ok(state.rect[2]>200&&state.rect[3]>200,'town canvas not actually visible');
    const file=path.join(dir,name+'.png');
    await page.screenshot({path:file,animations:'disabled',caret:'hide',scale:'css'});
    assert.deepEqual(await rendered(page),state,'scene moved during a comparison capture');
    result.screens.push({name,file,state,sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')});
  }
  // Deliberately exercise the same normal autosave while the fixture is armed.
  // It may update bookkeeping timestamps; it must never serialize the scene clock.
  assert.equal(await page.evaluate(()=>window.__JUN_CORE.persist(false)),true,'normal persistence unavailable');
  const proof=await page.evaluate(async()=>{
    const key='junchan_gamble_rpg_v7::free_life_v1', backup=key+'::backup';
    const prefix='__JUN_PROFILES_V1__:';
    const clockOf=save=>{
      if(!save)return null;
      const c=window.__JUN_TOWN_CLOCK.read(save);
      return c?[c.day,c.slot,c.label,c.stamp,save.clockMin]:null;
    };
    const fromJson=raw=>raw==null?null:clockOf(JSON.parse(raw));
    const fromStorage=store=>[key,backup].map(k=>fromJson(store.getItem(k)));
    const windowSaves=window.name.startsWith(prefix)?JSON.parse(window.name.slice(prefix.length)).free:null;
    // Chrome's existing save database is read-only here, without creating another store.
    const idb=await new Promise((resolve,reject)=>{
      const op=indexedDB.open('JunchanAutoSaveDB',1);
      op.onupgradeneeded=()=>op.transaction.abort();
      op.onerror=()=>reject(Error('Unable to inspect the autosave database'));
      op.onblocked=()=>reject(Error('Autosave database is blocked'));
      op.onsuccess=()=>{
        const db=op.result, tx=db.transaction('saves','readonly'), store=tx.objectStore('saves');
        const requests=[store.get(key),store.get(backup)];
        tx.onabort=tx.onerror=()=>{db.close();reject(Error('Autosave transaction read failed'));};
        tx.oncomplete=()=>{db.close();try{resolve(requests.map(req=>fromJson(req.result)));}catch(e){reject(e);}};
      };
    });
    return {live:clockOf(window.__JUN_CORE.getSave()),local:fromStorage(localStorage),
      session:fromStorage(sessionStorage),windowName:windowSaves?[fromJson(windowSaves.latest),fromJson(windowSaves.backup)]:[],idb};
  });
  assert.deepEqual(proof.live,trueClock,'live save date advanced during visual capture');
  for(const [medium,clocks] of Object.entries(proof)){
    if(medium==='live')continue;
    assert.deepEqual(clocks[0],trueClock,'Primary autosave must use the live clock: '+medium);
    if(clocks[1]!=null)assert.deepEqual(clocks[1],trueClock,'Backup autosave must use the live clock: '+medium);
  }
  result.saveProof={clock:proof.live,media:Object.keys(proof).filter(k=>k!=='live')};
}

async function main() {
  assert.ok(opts.output,'Specify a new empty --output directory');
  const output=path.resolve(opts.output);
  fs.mkdirSync(output,{recursive:true});
  assert.deepEqual(fs.readdirSync(output),[],'Output must be empty; no overwriting visual evidence');
  const manifest={...ready,scope:SCOPE,scenario:CONDITIONS,startedAt:new Date().toISOString(),
    note:'normal uses only UI; capture uses a cloned date for rendering while real autosaves still write 09:00',
    runs:[],comparisons:[]};
  const write=()=>fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  const record=async(browser,build,profile,condition)=>{
    const result={variant:build.tag,profile,condition:condition||null,screens:[],blocked:[],errors:[],status:'failed'};
    manifest.runs.push(result);
    try {
      const dir=condition&&path.join(output,build.tag,profile,condition);
      if(dir)fs.mkdirSync(dir,{recursive:true});
      await open(browser,build,profile,!!condition,result,
        session=>condition?capture(session,condition,result,dir):normal(session,profile,result));
      result.status='passed';
    } catch(error) { result.error=String(error.stack||error);process.exitCode=1; }
    finally{ write(); }
    console.log(result.status,build.tag,profile,condition||'normal',result.screens.length,result.error||'');
    return result;
  };
  let browser;
  try {
    write();browser=await chromium.launch(launch);
    manifest.chromium=browser.version();
    for(const profile of profiles){
      const ordinary=[];
      for(const build of builds)ordinary.push(await record(browser,build,profile,null));
      if(ordinary.every(item=>item.status==='passed')){
        const a=ordinary[0].normal,b=ordinary[1].normal;
        assert.deepEqual({position:a.after.town,products:a.products},{position:b.after.town,products:b.products},'same door/price panel differed between builds');
      }
      for(const condition of conditions){
        const pair=[];
        for(const build of builds)pair.push(await record(browser,build,profile,condition));
        const comparison={profile,condition,status:'failed'};
        try {
          assert.ok(pair.every(r=>r.status==='passed'&&r.screens.length===Object.keys(PLACES).length),'missing pair');
          assert.deepEqual(pair[1].screens.map(s=>s.state),pair[0].screens.map(s=>s.state),
            'before/after changed view, light, timing or resolution');
          assert.ok(pair[0].screens.some((s,i)=>s.sha256!==pair[1].screens[i].sha256),'neither matched view has a visible change');
          comparison.status='matched-conditions';
          comparison.files=pair.map(r=>r.screens.map(s=>path.relative(output,s.file)));
          comparison.identicalPng=pair[0].screens.filter((s,i)=>s.sha256===pair[1].screens[i].sha256).map(s=>s.name);
        } catch(error) { comparison.error=String(error.message);process.exitCode=1; }
        manifest.comparisons.push(comparison);write();
      }
    }
  } catch(error) { manifest.runnerError=String(error.stack||error);process.exitCode=1; }
  finally {
    if(browser)await browser.close();
    manifest.endedAt=new Date().toISOString();write();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
