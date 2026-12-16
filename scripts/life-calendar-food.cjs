// Offline, browser-level test for the annual calendar and food storage.
// Run after node src/build.js. WAVE6_BASE/WAVE6_HTML select built artifacts;
// WAVE6_NO_GL=1 tests the same game entry without optional WebGL.
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin='http://localhost/';
const candidate=path.resolve(process.env.WAVE6_HTML||path.join(__dirname,'../index.html'));
const baseline=process.env.WAVE6_BASE;
const evidence=process.env.WAVE6_SHOTS;
const width=Number(process.env.WAVE6_WIDTH||360);
const storyKey='junchan_gamble_rpg_v7';
const freeKey=storyKey+'::free_life_v1';
const oldFood={stock:[2,3,4,3],owned:[true,false,false,false],spots:[0,-1,-1],contacts:[],clean:1,cooked:0,mealDay:400,meals:0,spent:1770};
const oldStory={version:5,day:58,walletYen:123456,junDebt:713000,balls:55,totalSpins:18,
  rpg:{career:'student',credits:55,timeSlot:0,prologueSeen:true,portDays:{...oldFood,stock:[1,1,1,1],mealDay:58}}};
const oldFree={version:5,gameMode:'free',day:400,walletYen:123456,junDebt:0,balls:55,totalSpins:18,
  rpg:{career:'regular',credits:0,timeSlot:0,prologueSeen:true,portDays:oldFood}};
if(evidence)fs.mkdirSync(evidence,{recursive:true});

async function context(browser,file,seedSave={}) {
  const ctx=await browser.newContext({offline:true,viewport:{width,height:width<=500?800:960},hasTouch:width<=500,
    reducedMotion:process.env.WAVE6_MOTION||'reduce',locale:'ja-JP'});
  await ctx.addInitScript(({noGl,seedSave})=>{
    if(noGl){
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return /webgl/i.test(type) ? null:original.call(this,type,...args);
      };
    }
    let seed=0x16ab369;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(const [k,v] of Object.entries(seedSave)){
      if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));
    }
  },{noGl:process.env.WAVE6_NO_GL==='1',seedSave});
  const page=await ctx.newPage();page.setDefaultTimeout(16000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/' ?
    r.fulfill({path:file,contentType:'text/html; charset=utf-8'}) : r.abort());
  const hit=id=>{const loc=page.locator('#'+id);return width<=500?loc.tap():loc.click()};
  const ready=()=>page.waitForFunction(()=>window.__JUN_RPG && window.__JUN_PORT && window.__JUN_CORE);
  const visible=id=>page.locator('#'+id).isVisible();
  const leave=async()=>{
    await page.press('#subViewBackBtn','Escape');
    await page.locator('#rpgSubView.open').waitFor({state:'detached'});
  };
  const shot=async(label,selector='#rpgSubView')=>{
    const view=page.locator(selector);
    assert.ok(await view.evaluate(el=>el.scrollWidth<=el.clientWidth+2 &&
      document.documentElement.scrollWidth<=innerWidth+2), label+' overflow at '+width);
    if(evidence)await view.screenshot({path:path.join(evidence,label+'-'+width+'.png'),animations:'disabled'});
  };
  const state=()=>page.evaluate(()=>{
    const c=__JUN_CORE,s=c.getSave(),r=s.rpg;
    const d=r.portDays||{};
    return {mode:c.mode,day:s.day,clock:s.clockMin,slot:r.timeSlot,cash:s.walletYen,hp:r.hp,
      version:s.version,debt:c.getTotalDebt(),career:r.career,ledger:s.cashLedger,sanity:s.sanity,
      stock:d.stock||[0,0,0,0],food:d.food||null,spent:d.spent||0,meals:d.meals||0,
      deadline:!!document.querySelector('#rpgEventModal.open #dlBankruptBtn')};
  });
  const advance=async steps=>{
    await page.evaluate(steps=>__JUN_RPG.advanceTimeSlot(steps,{skipHappening:true}),steps);
    if(await visible('morningRiseBtn'))await hit('morningRiseBtn');
  };
  const openHome=async()=>{
    // Town building card is in the quick-destination drawer even when the
    // standing camera is elsewhere; this does not advance the game clock.
    await hit('navWarpBtn');await hit('locHome');
    await page.locator('.port-home').waitFor({state:'visible'});
  };
  const startFree=async(fresh=true)=>{
    await page.goto(origin);await ready();
    await hit('modeFreeLink');
    await page.waitForURL('**/?mode=free');await ready();
    if(fresh){
      await page.selectOption('#lifeStartCash','100000');
      await page.selectOption('#lifeStartCareer','regular');
      await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
    }else await hit('titleContinueBtn');
  };
  return {ctx,page,errors,hit,ready,visible,leave,shot,state,advance,openHome,startFree};
}
const financial=({food,meals,stock,spent,...s})=>s;
const shortActions=({cash,hp,day,slot,stock,food,spent})=>({cash,hp,day,slot,stock,food,spent});

async function calendar(world) {
  const {page,hit,shot,state}=world;
  const table=await page.evaluate(()=>{
    const cal=__JUN_LIFE_CALENDAR;
    if(!cal)return null;
    const months=[31,28,31,30,31,30,31,31,30,31,30,31];
    const season=[],weather=[],events=[];
    const original=Math.random;
    let calls=0;
    Math.random=()=>{calls++;return .5};
    try{
      let sum=0;
      for(let i=0;i<12;i++){const day=sum+1;season.push(cal.date(day).season);sum+=months[i];}
      for(let day=1;day<=730;day++){
        const d=cal.date(day),w=cal.weather(day);
        const prior=cal.date(day-1), index=(day-1)%365+1;
        if(d.day!==day || d.year!==Math.ceil(day/365) || d.dayOfYear!==index)throw Error('bad date '+day+' '+JSON.stringify(d));
        if(d.date<1 || d.date>months[d.month-1])throw Error('bad month/day '+day);
        if(d.weekday!=='月火水木金土日'[(day-1)%7])throw Error('bad weekday '+day+' '+d.weekday);
        if(JSON.stringify(w)!==JSON.stringify(cal.weather(day)))throw Error('nondeterministic weather');
        if(typeof w.id!=='string' || typeof w.label!=='string' || !(w.wet>=0 && w.wet<=1) || !(w.fog>=0 && w.fog<=1))throw Error('weather contract '+JSON.stringify(w));
        if(!weather.includes(w.id))weather.push(w.id);
        const event=cal.event(day);
        if(event)events.push([day,event]);
        if(day>1&&prior.month===d.month&&d.date!==prior.date+1)throw Error('broken month progression '+day);
      }
      const expected=[];
      const old=['晴れ','晴れ','雨','くもり','晴れ','くもり','晴れ','雨','晴れ','晴れ','くもり','晴れ','雨','くもり','晴れ'];
      for(let day=1;day<=73;day++){
        const n=day-1,d=cal.date(day,'story'),w=cal.weather(day,'story');
        if(d.season!==['春','夏','秋','冬'][Math.floor(n/15)%4] ||
          w.legacyLabel!==old[(n+Math.floor(n/15)*4)%old.length]) throw Error('story changed '+day);
        expected.push(d.season);
      }
      const f=cal.forecast(364,4);
      if(f.length!==4 || f.some((row,i)=>row.day!==364+i ||
        JSON.stringify(row.date)!==JSON.stringify(cal.date(364+i)) ||
        JSON.stringify(row.weather)!==JSON.stringify(cal.weather(364+i))))throw Error('forecast diverges across the year boundary');
      return {season,weather,eventCount:events.length,calls,dates:[1,31,32,59,60,365,366,730,731].map(d=>cal.date(d))};
    }finally{Math.random=original}
  });
  assert.ok(table,'new annual calendar API missing');
  assert.equal(table.calls,0,'calendar and forecast must not consume global RNG');
  assert.deepEqual(table.dates.slice(-4).map(d=>[d.year,d.month,d.date]),[[1,12,31],[2,1,1],[2,12,31],[3,1,1]]);
  assert.equal(new Set(table.season).size,4,'four seasonal presentations');
  assert.deepEqual([...table.weather].sort(),['clear','cloudy','drizzle','fog','rain','thunder']);
  assert.ok(table.eventCount>=4,'seasonal calendar entries are not blank');
  const untouched=await state();
  await hit('navPhoneBtn');await hit('phoneCalendarBtn');
  const sheet=page.locator('.om-pocket-sheet');
  const calText=await sheet.innerText();
  assert.match(calText,/12月/);assert.match(calText,/1月/);assert.doesNotMatch(calText,/返済期限/);
  await shot('phone-year-turn','.om-pocket-sheet');
  await hit('phoneCalendarNext');
  assert.equal(await sheet.locator('[data-calendar-year]').getAttribute('data-calendar-year'),'2');
  assert.equal(await sheet.locator('[data-calendar-month]').getAttribute('data-calendar-month'),'1');
  assert.equal(await sheet.locator('[data-day="366"]').innerText(),'1 季');
  await hit('phoneCalendarPrev');
  assert.equal(await sheet.locator('[data-day="365"]').count(),1);
  await hit('pocketBack');await hit('phoneWeatherBtn');
  assert.match(await sheet.innerText(),/今日/);
  await shot('phone-forecast','.om-pocket-sheet');
  await hit('pocketBack');
  assert.deepEqual(await state(),untouched,'calendar and forecast are read-only');
  await world.leave();
  console.log('ANNUAL_CALENDAR_OK',JSON.stringify({weather:table.weather,months:table.season,eventCount:table.eventCount,
    yearBoundary:table.dates.slice(-4).map(d=>d.label)}));
}

async function longRun(browser,file,modern=false){
  const w=await context(browser,file,{[storyKey]:oldStory});
  const {page,hit,state,startFree,shot,ready,leave,advance}=w;
  try{
    await startFree();
    assert.equal((await state()).mode,'free');
    assert.equal((await state()).cash,100000);
    assert.equal((await state()).debt,0);
    await leave();
    const morning=async()=>{
      if(modern){
        const view=page.locator('#rpgEventModal .shore-morning-window');
        await view.waitFor({state:'visible'});
        const anim=await view.evaluate(el=>{
          const s=__JUN_CORE.getSave(), c=__JUN_PORT.calendar(s.day);
          const style=getComputedStyle(el.querySelector('i'));
          const duration=Math.max(...style.animationDuration.split(',').map(a=>parseFloat(a)*(a.endsWith('ms')?1:1000)));
          return {season:el.dataset.season,id:el.dataset.weather,match:el.dataset.season===c.season&&el.dataset.weather===c.weatherKey,
            reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,name:style.animationName,duration,
            label:el.textContent,open:!document.getElementById('morningRiseBtn').disabled};
        });
        assert.ok(anim.match && anim.open,'morning display is current and never blocks the continue button');
        assert.match(anim.label,/月.+日/);
        assert.ok(anim.reduced?anim.name==='none':anim.duration>0&&anim.duration<=570,
          'one short motion, or no motion after reduced-motion preference');
        if((await state()).day===366)await shot('new-year-morning','#rpgEventModal');
      }
      await hit('morningRiseBtn');
      // The new Free-at-home wake opens the apartment; original baseline
      // remains outside. Keep the yearly comparison on the same next route.
      if(await page.locator('#rpgSubView.open .apt-first-actions').isVisible())await leave();
    };
    await advance(58*5);
    assert.equal((await state()).day,59);
    await w.openHome();await hit('sleepNextDayBtn');await morning();
    assert.equal((await state()).day,60);
    assert.equal((await state()).deadline,false);
    await advance((364-60)*5);
    assert.equal((await state()).day,364);
    if(modern)await calendar(w);
    await w.openHome();await hit('sleepNextDayBtn');await morning();
    assert.equal((await state()).day,365);
    await w.openHome();await hit('sleepNextDayBtn');await morning();
    const after=await state();
    if(modern){
      await hit('navPhoneBtn');await hit('phoneCalendarBtn');await hit('phoneCalendarVisitBtn');
      await page.locator('.port-home').waitFor({state:'visible'});
      assert.match(await page.locator('.om-season-window h3').innerText(),/初渡しの朝/);
      await hit('port-season-window');
      assert.equal(await page.locator('#port-season-window').isDisabled(),true);
      assert.equal(await page.evaluate(()=>__JUN_CORE.getSave().rpg.diary.filter(s=>s.includes('季節の一景「初渡しの朝」')).length),1);
      await shot('first-ferry-window','.om-season-window');
      assert.deepEqual(await state(),after,'one journal entry only, not cash or time');
      await leave();
    }
    assert.equal(after.day,366);assert.equal(after.slot,0);assert.equal(after.deadline,false);
    assert.equal(after.version,5);assert.doesNotMatch(await page.locator('#rpgDayBadge').innerText(),/\/60/);
    assert.ok(await page.evaluate(()=>__JUN_CORE.persist(false)&&__JUN_CORE.saveToSlot(1)));
    await page.reload();await ready();await hit('titleContinueBtn');
    assert.deepEqual(financial(await state()),financial(after),'year 2 persists on reload');
    await page.reload();await ready();await hit('modeStoryLink');
    await page.waitForURL(u=>!u.searchParams.has('mode'));await ready();
    const story=await state();
    assert.equal(story.day,58);assert.equal(story.cash,oldStory.walletYen);
    assert.equal(story.debt,oldStory.junDebt);assert.deepEqual(story.stock,[1,1,1,1]);
    assert.equal(await page.evaluate(()=>__JUN_CORE.getSaveSlots()[0]),null,'Story slots do not show Free saves');
    await hit('titleContinueBtn');await hit('navPhoneBtn');await hit('phoneCalendarBtn');
    assert.match(await page.locator('.om-pocket-sheet').innerText(),/返済期限/);
    await hit('pocketBack');await leave();
    await page.evaluate(()=>__JUN_RPG.advanceTimeSlot(5,{skipHappening:true}));
    assert.equal(await page.locator('.shore-morning-window').count(),0,'Story morning retains its original UI');
    await hit('morningRiseBtn');
    assert.equal((await state()).day,59);
    assert.deepEqual((await state()).stock,[1,1,1,1],'Story groceries retain their legacy behavior');
    await w.openHome();await hit('sleepNextDayBtn');
    await page.locator('#rpgEventModal.open #dlBankruptBtn').waitFor({state:'visible'});
    const deadline=await state();assert.equal(deadline.day,60);assert.equal(deadline.deadline,true);
    const profiles=await page.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k))),[storyKey,freeKey]);
    assert.equal(profiles[0].day,60);assert.equal(profiles[1].day,366);
    if(modern)await shot('legacy-story-deadline','#rpgEventModal');
    assert.deepEqual(w.errors,[]);
    console.log('LIFE_YEAR_OK',modern?'candidate':'baseline',width,JSON.stringify({yearTwo:[after.day,after.cash,after.hp],story:[deadline.day,deadline.cash,deadline.debt]}));
    return {free:financial(after),story:financial(deadline)};
  }finally{await w.ctx.close();}
}

async function groceries(browser,file){
  const w=await context(browser,file);
  const {page,hit,state,startFree,shot,leave,advance,openHome}=w;
  try{
    await startFree();
    await leave();
    await hit('navWarpBtn');await hit('locHalows');
    await page.locator('#junMarketBuy').waitFor({state:'visible'});
    await hit('junMarketBuy');
    const open=await state();
    await hit('port-buy-0');
    await shot('rice-quote');
    await hit('port-cancel');
    assert.deepEqual(shortActions(await state()),shortActions(open),'read-only grocery quote');
    for(const i of [0,0,1]){await hit('port-buy-'+i);await hit('port-confirm');}
    const purchased=await state();
    assert.equal(purchased.cash,open.cash-330);
    assert.equal(purchased.slot,open.slot);
    assert.deepEqual(purchased.stock,[2,1,0,0]);
    assert.ok(purchased.food?.lots.some(lot=>lot.kind===0 && lot.qty===2 && lot.bought===1 &&
      lot.mode==='chill'),'duplicate rice uses a dated, chilled lot');
    await hit('port-kitchen');
    assert.match(await page.locator('.port-days').innerText(),/ゲーム内の目安/);
    await hit('port-cook-0');
    const cooked=await state();
    assert.deepEqual(cooked.stock,[1,0,0,0]);
    assert.equal(cooked.hp,Math.min(100,purchased.hp+9));
    assert.equal(cooked.cash,purchased.cash);
    assert.equal(cooked.slot,purchased.slot);
    await leave();await advance(5);
    await openHome();await hit('port-kitchen');
    const d2=await state();
    assert.equal(d2.day,2);assert.deepEqual(d2.stock,[1,0,0,0],'old rice remains edible through DAY 2');
    await hit('port-lot-0');
    await shot('food-storage');
    await hit('port-keep-freeze');
    const frozen=await state();
    assert.equal(frozen.food.lots[0].mode,'freeze');
    assert.equal(frozen.food.lots[0].remaining,1260,'cold day has elapsed');
    assert.equal(frozen.day,2);assert.equal(frozen.slot,d2.slot);assert.equal(frozen.cash,d2.cash);assert.equal(frozen.hp,d2.hp);
    for(const mode of ['chill','freeze']){
      if(!await w.visible('port-keep-'+mode))await hit('port-lot-0');
      await hit('port-keep-'+mode);
    }
    assert.equal((await state()).food.lots[0].remaining,1260,'move between shelves does not refresh the food');
    if(await w.visible('port-cancel'))await hit('port-cancel');
    await hit('port-store');await hit('port-buy-0');await hit('port-confirm');
    assert.deepEqual((await state()).stock,[2,0,0,0]);
    await leave();await advance(5);
    assert.equal((await state()).day,3);assert.deepEqual((await state()).stock,[2,0,0,0]);
    const d3=await state();
    await advance(5);
    const d4=await state();
    assert.equal(d4.day,4);assert.deepEqual(d4.stock,[1,0,0,0],'only chilled batch expires first');
    assert.deepEqual(d4.food.waste,{day:4,amounts:[1,0,0,0]});
    assert.equal(d4.cash,d3.cash-1000,'only the normal morning food fee');
    assert.equal(d4.hp,d3.hp,'expiration does not cost HP');
    await openHome();await hit('port-kitchen');await shot('food-expired');
    await leave();await advance(4*5);
    assert.equal((await state()).day,8);assert.deepEqual((await state()).stock,[1,0,0,0]);
    await advance(5);
    const expired=await state();
    assert.equal(expired.day,9);assert.deepEqual(expired.stock,[0,0,0,0]);assert.equal(expired.food.waste.day,9);
    await page.reload();await w.ready();await hit('titleContinueBtn');
    assert.deepEqual(shortActions(await state()),shortActions(expired),'reload retains latest waste and no duplicate refund/charge');
    assert.deepEqual(w.errors,[]);
    console.log('FOOD_EXPIRY_OK',JSON.stringify({purchase:purchased.stock,cookedHP:cooked.hp,coldExpires:d4.food.waste.day,
      frozenExpires:expired.food.waste.day,noExtraCharges:d4.cash===d3.cash-1000}));
  }finally{await w.ctx.close();}
}

async function migration(browser,file){
  const w=await context(browser,file,{[freeKey]:oldFree,[storyKey]:oldStory});
  const {page,hit,state,startFree,openHome,shot,leave,advance}=w;
  try{
    await startFree(false);
    const before=await state();
    assert.equal(before.day,400);assert.deepEqual(before.stock,oldFood.stock);
    assert.equal(before.version,5);assert.equal(before.mode,'free');
    await openHome();await hit('port-kitchen');
    const migrated=await state();
    assert.deepEqual(migrated.stock,oldFood.stock,'legacy full fridge cannot disappear on opening');
    assert.equal(migrated.hp,before.hp);assert.equal(migrated.cash,before.cash);assert.equal(migrated.slot,before.slot);
    assert.match(await page.locator('.port-days').innerText(),/購入日不明/);
    await shot('food-legacy-migration');
    // Cancel and confirm actual disposal to verify no state change until the
    // explicit action; exactly one unit of the selected row can be removed.
    await hit('port-lot-0');await hit('port-lot-drop');
    const quoted=await state();
    await hit('port-cancel');
    assert.deepEqual(shortActions(await state()),shortActions(quoted));
    if(!await w.visible('port-lot-drop'))await hit('port-lot-0');
    await hit('port-lot-drop');await hit('port-drop-confirm');
    const dropped=await state();
    assert.deepEqual(dropped.stock,[1,3,4,3]);assert.equal(dropped.cash,before.cash);
    assert.equal(dropped.hp,before.hp);assert.equal(dropped.slot,before.slot);
    await leave();await advance(5);
    assert.equal((await state()).day,401);assert.deepEqual((await state()).stock,[1,3,4,3]);
    await advance(5);
    const later=await state();
    assert.equal(later.day,402);assert.deepEqual(later.stock,[0,3,4,3],
      'legacy rice joins the new rules after the same two-Day allowance, not on upgrade day');
    const other=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),storyKey);
    assert.deepEqual(other.rpg.portDays.stock,[1,1,1,1]);assert.equal(other.day,58);
    assert.deepEqual(w.errors,[]);
    console.log('FOOD_V5_MIGRATION_OK',JSON.stringify({retained:migrated.stock,after:dropped.stock,day402:later.stock}));
  }finally{await w.ctx.close();}
}

(async()=>{
  const browser=await chromium.launch({args:['--disable-accelerated-2d-canvas']});
  try{
    const unchanged=baseline?await longRun(browser,path.resolve(baseline),false):null;
    if(process.env.WAVE6_BASE_ONLY==='1')return;
    const task=process.env.WAVE6_TASK||'all';
    if(task==='calendar'||task==='all'){
      const latest=await longRun(browser,candidate,true);
      if(unchanged)assert.deepEqual(latest,unchanged,'annual content cannot change existing economy/clock/Story deadline');
    }
    if(task==='food'||task==='all')await groceries(browser,candidate);
    if(task==='migration'||task==='food'||task==='all')await migration(browser,candidate);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
