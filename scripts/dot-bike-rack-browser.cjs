// Offline A/B through real title, buttons, joystick/touch brake or keyboard.
// Read-only telemetry observes the existing rack geometry, status and input results.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {performance}=require('node:perf_hooks');
const {createHash}=require('node:crypto');
const ROOT='http://localhost:4182/';
const ROUTES=new Set([ROOT,ROOT+'?mode=free']);
const PARK=Object.freeze({x:5.84,z:2.30,range:1.54,stopSpeed:.39});
const HOME_LOAN=Object.freeze({x:-4.56,z:2.35,pickup:1.78,guard:1.55});
const rackLabel='商店街の駐輪場';
const ready= rackLabel+'に停められます。';
const slowing= rackLabel+'。ブレーキで停車。';
const preparation= rackLabel+'が前方。減速の準備。';
const brakeCue= rackLabel+'。ここからブレーキ。';
const generic='道なりに進む。停めるときは駐輪場へ。';
const cue=s=>s===preparation||s===brakeCue;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function oneOf(key,fallback,values){
 const text=process.env[key]||fallback;
 assert(values.includes(text),key+' must be '+values.join('/'));return text;
}
const selected=oneOf('PARK_VARIANT','both',['base','candidate','both']);
const widthChoice=oneOf('PARK_WIDTH','both',['390','1365','both']);
const pattern=oneOf('PARK_PATTERN','both',['early','late','both']);
const motion=oneOf('PARK_MOTION','no-preference',['no-preference','reduce']);
const out=path.resolve(process.env.PARK_RESULTS||'parking-approach-results');
const widths=widthChoice==='both'?[390,1365]:[Number(widthChoice)];
const scenarios=pattern==='both'?['early','late']:[pattern];
function input(tag){
 const key=tag.toUpperCase(), file=process.env['PARK_'+key+'_HTML'], want=process.env['PARK_'+key+'_BLOB'];
 assert(file&&/^[0-9a-f]{40}$/i.test(want||''),'Pin HTML and Git blob for '+tag);
 const bytes=fs.readFileSync(file);
 const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(blob,want.toLowerCase(),tag+' offline input must be the pinned blob');
 for(const name of ['modeFreeLink','wakeUpStartBtn','town3dCanvas','junBikeToggle','junBikeBrake','junMarketCanvas'])
   assert(bytes.includes(Buffer.from(name)),tag+' missing '+name);
 assert.equal(bytes.includes(Buffer.from('ここからブレーキ。')),tag==='candidate',tag+' expected changed status string only in candidate');
 return {tag,file:path.resolve(file),bytes,blob,sha256:createHash('sha256').update(bytes).digest('hex')};
}
const builds=(selected==='both'?['base','candidate']:[selected]).map(input);
const describe=({tag,file,bytes,blob,sha256})=>({tag,file,size:bytes.length,blob,sha256});
if(process.argv.includes('--preflight')){
 console.log('PARKING_APPROACH_PREFLIGHT_OK',JSON.stringify({builds:builds.map(describe),widths,scenarios,motion,browser:'not started'}));
 process.exit(0);
}
const {chromium}=require('playwright');

function holdPlan(x,touch){
 // Scale the pulse down before the parking radius. Never wait for
 // Playwright location sampling while holding the accelerator in this route.
 if(x<-.8)return touch?[715,18]:[660,30];
 if(x<2.5)return touch?[500,16]:[415,30];
 if(x<3.8)return touch?[365,13]:[310,30];
 return touch?[250,11]:[205,30];
}
const dist=(pose,rack=PARK)=>Math.hypot(pose.x-rack.x,pose.z-rack.z);
const northKeyFor=yaw=>Math.cos(yaw)<0?'KeyS':'KeyW';
function pickupCanvasPoint(t,size,loan=HOME_LOAN){
 // This only translates an intended ordinary click onto canvas coordinates.
 // The product's pointer handler still does the walk and chooses where to stop.
 const dx=loan.x-t.x,dz=loan.z+.36-t.z, c=Math.cos(t.yaw), z=Math.sin(t.yaw), span=16*t.zoom;
 return {x:size.width*(.5+(dx*c+dz*z)/span),y:size.height*(.5+(dz*c-dx*z)/span)};
}
function isSettledPickup(t,after,loan=HOME_LOAN){
 return t.time>=after+.09&&!t.walking&&Math.hypot(t.x-loan.x,t.z-loan.z)<loan.guard;
}

async function run(browser,build,width,operation){
 const touch=width===390;
 const context=await browser.newContext({offline:true,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo',
   colorScheme:'dark',hasTouch:touch,deviceScaleFactor:1,reducedMotion:motion,
   viewport:{width,height:touch?844:900}});
 const result={build:build.tag,blob:build.blob,width,operation,motion,phase:'setup',checkpoints:[],pulses:[],
   guide:[],console:[],pageErrors:[],blockedOrigins:[],screens:[],status:'failed'};
 const dir=path.join(out,build.tag,String(width),operation);
 fs.mkdirSync(dir,{recursive:true});
 const write=()=>fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(result,null,2)+'\n');
 await context.route('**/*',route=>{
   const req=route.request();
   if(ROUTES.has(req.url())&&req.isNavigationRequest()&&req.method()==='GET')
     return route.fulfill({status:200,body:build.bytes,contentType:'text/html; charset=utf-8'});
   if(/^(http|https):/.test(req.url()))result.blockedOrigins.push(new URL(req.url()).origin);
   return route.abort();
 });
 const p=await context.newPage();
 p.setDefaultTimeout(24000);
 p.on('pageerror',e=>result.pageErrors.push(e.message));
 p.on('crash',()=>result.pageErrors.push('page crashed'));
 p.on('console',m=>{if(result.console.length<35&&['error','warning'].includes(m.type()))
   result.console.push({phase:result.phase,type:m.type(),text:m.text().slice(0,400)});});
 const q=id=>p.locator('#'+id);
 const hit=loc=>(typeof loc==='string'?q(loc):loc)[touch?'tap':'click']();
 const visible=loc=>(typeof loc==='string'?q(loc):loc).waitFor({state:'visible'});
 const panel=p.locator('#rpgSubView.open');
 const hud=q('junBikeHUD');
 const mount=p.locator('#junBikeToggle:enabled');
 const town=()=>p.evaluate(()=>{
   const a=window.__JUN_3D?.getTownState();
   return a?{x:a.junX,z:a.junZ,yaw:a.camYaw,zoom:a.camZoom,time:a.time,walking:a.walking,
     targetX:a.targetX,targetZ:a.targetZ,subdued:a.subdued}:null;
 });
 const display=()=>p.evaluate(()=>{
   const b=window.__JUN_3D?.getBicycle(), t=window.__JUN_3D?.getTownState();
   const btn=document.getElementById('junBikeToggle');
   const host=document.getElementById('junBikeHUD');
   return {b,t:t&&[t.junX,t.junZ,t.heading,t.time],status:host?.querySelector('[role=status]')?.textContent??null,
     enabled:btn?!btn.disabled:null, visible:host?!host.hidden:false,dock:host?.dataset.dock??null};
 });
 const economy=()=>p.evaluate(()=>{
   const c=window.__JUN_CORE,s=c.getSave(),r=s.rpg;
   return {mode:c.mode,day:s.day,slot:r.timeSlot,clock:s.clockMin,cash:s.walletYen,health:r.hp,
     debt:c.getTotalDebt(),avatar:s.avatar,version:s.version,settings:s.settings};
 });
 const phase=k=>{result.phase=k;write();};
 const snap=async label=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),label+' horizontal overflow');
   const file=label+'.png';
   await p.screenshot({path:path.join(dir,file),animations:'disabled',caret:'hide',timeout:14000});
   result.screens.push(file);write();
 };
 const note=async label=>{
   const d=await display();result.checkpoints.push({label,...d,range:d.b?dist(d.b):null});write();return d;
 };
 const geometry=(sample,label)=>{
   assert(sample.b?.mounted&&sample.visible,label+' is mounted in the active street');
   const r=dist(sample.b);
   assert.equal(sample.enabled,r<PARK.range&&sample.b.speed<=PARK.stopSpeed,label+' exact shops eligibility');
   assert.equal(sample.b.x,sample.t[0],label+' avatar and bicycle x');
   assert.equal(sample.b.z,sample.t[1],label+' avatar and bicycle z');
 };
 let session=null, finger=null, driveKey=null, activeBrake=false;
 async function pedal(strength,dir=1){
   assert(finger===null&&driveKey===null,'do not stack pedals');
   const t=await town();
   assert(t&&Math.abs(Math.sin(t.yaw))<.04,'use the current real camera axis for this eastbound route');
   if(touch){
     const box=await q('joyBase').boundingBox();
     assert(box&&box.width>=44&&box.height>=44,'visible joystick');
     session||=await context.newCDPSession(p);
     finger={x:box.x+box.width*.5+Math.cos(t.yaw)*dir*strength,
       y:box.y+box.height*.5-Math.sin(t.yaw)*dir*strength,id:51};
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
   }else{
     driveKey=Math.cos(t.yaw)*dir<0?'KeyA':'KeyD';
     await p.keyboard.down(driveKey);
   }
 }
 async function freePedal(){
   if(touch){
     if(finger||activeBrake)await session?.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     finger=null;activeBrake=false;
   }else if(driveKey){
     const key=driveKey;driveKey=null;await p.keyboard.up(key);
   }
 }
 async function leverPoint(){
   if(!touch)return null;
   const box=await q('junBikeBrake').boundingBox(), joystick=await q('joyBase').boundingBox();
   assert(box&&box.width>=44&&box.height>=44&&joystick,'visible touch brake and joystick');
   return {x:box.x+box.width*.5,y:box.y+box.height*.5,id:52};
 }
 async function brake(lever){
   activeBrake=true;
   if(touch){
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...(finger?[finger]:[]),lever]});
   }else{
     await p.keyboard.down('Space');await freePedal();
   }
 }
 async function releaseAll(){
   try{await freePedal();}
   finally{if(!touch&&activeBrake){activeBrake=false;await p.keyboard.up('Space');}}
 }
 async function afterBrake(label){
   await visible(p.locator('#junBikeBrake[aria-pressed="true"]'));
   await p.waitForFunction(()=>window.__JUN_3D.getBicycle()?.speed===0);
   return note(label);
 }
 const readGuide=()=>p.evaluate(()=>Array.isArray(window.__PARKING_APPROACH_LOG__)?window.__PARKING_APPROACH_LOG__:[]);
 async function desktopApproachPickup(walkFrom){
   const journal=result.pickupApproach={start:walkFrom};
   // Go towards the stand along its north/south axis, rather than cutting
   // across the much narrower edge of the pickup circle at z=4.
   assert(Math.abs(Math.sin(walkFrom.yaw))<.04,'use current aligned world camera for walking');
   const key=northKeyFor(walkFrom.yaw);
   journal.key=key;
   await p.keyboard.down(key);
   try{
     await p.waitForFunction(({z})=>{
       const s=window.__JUN_3D.getTownState();
       return s.walking&&z-s.junZ>.43;
     },walkFrom,{timeout:10000});
   }finally{await p.keyboard.up(key);}
   const released=await town();
   journal.released=released;write();
   const isStopped=async (t,timeout)=>p.waitForFunction(after=>{
     const s=window.__JUN_3D.getTownState();
     return !s.walking&&s.time>=after+.09;
   },t.time,{timeout});
   await isStopped(released,12000);
   let still=await town();
   // Rare scheduling overshoot is corrected through one ordinary click-to-walk,
   // not by calling a game movement/position API or clicking a disabled button.
   if(!isSettledPickup(still,released.time)){
     const canvas=q('town3dCanvas');
     const size=await canvas.boundingBox();
     assert(size&&(size.width>0)&&(size.height>0),'visible street canvas for ordinary click-to-walk');
     const click=pickupCanvasPoint(still,size);
     journal.correction={from:still,click};write();
     await canvas.click({position:click});
     await p.waitForFunction(({x,z,range})=>{
       const s=window.__JUN_3D.getTownState();
       return !s.walking&&Math.hypot(s.junX-x,s.junZ-z)<range;
     },{x:HOME_LOAN.x,z:HOME_LOAN.z,range:HOME_LOAN.guard},{timeout:14000});
     still=await town();
     journal.corrected=still;await isStopped(still,10000);still=await town();
   }
   journal.settled={...still,distance:dist(still,HOME_LOAN)};
   assert(isSettledPickup(still,released.time),'stopped inside the unchanged loan radius before clicking');
   assert(walkFrom.z-still.z>.30,'actual ordinary walk toward the rack, not already mounted');
   await visible(mount);write();
 }
 async function installStatusObservation(){
   await p.evaluate(()=>{
     const host=document.getElementById('junBikeHUD');
     const help=host.querySelector('[role=status]');
     // Observe only the visible status and reflected disabled state. No RAF
     // wrapper, writes to game state, test save or artificial controls.
     const records=[];
     const note=()=>{
       const b=window.__JUN_3D.getBicycle(), t=window.__JUN_3D.getTownState();
       const btn=document.getElementById('junBikeToggle');
       const msg=help.textContent;
       const row={at:performance.now(),status:msg,riding:b?.mounted,visible:!host.hidden,enabled:!btn.disabled,b,
         town:t?[t.junX,t.junZ,t.time]:null};
       const previous=records.at(-1);
       if(records.length<250&&(!previous||previous.status!==msg||previous.enabled!==row.enabled||previous.riding!==row.riding))
         records.push(row);
     };
     Object.defineProperty(window,'__PARKING_APPROACH_LOG__',{value:records});
     const observer=new MutationObserver(note);
     observer.observe(help,{childList:true,characterData:true,subtree:true});
     observer.observe(document.getElementById('junBikeToggle'),{attributes:true,attributeFilter:['disabled']});
     note();
   });
 }
 try{
   phase('fresh Free Life and street through normal controls');
   await p.goto(ROOT,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>document.fonts?.ready);
   await hit('modeFreeLink');await p.waitForURL(ROOT+'?mode=free');
   assert.equal(await q('titleContinueBtn').isVisible(),false,'no injected profile');
   await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
   await visible('subViewBackBtn');await hit('subViewBackBtn');await panel.waitFor({state:'detached'});
   await visible(p.locator('#town3dCanvas[data-town-webgl="active"]'));await visible(hud);
   await visible(mount);
   const saved=await economy();assert.equal(saved.mode,'free');
   assert.equal((await town()).subdued,motion==='reduce');
   const fixedMap=await p.evaluate(()=>window.__JUN_BICYCLE.racks.map(({id,x,z})=>({id,x,z})));
   assert.deepEqual(fixedMap,[{id:'home',x:-4.56,z:2.35},{id:'shops',x:5.84,z:2.30},{id:'station',x:-.98,z:-8.36},{id:'south',x:.98,z:8.49}]);
   await installStatusObservation();
   phase('walk, show no advance parking guide, and mount the loan bicycle');
   const walkFrom=await town();
   if(touch){
     // The existing 390px route already passed on both builds; keep it intact.
     await pedal(15);
     try{
       await p.waitForFunction(({x,z})=>{
         const s=window.__JUN_3D.getTownState();return s.walking&&Math.hypot(s.junX-x,s.junZ-z)>.20;
       },walkFrom,{timeout:8000});
     }finally{await releaseAll();}
     const walking=await note('walk-close-to-loan');
     assert.equal(walking.b.mounted,false);assert(!cue(walking.status),'advance parking cue on foot');
     if(!(await mount.isVisible())){
       await pedal(15,-1);
       try{await visible(mount);}finally{await releaseAll();}
     }
   }else{
     await desktopApproachPickup(walkFrom);
     const walking=await note('walk-close-to-loan');
     assert.equal(walking.b.mounted,false);assert(!cue(walking.status),'advance parking cue on foot');
     assert(walking.enabled&&result.pickupApproach.settled.distance<HOME_LOAN.guard,
       'loan ready at a settled root inside the original pickup circle');
   }
   assert.match(await mount.innerText(),/自転車に乗る/);
   await hit(mount);
   const origin=await note('home-loan-mounted');
   assert.deepEqual([origin.b.mounted,origin.b.dock,origin.b.speed],[true,'home',0]);
   assert(!cue(origin.status),'no approach cue on mounting at rest');
   await snap('mounted');
   if(operation==='early'){
     phase('varied bounded pedals, early stop outside and proper stop inside');
     let stop=origin, earlySeen=false;
     for(let i=0;i<64&&stop.b.x<4.62;i++){
       const [hold,strength]=holdPlan(stop.b.x,touch);
       const lever=await leverPoint();
       await pedal(strength);
       const started=performance.now();
       try{
         await wait(hold);
         const heldWall=performance.now()-started;
         await brake(lever); // nothing awaited between held budget and real brake
         const requested=await display();
         await visible(p.locator('#junBikeBrake[aria-pressed="true"]'));
         await p.waitForFunction(()=>window.__JUN_3D.getBicycle()?.speed===0);
         stop=await display();
         result.pulses.push({hold,strength,heldWall:Math.round(heldWall),brakeNear:requested.b,stop:stop.b,enabled:stop.enabled,status:stop.status});
       }finally{await releaseAll();}
       // Slow Chromium may barely leave the pickup circle on the very first
       // bounded pulse. Require the intentional early test only once the
       // shops rack is nearest, but before we have reached its radius.
       if(!earlySeen&&stop.b.x>1.0&&stop.b.x<4.10){
         earlySeen=true;
         assert(stop.b.speed===0&&dist(stop.b)>PARK.range,'early brake should stop outside (not auto-park)');
         geometry(stop,'early stop');
         assert.equal(stop.enabled,false);
         assert.equal(stop.status,generic,'waiting outside reverts to the ordinary riding status');
         if(!touch){await p.keyboard.press('KeyB');assert((await display()).b.mounted,'early KeyB cannot force a dock');}
         await snap('early-outside');
       }
     }
     assert(earlySeen,'captured a genuine controlled early stop in the open approach before parking');
     const stopped=await note('stopped-inside');
     geometry(stopped,'ready inside');assert(stopped.enabled&&stopped.b.speed===0);
     assert(dist(stopped.b)<PARK.range&&stopped.b.x>4.3&&stopped.b.x<7.38);
     assert(stopped.b.spin>0&&stopped.b.crank>0,'wheel and pedals moved');
     assert.equal(stopped.status,ready);
     assert(new Set(result.pulses.map(x=>x.hold)).size>=2,'at least two pedal durations');
     assert(Math.max(...result.pulses.map(x=>x.brakeNear.x))-Math.min(...result.pulses.map(x=>x.brakeNear.x))>1.4,
       'brakes started in multiple genuinely distinct positions');
     await snap('inside-ready');
     await hit(mount);const parked=await note('parked-shops');
     assert.deepEqual([parked.b.mounted,parked.b.dock,parked.b.speed],[false,'shops',0]);
     assert(!cue(parked.status),'guide removed after parking');
     assert.deepEqual(await economy(),saved,'riding/parking changes no economic or save fields');
     await snap('parked');
     phase('continue from the actual nearby Halows door');
     const door=p.locator('#townEnterDoorBtn.show[data-loc-id="locHalows"]');
     await visible(door);
     if(touch)await hit(door);else await p.keyboard.press('KeyE');
   }else{
     phase('sustained pedal, moving inside (disabled), and deliberately late braking outside');
     const lever=await leverPoint();
     await pedal(touch?29:30);
     const started=performance.now();
     try{
       await p.waitForFunction(x=>{
         const b=window.__JUN_3D.getBicycle();return b?.mounted&&b.x>x;
       },7.60,{timeout:17000});
       result.lateHeldWall=Math.round(performance.now()-started);
       await brake(lever);
       const late=await note('late-brake-start');
       assert(late.b.x>7.60,'brake started only after going past the actual rack');
       await afterBrake('late-outside-stopped');
     }finally{await releaseAll();}
     const late=await note('late-settled');
     geometry(late,'still outside after late brake');
     assert(late.b.speed===0&&dist(late.b)>PARK.range&&!late.enabled&&late.b.mounted);
     assert(!cue(late.status)&&late.status!==ready,'do not hint forward or say parking is ready after missing it');
     if(!touch){await p.keyboard.press('KeyB');assert((await display()).b.mounted,'late KeyB cannot force a dock');}
     await snap('late-outside');
     const timeline=await readGuide();
     const inMotion=timeline.find(row=>row.riding&&dist(row.b)<PARK.range&&row.b.speed>PARK.stopSpeed);
     assert(inMotion,'recorded passing the real circle before stopping');
     assert.equal(inMotion.enabled,false,'in range but too fast cannot park');
     assert.equal(inMotion.status,slowing);
     if(build.tag==='candidate'){
       const first=timeline.find(row=>row.status===preparation);
       const second=timeline.find(row=>row.status===brakeCue);
       assert(first&&second&&first.at<second.at&&second.at<inMotion.at,'prepare then brake cue, both before entering circle');
       for(const row of [first,second])assert(dist(row.b)>PARK.range&&!row.enabled&&row.riding,'advance hint never widens zone');
       assert(second.b.x>first.b.x+.18,'separate notice positions');
     }
     phase('continue normally even after the missed rack');
     await hit('navWarpBtn');await hit('locHalows');
     const returned=await note('loan-returned-by-normal-travel');
     assert(!returned.b.mounted&&returned.b.dock==='home','ordinary travel safely returns the loan to pickup rack');
   }
   await panel.locator('#junMarketCanvas').waitFor({state:'visible'});
   assert.match(await q('subViewTitle').innerText(),/ハローズ/);
   assert.deepEqual(await economy(),saved,'continued play did not spend time, money or alter the avatar');
   await snap('market-continued');
   result.guide=await readGuide();
   for(const row of result.guide){
     if(!row.riding||!row.visible)assert(!cue(row.status),'no guide on foot/hidden');
     if(cue(row.status))assert(row.b.mounted&&dist(row.b)>PARK.range&&!row.enabled,'guide outside, no acceptance');
   }
   if(build.tag==='base')assert(result.guide.every(row=>!cue(row.status)),'base did not acquire the new guide');
   phase('normal save continuation after reload');
   await p.reload({waitUntil:'domcontentloaded'});
   await hit('titleContinueBtn');
   await panel.waitFor({state:'detached'});
   assert.deepEqual(await economy(),saved,'normal continuation in the same isolated profile');
   assert.deepEqual(result.pageErrors,[]);
   assert.deepEqual([...new Set(result.blockedOrigins)],[]);
   result.status='passed';
 }catch(error){
   result.error=String(error.stack||error);result.failureState=await display().catch(()=>null);
   if(!result.guide.length)result.guide=await readGuide().catch(()=>[]);
   await p.screenshot({path:path.join(dir,'failed.png'),timeout:6000}).then(()=>result.screens.push('failed.png')).catch(()=>{});
 }finally{
   await releaseAll().catch(()=>{});
   await context.close();
   write();
 }
 console.log(result.status==='passed'?'PARKING_APPROACH_BROWSER_OK':'PARKING_APPROACH_BROWSER_FAILED',
   JSON.stringify({build:build.tag,width,operation,motion,blob:build.blob,phase:result.phase,
     holds:[...new Set(result.pulses.map(x=>x.hold))],guide:result.guide.filter(x=>cue(x.status)).map(x=>[x.status,x.b.x,x.b.speed]).slice(0,12),
     checkpoints:result.checkpoints.map(x=>[x.label,x.b?.x,x.b?.speed,x.status]),error:result.error}));
 return result;
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
 const manifest={chromium:browser.version(),builds:builds.map(describe),widths,scenarios,motion,status:'running',results:[]};
 const write=()=>fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 write();
 try{
   for(const width of widths)for(const scenario of scenarios)for(const build of builds){
     const r=await run(browser,build,width,scenario);
     manifest.results.push({width,scenario,variant:build.tag,status:r.status,phase:r.phase,error:r.error,
       detail:path.join(build.tag,String(width),scenario,'result.json')});
     write();
   }
 }finally{
   await browser.close();
   manifest.status=manifest.results.length===widths.length*scenarios.length*builds.length&&
      manifest.results.every(r=>r.status==='passed')?'passed':'failed';
   write();
   if(manifest.status!=='passed')process.exitCode=1;
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
