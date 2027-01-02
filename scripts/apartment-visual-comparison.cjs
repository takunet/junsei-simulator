'use strict';
const waitForSaveCore=require('./save-admission-ready.cjs');
// Private visual capture harness. No browser installation, live website, or game source edits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const HOST = 'http://localhost';
const PROFILES = {
  mobile: {width:390,height:844,touch:true},
  desktop: {width:1365,height:900,touch:false}
};
const SCENES = ['title','home','coast','market','ferry','fireworks'];
const SCOPE = {locale:'ja-JP',timezoneId:'Asia/Tokyo',deviceScaleFactor:1,colorScheme:'dark',
  reducedMotion:'reduce',serviceWorkers:'block',offline:true,acceptDownloads:false};
const FIREWORKS = {version:5,gameMode:'free',day:195,walletYen:30000,lifeSavings:0,
  settings:{sound:false,ambience:false,bgm:false,flashLevel:'max'},
  rpg:{career:'student',timeSlot:3,hp:82,prologueSeen:true,diary:[]}};
const SAVE_KEY = 'junchan_gamble_rpg_v7::free_life_v1';
const argv = process.argv.slice(2);
const flags = new Map();
const allowed = new Set(['base','base-blob','candidate','candidate-blob','output','profile','scene','executable','verify-inputs']);
while (argv.length) {
  const key=argv.shift().replace(/^--/,'');
  assert.ok(allowed.has(key)&&!flags.has(key),'Unknown/duplicate option: '+key);
  if (key==='verify-inputs') flags.set(key,true);
  else { const val=argv.shift(); assert.ok(val&&!val.startsWith('--'),'Missing value: '+key); flags.set(key,val); }
}
const val = k => flags.get(k);
const profile = val('profile') || 'all', scene = val('scene') || 'all';
assert.ok(profile==='all'||Object.hasOwn(PROFILES,profile),'profile: mobile/desktop/all');
assert.ok(scene==='all'||SCENES.includes(scene),'scene: '+SCENES.join('/')+'/all');
const chosenProfiles=profile==='all'?Object.keys(PROFILES):[profile];
const chosenScenes=scene==='all'?SCENES:[scene];
const out=path.resolve(val('output')||'visual-captures');

function load(tag) {
  const input=val(tag), want=val(tag+'-blob');
  if (tag==='candidate'&&!input&&!want) return null;
  assert.ok(input&&/^[0-9a-f]{40}$/i.test(want||''),'Supply --'+tag+' and --'+tag+'-blob (Git blob, not commit SHA)');
  const file=path.resolve(input), bytes=fs.readFileSync(file);
  assert.ok(bytes.length<=64*1024*1024,'Expected standalone HTML under 64 MiB');
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,want.toLowerCase(),tag+' HTML Git blob (refusing unpinned input)');
  assert.ok(bytes.includes(Buffer.from('titleNewGameBtn'))&&bytes.includes(Buffer.from('__JUN_CORE')),'Missing gameplay markers');
  return {tag,file,bytes,blob,sha256:createHash('sha256').update(bytes).digest('hex')};
}
const variants=[load('base'),load('candidate')].filter(Boolean);
const { chromium }=val('verify-inputs')?{}:require('playwright');
const launch={headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']};
if(val('executable')) launch.executablePath=path.resolve(val('executable'));

async function run(browser,built,profileName,place,dir) {
  const spec=PROFILES[profileName], {width,height}=spec;
  const ctx=await browser.newContext({...SCOPE,viewport:{width,height},hasTouch:spec.touch});
  const result={variant:built.tag,profile:profileName,scene:place,status:'failed',screens:[],blocked:[],pageErrors:[]};
  let granted=false;
  const target=HOST+'/?mode=free';
  try {
    // Fail closed: serve only the exact top-level HTML bytes. No localhost daemon,
    // credentials, persistent profiles, service worker, import, or external fetches.
    await ctx.route('**/*',r=>{
      const req=r.request();
      if(!granted&&req.isNavigationRequest()&&req.method()==='GET'&&req.url()===target) {
        granted=true;
        return r.fulfill({status:200,body:built.bytes,contentType:'text/html; charset=utf-8'});
      }
      result.blocked.push(req.url());return r.abort();
    });
    if(place==='fireworks')await ctx.addInitScript(({url,key,fixture})=>{
      if(location.href===url&&window===window.top&&!localStorage.getItem(key)){
        localStorage.setItem(key,JSON.stringify(fixture));
      }
    },{url:target,key:SAVE_KEY,fixture:FIREWORKS});
    const p=await ctx.newPage();
    p.setDefaultTimeout(20000);
    p.on('pageerror',e=>result.pageErrors.push(e.message));
    p.on('crash',()=>result.pageErrors.push('page crashed'));
    const q=id=>p.locator('#'+id);
    const tap=loc=>spec.touch?loc.tap():loc.click();
    const hit=id=>tap(q(id));
    const visible=selector=>p.locator(selector).waitFor({state:'visible'});
    const close=async()=>{await hit('subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'detached'});};
    const warp=async id=>{await hit('navWarpBtn');await hit(id);};
    const paint=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
    const top=()=>p.locator('#subViewBody').evaluate(e=>{e.scrollTop=0;});
    const snapshot=()=>p.evaluate(()=>{
      const c=window.__JUN_CORE,s=c?.getSave(),t=window.__JUN_3D?.getTownState?.();
      const cal=window.__JUN_PORT?.calendar?.(s?.day);
      return {mode:c?.mode,day:s?.day,slot:s?.rpg?.timeSlot,clock:s?.clockMin,wallet:s?.walletYen,
        weather:cal?.weatherKey||cal?.weatherLabel||cal?.weather,room:document.querySelector('#rpgSubView.open .sub-title')?.textContent,
        town:t&&[t.junX,t.junZ,t.camYaw,t.camZoom],townWebgl:document.querySelector('#town3dCanvas')?.dataset.townWebgl};
    });
    const shot=async(name,selector)=>{
      await paint();
      const source=selector?p.locator(selector):p;
      const file=name+'.png';
      await source.screenshot({path:path.join(dir,file),animations:'disabled',caret:'hide',scale:'css'});
      result.screens.push({file,selector:selector||null,state:await snapshot()});
    };
    const ferryPhase=value=>visible('.ferry-local[data-still="1"][data-phase="'+value+'"]');
    await p.goto(target,{waitUntil:'domcontentloaded'});
    await waitForSaveCore(p);
    await visible('#titleScreen:not(.hidden)');
    await p.evaluate(()=>document.fonts?.ready);
    if(place==='title') {
      await visible('#modeFreeLink[aria-current="page"]');
      await shot('title-free-start');
    } else if(place==='fireworks') {
      await hit('titleContinueBtn');
      await hit('navPhoneBtn');await hit('phoneCalendarBtn');
      await visible('#phoneCalendarVisitBtn');
      await hit('phoneCalendarVisitBtn');
      await visible('#quayFireworks');
      const s=await snapshot();
      assert.deepEqual([s.mode,s.day,s.slot],['free',195,3],'fireworks fixture must be calendar day 195, 21:00');
      await hit('quayFireworks');
      await visible('.channel-fireworks[data-fireworks-state="still"]');
      await top();await shot('fireworks-first-still');
      await shot('fireworks-first-canvas','.channel-fireworks canvas');
      await hit('channelFireworksPlay'); // official reduced-motion still selector
      await top();await shot('fireworks-second-canvas','.channel-fireworks canvas');
    } else {
      await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
      await visible('#homeCookingQuickBtn');
      const begin=await snapshot();
      assert.deepEqual([begin.mode,begin.day,begin.slot,begin.wallet],['free',1,0,30000]);
      if(place==='home') {
        await visible('.apt-host[data-mode="webgl"] canvas');
        await top();await shot('home-day01-room');
        await hit('homeCookingQuickBtn');await visible('#port-kitchen[aria-current="page"]');
        await top();await shot('home-day01-kitchen');
      } else {
        await close();
        if(place==='market') {
          await warp('locHalows');await visible('#junMarketCanvas');await visible('#junMarketBuy');
          assert.equal(await p.locator('.jun-market-fallback').count(),0,'Halows WebGL required for this comparison');
          await top();await shot('halows-entrance');await shot('halows-entrance-canvas','#junMarketCanvas');
          await tap(p.locator('[data-station="produce"]'));
          await visible('[data-station="produce"][aria-pressed="true"]');
          await top();await shot('halows-produce');await shot('halows-produce-canvas','#junMarketCanvas');
        } else {
          await warp('locQuay');await visible('#quayFishing');await top();
          if(place==='coast') {
            await shot('station-quay-panel');
            await close();await visible('#town3dCanvas[data-town-webgl="active"]');
            await p.waitForFunction(()=>{
              const t=window.__JUN_3D?.getTownState?.();
              return !!t&&!t.walking&&Math.hypot(t.junX-t.smoothX,t.junZ-t.smoothZ)<.03;
            });
            await shot('station-coast-approach');
          } else {
            await hit('quayFerry');await ferryPhase('pier');
            await top();await shot('ferry-onomichi-pier');
            await hit('ferryPrimary');await ferryPhase('aboard');
            await hit('ferryPrimary');await ferryPhase('sailing');
            await top();await shot('ferry-channel-44percent');
            await shot('ferry-channel-canvas','.ferry-canvas');
            await hit('ferryPrimary');await ferryPhase('moored');
            await hit('ferryPrimary');await visible('.ferry-local[data-phase="pier"][data-side="1"]');
            await top();await shot('ferry-mukaishima-pier');
          }
        }
      }
      const end=await snapshot();
      assert.deepEqual([end.mode,end.day,end.slot,end.wallet],[begin.mode,begin.day,begin.slot,begin.wallet],
        'pure visual capture must not change money or advance time');
    }
    assert.deepEqual(result.pageErrors,[]);
    result.status='captured';
  } catch(error) {
    result.error=String(error.stack||error);
  } finally {
    await ctx.close();
  }
  return result;
}
(async()=>{
  const provenance=variants.map(({tag,file,bytes,blob,sha256})=>({tag,file,size:bytes.length,blob,sha256}));
  if(val('verify-inputs')){
    console.log(JSON.stringify({verified:provenance,profiles:chosenProfiles,scenes:chosenScenes,browser:'not started'},null,2));
    return;
  }
  fs.mkdirSync(out,{recursive:true});
  assert.equal(fs.readdirSync(out).length,0,'Use an empty output folder; no overwriting evidence');
  const manifest={startedAt:new Date().toISOString(),nodes:process.version,provenance,scope:SCOPE,
    profiles:PROFILES,fireworksFixture:{day:195,slot:3,source:'existing event test'},results:[]};
  let browser;
  const save=()=>fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  try {
    save();
    browser=await chromium.launch(launch);
    manifest.chromium=browser.version();
    for(const p of chosenProfiles)for(const place of chosenScenes)for(const built of variants){
      const dir=path.join(out,built.tag,p,place);
      fs.mkdirSync(dir,{recursive:true});
      const result=await run(browser,built,p,place,dir);
      manifest.results.push(result);save();
      console.log(result.status,built.tag,p,place,result.screens.length);
      if(result.status==='failed') {console.error(result.error);process.exitCode=1;}
    }
  } catch(e) {
    manifest.runnerError=String(e.stack||e);console.error(e);process.exitCode=1;
  } finally {
    if(browser)await browser.close();
    manifest.endedAt=new Date().toISOString();save();
  }
})();
