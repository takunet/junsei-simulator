const waitForSaveCore=require('./save-admission-ready.cjs');
// Offline production-control fishing regression. Build the single-file game first.
// SHORE_HTML selects a pinned artifact; SHORE_SHOTS saves player-view PNGs.
// Only the standard browser clock, renderer probe and ordinary random source are
// controlled; no production fishing hooks are called and no catch is injected.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = process.env.SHORE_HTML || path.join(__dirname, '..', 'index.html');
const shots = process.env.SHORE_SHOTS;
const origin = 'http://localhost/';
const v4Key = 'dopamine_pachinko_debt_hell_v4';
const names = ['アジ','シロギス','カサゴ','メバル','アナゴ','マダイ'];
const legacy = {
  version:4, day:18, walletYen:123456, junDebt:713000, balls:55, totalSpins:18,
  rpg: {
    career:'student', credits:48, timeSlot:0, prologueSeen:true, hp:72,
    onomichi:{basket:[0,1,2,3,4,5],album:[5,1,2],visits:2,fed:17}
  }
};

async function fixture(browser, { width=390, fallback=false, storage=null }={}) {
  const touch=width<500, url=origin;
  const context=await browser.newContext({
    offline:true, viewport:{width,height:width>=500?920:820}, hasTouch:touch, locale:'ja-JP',
    reducedMotion:fallback?'reduce':'no-preference',
    ...(storage ? { storageState:{ cookies:[], origins:[{origin:'http://localhost',localStorage:storage}] } } : {})
  });
  try {
    await context.addInitScript(noGL=>{
      let t=1000, counter=0;
      const callbacks=new Map();
      performance.now = () => t;
      window.requestAnimationFrame = f => (callbacks.set(++counter,f),counter);
      window.cancelAnimationFrame = id => callbacks.delete(id);
      const contexts = new WeakMap();
      const getContext=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...opts){
        if (noGL && /webgl/i.test(type)) return null;
        const value=getContext.call(this,type,...opts);
        if(value) contexts.set(this,type);
        return value;
      };
      window.__shoreTestClock={
        frames(count=1, ms=1000/30){
          for(let i=0;i<count;i++){
            t+=ms;
            for(const id of [...callbacks.keys()]){
              const f=callbacks.get(id);
              if(f){callbacks.delete(id);f(t);}
            }
          }
        },
        renders(root){
          return [...root.querySelectorAll('canvas')].map(el=>contexts.get(el)||'none');
        }
      };
    },fallback);
    await context.route('**/*', r=>r.request().url().startsWith(origin) && new URL(r.request().url()).pathname==='/'
      ? r.fulfill({path:html, contentType:'text/html; charset=utf-8'}) : r.abort());
    const p=await context.newPage();
    p.setDefaultTimeout(16000);
    const errors=[], external=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()) && !r.url().startsWith(origin)) external.push(r.url());});
    const frames=(count,ms)=>p.evaluate(([n,t])=>window.__shoreTestClock.frames(n,t),[count,ms??1000/30]);
    const state=async()=>{await waitForSaveCore(p);return p.evaluate(()=>{
      const c=window.__JUN_CORE,s=c.getSave(), life=s.rpg.onomichi;
      return {version:s.version,mode:c.mode,day:s.day,slot:s.rpg.timeSlot,cash:s.walletYen,
        debt:c.getTotalDebt(), hp:s.rpg.hp,sanity:s.sanity,
        fish:{basket:life?.basket??[],album:life?.album??[],visits:life?.visits??0,fed:life?.fed??null}};
    })};
    const pick = id => p.locator('#'+id);
    // Focus+key or real touchscreen coordinates instead of dispatchEvent/click()
    // to keep native control handlers meaningful under the paused RAF.
    async function press(id, key='Enter') {
      const target=pick(id);
      await target.waitFor({state:'visible'});
      assert.equal(await target.isEnabled(),true, id+' unexpectedly disabled');
      if (!touch || key!=='Enter') {
        await target.focus();
        await p.keyboard.press(key);
      } else {
        await target.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        const bb=await target.boundingBox();
        assert.ok(bb && bb.width>0 && bb.height>0,'missing hit target '+id);
        await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);
      }
    }
    const ui=()=>p.locator('.shore-sim').evaluate(el=>{
      const amt=id=>{
        const m=el.querySelector('#'+id);
        if (!m || !Number.isFinite(m.value)) return null;
        return (m.value-m.min)/(m.max-m.min);
      };
      return {
        phase:el.dataset.phase,landable:el.dataset.landable==='1',
        tension:amt('fishTension'),distance:amt('fishDistance'),stamina:amt('fishStamina'),
        reason:el.dataset.reason||'', move:(el.querySelector('#fishSummary')?.textContent || el.querySelector('#fishHint')?.textContent || '')
      };
    });
    const snap=async name=>{
      if(!shots) return;
      fs.mkdirSync(shots,{recursive:true});
      // Use the visible player surface; no debug rendering or live URL.
      await p.screenshot({path:path.join(shots,name+'-'+width+(fallback?'-fallback':'')+'.png'),animations:'disabled'});
    };
    const appear=async id=>{
      // The map uses timed travel under the existing movement/UI; run virtual
      // animation frames plus ordinary wall timers while waiting for the view.
      for(let i=0;i<10 && !(await pick(id).isVisible());i++){
        await frames(10);
        await p.waitForTimeout(100);
      }
      await pick(id).waitFor({state:'visible'});
    };
    const warpQuay=async()=>{await press('navWarpBtn');await press('locQuay');await appear('quayFishing');};
    const back=async()=>{
      await p.locator('#subViewTitle').focus();
      await p.keyboard.press('Escape');
      await p.locator('#rpgSubView.open').waitFor({state:'detached'});
    };
    const enter=async(seed=.260218)=>{
      // A fresh deterministic random stream for *session start* and UI.
      await p.evaluate(value=>{
        let seeded=false;
        Math.random=()=>{
          if (!seeded) { seeded=true; return value; }
          // Ordinary deterministic roll: no unrelated town happening when
          // the game legitimately advances the four-hour time slot.
          return .99;
        };
      },seed);
      await press('quayFishing');
      await appear('fishCast');
      await frames(3);
      assert.equal((await ui()).phase,'setup');
      const renderers=await p.locator('.shore-sim').evaluate(el=>window.__shoreTestClock.renders(el));
      if (fallback) {
        assert.ok(!renderers.some(name=>/webgl/i.test(name)), 'WebGL-disabled path');
        assert.ok(renderers.includes('2d'), 'Fishing must actually initialize Canvas2D');
        assert.equal(await p.locator('.onomichi-fishing-scene').getAttribute('data-renderer'),'canvas2d');
      } else {
        assert.ok(renderers.some(name=>/webgl/i.test(name)), 'Fishing must actually initialize WebGL');
      }
      await fit();
    };
    const fit=async()=>{
      const report=await p.locator('.shore-sim').evaluate(el=>{
        const host=document.getElementById('subViewBody');
        return {doc:[document.documentElement.scrollWidth,innerWidth],view:[host.scrollWidth,host.clientWidth],
          over:[...el.querySelectorAll('*')].filter(x=>x.getClientRects().length).map(x=>{
            const box=x.getBoundingClientRect();
            return [x.id||x.nodeName+'.'+x.className,Math.round(box.right),Math.round(box.width),x.scrollWidth];
          }).filter(x=>x[1]>host.clientWidth+5).slice(0,15),
          short:[...el.querySelectorAll('button')].filter(x=>x.getClientRects().length)
            .filter(x=>x.offsetWidth<44||x.offsetHeight<44).map(x=>[x.id,x.offsetWidth,x.offsetHeight])};
      });
      assert.ok(report.doc[0]<=report.doc[1]+2 && report.view[0]<=report.view[1]+2 && !report.short.length,
        'Shore controls overflow, collapse or undershoot touch target at '+width+': '+JSON.stringify(report));
    };
    const until=async(fn,{limit=2000,step=7}={})=>{
      let now=await ui();
      for(let i=0;i<limit&&!fn(now);i+=step){
        await frames(step);
        now=await ui();
      }
      assert.ok(fn(now), 'Ran out of simulated frames: '+JSON.stringify(now));
      return now;
    };
    const noErrors=async()=>{
      assert.deepEqual(errors,[]);
      assert.deepEqual(external,[]);
    };
    return {p,context,pick,press,frames,state,ui,snap,appear,warpQuay,back,enter,until,fit,noErrors};
  } catch(error){await context.close();throw error;}
}

function checkOne(before, after) {
  assert.equal(after.day,before.day,'this morning fixture may not roll the day');
  assert.equal(after.slot,before.slot+1,'each finished attempt consumes exactly one time slot');
  assert.equal(after.cash,before.cash,'default fishing doesn’t pay or deduct cash');
  assert.equal(after.hp,before.hp,'no hidden HP cost');
  assert.equal(after.debt,before.debt,'does not change debt');
}
const ended=x=>x.phase==='landed'||x.phase==='miss';
async function goHome(f,existing=false){
  await f.p.goto(origin);
  await f.press(existing?'titleContinueBtn':'titleNewGameBtn');
  if(!existing)await f.press('wakeUpStartBtn');
  if(existing){
    await f.press('navWarpBtn');
    await f.press('locHome');
    await f.appear('homeQuay');
  }
}
async function openShoreFromHome(f){
  await f.press('homeQuay');
  await f.appear('quayFishing');
}
async function setCheck(f, id, value) {
  const box=f.pick(id);
  if((await box.isChecked())!==value){await box.focus();await f.p.keyboard.press('Space');}
  assert.equal(await box.isChecked(),value);
}
async function range(f,id,end){
  const slider=f.pick(id);
  await slider.focus();
  await f.p.keyboard.press(end?'End':'Home');
}

async function landing(browser,opts) {
  const f=await fixture(browser,opts);
  try {
    await goHome(f);
    await openShoreFromHome(f);
    const base=await f.state();
    await f.enter(.260218);
    assert.deepEqual(await f.state(),base,'no payout, state or time change on opening');
    await f.p.selectOption('#fishRig','jig');
    assert.equal(await f.pick('fishBait').inputValue(),'none','lure changes the bait default without borrowing');
    await f.p.selectOption('#fishDepth','bottom');
    await f.p.selectOption('#fishRig','float');
    await f.p.selectOption('#fishDepth','middle');
    await f.p.selectOption('#fishBait','krill');
    await setCheck(f,'fishAssist',true);
    await f.pick('fishCastPower').focus();
    await f.p.keyboard.press('ArrowRight');
    assert.equal(await f.pick('fishCastPower').inputValue(),'63');
    await f.p.keyboard.press('ArrowLeft');
    assert.equal(await f.pick('fishCastPower').inputValue(),'62');
    assert.deepEqual(await f.state(),base,'choices do not charge or start the session');
    await f.snap('setup');
    await f.press('fishCast');
    assert.equal((await f.ui()).phase,'air');
    await f.until(x=>x.phase==='wait');
    await f.press('fishStrike'); // too soon: penalty/advice only, no catch/time.
    assert.equal((await f.ui()).phase,'wait');
    assert.deepEqual(await f.state(),base);
    await f.until(x=>x.phase==='bite');
    await f.snap('strike');
    await f.press('fishStrike');
    assert.equal((await f.ui()).phase,'fight');
    await f.fit();
    if (opts.width===320) {
      const size=f.p.viewportSize();
      await f.p.setViewportSize({width:320,height:568});
      await f.fit();
      assert.equal(await f.p.getByRole('slider',{name:'ドラグ（糸が出るときの抵抗）',exact:true}).count(),1);
      const clipped=await f.p.locator('.shore-sim').evaluate(el=>{
        const body=document.getElementById('subViewBody').getBoundingClientRect();
        return ['.shore-visual','#fishHint','.shore-meters','#fishReel','#fishNet','#fishDrag','#fishAbort'].filter(selector=>{
          const r=el.querySelector(selector).getBoundingClientRect();
          return !r.width||!r.height||r.top<body.top||r.bottom>body.bottom;
        });
      });
      assert.deepEqual(clipped,[],'Short phone must show the whole fishing scene, meters and controls together');
      await f.snap('fight-short');
      await f.p.setViewportSize(size);
    }
    // Midpoint of drag range, then ordinary reel toggle. Stop when the
    // currently rendered meters say the fish can be netted.
    if(await f.pick('fishReel').getAttribute('aria-pressed')!=='true') await f.press('fishReel');
    const active=await f.until(x=>x.landable||ended(x),{limit:1650,step:5});
    assert.equal(active.landable,true,'safe reel/drag must reach netting condition: '+JSON.stringify(active));
    assert.ok(active.tension>0 && active.distance>=0 && active.stamina>=0,'numeric fight meters');
    await f.snap('fight');
    await f.press('fishNet');
    const win=await f.until(ended);
    assert.equal(win.phase,'landed');
    const result=await f.state();
    checkOne(base,result);
    assert.equal(result.fish.basket.length,base.fish.basket.length+1);
    const id=result.fish.basket.at(-1);
    assert.equal(id,0,'the pinned morning fixture stores original ID 0 (アジ)');
    assert.deepEqual(result.fish.album,[id]);
    assert.ok(win.move.includes(names[id]),'result announces the recorded species');
    await f.fit();
    await f.snap('catch');
    await f.press('fishFinish');
    await f.appear('quayFishing');
    assert.deepEqual(await f.state(),result,'leaving a conclusion does not settle twice');
    await f.p.reload();
    assert.deepEqual(await f.state(),result,'fish and time persist across reload');
    await f.noErrors();
    console.log('SHORE_LANDING_OK',opts.width,opts.fallback?'canvas fallback':'WebGL',names[id]);
  } finally {await f.context.close();}
}

async function misses(browser) {
  const f=await fixture(browser,{width:1365});
  try {
    await goHome(f);
    await openShoreFromHome(f);
    const start=await f.state();
    await f.enter(.260218);
    const chum=f.pick('fishChum');
    assert.match(await chum.textContent(),/残り 2/);
    await f.press('fishChum');
    assert.match(await chum.textContent(),/残り 1/);
    assert.match((await f.ui()).move,/撒き餌.*広が/);
    assert.equal(await chum.isEnabled(),false,'fresh chum cannot be spammed');
    assert.deepEqual(await f.state(),start,'preparation/chum does not spend cash or advance time');
    await f.frames(2);
    await f.back();
    assert.deepEqual(await f.state(),start,'closing at setup is free');
    await f.warpQuay();
    await f.enter(.260218);
    await f.press('fishCast');
    await f.until(x=>x.phase==='wait');
    await f.back();
    assert.deepEqual(await f.state(),start,'leaving an active attempt via the normal Back / Escape abandons without settlement');
    await f.warpQuay();
    await f.enter(.260218);
    await f.press('fishCast');
    await f.until(x=>x.phase==='wait');
    await f.press('fishStrike');
    assert.equal((await f.ui()).phase,'wait');
    await f.until(x=>x.phase==='bite');
    const late=await f.until(ended,{limit:150});
    assert.equal(late.phase,'miss');
    assert.match(late.reason||late.move,/late_strike|遅れ|放された/);
    const missed=await f.state();
    checkOne(start,missed);
    assert.deepEqual(missed.fish,start.fish);
    await f.press('fishFinish');
    await f.enter(.260218);
    await f.press('fishCast');
    await f.until(x=>x.phase==='wait');
    await f.press('fishAbort');
    const aborted=await f.until(ended,{limit:60});
    assert.equal(aborted.phase,'miss');
    assert.match(aborted.reason||aborted.move,/aborted|回収|中断/);
    const recovered=await f.state();
    checkOne(missed,recovered);
    assert.deepEqual(recovered.fish,start.fish);
    await f.press('fishFinish');
    // A fixed strong fish and a fully locked, constantly reeled drag should
    // exceed the line limit without any test action writing tension or events.
    await f.enter(.01);
    await f.press('fishCast');
    await f.until(x=>x.phase==='bite');
    await f.frames(5);
    await f.press('fishStrike');
    assert.equal((await f.ui()).phase,'fight');
    await range(f,'fishDrag',true);
    await f.press('fishReel');
    const snapped=await f.until(ended,{limit:1370,step:5});
    assert.equal(snapped.phase,'miss');
    assert.match(snapped.reason||snapped.move,/line_break|糸が切れ/);
    const lost=await f.state();
    checkOne(recovered,lost);
    assert.deepEqual(lost.fish,start.fish);
    await f.press('fishFinish');
    await f.noErrors();
    console.log('SHORE_MISSES_OK: keyboard, no setup charge, early/late strike, line break and active abort, single settlement');
  } finally {await f.context.close();}
}

async function compatibility(browser) {
  const f=await fixture(browser,{width:390,fallback:true,storage:[{name:v4Key,value:JSON.stringify(legacy)}]});
  try {
    await goHome(f,true);
    const start=await f.state();
    assert.equal(start.version,5);
    assert.equal(start.mode,'story');
    assert.deepEqual(start.fish,legacy.rpg.onomichi);
    await openShoreFromHome(f);
    await f.enter();
    if (await f.pick('fishCast').isEnabled()) await f.press('fishCast');
    assert.equal((await f.ui()).phase,'setup','full basket blocks a cast');
    assert.match((await f.ui()).move,/満杯/);
    assert.deepEqual(await f.state(),start);
    await f.back();
    await f.warpQuay();
    await f.press('shareFish');
    const shared=await f.state();
    assert.deepEqual(shared.fish,{basket:[1,2,3,4,5],album:[5,1,2],visits:3,fed:18});
    assert.equal(shared.sanity,Math.min(100,start.sanity+5));
    assert.equal(shared.slot,start.slot);
    try{ await f.p.locator('#shareFish:disabled').waitFor({state:'attached',timeout:4000}); }
    catch(error){
      console.error('Cat guard UI:',await f.pick('shareFish').evaluate(el=>el.outerHTML),'save:',await f.state());
      throw error;
    }
    await f.press('stationRail');
    await f.appear('goParentsTrain');
    assert.deepEqual(await f.state(),shared,'rail connection is still available without spending at its entry');
    await f.back();
    await f.press('navWarpBtn');
    await f.press('locHome');
    await f.appear('cookFish');
    await f.press('cookFish');
    const cooked=await f.state();
    assert.deepEqual(cooked.fish,{basket:[2,3,4,5],album:[5,1,2],visits:3,fed:18});
    assert.equal(cooked.hp,Math.min(100,shared.hp+15));
    assert.equal(cooked.slot,start.slot);
    await f.p.reload();
    assert.deepEqual(await f.state(),cooked);
    await f.press('modeFreeLink');
    await f.p.waitForURL('**/?mode=free');
    const free=await f.state();
    assert.equal(free.mode,'free');
    assert.deepEqual(free.fish,{basket:[],album:[],visits:0,fed:null},'Story fish are not present in Free');
    await f.press('modeStoryLink');
    await f.p.waitForURL(u=>!u.searchParams.has('mode'));
    assert.deepEqual(await f.state(),cooked);
    await f.noErrors();
    console.log('SHORE_COMPAT_OK: v4→v5 species IDs, six-fish cap, cat and cooking FIFO, rail, reload, mode isolation');
  } finally {await f.context.close();}
}

(async()=>{
  const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const only=process.env.SHORE_CASE;
    if(!only||only==='landing')await landing(b,{width:390});
    if(!only||only==='fallback')await landing(b,{width:320,fallback:true});
    if(!only||only==='misses')await misses(b);
    if(!only||only==='compat')await compatibility(b);
  }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
