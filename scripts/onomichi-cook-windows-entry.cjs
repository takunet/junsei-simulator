/* Run after node src/build.js. All actions use public touch controls; the
 * optional prior build creates a real legacy save in the same browser.
 * COOK_HTML, COOK_LEGACY_HTML and COOK_SHOTS may select files. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const html=process.env.COOK_HTML||path.resolve(__dirname,'../index.html');
const prior=process.env.COOK_LEGACY_HTML;
const shots=process.env.COOK_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const origin='http://localhost/junsei-simulator/';
const FREE_KEY='junchan_gamble_rpg_v7::free_life_v1';
const STORY_KEY='junchan_gamble_rpg_v7';
async function world(browser,kind,old){
  const c=await browser.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP'});
  let file=old||html;
  await c.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/junsei-simulator/'?
    r.fulfill({path:file,contentType:'text/html; charset=utf-8'}):r.abort());
  const p=await c.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
  const q=s=>p.locator(s);
  const tap=s=>q(s).tap();
  const sub=q('#rpgSubView.open');
  const close=async()=>{if(await sub.count()){await tap('#subViewBackBtn');await sub.waitFor({state:'hidden'});}};
  const shot=s=>shots?p.screenshot({path:path.join(shots,kind+'-'+s+'.png')}):null;
  const read=()=>p.evaluate((key)=>{
    const s=__JUN_CORE.getSave(),r=s.rpg,d=r.portDays||{};
    const k=JSON.parse(localStorage.getItem(key)||'null');
    return {mode:__JUN_CORE.mode,day:s.day,slot:r.timeSlot,hp:r.hp,cash:s.walletYen,debt:s.junDebt,version:s.version,
      stock:d.stock||[0,0,0,0],lots:d.food?.lots.map(i=>[i.kind,i.qty])||[],cooked:d.cooked??null,
      bits:d.cookWindows??null,hasBits:Object.hasOwn(d,'cookWindows'),meals:d.meals||0,known:r.portKitchen?.made||{},
      diary:r.diary?.filter(x=>x.includes('を食べた。HP＋')).slice(0,10)||[],
      persistedBits:k?.rpg?.portDays?.cookWindows??null};
  },kind==='story'?STORY_KEY:FREE_KEY);
  const start=async(first=true)=>{
    if(first){
      await p.goto(origin);assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
      if(kind!=='story'){await tap('#modeFreeLink');await p.waitForURL('**/?mode=free');}
    }else await p.reload();
    await tap(first?'#titleNewGameBtn':'#titleContinueBtn');
    if(first)await tap('#wakeUpStartBtn');
    const n=await read();
    assert.equal(n.mode,kind==='story'?'story':'free');
  };
  const kitchen=async()=>{
    await close();await tap('#navPhoneBtn');await tap('#phoneKitchenBtn');await q('#port-cook-0').waitFor();
  };
  const groceries=async(items)=>{
    await kitchen();await tap('#port-store');
    for(const item of items){
      const row=q('#port-buy-'+item);
      if(!(await row.isVisible())){
        const group=row.locator('xpath=ancestor::details[1]/summary');
        if(await group.count())await group.tap();
      }
      await row.tap();await tap('#port-confirm');
    }
  };
  const wait=async(slot)=>{
    await close();await tap('#navWarpBtn');await tap('#navSkipBtn');
    await p.waitForFunction(slot=>__JUN_CORE.getSave().rpg.timeSlot===slot,slot);
    const evt=q('#rpgEventModal.open');
    if(await evt.count()){
      const buttons=evt.getByRole('button');
      if(await buttons.count()===1)await buttons.tap();
    }
  };
  const sleep=async()=>{
    await tap('#port-home');await tap('#sleepNextDayBtn');
    await q('#morningRiseBtn').waitFor();
    await shot('next-morning');await tap('#morningRiseBtn');
  };
  const rapid=async(selector)=>{
    const el=q(selector);await el.scrollIntoViewIfNeeded();
    const r=await el.boundingBox(),dev=await c.newCDPSession(p), pt={x:r.x+r.width/2,y:r.y+r.height/2};
    for(let i=0;i<2;i++){
      await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
      await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await dev.detach();
  };
  const drawer=async()=>{
    await close();await tap('#navWarpBtn');await tap('#navSaveBtn');await tap('.dtab[data-tab=codex]');
  };
  return {c,p,q,tap,close,shot,read,start,kitchen,groceries,wait,sleep,rapid,drawer,errors,useCandidate:()=>{file=html;}};
}
const basic='#port-cook-0', book='#port-recipe-nori-rice', plan='#port-cook-plan';
const qty=(s,k)=>s.lots.filter(n=>n[0]===k).reduce((sum,n)=>sum+n[1],0);
function sameFrame(a,b){
  for(const k of ['day','slot','cash','debt','version'])assert.equal(a[k],b[k],k+' unaffected by cooking');
}
async function free(browser){
 const w=await world(browser,'free'),{p,q,tap,close,shot,read,start,kitchen,groceries,wait,sleep,rapid,drawer,errors}=w;
 try {
  await start();await groceries([0,0,0,1,1,113]);await tap('#port-kitchen');
  const initial=await read();
  assert.deepEqual(initial.stock,[3,2,0,0]);assert.equal(qty(initial,13),1);
  assert.equal(initial.hasBits,false);
  await rapid(basic);await q('#port-result').filter({hasText:'ふわとろ玉子丼を食べた'}).waitFor();
  const am=await read();sameFrame(am,initial);assert.equal(am.hp,Math.min(100,initial.hp+9));
  assert.deepEqual(am.stock,[2,1,0,0]);assert.equal(qty(am,13),1);
  assert.equal(am.bits,1);assert.equal(am.cooked,1);assert.equal(am.persistedBits,1);
  assert.equal(am.diary.length,1);assert.equal(am.meals,1);
  assert.ok(await q(basic).isDisabled());
  assert.match(await q('#subViewBody').innerText(),/次は夕方17:00/);
  await tap(book);assert.ok(await q(plan).isDisabled(),'basic cooking blocks cookbook for same window');
  await shot('morning-used');await start(false);
  assert.deepEqual(await read(),am,'morning stock, benefit, and used window reload together');
  await wait(1);await kitchen();
  assert.ok(await q(basic).isDisabled(),'09 and 13 share a window');
  await wait(2);await kitchen();
  assert.match(await q('#subViewBody').innerText(),/いまは夕方以降の自炊枠/);
  assert.equal(await q(basic).isEnabled(),true);
  const preDinner=await read();
  await tap(book);assert.ok(await q(plan).isEnabled());await shot('evening-ready');
  await rapid(plan);await q('#port-result').filter({hasText:'海苔むすびを食べた'}).waitFor();
  const dinner=await read();sameFrame(dinner,preDinner);
  assert.equal(dinner.hp,Math.min(100,preDinner.hp+9));assert.deepEqual(dinner.stock,[1,1,0,0]);
  assert.equal(qty(dinner,13),0);assert.equal(dinner.bits,3);assert.equal(dinner.persistedBits,3);
  assert.equal(dinner.meals,2);assert.equal(dinner.diary.length,2);assert.equal(dinner.known['nori-rice'],1);
  assert.ok(await q(plan).isDisabled());await shot('evening-used');
  await kitchen();assert.ok(await q(basic).isDisabled(),'cookbook cooking blocks simple recipes');
  await drawer();
  const row=q('#manualSaveSlots [aria-label="セーブ枠 1"]');
  await row.getByRole('button',{name:'保存',exact:true}).tap();
  assert.match(await q('#saveMsg').innerText(),/SLOT 1 に保存しました/);
  await tap('#drawerCloseBtn');
  await start(false);assert.deepEqual(await read(),dinner,'dinner survives normal reload');
  await wait(3);assert.equal((await read()).slot,3);
  await drawer();
  await row.getByRole('button',{name:'復元',exact:true}).tap();
  await row.getByRole('button',{name:'再タップで復元',exact:true}).tap();
  await p.waitForFunction(()=>__JUN_CORE.getSave().rpg.timeSlot===2);
  await tap('#drawerCloseBtn');assert.deepEqual(await read(),dinner,'the manual slot restores both windows and exact stock');
  await kitchen();assert.ok(await q(basic).isDisabled());
  await sleep();const dawn=await read();
  assert.equal(dawn.day,2);assert.equal(dawn.slot,0);assert.equal(dawn.cash,dinner.cash-1000);
  await kitchen();assert.ok(await q(basic).isEnabled(),'new day opens after prior two');
  const beforeNewMeal=await read();
  await tap(basic);const nextMeal=await read();sameFrame(nextMeal,beforeNewMeal);
  assert.equal(nextMeal.cooked,2);assert.equal(nextMeal.bits,1);assert.equal(nextMeal.meals,1);
  assert.deepEqual(nextMeal.stock,[0,0,0,0]);
  assert.deepEqual(errors,[]);
  console.log('COOK_WINDOWS_FREE_OK',JSON.stringify({width:390,first:[am.day,am.slot,am.bits,am.stock],second:[dinner.day,dinner.slot,dinner.bits,dinner.stock],next:[nextMeal.day,nextMeal.slot,nextMeal.bits,nextMeal.stock]}));
 }finally{await w.c.close();}
}
async function story(browser){
 const w=await world(browser,'story'),{q,tap,read,start,groceries,kitchen,wait,errors}=w;
 try{
  await start();await groceries([0,0,1,1]);await tap('#port-kitchen');const before=await read();
  assert.match(await q('#subViewBody').innerText(),/自炊は1日1回/);
  assert.equal(await q('.port-cookbook').count(),0);
  await tap(basic);const first=await read();sameFrame(first,before);
  assert.equal(first.hp,Math.min(100,before.hp+9));assert.deepEqual(first.stock,[1,1,0,0]);assert.equal(first.hasBits,false);
  await wait(1);await wait(2);await kitchen();
  const afternoon=await read();assert.ok(await q(basic).isDisabled());
  assert.match(await q('#subViewBody').innerText(),/今日はもう自炊しました。次は明日の朝/);
  assert.equal(afternoon.cooked,1);assert.equal(afternoon.hasBits,false);assert.equal(afternoon.persistedBits,null);
  assert.deepEqual(afternoon.stock,first.stock);assert.deepEqual(errors,[]);
  console.log('COOK_WINDOWS_STORY_OK',JSON.stringify({width:390,initial:before.hp,recovered:first.hp,blockedAt:afternoon.slot,cooked:afternoon.cooked,hasBits:afternoon.hasBits}));
 }finally{await w.c.close();}
}
async function legacy(browser){
 const w=await world(browser,'legacy',prior),{q,tap,read,start,groceries,kitchen,wait,sleep,useCandidate,errors}=w;
 try{
  await start();await groceries([0,0,1,1]);await tap('#port-kitchen');await tap(basic);const old=await read();
  assert.equal(old.cooked,1);assert.equal(old.hasBits,false);
  useCandidate();await start(false);await wait(1);await wait(2);await kitchen();
  assert.ok(await q(basic).isDisabled(),'legacy already cooked today remains blocked');
  assert.equal((await read()).hasBits,false);assert.deepEqual((await read()).stock,[1,1,0,0]);
  await sleep();await kitchen();assert.ok(await q(basic).isEnabled(),'legacy opens both windows on the next day');
  await tap(basic);const next=await read();assert.equal(next.cooked,2);assert.equal(next.bits,1);
  assert.deepEqual(next.stock,[0,0,0,0]);assert.deepEqual(errors,[]);
  console.log('COOK_WINDOWS_LEGACY_OK',JSON.stringify({width:390,old:old.cooked,next:next.cooked,bits:next.bits}));
 }finally{await w.c.close();}
}
(async()=>{
 const browser=await chromium.launch();
 try{
  await free(browser);await story(browser);
  if(prior)await legacy(browser);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
