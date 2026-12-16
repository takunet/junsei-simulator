// Real offline title -> Free Life -> street -> loan bike. Use Node/Playwright
// after build. BICYCLE_HTML can select a different built artifact.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const origin='http://localhost/';
const html=path.resolve(process.env.BICYCLE_HTML||path.join(__dirname,'../index.html'));
const shots=process.env.BICYCLE_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
async function world(b,width,{story=false,noGL=false}={}){
 const ctx=await b.newContext({offline:true,viewport:{width,height:width>600?885:820},hasTouch:width<=600,reducedMotion:'reduce'});
 if(noGL)await ctx.addInitScript(()=>{
  const old=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...a){return /webgl/i.test(type)?null:old.call(this,type,...a)};
 });
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/'?
  r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort());
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(24000);
 const sel=id=>p.locator('#'+id);
 const hit=id=>width<=600?sel(id).tap():sel(id).click();
 const pos=()=>p.evaluate(()=>__JUN_3D.getBicycle());
 const footing=()=>p.evaluate(()=>{const s=__JUN_3D.getTownState();return [s.junX,s.junZ]});
 const economy=()=>p.evaluate(()=>{
  const c=__JUN_CORE,s=c.getSave();return {mode:c.mode,day:s.day,wallet:s.walletYen,time:s.rpg.timeSlot,hp:s.rpg.hp,version:s.version};
 });
 const shot=async(name)=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  if(shots)await p.locator('.town-full-stage').screenshot({path:path.join(shots,name+'-'+width+'.jpg'),type:'jpeg',quality:89});
 };
 try{
  await p.goto(origin);
  if(!story){await hit('modeFreeLink');await p.waitForURL('**/?mode=free');}
  await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await hit('subViewBackBtn');
  await p.locator('#rpgSubView.open').waitFor({state:'detached'});
  return {ctx,p,hit,sel,errors,pos,footing,economy,shot};
 }catch(e){await ctx.close();throw e}
}
async function keyboard(b){
 const w=await world(b,1365), {p,hit,sel,pos,footing,economy,shot}=w;
 try{
  await p.locator('#junBikeToggle:not(:disabled)').waitFor({state:'visible'});
  const baseline=await economy();
  await hit('junBikeToggle');
  const from=await pos();assert.equal(from.mounted,true);
  assert.equal(from.speed,0);
  await p.keyboard.down('KeyD');
  await p.waitForFunction(x=>{
   const a=__JUN_3D.getBicycle();return a?.x>x+1&&a.speed>2;
  },from.x);
  const moving=await pos();
  assert.ok(moving.spin>0&&moving.crank>0,'wheel and pedal motion follow the real ride');
  assert.ok(await p.evaluate(()=>{
   const a=__JUN_3D.getBicycle(),s=__JUN_3D.getTownState();
   return a.x===s.junX&&a.z===s.junZ;
  }));
  await p.waitForFunction(()=>__JUN_3D.getBicycle()?.x>=2.0);
  await p.keyboard.down('Space');
  await p.keyboard.up('KeyD');
  await p.waitForFunction(()=>__JUN_3D.getBicycle()?.speed===0);
  await p.keyboard.up('Space');
  const stopped=await pos();assert.ok(stopped.x>moving.x&&stopped.x<8.56);
  await p.locator('#junBikeToggle:not(:disabled)').waitFor({state:'visible'});
  await shot('bicycle-ride');
  await hit('junBikeToggle');
  assert.equal((await pos()).mounted,false);assert.equal((await pos()).dock,'shops');
  await shot('bicycle-east-parked');
  // From the actual eastern rack the bicycle faces back down the road.
  await p.keyboard.press('KeyB');
  const reverse=await pos();assert.equal(reverse.mounted,true);assert.ok(reverse.yaw<0);
  await p.keyboard.down('KeyA');
  await p.waitForFunction(()=>__JUN_3D.getBicycle()?.x<-.9);
  await p.keyboard.down('Space');await p.keyboard.up('KeyA');
  await p.waitForFunction(()=>__JUN_3D.getBicycle()?.speed===0);
  await p.keyboard.up('Space');
  await p.locator('#junBikeToggle:not(:disabled)').waitFor({state:'visible'});
  await p.keyboard.press('KeyB');
  assert.equal((await pos()).mounted,false);assert.equal((await pos()).dock,'home');
  assert.deepEqual(await economy(),baseline,'cycling cannot advance clock or change save balance');
  await p.keyboard.press('KeyB');assert.equal((await pos()).mounted,true);
  await hit('navWarpBtn');await hit('locHalows');
  await p.locator('#junMarketCanvas').waitFor({state:'attached'});
  assert.equal((await pos()).mounted,false,'normal building travel safely returns the borrowed bike');
  await hit('subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'detached'});
  assert.deepEqual(w.errors,[]);
  console.log('BICYCLE_KEYBOARD_OK',JSON.stringify({moving:moving.speed,stopped:[stopped.x,stopped.z],parked:'shops',unchanged:baseline}));
 }finally{await w.ctx.close();}
}
async function touch(b){
 const w=await world(b,390),{p,hit,sel,pos,shot,economy}=w;
 try{
  const btn=p.locator('#junBikeToggle:not(:disabled)');
  await btn.waitFor({state:'visible'});
  const before=await economy();
  await hit('junBikeToggle');
  assert.equal((await pos()).mounted,true);
  const cd=await w.ctx.newCDPSession(p);
  const j=await sel('joyBase').boundingBox();
  const finger={x:j.x+j.width/2+28,y:j.y+j.height/2,id:10};
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
  await p.waitForFunction(()=>__JUN_3D.getBicycle()?.speed>3.2);
  const bnd=await sel('junBikeBrake').boundingBox();
  const brake={x:bnd.x+bnd.width/2,y:bnd.y+bnd.height/2,id:11};
  assert.ok(bnd.height>=44 && brake.x>j.x,'touch brake is usable without hiding the joystick');
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger,brake]});
  await p.waitForFunction(()=>__JUN_3D.getBicycle()?.speed===0);
  const first=await pos();
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(first.x>-4.2&&first.x<8.56);
  assert.deepEqual(await economy(),before);
  await shot('bicycle-touch-stop');
  assert.deepEqual(w.errors,[]);
  console.log('BICYCLE_TOUCH_OK',JSON.stringify({stop:first.x,wallet:before.wallet}));
 }finally{await w.ctx.close();}
}
async function unaffected(b,{story,noGL}){
 const w=await world(b,390,{story,noGL});
 try{
  if(!noGL)await w.p.waitForFunction(()=>__JUN_3D.getTownState()?.time>.07);
  assert.equal(await w.sel('junBikeToggle').isVisible(),false,'optional bicycle must not replace the original route');
  if(story&&!noGL){
   const orig=await w.footing();await w.p.keyboard.down('KeyW');
   await w.p.waitForFunction(([x,z])=>Math.hypot(__JUN_3D.getTownState().junX-x,__JUN_3D.getTownState().junZ-z)>.45,orig);
   await w.p.keyboard.up('KeyW');
  }else{
   await w.hit('navWarpBtn');await w.hit('locHalows');await w.p.locator('#junMarketCanvas').waitFor({state:'attached'});
  }
  assert.deepEqual(w.errors,[]);
  console.log('BICYCLE_LEGACY_OK',story?'Story walking':'no WebGL warp');
 }finally{await w.ctx.close();}
}
(async()=>{
 const browser=await chromium.launch({args:['--disable-accelerated-2d-canvas']});
 try{
  await keyboard(browser);await touch(browser);
  await unaffected(browser,{story:true,noGL:false});
  await unaffected(browser,{story:false,noGL:true});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
