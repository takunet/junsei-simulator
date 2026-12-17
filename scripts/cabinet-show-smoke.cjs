// Offline browser test. CABINET_BASE points to the built, unchanged comparison
// HTML; CABINET_HTML defaults to this checkout's index.html. CABINET_SHOTS
// optionally captures the real cabinets (including the 352px mobile layout).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const baselineFile = process.env.CABINET_BASE;
const candidateFile = process.env.CABINET_HTML || path.join(__dirname, '../index.html');
const shotDir = process.env.CABINET_SHOTS;
const showRequired = process.env.CABINET_SHOW_REQUIRED !== '0';
const width = Number(process.env.CABINET_WIDTH || 352);
const origin = 'http://localhost/';
assert.ok(baselineFile, 'CABINET_BASE must identify the unchanged comparison build');
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

function instrument(file) {

  const html = fs.readFileSync(file, 'utf8').replace(
    'globalThis.__JUN_CABINET_SHOW=Object.freeze({plan,createPlayer});',
    `globalThis.__qaPresentation = {plans:[], events:[]};
    globalThis.__qaRawDirector = {plan,createPlayer};
    globalThis.__JUN_CABINET_SHOW=Object.freeze({
      plan(inputs){
        if(inputs.stage === 'signal' && inputs.outcome != null) throw Error('adapter supplied locked outcome to signal');
        const result=plan(inputs);
        globalThis.__qaPresentation.plans.push([inputs.machine,inputs.stage,result?.tier??null,String(document.visibilityState)]);
        return result;
      },
      createPlayer(cb){
        return createPlayer((e,scene)=>{
          globalThis.__qaPresentation.events.push({machine:scene.machine,stage:scene.stage,tier:scene.tier,
            kind:e.kind,voice:e.voice,actor:e.actor,show:e.opponent,hidden:document.hidden,text:e.text});
          cb?.(e,scene);
        });
      }
    });`);
  return [
    ['function renderBoard() {', `window.__fixturePachi = {
      game, balls, rollLottery, stepLottery, queueHoryu, MACHINE_SPECS,
      HESO, ATTACKER, stepPhysics, renderBoard, sfx,
      stepStory: typeof stepPachiStory === 'function' ? stepPachiStory : null
    };`],
    ['const finishSpin = () => {', `window.__fixtureSlot = {
      rollOutcome, read: () => ({
        medals, betInserted, sessionSpins, sessionDeltaYen, sessionInvestYen,
        lastPayout, atLeft, czLeft, highLeft, gSinceHit, spinning,
        targets: reelTarget, pending: pendingOutcome && {
          type: pendingOutcome.type, syms: pendingOutcome.syms,
          pay: pendingOutcome.pay, atAdd: pendingOutcome.atAdd,
          goHigh: pendingOutcome.goHigh, czWin: pendingOutcome.czWin,
          startCz: pendingOutcome.startCz, blackout: pendingOutcome.blackout
        }
      })
    };`]
  ].reduce((s,[anchor,probe]) => {
    assert.equal(s.split(anchor).length, 2, file + ': unique in-memory probe ' + anchor);
    return s.replace(anchor, probe + '\n' + anchor);
  }, html);
}

function clockSetup({ noGL, dT }) {
  let next = 0, now = 17000, rngState = 0xad7f37, count = 0, planned = [];
  let raf = new Map(), timers = new Map(), hidden = false;
  performance.now = () => now;
  Math.random = () => {
    count++;
    if (planned.length) return planned.shift();
    rngState = (Math.imul(rngState,1664525) + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  window.requestAnimationFrame = f => (raf.set(++next, f), next);
  window.cancelAnimationFrame = id => raf.delete(id);
  // Timers remain independent of the frame rate. Events are executed in
  // deadline order so delayed pushes and restored visibility are repeatable.
  const nativeTimeout = window.setTimeout.bind(window);
  const nativeClear = window.clearTimeout.bind(window);
  let useClock = false;
  window.setTimeout = (f, delay = 0, ...args) => {
    if (!useClock || typeof f !== 'function') return nativeTimeout(f, delay, ...args);
    const id = -++next;
    timers.set(id,{due:now+Math.max(0, Number(delay) || 0), f, args});
    return id;
  };
  window.clearTimeout = id => id < 0 ? timers.delete(id) : nativeClear(id);
  Object.defineProperties(document, {
    hidden: { configurable: true, get: () => hidden },
    visibilityState: { configurable: true, get: () => hidden ? 'hidden' : 'visible' }
  });
  function doTimers() {
    for(let i=0; i<50; i++){
      const first = [...timers].filter(([,t]) => t.due <= now).sort((a,b) => a[1].due - b[1].due)[0];
      if (!first) return;
      const [id, t] = first;
      timers.delete(id); t.f(...t.args);
    }
    throw Error('unbounded timeout callback loop');
  }
  window.__cabinetClock = {
    seed(n,prefix=[]){ rngState=n; planned=prefix.slice(); count=0; },
    get(){ return { count, rngState, pending:planned.length }; },
    timers(v){ useClock=v; },
    virtualVisibility(v) {
      hidden=v;
      document.dispatchEvent(new Event('visibilitychange'));
    },
    tick(n=1, ms=dT, draw=true){
      for(let i=0;i<n;i++){
        now += ms;
        if(draw)for(const [id,f] of [...raf]){if(raf.delete(id))f(now);}
        doTimers();
      }
    }
  };
  if(noGL){
    const gc=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...args){
      return /webgl/i.test(t)?null:gc.call(this,t,...args);
    };
  }
}

async function run(browser, file, mode, tag) {
  const reduced = mode === 'reduced';
  const background = mode === 'background';
  const html = instrument(file);
  const context = await browser.newContext({
    offline: true, viewport:{width,height:width<600?800:920},
    reducedMotion: reduced ? 'reduce':'no-preference', hasTouch:width<600, locale:'ja-JP'
  });
  const p = await context.newPage();
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await context.addInitScript(clockSetup,{noGL:reduced||process.env.CABINET_NO_GL==='1',dT:1000/60});
  await p.route('**/*',route=>route.request().url()===origin
    ? route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):route.abort());
  const frames=(n=1,ms)=>p.evaluate(([n,ms])=>__cabinetClock.tick(n,ms),[n,ms]);
  const baseState=()=>p.evaluate(()=>{
    const s = __JUN_CORE.getSave(), r = s.rpg;
    return {wallet:s.walletYen,balls:s.balls,totalInvestedYen:s.totalInvestedYen,
      spins:s.totalSpins,paid:s.totalPaidBalls,jackpots:s.totalJackpots,normal:s.totalNormalSpins,
      cashout:s.totalCashedYen,slotSpins:r.slotSpins,slotProfit:r.slotProfit,day:s.day,slot:r.timeSlot};
  });
  const click = async selector => {
    // Exercise the real controls, with a visibility/clickability assert first.
    // Virtual RAF intentionally bypasses the animation-stability polling used by Locator.click().
    await p.locator(selector).waitFor({state:'visible'});
    await p.locator(selector).evaluate(el=>{
      if(el.matches(':disabled'))throw Error('disabled control: '+el.id);
      el.click();
    });
  };
  const snapshot=async (name, selector)=>{
    const l=p.locator(selector);
    const size = await l.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return {w:r.width,h:r.height,doc:document.documentElement.scrollWidth,
        sub:document.getElementById('subViewBody')?.scrollWidth,
        subSize:document.getElementById('subViewBody')?.clientWidth};
    });
    assert.ok(size.w > 100 && size.h > 60, `${name} canvas collapsed ${JSON.stringify(size)}`);
    assert.ok(size.w<=width+2 && size.doc<=width+2, `${name} overflow at ${width}: ${JSON.stringify(size)}`);
    if (selector==='#slot3dCanvas') assert.ok(size.sub <= size.subSize+2, 'slot subview overflow');
    if (shotDir) await l.screenshot({path:path.join(shotDir,`${tag}-${mode}-${name}-${width}.png`),animations:'disabled'});
  };
  try{
    await p.goto(origin,{waitUntil:'domcontentloaded'});
    await click('#titleNewGameBtn');
    await click('#wakeUpStartBtn');
    await p.locator('#rpgSubView.open').waitFor({state:'attached'});
    await p.locator('#subViewTitle').dispatchEvent('keydown',{key:'Escape',code:'Escape',bubbles:true});
    await p.locator('#rpgSubView.open').waitFor({state:'detached'});
    await click('#navWarpBtn');
    await click('#locPachinko');
    await frames(60);
    await click('#sitMachineBtn');
    await frames(1);
    await snapshot('pachinko-idle','#gameCanvas');
    await click('#insertBillBtn');
    await click('#loanBallsBtn');
    await p.waitForFunction(()=>__JUN_CORE.getSave().sandCreditYen===0,null,{polling:25});
    await click('#leftPresetBtn');
    await click('#speedBtn');
    assert.equal(await p.evaluate(()=>__fixturePachi.game.speedMult),3);
    await click('#speedBtn');
    assert.equal(await p.evaluate(()=>__fixturePachi.game.speedMult),1);
    await frames(1);
    const pachiBefore=await baseState();
    await p.evaluate(() => { __cabinetClock.seed(70); __cabinetClock.timers(true); });
    await p.locator('#shootBtn').dispatchEvent('pointerdown');
    await p.locator('#shootBtn').dispatchEvent('pointerup');
    const flight = [];
    for(const n of [2,10,12]){
      await frames(n);
      flight.push(await p.evaluate(()=>__fixturePachi.balls.map(({x,y,vx,vy})=>[x,y,vx,vy].map(v=>+v.toFixed(6)))));
    }
    const launched = await p.evaluate(()=>__cabinetClock.get());
    assert.ok(flight[0].length===1, 'the launch reached the real physical board');
    const chance=await p.evaluate(()=>{
      const f=__fixturePachi,g=f.game,s=__JUN_CORE.getSave();
      const keep=[s.settings.spec,s.settings.sakibare,g.inLT];
      const rows=[];
      function ticket(isRush,difference,key){
        __cabinetClock.seed(815,[difference,.89,.2,.77,.95,.41,.85,.12,.99,.55,.93,.4]);
        const x=f.rollLottery(isRush);
        return {key,win:x.win,is3000:x.is3000,isRush:x.isRush,rng:__cabinetClock.get()};
      }
      for(const [spec,cfg] of Object.entries(f.MACHINE_SPECS)){
        s.settings.spec=spec;
        for(const [isRush,lt,denom] of [[false,false,cfg.denom],[true,false,cfg.lowRushDenom],[true,true,cfg.ltDenom]]){
          g.inLT=lt;
          for(const saka of ['off','normal','super']){
            s.settings.sakibare=saka;
            rows.push([ticket(isRush,1/denom-1e-9,[spec,saka,denom]),ticket(isRush,1/denom+1e-9,[spec,saka,denom])]);
          }
        }
      }
      [s.settings.spec,s.settings.sakibare,g.inLT]=keep;
      return rows;
    });
    for(const [inside,outside] of chance){
      assert.equal(inside.win,true,'below the draw boundary');
      assert.equal(outside.win,false,'above the draw boundary');
    }
    const pocket=await p.evaluate(()=>{
      const { game, balls, HESO, ATTACKER, stepPhysics }=__fixturePachi;
      const s=__JUN_CORE.getSave(), old=s.settings.sakibare;
      function hit(pos,b){
        Object.assign(b,{x:pos.x,y:pos.y-1,vx:0,vy:35,inLane:false});
        stepPhysics(1/180);
      }
      s.settings.sakibare='off';
      __cabinetClock.seed(41,[.99,.99,.99]);
      const first=s.balls;
      hit(HESO,balls[0]);
      const heso=s.balls-first,ticket=game.horyu.at(-1)?.win;
      game.horyu.length=0;
      document.getElementById('gameCanvas').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
      Object.assign(game,{reelState:'bonus_rounds',attackerOpen:1,bonusAwardedSoFar:0,bonusTargetBalls:300});
      const second=s.balls;
      hit(ATTACKER,balls[0]);
      const attacker=s.balls-second;
      game.reelState='idle'; game.attackerOpen=0; s.settings.sakibare=old;
      return {heso,ticket,attacker,rng:__cabinetClock.get()};
    });
    assert.deepEqual([pocket.heso,pocket.ticket,pocket.attacker],[1,false,15]);
    const pachiCases=[];
    for(const [name, win, is3000, revive, reachType] of [
      ['red-miss',false,false,false,'battle'],
      ['gold-miss',false,false,false,'mash'],
      ['ordinary-win',true,false,false,'battle'],
      ['revival-win',true,false,true,'battle'],
      ['lt-win',true,true,false,'battle']
    ]){
      const start = await baseState();
      const progress=await p.evaluate(([win,is3000,revive,reachType,background])=>{
        const f=__fixturePachi,g=f.game;
        Object.assign(g,{
          reelState:'idle',inRush:false,inLT:false,rushSpinsLeft:0,rushStreak:0,
          autoShoot:false,autoPausedNoBalls:false,isHoldingShoot:false
        });
        f.balls.length=0;
        // Locked tickets already resolved by the old lottery; no extra game
        // randomness to choose a scene or change the result. Include a golden miss.
        g.horyu.length=0;
        g.horyu.push({win,is3000,isRush:false,color:is3000?'rainbow':reachType==='mash'?'gold':'red',
          reachType,gijiren:0,isRevival:revive,revabull:false,horde:false,
          goldCutin:win||reachType==='mash',shutterEvolve:true,timerSec:0,sakibare:false});
        __cabinetClock.seed(0x641829,[.99]);
        const progress=[],caption=[];
        const subtitle=document.getElementById('pachiStoryCaption');
        let before=g.reelState,pressed=false;
        for(let i=0;i<820;i++){
          if(background && i===101)__cabinetClock.virtualVisibility(true);
          if(background && i===146)__cabinetClock.virtualVisibility(false);
          f.stepLottery(.05);
          f.stepStory?.(.05);
          __cabinetClock.tick(1,50,false);
          if(subtitle){
            if(document.hidden && !subtitle.hidden)throw Error('pachinko caption still present while hidden');
            if(!subtitle.hidden){
              const {tier,beat,verdict,voice,motion}=subtitle.dataset;
              const key=[tier,beat,verdict].join('/');
              if(caption.at(-1)?.key!==key)caption.push({key,tier,beat,verdict,voice,motion});
            }
          }
          if(before!==g.reelState){
            before=g.reelState;
            progress.push([i,before,g.reels.slice(),g.bonusRoundNow,g.rushSpinsLeft]);
            if(before==='idle' && !g.horyu.length)break;
          }
          if(before==='push' && !pressed){
            pressed=true;
            document.getElementById('pushBtn').dispatchEvent(new PointerEvent('pointerdown',
              {pointerType:'touch',bubbles:true,cancelable:true}));
          }
        }
        return {progress,caption,closed:before==='idle',rng:__cabinetClock.get(),balls:__JUN_CORE.getSave().balls,
          paid:g.bonusAwardedSoFar, inRush:g.inRush, inLT:g.inLT};
      },[win,is3000,revive,reachType,background]);
      const {caption,...record}=progress;
      if(caption.length){
        assert.ok(caption.some(e=>e.tier===(name==='red-miss'?'red':reachType==='mash'||is3000?'gold':'red')), name+' caption signal');
        if(win)assert.ok(caption.some(e=>e.tier==='crest'),name+' result stamp after payout');
        else assert.equal(caption.some(e=>e.tier==='crest'),false,name+' reward stamp on a miss');
        if(reduced)assert.ok(caption.every(e=>e.motion==='still'&&!e.voice),name+' quiet captions must not carry motion/voice');
      }
      assert.ok(progress.closed, name+' must settle; '+JSON.stringify(progress.progress));
      const end=await baseState();
      assert.equal(end.jackpots-start.jackpots,+win,name+' settled a jackpot unexpectedly');
      assert.equal(end.balls-start.balls,win ? (is3000?3000:progress.inRush?1500:450):0,name+' payout');
      pachiCases.push({name,progress:record,result:{cash:end.wallet-start.wallet,balls:end.balls-start.balls,spins:end.spins-start.spins}});
      await frames(1);
      if(name==='lt-win')await snapshot('pachinko-lt','#gameCanvas');
    }
    await p.evaluate(()=>__cabinetClock.timers(false));
    const mechanic=await p.evaluate(candidate=>{
      const m=window.__JUN_PACHI_MECH;
      if(!m?.draw)return null;
      const canvas=document.createElement('canvas'); canvas.width=640; canvas.height=760;
      const c=canvas.getContext('2d');
      const cases=[
        {tier:'normal',mild:false,height:122,open:0,targetY:122,targetOpen:0,winScene:false},
        {tier:'red',mild:false,height:129,open:.35,targetY:131,targetOpen:.35,winScene:false},
        {tier:'gold',mild:false,height:254,open:.94,targetY:254,targetOpen:.94,winScene:false},
        {tier:'gold',mild:true,height:254,open:.94,targetY:254,targetOpen:.94,winScene:false},
        {tier:'gold',mild:false,height:254,open:.94,targetY:254,targetOpen:.94,winScene:true}
      ];
      const f=__fixturePachi,g=f.game,read=()=>JSON.stringify([g.reelState,g.currentSpin,g.vwingOpen,
        g.vwingDropY,g.vwingTargetOpen,g.vwingTargetY,__cabinetClock.get(),f.balls]);
      const start=read(), hashes=[];
      for(const pose of cases){
        c.clearRect(0,0,640,760);
        m.draw(c,{style:0,...pose});
        const pix=c.getImageData(0,0,640,760).data;
        let nonzero=0,hash=0x1436;
        for(let i=0;i<pix.length;i++){if(pix[i])nonzero++;hash=Math.imul(hash^pix[i],16777619)>>>0;}
        hashes.push({nonzero,hash});
      }
      if(candidate){
        // The roof fan is separate from the existing full vertical drop.
        // Check the silhouettes, not just a tint or a changed image hash.
        const roof=(clutch,winScene=false,mild=false)=>{
          c.clearRect(0,0,640,760);
          m.draw(c,{style:0,...cases[0],tier:'gold',performance:{clutch},winScene,mild});
          const pixels=c.getImageData(0,0,450,332).data;
          let left=450,hash=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
            const x=(i>>2)%450, y=Math.floor((i>>2)/450);
            if(y>=176||y<=73||x<=62||x>=387)throw Error('roof clipped or crossed into LCD');
            left=Math.min(left,x);
            hash=Math.imul(hash^i^pixels[i],16777619)>>>0;
          }
          return {left,hash};
        };
        const idle=roof(0),gold=roof(.60),normal=roof(1,true);
        if(!(idle.left>gold.left+15 && gold.left>normal.left+20))throw Error('roof fan stages indistinct');
        if(roof(1,true,true).hash!==roof(0,true,true).hash)throw Error('reduced roof must stay parked');
      }
      if(start!==read())throw Error('mechanism renderer mutated game/RNG');
      return hashes;
    },tag==='after');
    if(mechanic){
      assert.ok(mechanic.every(x=>x.nonzero>100),'all mechanism states painted');
      assert.ok(new Set(mechanic.map(x=>x.hash)).size>=4,'signals/formation/quiet paint are distinct');
    }

    await click('#pachiFloorBtn');
    await click('#tabSlotFloor');
    await click('#sitMachineBtn');
    await frames(1);
    await snapshot('slot-idle','#slot3dCanvas');
    const slotBefore=await baseState();
    await click('#sBuy50Btn');
    assert.equal((await baseState()).wallet-slotBefore.wallet,-1000);
    const slotDraws=await p.evaluate(()=>{
      const cases=[0,.0001,.0003,.0028,.003,.0049,.010,.05,.18,.278,.284,.299,.31,.94];
      const {rollOutcome}=__fixtureSlot;
      return cases.map((n,i)=>{
        __cabinetClock.seed(416+i,[n,.98,.52,.82,.98,.98]);
        const {type,syms,pay,atAdd,startCz,czWin}=rollOutcome();
        return {type,syms,pay,atAdd,startCz,czWin,rng:__cabinetClock.get()};
      });
    });
    assert.deepEqual(slotDraws.slice(0,3).map(o=>[o.type,o.pay]),[['GOD',120],['GOD',120],['BIG',195]]);
    const slotCases=[];
    const slotCaption=p.locator('[data-slot-show]');
    await p.evaluate(()=>__cabinetClock.timers(true));
    for(const [name, draw, extras, expected] of [
      ['bell',.05,[],8],['miss',.94,[],0],['replay',.18,[],3],
      ['reg',.0049,[.98,.9,.9],68],['big',.0003,[.98,.61],195],['god',.0001,[],120],
      ['at-bell',.05,[],10]
    ]){
      await click('#sMaxBetBtn');
      await p.evaluate(([d,e])=>__cabinetClock.seed(200,[d,...e]),[draw,extras]);
      await click('#sLeverBtn');
      await frames(3);
      const locked=await p.evaluate(()=>__fixtureSlot.read());
      assert.equal(locked.pending.pay,expected,name+' was locked at lever');
      assert.ok(locked.spinning.every(Boolean));
      assert.doesNotMatch(await p.locator('#slot3dCanvas').getAttribute('aria-label'),/赤7、赤7、赤7/,'spinning must not reveal stopped symbols');
      if(await slotCaption.count() && ['big','god'].includes(name)){
        assert.equal(await slotCaption.getAttribute('data-tier'),name==='god'?'gold':'red',name+' cue only');
        assert.equal(await slotCaption.isVisible(),true);
        assert.doesNotMatch(await slotCaption.textContent(),/当り成立|ボーナス成立|AT突入成立|確定/);
      }
      if(name==='big')await snapshot('slot-in-play','#slotLcdCanvas');
      if(background){
        await p.evaluate(()=>__cabinetClock.virtualVisibility(true));
        await frames(2);
        assert.equal(await slotCaption.isVisible(),false,'caption still present in background');
      }
      // The real stop buttons and reel tap share normal stop constraints.
      await click('#slot3dCanvas');
      await click('#sStop1');
      await click('#slot3dCanvas');
      if(background)await p.evaluate(()=>__cabinetClock.virtualVisibility(false));
      await frames(1);
      assert.equal(await p.locator('#sStop2').isDisabled(),true);
      assert.equal(Number(await p.locator('#slotPaySeg').textContent()),expected,name+' display payout');
      const stop=await p.evaluate(()=>({value:__fixtureSlot.read(),rng:__cabinetClock.get()}));
      slotCases.push({name,locked,stop});
      if(await slotCaption.count() && name==='god'){
        if(background)assert.equal(await slotCaption.isVisible(),false,'stale jackpot scene reopened on focus');
        else {
          assert.equal(await slotCaption.getAttribute('data-tier'),'crest');
          assert.match(await slotCaption.textContent(),/ボーナス成立/);
        }
      }
      if(name==='god')await snapshot('slot-god','#slotLcdCanvas');
    }
    await frames(4);
    await p.evaluate(()=>__cabinetClock.seed(312,[.0001]));
    await click('#sFast10Btn');
    await frames(3);
    assert.equal(Number(await p.locator('#slotPaySeg').textContent()),120,'fast play stops on the actual award');
    const slotFast=await p.evaluate(()=>({value:__fixtureSlot.read(),rng:__cabinetClock.get()}));
    await p.evaluate(()=>__cabinetClock.seed(310,[.99]));
    await click('#sCashoutBtn');
    const settled=await baseState();
    assert.equal(settled.slotSpins-slotBefore.slotSpins,8);
    assert.equal(settled.slot-slotBefore.slot,1);
    assert.equal(settled.slotProfit-slotBefore.slotProfit,settled.wallet-slotBefore.wallet);

    const stage = tag==='after' && await p.evaluate(()=>{
      const a=window.__qaRawDirector || window.__JUN_CABINET_SHOW;
      const actual=window.__qaPresentation ? structuredClone(window.__qaPresentation):null;
      if(!a) return { present:false };
      if(typeof a.plan!=='function' || typeof a.createPlayer!=='function')throw Error('shared show public API');
      // Only disclosed cues may inform the signal. A getter traps even a
      // speculative peek at the locked win/is3000/bonus result.
      const base={machine:'pachinko',stage:'signal',sequence:7,quiet:false,fast:false,
        cue:Object.freeze({color:'red',reachType:'battle',goldCutin:true,gijiren:2})};
      const hidden=new Proxy({},{
        get(){throw Error('signal tried to read the locked outcome');},
        ownKeys(){throw Error('signal tried to enumerate the locked outcome');}
      });
      const first=a.plan({...base,outcome:hidden});
      const missed=a.plan({...base,outcome:{win:false}});
      const won=a.plan({...base,outcome:{win:true,is3000:true}});
      const differentlyDecided=JSON.stringify(missed)!==JSON.stringify(won);
      const before = __cabinetClock.get();
      const players=[];
      const motionMuted=[];
      for(const machine of ['pachinko','slot']){
        for(let sequence=0;sequence<8;sequence++){
          for(const [quiet,fast] of [[false,false],[true,false],[false,true]]){
            for(const cue of [
              {color:'red',reachType:'battle',cutin:3,tell:'notice',gijiren:2},
              {color:'gold',reachType:'mash',goldCutin:true,cutin:5,tell:'vibe'},
              {color:'blue',reachType:'normal_long',cutin:0,tell:'normal'},
              {color:'rainbow',reachType:'freeze3000',revabull:true,cutin:5,tell:'freeze'}
            ]){
              const items=[];
              const player=a.createPlayer(e=>items.push(e));
              const plan=a.plan({machine,stage:'signal',sequence,cue,quiet,fast});
              if(plan){
                player.play(plan);
                player.tick(265);
                player.tick(295);
                player.cancel();
                if(player.snapshot()!==null)throw Error('player did not cancel');
                if(quiet||fast)motionMuted.push(items);
              }
              players.push(items);
            }
          }
        }
      }
      const after = __cabinetClock.get();
      const flat=players.flat();
      return {
        present:true, first, actual, differentlyDecided, rngChanged:JSON.stringify(before)!==JSON.stringify(after),
        actors:[...new Set(flat.map(x=>x.actor || x.character || x.characterId))].filter(Boolean).sort(),
        kinds:[...new Set(flat.map(x=>x.kind))].filter(Boolean).sort(),
        quietWrong:motionMuted.flat().filter(e=>e.voice!=null || (e.motion && e.motion!=='still')),
        firstEvents:flat.slice(0,8)
      };
    });
    if (tag==='after' && showRequired) assert.equal(stage?.present,true,'candidate must install the shared show');
    if (stage?.present){
      assert.ok(stage.first,'overlapping red/gold presentation cues');
      assert.equal(stage.differentlyDecided,false,'pre-outcome signal distinguishes win/miss');
      assert.equal(stage.rngChanged,false,'decorative show consumes gameplay random');
      assert.deepEqual(stage.quietWrong,[],'fast/reduced show must be still and silent');
      assert.deepEqual(stage.actors,['akari','kurogane','ren','shino'],'all four cast members speak or act');
      assert.ok(stage.kinds.includes('story') && stage.kinds.includes('impact'),'varied scenario beats');
      if(stage.actual){
        if(reduced)assert.ok(stage.actual.events.every(e=>e.voice===null),'reduced play dispatched a voice');
        if(background)assert.ok(stage.actual.events.every(e=>!e.hidden),'presentation ran while hidden');
        assert.ok(stage.actual.events.some(e=>e.machine==='slot'&&e.stage==='signal'&&e.tier==='gold'),'no real slot upper LCD gold cue');
        if(process.env.CABINET_DRAFT_SKIP_PACHI!=='1'){
          assert.ok(stage.actual.events.some(e=>e.machine==='pachinko'&&e.stage==='signal'&&e.tier==='red'),'no real red pachinko cue');
          assert.ok(stage.actual.events.some(e=>e.machine==='pachinko'&&e.stage==='settled'&&e.tier==='crest'),'no real pachinko result mark');
        }
      }
    }
    assert.deepEqual(errors,[]);
    const game={pachiBefore,flight,launched,chance,pocket,pachiCases,slotBefore,slotDraws,slotCases,slotFast,settled};
    console.log('CABINET_ROUTE_OK',tag,width,mode,JSON.stringify({stage:stage?.present?{present:true,
      actual:stage.actual&&{plans:stage.actual.plans.length,events:stage.actual.events.length,actors:stage.actors,kinds:stage.kinds}
      }:stage,mechanic,medalPayouts:slotCases.map(x=>x.stop.value.lastPayout),
      pachiAwards:pachiCases.map(x=>x.result.balls),finalCash:settled.wallet}));
    return game;
  }catch(err){
    if(errors.length)console.error('CABINET_BROWSER_ERRORS',tag,mode,errors);
    throw err;
  }finally{await context.close();}
}

(async()=>{
  const browser=await chromium.launch({args:['--disable-accelerated-2d-canvas']});
  try{
    const flags=(process.env.CABINET_MODES || 'normal,reduced,background').split(',');
    for(const mode of flags){
      const before=await run(browser,baselineFile,mode,'before');
      const after=await run(browser,candidateFile,mode,'after');
      assert.deepEqual(after,before,`cabinet draw/payout/timing/RNG divergence (${mode})`);
      console.log('CABINET_INVARIANTS_OK',width,mode);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
