// Offline town route with genuine keyboard/touch controls. Build first.
// ROOF_HTML, ROOF_WIDTH, ROOF_REDUCED, ROOF_BEFORE and ROOF_SHOTS are optional.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const file=path.resolve(process.env.ROOF_HTML||path.join(__dirname,'..','index.html'));
const out=process.env.ROOF_SHOTS, width=+(process.env.ROOF_WIDTH||1365);
const before=process.env.ROOF_BEFORE==='1', reduced=process.env.ROOF_REDUCED==='1';
const touch=width<500, origin='http://localhost/';
const tag=(before?'before':'after')+'-'+width+(reduced?'-reduced':'');
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({args:['--disable-accelerated-2d-canvas']});
 const ctx=await browser.newContext({offline:true,viewport:{width,height:touch?844:920},hasTouch:touch,
   reducedMotion:reduced?'reduce':'no-preference',locale:'ja-JP'});
 const p=await ctx.newPage(), errors=[], cross=[];
 p.setDefaultTimeout(14000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))cross.push(r.url());});
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/'?
  r.fulfill({path:file,contentType:'text/html; charset=utf-8'}):r.abort());
 // Record the real WebGL draw with the faded uniform without altering call
 // arguments, canvas input, clock, game state or the standalone HTML.
 await p.addInitScript(()=>{
  const gl=WebGLRenderingContext.prototype;
  const loc=gl.getUniformLocation, f=gl.uniform1f, clear=gl.clear, draw=gl.drawArrays;
  const ids=new WeakSet();
  const trace=window.__roofTest={frames:[],current:null,alpha:1};
  const town=c=>c?.canvas?.id==='town3dCanvas';
  gl.getUniformLocation=function(program,name){
   const id=loc.apply(this,arguments);
   if(town(this)&&id&&name==='uOpacity')ids.add(id);
   return id;
  };
  gl.uniform1f=function(id,value){if(town(this)&&ids.has(id))trace.alpha=value;return f.apply(this,arguments)};
  gl.clear=function(mask){
   if(town(this)){
    if(trace.current)trace.frames.push(trace.current);
    if(trace.frames.length>=480)trace.frames.shift();
    trace.current={at:performance.now(),ranges:[]};trace.alpha=1;
   }
   return clear.apply(this,arguments);
  };
  gl.drawArrays=function(mode,first,count){
   if(town(this)&&trace.current&&trace.alpha<.999)trace.current.ranges.push({first,count,alpha:trace.alpha});
   return draw.apply(this,arguments);
  };
 });
 const q=id=>p.locator('#'+id), hit=id=>touch?q(id).tap():q(id).click();
 const close=async()=>{await hit('subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'detached'});};
 const warp=async(id,expected)=>{await hit('navWarpBtn');await hit(id);if(expected)await q(expected).waitFor({state:'visible'});
   else await p.locator('#rpgSubView.open').waitFor();await close()};
 const save=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();
   return [s.day,s.rpg.timeSlot,s.walletYen,s.rpg.hp,__JUN_CORE.getTotalDebt()]});
 const settle=()=>p.waitForFunction(()=>{
  const t=__JUN_3D.getTownState();return Math.hypot(t.junX-t.smoothX,t.junZ-t.smoothZ)<.025;
 });
 const sample=()=>p.evaluate(()=>{
  const t=__JUN_3D.getTownState(), f=__roofTest.frames.at(-1);
  return {pos:[t.junX,t.junZ],smooth:[t.smoothX,t.smoothZ],yaw:t.camYaw,zoom:t.camZoom,roof:f?.ranges||[],mvp:[...t.lastMVP]};
 });
 const startTrace=()=>p.evaluate(()=>{__roofTest.frames.length=0});
 const allTrace=()=>p.evaluate(()=>__roofTest.frames.flatMap(f=>f.ranges));
 const shot=async name=>{if(out)await p.screenshot({animations:'disabled',path:path.join(out,tag+'-'+name+'.png')});};
 let cdp;
 if(touch){cdp=await ctx.newCDPSession(p);}
 async function move(north,goal){
  if(touch){
   const box=await q('joyBase').boundingBox();assert.ok(box,'mobile joystick is on-screen');
   const pt={x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2)};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...pt,y:pt.y+(north?-32:32)}]});
  }else await p.keyboard.down(north?'w':'s');
  try{
   await p.waitForFunction(([north,goal])=>{
    const t=__JUN_3D.getTownState();return north?t.junZ<=goal:t.junZ>=goal;
   },[north,goal]);
  }finally{
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await p.keyboard.up(north?'w':'s');
  }
  await settle();
 }
 try {
  await p.goto(origin+'?mode=free');await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await close();
  const initial=await save();
  assert.equal(await q('town3dCanvas').getAttribute('data-town-webgl'),'active');
  await warp('locQuay','quayFishing');await settle();
  await startTrace();
  await p.waitForTimeout(190);
  const near=await sample();assert.deepEqual(near.roof,[]);
  await shot('approach');
  await move(true,-10.498);
  if(!before)await p.waitForFunction(()=>__roofTest.frames.at(-1)?.ranges.some(r=>r.alpha<.30));
  const blocked=await sample();
  assert.equal(blocked.pos[0],0);assert.equal(blocked.pos[1],-10.5);
  assert.equal(blocked.yaw,near.yaw);assert.equal(blocked.zoom,near.zoom);
  if(before)assert.equal(blocked.roof.length,0);
  else {
   assert.ok(blocked.roof.length>=1&&blocked.roof.length<=2);
   assert.ok(blocked.roof.every(x=>x.count===60&&x.alpha>=.219&&x.alpha<.30),'only the two short station canopy ranges may blend');
   if(reduced)assert.ok((await allTrace()).every(x=>x.alpha===.22),'reduced motion snaps to the steady alpha');
   else assert.ok((await allTrace()).some(x=>x.alpha>.34&&x.alpha<.90),'ordinary motion eases in');
  }
  await shot('at-roof');
  await startTrace();
  await move(false,-9.00);
  await p.waitForFunction(()=>__roofTest.frames.length>2&&__roofTest.frames.slice(-3).every(f=>!f.ranges.length));
  const away=await sample();assert.deepEqual(away.roof,[]);
  assert.equal(away.yaw,near.yaw);assert.equal(away.zoom,near.zoom);
  if(!before&&reduced)assert.ok((await allTrace()).every(x=>x.alpha===.22),'reduced motion snaps back to opaque');
  if(!before&&!reduced)assert.ok((await allTrace()).some(x=>x.alpha>.42&&x.alpha<.95),'ordinary motion eases back');
  await shot('restored');
  await startTrace();
  await warp('locHorse');await settle();
  await p.waitForTimeout(200);
  const other=await sample();assert.deepEqual(other.roof,[]);
  assert.deepEqual(await allTrace(),[],'another building must not use the roof alpha pass');
  await shot('other-roof');
  assert.deepEqual(await save(),initial,'both movement and rendering are free and do not advance simulation time');
  assert.deepEqual(errors,[]);assert.deepEqual(cross,[]);
  if(out)fs.writeFileSync(path.join(out,tag+'-observed.json'),JSON.stringify({near,blocked,away,other},null,2));
  console.log('TOWN_ROOF_OK',tag,JSON.stringify({near:near.pos,clamp:blocked.pos,alphas:blocked.roof,restored:away.pos,other:other.pos}));
 }finally{await ctx.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
