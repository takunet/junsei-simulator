// Offline, public smartphone/menu journey. Build first; LETTERS_HTML can pin a build.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=path.resolve(process.env.LETTERS_HTML||path.join(__dirname,'..','index.html'));
const shot=process.env.LETTERS_SHOTS;
const cases=process.env.LETTERS_CASE;
assert.ok(!cases||['journey','archive'].includes(cases));
if(shot)fs.mkdirSync(shot,{recursive:true});
const base='http://localhost/', storyKey='junchan_gamble_rpg_v7',freeKey=storyKey+'::free_life_v1';
const memory={people:{mio:{history:[{day:1,topic:1,stage:2}]},nao:{talk:1,visit:1,trust:2,lastStage:1,history:[{day:1,topic:0,stage:1}]}},events:{'harbor-mooring':1}};
const portDays={stock:[1,0,0,0],contacts:[
  {talk:1,visit:0,trust:2,lastStage:1},{talk:0,visit:0,trust:0,lastStage:0},{talk:0,visit:0,trust:1,lastStage:0}
]};
const oldStory={version:5,day:18,lastSavedAt:30001,walletYen:82700,junDebt:650000,rpg:{
  career:'student',prologueSeen:true,timeSlot:0,hp:72,portResidentMemory:memory,portDays,diary:['記録済みのストーリー']
}};
const free=(day,slot=0)=>({version:5,gameMode:'free',day,lastSavedAt:30002,walletYen:20000,junDebt:0,rpg:{
  career:'student',prologueSeen:true,timeSlot:slot,hp:72,portResidentMemory:memory,portDays,diary:['記録済みの自由生活'],
  onomichi:{basket:[5,1,2],album:[5,1,2],visits:1}
}});
async function session(browser,fixture,width=320){
 const ctx=await browser.newContext({offline:true,viewport:{width,height:865},hasTouch:width<540,
  locale:'ja-JP',reducedMotion:'reduce',
  storageState:{cookies:[],origins:[{origin:'http://localhost',localStorage:[
   {name:freeKey,value:JSON.stringify(fixture)},{name:storyKey,value:JSON.stringify(oldStory)}
  ]}]}});
 await ctx.route('**/*',r=>r.request().url().startsWith(base)&&new URL(r.request().url()).pathname==='/'?
    r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort());
 const p=await ctx.newPage(), errors=[], external=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))external.push(r.url())});
 p.setDefaultTimeout(13000);
 const q=id=>p.locator('#'+id);
 const tap=id=>width<540?q(id).tap():q(id).click();
 const state=()=>p.evaluate(()=>{
   const s=__JUN_CORE.getSave(),r=s.rpg;
   return {mode:__JUN_CORE.mode,day:s.day,slot:r.timeSlot,cash:s.walletYen,hp:r.hp,debt:__JUN_CORE.getTotalDebt(),
     mail:r.portLetters?.items||null,memory:r.portResidentMemory||null,contacts:r.portDays?.contacts||[],
     diary:r.diary,fish:r.onomichi?.basket||[],unread:(__JUN_PORT.summary().letterUnread||0)};
 });
 const close=async()=>{await tap('subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'detached'})};
 const open=async()=>{
   await tap('navPhoneBtn');
   const s=await p.evaluate(()=>__JUN_PORT.summary());
   assert.equal(await q('phoneContactsBtn').locator('.om-count').textContent(),(s.unread+(s.letterUnread||0))+'件');
   await tap('phoneContactsBtn');await q('port-person-0').waitFor();
   await tap('port-letter-inbox');
 };
 const skip=async()=>{
   if(await p.locator('#rpgSubView.open').count())await close();
   await p.evaluate(()=>{Math.random=()=>.987654321});
   await tap('hamburgerOpenBtn');await tap('navSkipBtn');
 };
 const home=async()=>{await tap('navWarpBtn');await tap('locHome')};
 const sleep=async()=>{
   if(await p.locator('#rpgSubView.open').count()&&await q('port-home').isVisible())await tap('port-home');
   else {if(await p.locator('#rpgSubView.open').count())await close();await home();}
   await tap('sleepNextDayBtn');await tap('morningRiseBtn');
   await p.locator('#rpgSubView.open .apt-first-actions').waitFor({state:'visible'});
   await close();
 };
 const thread=id=>tap('port-letter-thread-'+id);
 const phase=()=>p.locator('.port-letter-thread').getAttribute('data-letter-phase');
 const fit=async()=>assert.ok(await p.locator('#subViewBody').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
 const clean=()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[])};
 const snap=async name=>{if(shot)await p.screenshot({path:path.join(shot,name+'-'+width+'.png'),animations:'disabled'});};
 const play=async()=>{await tap('titleContinueBtn');if(await p.locator('#rpgSubView.open').count())await close()};
 await p.goto(base+'?mode=free');await play();
 return {ctx,p,q,tap,state,close,open,skip,sleep,thread,phase,fit,clean,snap,play};
}
function unchanged(before,after){
 for(const key of ['cash','hp','debt','memory','contacts','fish'])assert.deepEqual(after[key],before[key],key+' is not a reward or penalty');
}
async function journey(b){
 const f=await session(b,free(1));
 try {
  const baseline=await f.state();assert.equal(baseline.unread,1);
  await f.open();await f.fit();
  assert.equal(await f.q('port-letter-thread-makoto-stall').count(),0,'arrives on day two');
  await f.thread('mio-ferry'); assert.equal(await f.phase(),'read');
  assert.match(await f.p.locator('.port-letter-thread').innerText(),/窓の曇り/,'winter letter');
  assert.equal((await f.state()).unread,0);
  await f.tap('port-letter-reply-map');assert.equal(await f.phase(),'invited');
  assert.match(await f.p.locator('.port-letter-thread').innerText(),/時刻表の裏が空いとる/);
  assert.equal(await f.q('port-letter-visit').isDisabled(),true,'dry morning is outside the appointment');
  assert.equal((await f.state()).slot,0,'reading and replying do not advance time');
  unchanged(baseline,await f.state());
  await f.p.reload();await f.play();await f.open();await f.thread('mio-ferry');
  assert.equal(await f.phase(),'invited');assert.equal((await f.state()).mail['mio-ferry'].reply,'map');
  await f.skip();await f.open();await f.thread('mio-ferry');
  const before=await f.state();
  assert.equal(await f.q('port-letter-visit').isEnabled(),true);
  await f.snap('mio-appointment');
  await f.q('port-letter-visit').evaluate(btn=>{btn.click();btn.click()});
  const after=await f.state();
  assert.equal(after.slot,before.slot+1);assert.equal(after.day,before.day);
  unchanged(before,after);
  assert.equal(after.diary.filter(l=>l.includes('まちの受信箱｜澪')).length,1);
  assert.ok(after.diary.find(l=>l.includes('船のすれ違う所だけ二重線')));
  assert.equal(await f.phase(),'met');
  assert.equal(await f.q('port-letter-visit').count(),0,'completed scene cannot be repeated');
  await f.sleep();await f.open();
  assert.equal((await f.state()).day,2);assert.equal((await f.state()).unread,2);
  assert.equal(await f.q('port-letter-thread-mio-ferry').getAttribute('data-letter-phase'),'follow');
  await f.snap('inbox-followup');
  await f.thread('mio-ferry');assert.equal(await f.phase(),'archived');
  assert.match(await f.p.locator('.port-letter-thread').innerText(),/あの地図、待合に置いてみたよ/);
  assert.equal((await f.state()).unread,1);
  await f.tap('port-letter-inbox');await f.thread('makoto-stall');await f.tap('port-letter-reply-sign');
  assert.equal(await f.q('port-letter-visit').isDisabled(),true);
  assert.match(await f.p.locator('.port-letter-plan').innerText(),/今日はお休みです/);
  await f.sleep();await f.open();assert.equal((await f.state()).day,3);
  await f.thread('makoto-stall');assert.equal(await f.q('port-letter-visit').isEnabled(),true);
  await f.tap('port-letter-visit');
  const three=await f.state();
  assert.equal(three.slot,1);
  assert.ok(three.diary.some(l=>l.includes('字が埋もれる札を一枚')));
  assert.deepEqual(three.memory,memory);
  assert.deepEqual(three.contacts,portDays.contacts);
  assert.equal(three.mail['mio-ferry'].after,2,'follow-up read day is persistent');
  await f.tap('port-letter-inbox');assert.equal(await f.q('port-letter-thread-ritsu-photo').count(),0);
  await f.skip();await f.open();
  assert.equal(await f.q('port-letter-thread-ritsu-photo').getAttribute('data-letter-phase'),'new');
  await f.thread('ritsu-photo');
  await f.tap('port-letter-reply-light');
  assert.equal((await f.state()).mail['ritsu-photo'].reply,'light');
  await f.tap('port-letter-decline');assert.equal(await f.phase(),'declined');
  await f.p.reload();await f.play();await f.open();
  assert.equal(await f.q('port-letter-thread-mio-ferry').getAttribute('data-letter-phase'),'archived');
  assert.equal(await f.q('port-letter-thread-ritsu-photo').getAttribute('data-letter-phase'),'declined');
  assert.equal((await f.state()).unread,0);
  await f.p.reload();await f.tap('modeStoryLink');await f.p.waitForURL(u=>!u.searchParams.has('mode'));
  await f.play();
  await f.tap('navPhoneBtn');await f.tap('phoneContactsBtn');
  assert.equal(await f.q('port-letter-inbox').count(),0);
  assert.equal(await f.q('port-person-9').count(),1);
  const story=await f.state();
  assert.equal(story.mode,'story');assert.equal(story.cash,82700);assert.equal(story.day,18);assert.equal(story.mail,null);
  assert.deepEqual(story.memory,memory);assert.deepEqual(story.contacts,portDays.contacts);
  f.clean();
  console.log('LETTERS_JOURNEY_OK: 320px, actual phone, two multi-day meetings, one diary per meeting, next-day matching follow-up, closed hours, read/reply/decline survive reload, no change to old relationship or Story.');
 }finally{await f.ctx.close()}
}
async function archive(b){
 const data=free(180,1);
 data.rpg.portLetters={version:1,items:{
  'mio-ferry':{seen:177,decline:177},
  'makoto-stall':{seen:174,reply:'sign',replied:174},
 }};
 const f=await session(b,data,1365);
 try {
  await f.open();await f.fit();
  assert.equal(await f.q('port-letter-thread-mio-ferry').getAttribute('data-letter-phase'),'declined');
  assert.equal(await f.q('port-letter-thread-makoto-stall').getAttribute('data-letter-phase'),'expired');
  await f.thread('makoto-stall');
  assert.match(await f.p.locator('.port-letter-thread').innerText(),/予定の期間が終わりました/);
  assert.equal(await f.q('port-letter-visit').count(),0);
  await f.tap('port-letter-inbox');
  await f.thread('ritsu-photo');await f.tap('port-letter-reply-line');
  assert.match(await f.p.locator('.port-letter-thread').innerText(),/日が長いと、坂の影は遅くまで/);
  assert.match(await f.p.locator('.port-letter-plan').innerText(),/地域文庫の窓辺.*13:00/s,'rain uses an earlier indoor meeting');
  await f.snap('ritsu-rain-invitation');
  const before=await f.state();
  await f.tap('port-letter-visit');
  const after=await f.state();
  unchanged(before,after);
  assert.equal(after.slot,before.slot+1);
  assert.ok(after.diary.some(l=>l.includes('線路の先が一度だけ見える')));
  assert.equal(after.mail['ritsu-photo'].rain,true);
  f.clean();
  console.log('LETTERS_ARCHIVE_OK: desktop, summer text, rain changes place and hours, alternate reply changes scene, old decline and expired invite remain inert.');
 }finally{await f.ctx.close()}
}
(async()=>{
 const b=await chromium.launch();
 try{if(!cases||cases==='journey')await journey(b);if(!cases||cases==='archive')await archive(b)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
