'use strict';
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
const SCENES = ['title','home','coast','market','ferry','fireworks','avatar'];
const SCOPE = {locale:'ja-JP',timezoneId:'Asia/Tokyo',deviceScaleFactor:1,colorScheme:'dark',
  reducedMotion:process.argv.includes('--reduced')?'reduce':'no-preference',serviceWorkers:'block',offline:true,acceptDownloads:false};
const FIREWORKS = {version:5,gameMode:'free',day:195,walletYen:30000,lifeSavings:0,
  settings:{sound:false,ambience:false,bgm:false,flashLevel:'max'},
  rpg:{career:'student',timeSlot:3,hp:82,prologueSeen:true,diary:[]}};
const SAVE_KEY = 'junchan_gamble_rpg_v7::free_life_v1';
const argv = process.argv.slice(2);
const flags = new Map();
const allowed = new Set(['base','base-blob','candidate','candidate-blob','output','profile','scene','executable','verify-inputs','reduced']);
while (argv.length) {
  const key=argv.shift().replace(/^--/,'');
  assert.ok(allowed.has(key)&&!flags.has(key),'Unknown/duplicate option: '+key);
  if (key==='verify-inputs'||key==='reduced') flags.set(key,true);
  else { const val=argv.shift(); assert.ok(val&&!val.startsWith('--'),'Missing value: '+key); flags.set(key,val); }
}
const val = k => flags.get(k);
const profile = val('profile') || 'all', scene = val('scene') || 'avatar';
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
if (chosenScenes.includes('avatar')) assert.equal(variants.length,2,'Pin both HTML builds for avatar A/B');
const { chromium }=val('verify-inputs')?{}:require('playwright');
const launch={headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']};
if(val('executable')) launch.executablePath=path.resolve(val('executable'));

// Geometry landmarks in the pinned face V1 + stock hoodie rig. Decode the
// centres of the first two local rings; their offsets are known from shape().
// This recovers actual joint/world transforms without a production test hook.
function observeIdleMesh() {
  const spec=[
    ['torso',480,12,.448,.514,0,0,.097,0,0],
    ['hipL',47940,9,-.462,-.396,.0,.0,.084,0,0],
    ['footL',54600,8,-.121,-.098,.044,.046,.087,0,0],
    ['shoulderL',57240,8,-.297,-.141,0,0,.081,-.031,-.024],
    ['hipR',64140,9,-.462,-.396,.0,.0,.084,0,0],
    ['footR',70800,8,-.121,-.098,.044,.046,.087,0,0],
    ['shoulderR',73440,8,-.297,-.141,0,0,.081,.031,.024]
  ];
  const subtract=(a,b)=>a.map((v,i)=>v-b[i]);
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const scale=(a,s)=>a.map(v=>v*s);
  const length=a=>Math.hypot(...a);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mean=(a,b)=>scale(add(a,b),.5);
  const tolerance=.00005;
  const span=vs=>Math.max(...vs)-Math.min(...vs);
  const avg=vs=>vs.reduce((a,b)=>a+b,0)/vs.length;

  function landmark(buffer,start,row,validate) {
    const [name,offset,n,y0,y1,z0,z1,radius,x0,x1]=row;
    const point=off=>[buffer[start+offset+off],buffer[start+offset+off+1],buffer[start+offset+off+2]];
    let a=[0,0,0], b=[0,0,0];
    // Every strip has two triangles, and the first holds prev[k] + next[k].
    for(let k=0;k<n;k++){
      a=add(a,point(k*60));
      b=add(b,point(k*60+20));
    }
    a=scale(a,1/n);b=scale(b,1/n);
    const angle=2*Math.PI/n;
    const xa=scale(subtract(point(60),point((n-1)*60)),1/(2*Math.sin(angle)*radius));
    const radial=subtract(point(0),a), za=scale(radial,1/length(radial));
    // Recover local +Y from local +Z cross +X, independently of coloured normals.
    const ya=cross(za,xa);
    if(validate){
      const bEstimate=add(a,add(scale(ya,y1-y0),add(scale(za,z1-z0),scale(xa,x1-x0))));
      if(!(Math.abs(length(ya)-1)<tolerance&&length(subtract(bEstimate,b))<tolerance))
        throw Error('Unexpected face V1/hoodie landmark: '+name);
    }
    return subtract(a,add(scale(ya,y0),add(scale(za,z0),scale(xa,x0))));
  }

  function fit(xs,ys) {
    const mx=avg(xs), my=avg(ys), denom=xs.reduce((n,x)=>n+(x-mx)**2,0);
    if(!(denom>1))throw Error('Incomplete motion waveform');
    const slope=xs.reduce((n,x,i)=>n+(x-mx)*(ys[i]-my),0)/denom;
    const rms=Math.sqrt(avg(ys.map((y,i)=>(y-my-slope*(xs[i]-mx))**2)));
    return {slope,rms,range:span(ys)};
  }

  return new Promise((resolve,reject)=>{
    const walker=window.__JUN_WALKER, liveDraw=walker.draw, samples=[];
    let t0=null, tend=null, valid=false, drawCalls=0, standingCalls=0;
    const wallStart=performance.now();
    const stop=()=>{clearTimeout(timeout);walker.draw=liveDraw;};
    function diagnostics() {
      const wallSec=(performance.now()-wallStart)/1000;
      return {wallSec, townSec:t0===null||tend===null?null:tend-t0,drawCalls,standingCalls,
        frames:samples.length, visibility:document.visibilityState,
        townWebgl:document.getElementById('town3dCanvas')?.dataset.townWebgl??null};
    }
    // state.time caps deltas at .05 s per rendered frame. Preserve identical
    // 15.5 s / waveform criteria on a slow software renderer; only give it
    // more wall time. 150 s still fails rather than inferring missing frames.
    const timeout=setTimeout(()=>{
      stop();reject(Error('need 15.5 s of active standing frames '+JSON.stringify(diagnostics())));
    },150000);
    walker.draw=function(buffer,state,mode){
      const start=buffer.length;
      const returned=liveDraw.call(this,buffer,state,mode);
      try{
        if(mode==='town')drawCalls++;
        if(mode!=='town'||state.walking||state.sprinting||state.onArrive)return returned;
        standingCalls++;tend=state.time;t0??=state.time;
        if(state.time-t0<1.5)return returned; // stop blend is not steady standing
        if(buffer.length-start!==80580)throw Error('Expected exact face V1 + stock hoodie mesh topology');
        const [torso,hipL,footL,shoulderL,hipR,footR,shoulderR]=spec.map(row=>landmark(buffer,start,row,!valid));
        valid=true;
        const hip=mean(hipL,hipR), origin=[state.junX,0,state.junZ];
        const localX=p=>(p[0]-origin[0])*Math.cos(state.heading)-(p[2]-origin[2])*Math.sin(state.heading);
        const localZ=p=>(p[0]-origin[0])*Math.sin(state.heading)+(p[2]-origin[2])*Math.cos(state.heading);
        const t=state.time;
        samples.push({t, weight:.77*Math.sin(.59*t)+.23*Math.sin(.31*t),
          breath:.86*Math.sin(1.70*t)+.14*Math.sin(3.40*t),
          hipX:localX(hip), chestY:torso[1]-hip[1], chestZ:localZ(torso),
          shoulderRoll:shoulderR[1]-shoulderL[1], footL,footR,
          root:[state.junX,state.junZ,state.heading]});
        if(t-t0>=15.5){
          stop();
          const initial=samples[0];
          const weights=samples.map(q=>q.weight), breaths=samples.map(q=>q.breath);
          const fitMetric=(tone,key)=>fit(tone,samples.map(q=>q[key]));
          const displacement=key=>Math.max(...samples.map(q=>length(subtract(q[key],initial[key]))));
          resolve({frames:samples.length,duration:t-initial.t,firstAt:initial.t,diagnostics:diagnostics(),
            motion:{hipX:fitMetric(weights,'hipX'),chestY:fitMetric(breaths,'chestY'),
              chestZ:fitMetric(breaths,'chestZ'),shoulderRoll:fitMetric(weights,'shoulderRoll')},
            feet:{left:displacement('footL'),right:displacement('footR')},root:displacement('root'),
            reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
            flash:window.__JUN_CORE.getSave().settings.flashLevel});
        }
      }catch(error){stop();reject(error);}
      return returned;
    };
  });
}

function checkIdleMotion(base,candidate,profile,reduced) {
  for(const [tag,s] of [['base',base],['candidate',candidate]]){
    assert(s.frames>=100&&s.duration>=13.8,profile+' '+tag+' should cover a full standing cycle');
    assert.equal(s.reduced,reduced,profile+' '+tag+' OS motion mode');
    assert.equal(s.flash,reduced?'mild':'max',profile+' '+tag+' game motion mode');
    assert(s.root<.00005&&s.feet.left<.0002&&s.feet.right<.0002,profile+' '+tag+' feet and world anchor must stay planted');
  }
  const a=candidate.motion,b=base.motion;
  const noMovement=(metric,description)=>assert(metric.range<.00005,profile+' '+description);
  for(const key of ['hipX','chestZ','shoulderRoll'])noMovement(b[key],'before '+key+' is static');
  if(reduced){
    for(const key of Object.keys(a)){
      noMovement(b[key],'before reduced '+key);
      noMovement(a[key],'candidate reduced '+key);
    }
  }else{
    assert(b.chestY.range>.0029&&b.chestY.range<.0035,profile+' before retains slight vertical torso bob');
    const expected={hipX:[.024,.027,.049],chestY:[.008,.013,.017],chestZ:[.006,.010,.013],
      shoulderRoll:[.242*.044*2,.024,.044]};
    for(const [key,[slope,lower,upper]] of Object.entries(expected)){
      assert(a[key].range>lower&&a[key].range<upper,profile+' '+key+' bounded anatomy travel');
      assert(Math.abs(a[key].slope-slope)<.0007&&a[key].rms<.0007,profile+' '+key+' follows its intended phase, not noise');
    }
  }
}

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
    const shot=async(name,selector,clip)=>{
      await paint();
      const source=selector?p.locator(selector):p;
      const file=name+'.png';
      await source.screenshot({path:path.join(dir,file),animations:'disabled',caret:'hide',scale:'css',...(clip?{clip}:{})});
      result.screens.push({file,selector:selector||null,...(clip?{clip}:{}),state:await snapshot()});
    };
    // Inspect the current camera and UI, without controlling them from evaluate().
    // Include full street context and a native-pixel crop of the same settled pose.
    const streetFrame=()=>p.evaluate(()=>{
      const t=window.__JUN_3D.getTownState();
      const canvas=document.querySelector('#town3dCanvas'), r=canvas.getBoundingClientRect(), m=t.lastMVP;
      const project=(x,y,z)=>{
        const w=m[3]*x+m[7]*y+m[11]*z+m[15];
        return [r.left+(.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])/w)*r.width,
          r.top+(.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*r.height];
      };
      const points=[];
      for(const x of [-.62,.62]) for(const y of [.05,2.40]) for(const z of [-.30,.30])
        points.push(project(t.junX+x,y,t.junZ+z));
      const left=Math.max(0,Math.floor(Math.min(...points.map(a=>a[0]))-10));
      const top=Math.max(0,Math.floor(Math.min(...points.map(a=>a[1]))-10));
      const right=Math.min(innerWidth,Math.ceil(Math.max(...points.map(a=>a[0]))+10));
      const bottom=Math.min(innerHeight,Math.ceil(Math.max(...points.map(a=>a[1]))+10));
      return {size:[innerWidth,innerHeight],
        pose:[t.junX,t.junZ,t.heading,t.camYaw,t.camZoom,t.smoothX,t.smoothZ].map(x=>Number(x.toFixed(4))),
        clip:{x:left,y:top,width:right-left,height:bottom-top}};
    });
    const portraitInfo=async()=>{
      const info=await p.evaluate(async()=>{
        const direction=document.getElementById('avFacing').textContent;
        const pose=document.getElementById('avPoseSelect').value;
        const node=document.querySelector('#avModel svg image');
        const uri=node?.href?.baseVal;
        if(!uri?.startsWith('data:image/png;base64,')) throw Error('production 3D wardrobe preview not active');
        const image=new Image();
        image.src=uri;
        await image.decode();
        const b=document.querySelector('#avModel').getBoundingClientRect();
        return {direction,pose,width:b.width,height:b.height,native:[image.naturalWidth,image.naturalHeight],uri};
      });
      const {uri,...layout}=info;
      return {...layout,sha256:createHash('sha256').update(Buffer.from(uri.split(',')[1],'base64')).digest('hex')};
    };
    const ferryPhase=value=>visible('.ferry-local[data-still="1"][data-phase="'+value+'"]');
    await p.goto(target,{waitUntil:'domcontentloaded'});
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
          if(place==='coast'||place==='avatar') {
            await shot('station-quay-panel');
            await close();await visible('#town3dCanvas[data-town-webgl="active"]');
            await p.waitForFunction(()=>{
              const t=window.__JUN_3D?.getTownState?.();
              return !!t&&!t.walking&&Math.hypot(t.junX-t.smoothX,t.junZ-t.smoothZ)<.03;
            });
            await shot('station-coast-approach');
            if(place==='avatar'){
              await p.waitForFunction(()=>{
                const t=window.__JUN_3D?.getTownState?.();
                return t?.lastMVP && !t.walking && !t.sprinting && !t.onArrive
                  && Math.hypot(t.junX-t.smoothX,t.junZ-t.smoothZ)<.00005;
              });
              // Allow render-only gait to settle in addition to reaching the exact anchor.
              await p.evaluate(()=>new Promise(resolve=>{
                let n=12; const frame=()=>--n?requestAnimationFrame(frame):resolve();
                requestAnimationFrame(frame);
              }));
              const beforeWardrobe=await p.evaluate(()=>({
                ...(window.__JUN_CORE.getSave().avatar||window.__JUN_AVATAR.DEFAULT_AVATAR)
              }));
              assert.equal(beforeWardrobe.topStyle,'hoodie','fresh profile should use the stock hoodie');
              result.outfit=beforeWardrobe;
              result.street=await streetFrame();
              assert.deepEqual(result.street.size,[width,height]);
              assert(result.street.clip.width>25&&result.street.clip.height>70,'character crop covers native detail');
              await shot('station-avatar-in-context');
              await shot('station-avatar-native-crop',null,result.street.clip);
              assert.deepEqual(await streetFrame(),result.street,'street angle moved during capture');
              // Probe the submitted mesh through the ordinary draw; the
              // wrapper restores the original and never writes scene state.
              result.motion=await p.evaluate(observeIdleMesh);
              await shot('station-avatar-after-idle-native-crop',null,result.street.clip);
              assert.deepEqual(await streetFrame(),result.street,'idle does not move player or camera');
              await hit('navWardrobeBtn');
              await visible('#avModel svg image');await visible('#avRotateBtn');
              result.portraits={};
              async function capturePortrait(name,direction,pose='idle'){
                const info=await portraitInfo();
                assert.equal(info.direction,direction);
                assert.equal(info.pose,pose);
                assert.deepEqual(info.native,[264,360]);
                result.portraits[name]=info;
                await shot('studio-'+name,'#avModel');
              }
              await capturePortrait('front','正面');
              await hit('avRotateBtn');await capturePortrait('right','右向き');
              await hit('avRotateBtn');await capturePortrait('back','後ろ姿');
              await q('avPoseSelect').selectOption('walk');
              await capturePortrait('back-walk-pose','後ろ姿','walk');
              await q('avPoseSelect').selectOption('idle');
              const reset=await portraitInfo();
              assert.equal(reset.sha256,result.portraits.back.sha256,'returning to idle selects identical fixed pose');
              await shot('studio-back-in-context');
              await close();await visible('#town3dCanvas[data-town-webgl="active"]');
              assert.deepEqual(await streetFrame(),result.street,'return to the same street anchor without a move');
              const afterWardrobe=await p.evaluate(()=>({...window.__JUN_CORE.getSave().avatar}));
              assert.deepEqual(afterWardrobe,beforeWardrobe,'pose preview did not change clothes');
            }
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
    console.log(JSON.stringify({verified:provenance,profiles:chosenProfiles,scenes:chosenScenes,scope:SCOPE,browser:'not started'},null,2));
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
    if(chosenScenes.includes('avatar')){
      manifest.avatarComparison=[];
      for(const profile of chosenProfiles){
        const rows=manifest.results.filter(x=>x.scene==='avatar'&&x.profile===profile);
        assert.equal(rows.length,2);
        const [base,candidate]=rows;
        assert.equal(base.status,'captured',profile+' base did not capture');
        assert.equal(candidate.status,'captured',profile+' candidate did not capture');
        assert.deepEqual(base.outfit,candidate.outfit,profile+' wardrobe mismatch');
        assert.deepEqual(base.street,candidate.street,profile+' camera/anchor mismatch');
        const settings=x=>[x.mode,x.day,x.slot,x.clock,x.wallet,x.weather,x.townWebgl];
        assert.deepEqual(settings(base.screens.find(s=>s.file==='station-avatar-native-crop.png').state),
          settings(candidate.screens.find(s=>s.file==='station-avatar-native-crop.png').state),profile+' time/weather mismatch');
        const poses={};
        for(const name of ['front','right','back','back-walk-pose']){
          const {sha256:a,...aLayout}=base.portraits[name];
          const {sha256:b,...bLayout}=candidate.portraits[name];
          assert.deepEqual(aLayout,bLayout,profile+' studio pose or view disagrees: '+name);
          poses[name]={base:a,candidate:b,different:a!==b};
        }
        assert(Object.values(poses).every(p=>!p.different),profile+' frozen wardrobe previews must stay identical');
        checkIdleMotion(base.motion,candidate.motion,profile,!!val('reduced'));
        manifest.avatarComparison.push({profile, street:base.street, poses, motion:{baseline:base.motion,candidate:candidate.motion}});
        console.log('AVATAR_IDLE_PLAYWRIGHT_OK',profile);
      }
    }
  } catch(e) {
    manifest.runnerError=String(e.stack||e);console.error(e);process.exitCode=1;
  } finally {
    if(browser)await browser.close();
    manifest.endedAt=new Date().toISOString();save();
  }
})();
