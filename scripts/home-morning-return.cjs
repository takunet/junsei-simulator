const waitForSaveCore=require('./save-admission-ready.cjs');
// Actual actions only: let the UI create, rent and persist both modes.
// HOME_MORNING_HTML, HOME_MORNING_BEFORE, HOME_MORNING_SHOTS and HOME_MORNING_CASE are optional.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const html=process.env.HOME_MORNING_HTML||path.join(__dirname,'../index.html');
const old=process.env.HOME_MORNING_BEFORE, shots=process.env.HOME_MORNING_SHOTS;
const origin='http://localhost/';
if(shots)fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 async function run({mode='free',before=false,width=390,skipGL=false,scenario='home'}) {
  const ctx=await b.newContext({offline:true,viewport:{width,height:width<350?720:844},hasTouch:width<500,reducedMotion:'reduce',locale:'ja-JP'});
  // Isolate optional street happenings when testing a transition other than sleep.
  if(scenario!=='home')await ctx.addInitScript(()=>{Math.random=()=>.5});
  if(skipGL)await ctx.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(t,...a){return /^webgl/i.test(t)?null:get.call(this,t,...a)};
  });
  const p=await ctx.newPage(), errors=[], cross=[];
  p.setDefaultTimeout(16000);p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))cross.push(r.url())});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/'?
   r.fulfill({path:before?old:html,contentType:'text/html; charset=utf-8'}):r.abort());
  const q=id=>p.locator('#'+id), hit=id=>width<500?q(id).tap():q(id).click();
  const view=p.locator('#rpgSubView.open'), event=p.locator('#rpgEventModal.open');
  const closed=()=>view.waitFor({state:'detached'});
  const close=async()=>{await hit('subViewBackBtn');await closed()};
  const state=()=>p.evaluate(()=>{
   const c=__JUN_CORE,s=c.getSave(),r=s.rpg;
   return {mode:c.mode,day:s.day,slot:r.timeSlot,clock:s.clockMin,amount:s.walletYen,hp:r.hp,
     property:__JUN_HOUSING.current(s).id,debt:c.getTotalDebt(),deposit:__JUN_HOUSING.state(s).deposit,
     momFood:r.momFoodDays,sleeps:r.diary.filter(x=>x.includes('布団にこもって翌朝まで熟睡')).length,
     mornings:r.diary.filter(x=>x.includes('DAY2 朝起床')).length};
  });
  const shot=async label=>{if(shots)await p.screenshot({path:path.join(shots,[before?'before':'after',mode,scenario,width,label].join('-')+'.jpg'),type:'jpeg',quality:85})};
  const home=async(title='渡船場のワンルーム')=>{
   await q('subViewTitle').filter({hasText:title}).waitFor({state:'visible'});
   assert.equal(await p.locator('#homeCookingQuickBtn').isVisible(),true);
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const box=await q('homeCookingQuickBtn').boundingBox(), v=p.viewportSize();
   assert.ok(box&&box.y>=0&&box.y+box.height<=v.height&&box.x>=0&&box.x+box.width<=v.width,'kitchen action fits first viewport: '+JSON.stringify({box,v}));
  };
  const kit=async()=>{
    await hit('homeCookingQuickBtn');
    await p.locator('#port-kitchen[aria-current="page"]').waitFor({state:'visible'});
    if(!before && mode==='free' && (await state()).property==='harbor-studio'){
      assert.match(await p.locator('#subViewTitle').innerText(),/渡船場のワンルーム.*台所/);
    }
  };
  const reopenRented=async()=>{
   await hit('navPhoneBtn');await hit('phoneHousingBtn');await hit('housingHomeBtn');await home();
  };
  try {
   await p.goto(origin+(mode==='free'?'?mode=free':''),{waitUntil:'domcontentloaded'});
   await waitForSaveCore(p);
   if(mode==='free')await q('lifeStartCash').selectOption('100000');
   await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await home('坂の上の自宅');
   if(mode==='free'&&scenario==='home'){
    await close();await hit('navPhoneBtn');await hit('phoneHousingBtn');
    await hit('housingPreview-harbor-studio');await hit('housingReviewBtn');await hit('housingCommitBtn');
    await hit('housingHomeBtn');await home();
   }
   const was=await state();
   if(scenario==='parents'){
    await close();await hit('navWarpBtn');await hit('locParents');await hit('goParentsTrain');await hit('skipRail');
    await q('subViewTitle').filter({hasText:'岡山市南区'}).waitFor({state:'visible'});
    await hit('momDinnerBtn');await closed();
    const after=await state();
    assert.equal(after.amount,was.amount-800);
    assert.equal(after.hp,Math.min(100,was.hp+55));
    assert.deepEqual([after.day,after.slot,after.momFood,after.sleeps],[1,1,3,0]);
    assert.equal(await q('morningRiseBtn').isVisible(),false);
   }else if(scenario==='street'){
    await close();
    for(let i=0;i<5;i++){await hit('navWarpBtn');await hit('navSkipBtn')}
    await q('morningRiseBtn').waitFor({state:'visible'});await hit('morningRiseBtn');await closed();
    const after=await state();
    assert.deepEqual([after.day,after.slot,after.amount,after.sleeps],[2,0,was.amount-1000,0]);
    assert.equal(await q('homeCookingQuickBtn').isVisible(),false);
   }else{
    await hit('sleepNextDayBtn');await q('morningRiseBtn').waitFor({state:'visible'});
    assert.match(await p.locator('#rpgEventBox .rpg-ev-title').innerText(),/DAY 2/);
    assert.ok((await q('morningRiseBtn').innerText()).includes('布団から起き上がる'));
    const morning=await state();
    if(mode==='free')assert.deepEqual([was.property,was.deposit,was.amount],['harbor-studio',18000,70000]);
    assert.deepEqual(morning,{...was,day:2,slot:0,clock:540,amount:was.amount-1000,hp:Math.min(100,was.hp+65+14),sleeps:1,mornings:1});
    await shot('futon');
    if(width>=500){await q('morningRiseBtn').focus();await p.keyboard.press('Enter')}else await hit('morningRiseBtn');
    await event.waitFor({state:'detached'});
    if(before||mode==='story'){
     await closed();assert.equal(await q('homeCookingQuickBtn').isVisible(),false);
     await shot('after-rise-street');
    }else{
     await home();await shot('after-rise-home');await kit();await shot('kitchen');
    }
    assert.deepEqual(await state(),morning,'rising or opening kitchen must not repeat the night');
    if(mode==='free'&&!before){
     await p.reload({waitUntil:'domcontentloaded'});await hit('titleContinueBtn');
     await closed();assert.equal(await q('morningRiseBtn').isVisible(),false,'loading continues at the street, with no wake modal replay');
     assert.deepEqual(await state(),morning,'reload must not repeat the night');
     await reopenRented();await kit();assert.deepEqual(await state(),morning);
     if(width===320){
      const slot=async()=>{
       await hit('navWarpBtn');await hit('navSaveBtn');await p.locator('.dtab[data-tab="codex"]').tap();
       return p.locator('#manualSaveSlots > div').first();
      };
      await close();
      const saveRow=await slot();
      await saveRow.getByRole('button',{name:'保存',exact:true}).tap();
      await saveRow.getByText(/SLOT 1.*DAY 2/).waitFor({state:'visible'});
      await hit('drawerCloseBtn');await hit('navWarpBtn');await hit('navSkipBtn');
      assert.equal((await state()).slot,1);
      const loadRow=await slot();
      await loadRow.getByRole('button',{name:'復元',exact:true}).tap();
      await loadRow.getByRole('button',{name:'再タップで復元',exact:true}).tap();
      assert.deepEqual(await state(),morning,'manual restore keeps the same household and single dawn debit');
      await hit('drawerCloseBtn');await reopenRented();await kit();
     }
    }
   }
   assert.deepEqual(errors,[]);assert.deepEqual(cross,[]);
   console.log('HOME_MORNING_RETURN_OK',JSON.stringify({mode,width,before,scenario,final:await state()}));
  }finally{await ctx.close()}
 }
 try{
  const only=process.env.HOME_MORNING_CASE;
  const cases=[
   ...(old?[['before',{before:true}]]:[]),['390',{}],['320',{width:320,skipGL:true}],
   ['story',{width:1280,skipGL:true,mode:'story'}],
   ['parents',{width:320,skipGL:true,scenario:'parents'}],
   ['street',{width:320,skipGL:true,scenario:'street'}]
  ].filter(([name])=>!only||only===name);
  assert.ok(cases.length,'unknown HOME_MORNING_CASE');
  for(const [,args] of cases)await run(args);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
