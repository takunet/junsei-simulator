// Player-visible actions must fit without Playwright auto-scrolling them.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const html=process.env.HOME_FIRST_HTML||path.join(__dirname,'../index.html');
const old=process.env.HOME_FIRST_BEFORE, shots=process.env.HOME_FIRST_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 async function home({width,mode='free',file=html,skipGL=false}) {
  const ctx=await b.newContext({offline:true,viewport:{width,height:width<350?720:844},hasTouch:true,reducedMotion:'reduce'});
  if(skipGL)await ctx.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){
   return /^webgl/i.test(t)?null:get.call(this,t,...a);};});
  await ctx.route('http://localhost/**',r=>r.fulfill({path:file,contentType:'text/html; charset=utf-8'}));
  const p=await ctx.newPage(), errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
  await p.goto('http://localhost/?mode='+mode,{waitUntil:'domcontentloaded'});
  await p.locator('#titleNewGameBtn').tap();await p.locator('#wakeUpStartBtn').tap();
  await p.locator('#homeQuay').waitFor({state:'attached'});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  return {ctx,p,errors};
 }
 async function within(p,id) {
  const el=p.locator('#'+id);await el.waitFor({state:'visible'});
  const box=await el.boundingBox();
  const v=p.viewportSize();
  assert.ok(box&&box.width>=44&&box.height>=44&&box.y>=0&&box.y+box.height<=v.height&&box.x>=0&&box.x+box.width<=v.width,
    '#'+id+' must be tappable without scrolling: '+JSON.stringify(box));
  return box;
 }
 try{
  if(old){
   const item=await home({width:390,file:old});
   try{
    const town=await item.p.locator('#leaveRoomToTownBtn').boundingBox(), fish=await item.p.locator('#homeQuay').boundingBox();
    assert.ok(town?.y>844 && fish?.y>844,'old home screen reproduced the below-view controls');
    if(shots)await item.p.screenshot({path:path.join(shots,'before-390.jpg'),type:'jpeg',quality:87});
    console.log('HOME_FIRST_BEFORE',JSON.stringify({town:town.y,fish:fish.y}));
   }finally{await item.ctx.close();}
  }
  for(const test of [{width:390,action:'homeCookingQuickBtn',view:'#port-kitchen[aria-current="page"]'},
    {width:320,action:'homeQuay',view:'#quayFishing',skipGL:true},
    {width:390,action:'leaveRoomToTownBtn',view:'#junBikeToggle',skipGL:false},
    {width:320,mode:'story',action:'homeQuay',view:'#quayFishing',skipGL:true}]){
   const item=await home(test);
   try{
    const coords={};
    for(const id of ['homeCookingQuickBtn','leaveRoomToTownBtn','homeQuay'])coords[id]=await within(item.p,id);
    assert.deepEqual(await item.p.evaluate(()=>[__JUN_CORE.getSave().day,__JUN_CORE.getSave().rpg.timeSlot]),[1,0]);
    if(shots&&test.action==='homeCookingQuickBtn')await item.p.screenshot({path:path.join(shots,'after-390.jpg'),type:'jpeg',quality:87});
    const b=coords[test.action];await item.p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
    await item.p.locator(test.view).waitFor({state:'visible'});
    assert.deepEqual(await item.p.evaluate(()=>[__JUN_CORE.getSave().day,__JUN_CORE.getSave().rpg.timeSlot]),[1,0]);
    if(test.action==='leaveRoomToTownBtn'){
      await item.p.locator('#navWarpBtn').tap();
      for(const category of ['暮らし','遊び']){
        await item.p.locator('.town-filters').getByRole('button',{name:category,exact:true}).tap();
        assert.equal(await item.p.locator('#locQuay').isVisible(),true,'shore must be discoverable under '+category);
      }
      await item.p.locator('.town-filters').getByRole('button',{name:'仕事・学校',exact:true}).tap();
      assert.equal(await item.p.locator('#locQuay').isVisible(),false,'unrelated category stays filtered');
      await item.p.locator('.town-filters').getByRole('button',{name:'遊び',exact:true}).tap();
      await item.p.locator('#locQuay').tap();
      await item.p.locator('#quayFishing').waitFor({state:'visible'});
    }
    assert.deepEqual(item.errors,[]);
    console.log('HOME_FIRST_ACTIONS_OK',test.width,test.mode||'free',test.action,Math.round(b.y));
   }finally{await item.ctx.close();}
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
