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
  day:       { day:1,  slot:1, clock:'13:00', sinceWake:240, weather:'clear' },
  sunset:    { day:1,  slot:2, clock:'17:00', sinceWake:480, weather:'clear' },
  night:     { day:1,  slot:3, clock:'21:00', sinceWake:720, weather:'clear' },
  'rain-night': { day:49, slot:3, clock:'21:00', sinceWake:720, weather:'rain' }
};
const PLACES = {
  'home-street': {x:-5.28,z:3.34,yaw:0,zoom:.87, heading:Math.PI, repair:[-5.9,2.11]},
  'station-approach': {x:0,z:-6.1,yaw:0,zoom:.90, heading:Math.PI, repair:[.8,-4.91]}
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
if(opts['verify-inputs']) {
  console.log(JSON.stringify({...ready,browser:'not started'},null,2));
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
    // Fixture contexts only. Drive just the actual stock town frame loop at 60 Hz,
    // independent of hosted software GL timing, and then pause its scenery on command.
    // Ordinary verification below has no init script and changes no state directly.
    if(fixture) await context.addInitScript(()=>{
      const nativeRaf=window.requestAnimationFrame.bind(window);
      const driver={frames:0,paused:false,time:null};
      window.__roadCaptureDriver=driver;
      const frames=new WeakMap();
      window.requestAnimationFrame=callback=>{
        if(!frames.has(callback)) frames.set(callback,callback.name==='loop'&&
          Function.prototype.toString.call(callback).includes('townRenderer.render(dt, now)'));
        if(!frames.get(callback))return nativeRaf(callback);
        return nativeRaf(now=>{
          driver.time=driver.time===null?now:driver.time+(driver.paused?0:1000/60);
          driver.frames++;
          callback(driver.time);
        });
      };
    });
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
  const start=(await regularState(page)).town;
  const walked=()=>page.waitForFunction(([x,z])=>{
    const t=window.__JUN_3D.getTownState();
    return Math.hypot(t.junX-x,t.junZ-z)>.60;
  },start);
  if(profile==='mobile') {
    const joy=page.locator('#joyBase');
    await joy.waitFor({state:'visible'});
    const box=await joy.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    const cdp=await context.newCDPSession(page);
    try {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-26}]});
      await walked();
    } finally {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await cdp.detach();
    }
  } else {
    await page.keyboard.down('ArrowUp');
    try { await walked(); } finally { await page.keyboard.up('ArrowUp'); }
    const spot=await page.locator('#town3dCanvas').evaluate(canvas=>{
      const rect=canvas.getBoundingClientRect();
      for(const ry of [.35,.47,.56,.26])for(const rx of [.20,.34,.67,.82]){
        const x=rect.left+rect.width*rx,y=rect.top+rect.height*ry;
        if(document.elementFromPoint(x,y)===canvas)return {x,y};
      }
      return null;
    });
    assert.ok(spot,'No unobstructed outdoor canvas for mouse wheel');
    await page.mouse.move(spot.x,spot.y);
    const {zoom}=await regularState(page);
    await page.mouse.wheel(0,-75);
    await page.waitForFunction(prior=>window.__JUN_3D.getTownState().camZoom<prior,zoom);
  }
  const afterWalk=await regularState(page);
  await hit('navWarpBtn');await hit('locQuay');await visible('#quayFishing');await close();
  const atQuay=await regularState(page);
  assert.ok(atQuay.town[1]<-8,'Quay return must be at the shore, not the home spawn');
  await hit('navWarpBtn');await hit('locHome');await visible('#homeCookingQuickBtn');await close();
  const atHome=await regularState(page);
  assert.ok(atHome.town[0]<-3&&atHome.town[1]>1,'Home return must arrive on the uphill side');
  const finance=({mode,day,slot,clock,wallet,hp,cabinetClock})=>({mode,day,slot,clock,wallet,hp,cabinetClock});
  for(const s of [afterWalk,atQuay,atHome])
    assert.deepEqual(finance(s),finance(begin),'walking or ordinary travel changed time, money or HP');
  result.normal={begin,afterWalk,atQuay,atHome,input:profile==='mobile'?'real touch joystick':'arrow key plus wheel'};
}
const rendered=page=>page.evaluate(()=>{
  const s=window.__JUN_CORE.getSave(),t=window.__JUN_3D.getTownState();
  const c=document.querySelector('#town3dCanvas'),r=c.getBoundingClientRect();
  return {day:s.day,slot:t.timeSlot,clock:window.__JUN_TOWN_CLOCK.read(s).label,
    cabinetClock:s.clockMin,wallet:s.walletYen,season:t.season,weather:c.dataset.townWeather,
    webgl:c.dataset.townWebgl,look:[t.smoothX,t.smoothZ,t.camYaw,t.camZoom],light:t.light,
    sceneryTime:t.sceneryTime,dpr:devicePixelRatio,backing:[c.width,c.height],
    rect:[r.x,r.y,r.width,r.height],viewport:[innerWidth,innerHeight]};
});
async function capture({page,close},condition,result,dir) {
  const wx=CONDITIONS[condition];
  const storage=()=>page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
  const initialStorage=await storage();
  // Only the in-memory save of this fresh offline screenshot context gets a date.
  // Seed while the starting home panel is open so ordinary close renders matching HUD.
  await page.evaluate(wx=>{
    const s=window.__JUN_CORE.getSave();
    const calendar=window.__JUN_LIFE_CALENDAR.weather(wx.day);
    if(calendar.id!==wx.weather)throw new Error('Unexpected fixture weather: '+calendar.id);
    s.day=wx.day;
    s.rpg.timeSlot=wx.slot;
    s.rpg.townClockAt=(wx.day-1)*1440+wx.sinceWake;
  },wx);
  await close();
  await page.waitForFunction(()=>window.__roadCaptureDriver.frames>=3);
  const hud=await page.locator('#rpgDayBadge').textContent();
  assert.ok(hud.includes(wx.clock),'Town time badge did not update: '+hud);
  await page.evaluate(()=>{window.__roadCaptureDriver.paused=true;});
  for(const [name,p] of Object.entries(PLACES)){
    const frame=await page.evaluate(({x,z,yaw,zoom,heading})=>{
      const t=window.__JUN_3D.getTownState();
      Object.assign(t,{junX:x,junZ:z,targetX:x,targetZ:z,smoothX:x,smoothZ:z,camYaw:yaw,camZoom:zoom,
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
  // Check without ever including storage values in diagnostics or the manifest.
  assert.ok((await storage())===initialStorage,'fixture comparison must not write localStorage');
}

async function main() {
  assert.ok(opts.output,'Specify a new empty --output directory');
  const output=path.resolve(opts.output);
  fs.mkdirSync(output,{recursive:true});
  assert.deepEqual(fs.readdirSync(output),[],'Output must be empty; no overwriting visual evidence');
  const manifest={...ready,scope:SCOPE,scenario:CONDITIONS,startedAt:new Date().toISOString(),
    note:'normal uses only UI; capture uses synthetic in-memory date and camera in separate offline contexts',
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
      for(const build of builds)await record(browser,build,profile,null);
      for(const condition of conditions){
        const pair=[];
        for(const build of builds)pair.push(await record(browser,build,profile,condition));
        const comparison={profile,condition,status:'failed'};
        try {
          assert.ok(pair.every(r=>r.status==='passed'&&r.screens.length===Object.keys(PLACES).length),'missing pair');
          assert.deepEqual(pair[1].screens.map(s=>s.state),pair[0].screens.map(s=>s.state),
            'before/after changed view, light, timing or resolution');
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
