const waitForSaveCore=require('./save-admission-ready.cjs');
// End-to-end day using only player-facing taps. No saves, clocks, money or RNG injected.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=process.env.ROUTINE_HTML||path.resolve(__dirname,'../index.html');
const shots=process.env.ROUTINE_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const ctx=await b.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 await p.route('http://localhost/junsei-simulator/**',r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
 const q=id=>p.locator('#'+id), tap=id=>q(id).tap(), action=id=>p.locator('[data-career-action="'+id+'"]').tap();
 const close=async()=>{if(await p.locator('#rpgSubView.open').count())await tap('subViewBackBtn');};
 const get=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),d=s.rpg.portDays;
  return {day:s.day,slot:s.rpg.timeSlot,wallet:s.walletYen,hp:s.rpg.hp,meals:d?.meals,bits:d?.cookWindows,stock:d?.stock,
    wage:s.rpg.neighborhoodWork?.recent?.[0]?.earned,booking:s.rpg.neighborhoodWork?.booking};});
 const shot=name=>shots?p.screenshot({path:path.join(shots,name+'.jpg'),type:'jpeg',quality:87}):null;
 const buy=async()=>{for(const id of [0,1]){await tap('port-buy-'+id);await tap('port-confirm');}};
 const checkpoint=async()=>{if(await p.locator('#rpgEventModal.open button').count()===1)await p.locator('#rpgEventModal.open button').tap();};
 try{
  // Establish a genuinely empty profile before admission can legitimately
  // create its initial guarded save. Then verify the actual fresh Core.
  assert.deepEqual(await ctx.storageState(),{cookies:[],origins:[]});
  await p.goto('http://localhost/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  await waitForSaveCore(p);
  const fresh=await p.evaluate(()=>{const s=__JUN_CORE.getSave();return {mode:__JUN_CORE.mode,day:s.day,wallet:s.walletYen,career:s.rpg.career,story:localStorage.getItem('junchan_gamble_rpg_v7'),slot:localStorage.getItem('junsei_manual_save_slots_v1::free_life')}});
  assert.deepEqual(fresh,{mode:'free',day:1,wallet:30000,career:'student',story:null,slot:null});
  await q('lifeStartCareer').selectOption('freeter');await tap('titleNewGameBtn');await tap('wakeUpStartBtn');
  await tap('homeCookingQuickBtn');await tap('port-store');await buy();await tap('port-kitchen');await tap('port-cook-0');
  const morning=await get();assert.equal(morning.slot,0);assert.equal(morning.wallet,29790);assert.equal(morning.meals,1);assert.equal(morning.bits,1);await shot('breakfast');
  await close();await tap('navPhoneBtn');await tap('phoneJobsBtn');
  for(const v of ['board','open-corner','interview','answer-1','answer-0','answer-2','reserve-1-2'])await action(v);
  await close();await tap('navWarpBtn');await tap('locHalows');await tap('junMarketBuy');await buy();
  assert.equal((await get()).wallet,29580);
  await close();await tap('navPhoneBtn');await tap('phoneJobsBtn');await action('board');await action('reserved');
  await action('wait-shift');await checkpoint();
  if((await get()).slot===1){await action('wait-shift');await checkpoint();}
  assert.equal((await get()).slot,2);await shot('shift-ready');
  await action('start');for(const v of ['scan-rice','scan-rice','scan-tea','scan-cake','scan-done'])await action(v);
  await p.locator('[data-career-action^=task-]').filter({hasText:'¥324'}).tap();await action('task-0');
  await p.locator('[data-career-action=finished]').waitFor();await checkpoint();
  const paid=await get();assert.equal(paid.wage,4800);assert.equal(paid.booking,null);assert.equal(paid.slot,3);await shot('payslip');
  await close();await tap('navWarpBtn');await tap('locHome');await tap('homeCookingQuickBtn');await tap('port-cook-0');
  const dinner=await get();assert.equal(dinner.meals,2);assert.equal(dinner.bits,3);assert.equal(dinner.wallet,paid.wallet);await shot('dinner');
  await tap('port-home');await tap('sleepNextDayBtn');await tap('morningRiseBtn');
  await q('homeCookingQuickBtn').waitFor({state:'visible'});const hr=await q('homeCookingQuickBtn').boundingBox();
  assert.ok(hr?.y>=0&&hr.y+hr.height<844);await shot('home-morning');
  const dawn=await get();assert.equal(dawn.day,2);assert.equal(dawn.slot,0);assert.equal(dawn.wallet,dinner.wallet-1000);
  await p.reload({waitUntil:'domcontentloaded'});await tap('titleContinueBtn');
  const saved=await get();assert.equal(saved.wage,4800);assert.equal(saved.wallet,dawn.wallet);assert.equal(saved.day,2);
  assert.deepEqual(errors,[]);
  console.log('FREE_LIFE_WORKDAY_OK',JSON.stringify({morning,paid,dinner,dawn,saved}));
 }finally{await ctx.close();await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
