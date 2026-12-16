// Real title and door operations only, in new offline browser contexts.
// ARCADE_BASE_HTML=<exact published html> ARCADE_NEXT_HTML=<exact candidate html>
// ARCADE_BASE_BLOB=<git blob> ARCADE_NEXT_BLOB=<git blob> ARCADE_SHOTS=<optional folder>
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root='http://localhost:4184/';
const urls=[root,root+'?mode=free'];
function load(tag){
 const file=path.resolve(process.env['ARCADE_'+tag+'_HTML']||'index.html');
 const bytes=fs.readFileSync(file);
 const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 const expected=process.env['ARCADE_'+tag+'_BLOB'];
 if(expected)assert.equal(blob,expected,'exact '+tag+' standalone HTML');
 for(const marker of ['locCenter','townEnterDoorBtn','centerCanvas','gcCraneL','gcCraneR'])
   assert.ok(bytes.includes(Buffer.from(marker)),'missing '+tag+' '+marker);
 return {tag,bytes,blob};
}
const builds=['BASE','NEXT'].filter(tag=>tag==='NEXT'||process.env.ARCADE_BASE_HTML).map(load);
if(builds.length===2)assert.notEqual(builds[0].blob,builds[1].blob,'provide distinct before and after artifacts');
if(process.argv.includes('--preflight')){
 console.log('ARCADE_ENTRANCE_INPUTS_OK',JSON.stringify(builds.map(({tag,blob,bytes})=>({tag,blob,bytes:bytes.length}))));
 process.exit(0);
}
const {chromium}=require('playwright');
const shots=process.env.ARCADE_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const widths=process.env.ARCADE_ONLY_WIDTH?[Number(process.env.ARCADE_ONLY_WIDTH)]:[390,1365];
assert.ok(widths.every(w=>w===390||w===1365),'ARCADE_ONLY_WIDTH must be 390 or 1365');

// Read visible geometry, not a game variable or outcome. The actual yellow
// carriage is a 34-unit rectangle at central row 46. Measure its horizontal
// span so a repaint, resizing, guide message or changed wire cannot pass as
// movement. Capture whole PNGs only after real geometry is confirmed.
function armProbe({expected=null,capture=false}={}){
 const cv=document.getElementById('centerCanvas'),c=cv?.getContext('2d');
 if(!c||cv.width<360||cv.height/cv.width!==300/360)return null;
 const dpr=cv.width/360,y=Math.round(46*dpr),data=c.getImageData(0,y,cv.width,1).data;
 let bestL=-1,bestR=-2,l=-1;
 for(let x=0;x<=cv.width;x++){
  const i=x*4,match=x<cv.width&&Math.abs(data[i]-250)<=7&&Math.abs(data[i+1]-204)<=8&&
    Math.abs(data[i+2]-21)<=9&&data[i+3]===255;
  if(match){if(l<0)l=x;}
  else if(l>=0){if(x-l>bestR-bestL+1){bestL=l;bestR=x-1;}l=-1;}
 }
 if(bestR-bestL+1<26*dpr)return null;
 const x=(bestL+bestR+1)/2/dpr,pixels=bestR-bestL+1;
 if(expected!==null&&Math.abs(x-expected)>.5/dpr)return null;
 const value={x,pixels,size:[cv.width,cv.height],ink:[bestL,bestR,y]};
 return capture?{...value,png:cv.toDataURL()}:value;
}
function paintTwice(){return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));}
function compact({png,...data}){
 return {...data,sha256:createHash('sha256').update(png).digest('hex')};
}
async function visualDelta(p,before,after){
 return p.evaluate(async ([a,b])=>{
  const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
  async function decode(data){
   const image=new Image();image.src=data;await image.decode();
   cv.width=image.width;cv.height=image.height;ctx.drawImage(image,0,0);
   return {pixels:ctx.getImageData(0,0,cv.width,cv.height).data,w:cv.width,h:cv.height};
  }
  const x=await decode(a),y=await decode(b);
  if(x.w!==y.w||x.h!==y.h)return {oldSize:[x.w,x.h],newSize:[y.w,y.h]};
  let n=0,l=x.w,r=-1,t=x.h,d=-1;
  for(let i=0;i<x.pixels.length;i+=4){
   if([0,1,2,3].some(k=>x.pixels[i+k]!==y.pixels[i+k])){
    n++;const p=i/4,px=p%x.w,py=Math.floor(p/x.w);
    l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);d=Math.max(d,py);
   }
  }
  return {changed:n,bounds:n?[l,t,r,d]:null};
 },[before,after]);
}
async function run(browser,build,width){
 const touch=width===390;
 const ctx=await browser.newContext({offline:true,hasTouch:touch,serviceWorkers:'block',locale:'ja-JP',
   viewport:{width,height:touch?844:900},reducedMotion:'reduce'});
 const errors=[],outside=[];
 await ctx.route('**/*',r=>urls.includes(r.request().url())&&r.request().isNavigationRequest()
  ?r.fulfill({body:build.bytes,contentType:'text/html; charset=utf-8'}):r.abort());
 const p=await ctx.newPage();p.setDefaultTimeout(25000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^http/.test(r.url())&&!urls.includes(r.url()))outside.push(r.url())});
 const id=i=>p.locator('#'+i),hit=(i)=> (typeof i==='string'?id(i):i)[touch?'tap':'click']();
 const view=p.locator('#rpgSubView.open');
 const menu=p.locator('#hamburgerBackdrop.open');
 const town=p.locator('#town3dCanvas[data-town-webgl="active"]');
 const door=p.locator('#townEnterDoorBtn.show[data-loc-id="locCenter"]');
 const inside=view.locator('#centerCanvas');
 const state=()=>p.evaluate(()=>{
   const c=window.__JUN_CORE,s=c.getSave(),r=s.rpg;
   return {mode:c.mode,day:s.day,clock:s.clockMin,slot:r.timeSlot,hp:r.hp,wallet:s.walletYen,debt:c.getTotalDebt(),
      medals:r.medals??null,avatar:s.avatar,version:s.version};
 });
 const shot=async name=>{
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   if(shots)await p.screenshot({path:path.join(shots,build.tag.toLowerCase()+'-'+width+'-'+name+'.jpg'),type:'jpeg',quality:92});
 };
 let phase='title';
 const traces=[];
 async function stableArm(expected,label){
   const seen=await p.waitForFunction(armProbe,{expected});
   const initial=await seen.jsonValue();await seen.dispose();
   // A brand-new 2D canvas can use a butt wire cap in its first crane draw
   // and round in subsequent ones. Sample after paint, then prove the whole
   // frame is stationary before using it as a comparison/reference.
   await p.evaluate(paintTwice);
   const a=await p.evaluate(armProbe,{expected,capture:true});
   await p.evaluate(paintTwice);
   const b=await p.evaluate(armProbe,{expected,capture:true});
   assert.ok(a&&b,label+' arm stopped at the measured coordinate');
   if(a.png!==b.png){
    const delta=await visualDelta(p,a.png,b.png);
    throw new Error(label+' canvas did not settle: '+JSON.stringify(delta));
   }
   const entry={label,initial,stable:compact(b),state:await state()};
   traces.push(entry);
   console.log('ARCADE_ARM_CHECKPOINT',build.tag,width,JSON.stringify(entry));
   return b;
 }
 try{
   await p.goto(root,{waitUntil:'domcontentloaded'});await hit('modeFreeLink');await p.waitForURL(urls[1]);
   assert.equal(await id('titleContinueBtn').isVisible(),false,'each build and viewport starts without a save');
   await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
   await view.locator('.apt-host').waitFor({state:'visible'});
   await hit('leaveRoomToTownBtn');await view.waitFor({state:'detached'});await town.waitFor({state:'visible'});
   const started=await state();
   assert.deepEqual([started.mode,started.day,started.slot,started.clock],['free',1,0,540]);

   phase='existing town directory and normal arrival';
   await hit('navWarpBtn');
   await hit(menu.locator('#locCenter'));
   await inside.waitFor({state:'visible'});
   assert.match(await id('subViewTitle').innerText(),/ドパミンゲームセンター/);
   const arrival=await state();
   // Opening the room can initialize the existing medals counter on an old
   // profile; all other state must be unaffected, and baseline/candidate must match.
   assert.deepEqual({...arrival,medals:started.medals},started);
   await hit('subViewBackBtn');await view.waitFor({state:'detached'});
   assert.equal(await menu.count(),0);
   await town.waitFor({state:'visible'});await door.waitFor({state:'visible'});
   assert.match(await door.innerText(),/ゲームセンターに入る/);
   const footprint=await p.evaluate(()=>{
     const a=window.__JUN_3D.getTownState();
     return [a.junX,a.junZ,a.camYaw,a.nearestBldg?.id];
   });
   assert.ok(Math.abs(footprint[0]+8.1)<1e-6&&Math.abs(footprint[1]-9.95)<1e-6,'original entrance position');
   assert.deepEqual(footprint.slice(2),[Math.PI,'locCenter']);
   await shot('entrance');

   phase='proximity door and uncharged arcade controls';
   if(touch)await hit(door);else await p.keyboard.press('KeyE');
   await inside.waitFor({state:'visible'});
   assert.equal(await menu.count(),0);
   await hit(view.locator('.gcTabBtn[data-tab="crane"]'));
   assert.equal(await view.locator('.gcTabBtn[data-tab="crane"]').getAttribute('aria-pressed'),'true');
   phase='crane center after 2D context settles';
   const neutral=await stableArm(180,'center');
   assert.deepEqual(await state(),arrival);
   phase='free left movement to x154';
   await hit('gcCraneL');
   const left=await stableArm(154,'left');
   assert.equal(neutral.x-left.x,26);
   assert.notEqual(left.png,neutral.png,'left actually changes the visible canvas');
   assert.deepEqual(await state(),arrival);
   phase='free right movement back to x180';
   await hit('gcCraneR');
   const returned=await stableArm(180,'right');
   assert.equal(returned.x-left.x,26);
   assert.deepEqual(await state(),arrival);
   if(returned.png!==neutral.png){
     const delta=await visualDelta(p,neutral.png,returned.png);
     throw new Error('right did not reproduce the exact settled center PNG: '+JSON.stringify(delta));
   }
   assert.match(await id('gcCraneDrop').innerText(),/落下.*15/);
   await shot('crane-uncharged');
   assert.deepEqual(await state(),arrival,'no paid drop or reward occurred');
   await hit('subViewBackBtn');await view.waitFor({state:'detached'});
   await door.waitFor({state:'visible'});
   assert.deepEqual(await state(),arrival,'unplayed visit leaves clock, day and balances unchanged');
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
   const report={width,footprint,arrival};
   console.log('ARCADE_ENTRANCE_BROWSER_OK',build.tag,build.blob,JSON.stringify(report));
   return report;
 }catch(error){
   if(shots)await p.screenshot({path:path.join(shots,build.tag.toLowerCase()+'-'+width+'-FAILED.jpg'),type:'jpeg',quality:90}).catch(()=>{});
   const live=await p.evaluate(armProbe,{}).catch(()=>null);
   const observed=await state().catch(()=>null);
   console.error('ARCADE_ENTRANCE_DIAGNOSTIC',JSON.stringify({build:build.tag,blob:build.blob,
     width,phase,live,observed,traces,errors,outside}));
   throw new Error(build.tag+'/'+width+' '+phase+': '+error.message,{cause:error});
 }finally{await ctx.close();}
}
(async()=>{
 const b=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
 try{
  const failures=[];
  for(const width of widths){
    const results=[];
    for(const build of builds){
      try{results.push(await run(b,build,width));}
      catch(e){failures.push(e);console.error(e);}
    }
    if(results.length===2)assert.deepEqual(results[0],results[1],'unchanged real entry point and gameplay state');
  }
  if(failures.length)throw new AggregateError(failures,failures.length+' arcade build/viewport checks failed');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
