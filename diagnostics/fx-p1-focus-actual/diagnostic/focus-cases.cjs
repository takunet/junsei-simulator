'use strict';
const A=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const a=s=>s.junTradeV1,sleep=ms=>new Promise(r=>setTimeout(r,ms)),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function go(E,s,c){return E.applyReviewed(s,E.token(a(s)),c,c.type==='tick'?null:E.review(s,c))}
function prepared(E,fixt,seed,steps,cash=600000){
 let s=E.create({...structuredClone(fixt),walletYen:1500000,lifeSavings:220000,cashLedger:[]},seed,'123456789012345678901234');
 s=go(E,s,{type:'deposit',amount:cash});for(let i=0;i<steps;i++)s=go(E,s,{type:'tick'});return s
}
function ordinaryNewsFixture(E,fixt){
 let s=prepared(E,fixt,23,0);
 for(let i=0;i<117;i++){s=go(E,s,{type:'tick'});const v=E.forAccount(a(s)).news(a(s).seed,a(s).tick);if(v.bulletin?.event==='wti20'&&v.bulletin.tick>=v.published.tick)return s}
 throw Error('existing seed23 ordinary oil event unavailable')
}
function linked(s){return {...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567}}
function symList(E,acc,n){
 const b=n.bulletin,cc=b&&b.tick>=n.published.tick?(b.affected||[]):[['USD'],['EUR'],['GBP'],['JPY']][n.published.axis]||[];
 if(!cc.length)return [];
 if(cc.length===1){const c=cc[0],p=c==='JPY'?'USD/JPY':c+'/JPY';return E.PAIRS.includes(p)?[p]:E.PAIRS.filter(p=>p.split('/').includes(c)).slice(0,1)}
 const score=p=>p.split('/').reduce((z,c)=>{const i=cc.indexOf(c);return z+(i===0?100:i===1?40:i>=0?Math.max(1,20-i*2):0)},0);
 return E.PAIRS.filter(p=>score(p)>0).sort((x,y)=>score(y)-score(x)).slice(0,3)
}
module.exports=async function({E,t,p,ctx,url,report,qa,funs}){
 const {seed,enter,frame,save,foreign,fullFinance,mirrored,sameAssets,tap,F}=funs,
 fmt=(v,pair)=>(v/10**E.digits(pair)).toFixed(E.digits(pair)),signed=v=>(v>0?'+':'')+'¥'+Math.round(v).toLocaleString('ja-JP'),
 phone=t.width<=790;
 const mode=t.tag==='focus-snb'?'shock':t.tag==='portrait-regression'?'news':t.tag==='focus-rotate'?'gesture':t.tag==='focus-wide'?'wide':'desktop';
 // Use the identical official fixture. Top frame initialization is never used
 // to change an order, quote, clock, market event or user-facing control.
 const seedGame={version:5,gameMode:'free',day:21,clockMin:540,walletYen:1500000,lifeSavings:220000,junDebt:3300,consumer1Debt:100,consumer2Debt:200,yamikinDebt:300,settledDebt:400,rentArrears:500,balls:92,sandCreditYen:1700,heldPrizes:{gold5000:1,silver1000:2,bronze200:3},cashLedger:[],lastSavedAt:1,sanity:75,addiction:25,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:48,hp:93,commu:60,social:60,timeSlot:0,prologueSeen:true,diary:['旧Free fixture'],parlorHeat:90,arrestCount:0,halowsRank:2}};
 let initial=mode==='news'?ordinaryNewsFixture(E,seedGame):prepared(E,seedGame,mode==='shock'?550:5,mode==='shock'?0:80);
 // News fixture is an explicitly pre-existing, legitimate published event;
 // only the fresh shock case counts a naturally elapsed event at runtime.
 const storage=require('./storage-browser.cjs'),{norm,proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs');
 const expectedSeed=linked(initial);await seed(p,expectedSeed);
 const first=await storage.initialFixture({p,F,report,expected:expectedSeed,validate:d=>E.validate(d)});
 const priorForeign=await foreign(p);await enter(p,url);let f=await frame(p);
 A.equal(await f.locator('#armSNB').count(),0);
 report.checks.actualFrame=await f.evaluate(()=>({width:innerWidth,height:innerHeight,screen:document.documentElement.scrollWidth,mainWidth:document.querySelector('main').clientWidth,mainScroll:document.querySelector('main').scrollWidth}));
 A.ok(report.checks.actualFrame.mainScroll<=report.checks.actualFrame.mainWidth+1,'scrolling main must not overflow horizontally');
 const frameWidth=await p.evaluate(()=>{const r=document.getElementById('junTradeFrame').getBoundingClientRect(),b=document.getElementById('rpgSubView').getBoundingClientRect();return {viewport:innerWidth,frame:{x:r.x,w:r.width},subview:{x:b.x,w:b.width,maxWidth:getComputedStyle(document.getElementById('rpgSubView')).maxWidth}}});
 A.ok(Math.abs(frameWidth.frame.w-frameWidth.viewport)<=1&&Math.abs(frameWidth.frame.x)<=1&&Math.abs(frameWidth.subview.w-frameWidth.viewport)<=1,'FX iframe must use full viewport '+JSON.stringify(frameWidth));report.checks.fullWidth=frameWidth;

 const ids=await f.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));A.equal(new Set(ids).size,ids.length);
 const shot=async name=>p.screenshot({path:path.join(qa,t.tag+'-'+t.width+'-'+name+'.png'),animations:'disabled'});
 const geom=()=>f.evaluate(()=>{
  const d=document.querySelector('body>.dock'),m=document.querySelector('body>main'),r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
  const hit=e=>{const b=e.getBoundingClientRect(),x=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return x===e||e.contains(x)};
  return {dock:r(d),main:r(m),mainScroll:m.scrollTop,width:innerWidth,height:innerHeight,dockVisible:getComputedStyle(d).display!=='none'&&getComputedStyle(d).visibility==='visible',held:d.dataset.held==='true',heldCloseHit:hit(document.querySelector('#heldDockClose'))};
 });
 async function hit(id,scroll=true){
  const l=f.locator('#'+id);if(scroll)await l.scrollIntoViewIfNeeded();
  const local=await l.evaluate(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:e.id,ok:x===e||e.contains(x),actual:x?.id||x?.tagName||null,disabled:e.disabled??null,rect:{x:r.x,y:r.y,w:r.width,h:r.height}}});
  const box=await l.boundingBox(),outer=box?await p.evaluate(b=>{const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return e?.id||e?.tagName||null},box):null;
  const proof={...local,outer};A.ok(proof.ok&&!proof.disabled&&proof.outer==='junTradeFrame','actual target unobstructed '+id+' '+JSON.stringify(proof));return proof;
 }
 async function click(id,scroll=true){const proof=await hit(id,scroll);await tap(f,id,t.width);return proof}
 function canonicalHeld(s,ui){
  const z=a(s),h=z.position,V=E.forAccount(z),q=V.quote(z.seed,z.tick,h.pair,z.scenario),m=V.metrics(z);
  const price=fmt(h.side===1?q.bid:q.ask,h.pair),profit=signed(m.unrealized),ratio=m.bp===null?'—':(m.bp/100).toFixed(2)+'%';
  return {tick:z.tick,rev:z.rev,pair:h.pair,chart:ui.selected,entry:fmt(h.entry,h.pair),current:price,pnl:profit,ratio,kind:h.side===1?'現在・売値 BID':'現在・買値 ASK',dockPair:h.pair+' '+(h.side===1?'買':'売'),dockPnl:profit+' · 維持率 '+ratio,
   q,rawPosition:h,unrealized:m.unrealized,rawRatio:m.bp,cash:z.cash};
 }
 async function held(label){
  let last=null;
  for(let i=0;i<65;i++){
   const s=await save(p);A.ok(a(s).position,label+' fixture not liquidated');
   const ui=await f.evaluate(()=>{const d=id=>document.getElementById(id),x=id=>d(id).textContent;
    return {selected:d('pair').value,entry:x('heldEntry'),current:x('heldExit'),profit:x('heldPnl'),ratio:x('heldRatio'),kind:x('heldExitTitle'),dockPair:x('heldDockPair'),dockPnl:x('heldDockPnl'),dockPrice:x('heldDockPrice'),sideText:x('heldDockSide'),readoutHidden:d('heldReadout').hidden,dockHidden:d('heldDock').hidden,closeDisabled:d('heldDockClose').disabled}});
   const n=await save(p);if(a(s).rev!==a(n).rev){await sleep(60);continue}
   const want=canonicalHeld(s,ui);last={actual:ui,want};
   if(ui.entry===want.entry&&ui.current===want.current&&ui.profit===want.pnl&&ui.ratio===want.ratio&&ui.kind===want.kind&&ui.dockPair===want.dockPair&&ui.dockPnl===want.dockPnl&&ui.dockPrice===want.current&&ui.sideText===(want.rawPosition.side===1?' · BID':' · ASK')&&!ui.readoutHidden&&!ui.dockHidden&&!ui.closeDisabled){
    (report.checks.held??=[]).push({label,...last});return {s,ui,want};
   }
   await sleep(60)
  }throw Error('held display differs from canonical held pair/tick '+JSON.stringify(last));
 }
 async function approval(id,{cancel=false,expectKind=null,scroll=true,detailPair=null}={}){
  const before=await save(p),n=a(before).seq,opening=await click(id,scroll);await f.locator('#confirm[open]').waitFor();
  const dialog=await f.evaluate(()=>({title:document.getElementById('dialogtitle').textContent,text:document.getElementById('detail').textContent,open:document.getElementById('confirm').open}));
  if(detailPair)A.ok(dialog.text.includes(detailPair),'closing confirmation must describe the held pair, not selected chart');
  if(cancel){const back=await click('cancelOrder');await f.locator('#confirm').waitFor({state:'hidden'});const s=await save(p);A.equal(a(s).seq,n);A.deepEqual(a(s).position,a(before).position);A.deepEqual(a(s).pending,a(before).pending);A.equal(a(s).cash,a(before).cash);A.equal(s.walletYen,before.walletYen);A.equal(s.lifeSavings,before.lifeSavings);
   (report.checks.dialogs??=[]).push({id,cancel:true,opening,back,dialog,seq:n});return s;
  }
  for(let tries=0;tries<12;tries++){
   const shown=await f.evaluate(()=>({open:document.getElementById('confirm').open,text:document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent}));
   if(!shown.open)break;
   await click('approve');await f.waitForFunction(old=>!document.getElementById('confirm').open||document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent!==old,shown.text,{timeout:5000});
   if(!await f.locator('#confirm').isVisible())break
  }
  await p.waitForFunction(seq=>__JUN_CORE.getSave().junTradeV1.seq===seq+1,n,{timeout:10000});
  await f.locator('#confirm').waitFor({state:'hidden'});
  const s=await save(p),j=a(s).journal.at(-1);if(expectKind)A.equal(j.kind,expectKind);A.equal(a(s).seq,n+1);
  (report.checks.dialogs??=[]).push({id,cancel:false,opening,dialog,seqBefore:n,seqAfter:a(s).seq,journal:j.kind});return s;
 }
 async function checkDock(label){
  if(!phone)return;
  const g=await geom();A.ok(g.dockVisible&&g.held&&g.heldCloseHit&&g.main.bottom<=g.dock.y+1&&g.dock.bottom<=g.height+1&&g.dock.y>=0);
  const target=await hit('heldDockClose',false);(report.checks.dock??=[]).push({label,...g,target});
 }

 const focusMode=['shock','gesture','wide'].includes(mode);
 const {measureFullFocus}=require('./focus-measure.cjs');
 const readChart=()=>f.evaluate(()=>({active:document.body.classList.contains('chart-focus'),pair:document.querySelector('#pair').value,frame:document.querySelector('#frame').value,latest:document.querySelector('#latest').disabled,candles:window.__p0Canvas()?.candles,mainScroll:document.querySelector('main').scrollTop}));
 async function focus(on){
  await click('chartFocusToggle');
  await f.waitForFunction(x=>document.body.classList.contains('chart-focus')===x,on);
  A.equal(await f.locator('#chartFocusToggle').getAttribute('aria-pressed'),String(on));
 }
 async function measured(label,entry=true,latest=true,heldPosition=true){
  let last;
  for(let i=0;i<30;i++){
   try{const g=await measureFullFocus(p,f,{held:heldPosition,entryVisible:entry,latest});(report.checks.fullPlot??=[]).push({label,...g});return g}
   catch(err){last=err;await sleep(70)}
  }throw last;
 }
 const normalStatus=()=>p.evaluate(()=>({guide:getComputedStyle(document.getElementById('subGuideSlot')).display,back:document.getElementById('subViewBackBtn').getBoundingClientRect().height}));
 // Explicit focus, never automatic. Regressions retain the previous mode.
 if(focusMode){
  await f.locator('#chartFocusToggle').waitFor();A.equal((await readChart()).active,false);
  A.equal((await normalStatus()).guide,'none');A.ok((await normalStatus()).back>=44);
 }else{
  A.equal(await f.locator('#chartFocusToggle').isVisible(),false);A.equal(await f.locator('#focusPairControl').isVisible(),false);A.equal((await readChart()).active,false);A.notEqual((await normalStatus()).guide,'none');
 }
 const pair=mode==='shock'?'EUR/CHF':mode==='news'?'USD/JPY':mode==='gesture'?'GBP/JPY':mode==='wide'?'EUR/USD':'EUR/USD',side=['news','wide'].includes(mode)?-1:1;
 await f.locator('#deskTicket').scrollIntoViewIfNeeded();
 await f.locator('#pair').selectOption(pair);await f.locator('#size').selectOption('100');await f.locator('#lev').selectOption('3');
 // Existing order ticket enters a position. Width844 is touch but normally does not show mobile dock.
 const opened=await approval(side===1?'long':'short',{expectKind:'open'});
 A.equal(a(opened).position.pair,pair);A.equal(a(opened).position.side,side);
 const other=E.PAIRS.find(p=>p!==pair);
 if(focusMode){
  await focus(true);
  await held('focus original held pair');await measured('focus entry full plot');
  await shot('focus-entry');
  await f.locator('#pair').selectOption(other);await held('focus held pair different');await measured('other chart, held price unchanged',false);
  await f.locator('#pair').selectOption(pair);
  if(mode==='shock'){
   A.ok(a(await save(p)).tick<E.START+40,'natural shock must be observed pre-onset');
   const pre=await held('before natural SNB');await measured('before shock full plot');
   await p.waitForFunction(t=>__JUN_CORE.getSave().junTradeV1.tick>=t,E.START+40,{timeout:65000});
   const after=await held('after natural SNB'),news=E.forAccount(a(after.s)).news(550,a(after.s).tick);
   A.equal(news.bulletin.event,'snb15');A.equal(news.bulletin.onset,E.START+40);A.equal(news.indices.length,8);A.notEqual(pre.want.current,after.want.current);
   await measured('after natural shock full plot');await shot('natural-snb-focus');
   report.checks.naturalShock={actualElapsedFromFresh:true,onset:news.bulletin.onset,before:pre.want,after:after.want,indices:news.indices.length,mainScroll:(await readChart()).mainScroll};
  }
  if(mode==='gesture'){
   // Native swipe / zoom / pan then rotate. The same Canvas remains, and the
   // chart view state is observed rather than changing private variables.
   const d=await ctx.newCDPSession(p);const seq=a(await save(p)).seq;
   const box=async id=>{const b=await f.locator('#'+id).boundingBox();A.ok(b&&b.width>=64&&b.height>=30);return b};
   const send=(type,touchPoints)=>d.send('Input.dispatchTouchEvent',{type,touchPoints});
   const drag=async (x,y,dx,dy,id,delivery=null)=>{
    const dispatch=async (type,points)=>{if(delivery){delivery.dispatches.push({type,points,at:Date.now()})}await send(type,points)};
    await dispatch('touchStart',[{x,y,id}]);for(let i=1;i<=4;i++){if(delivery)await sleep(delivery.paceMs);await dispatch('touchMove',[{x:x+dx*i/4,y:y+dy*i/4,id}])}
    if(delivery)await sleep(delivery.paceMs);await dispatch('touchEnd',[])
   };
   try{
    await f.evaluate(()=>window.__p0Clear());const options=await f.locator('#pair').evaluate(x=>[...x.options].map(o=>o.value));
    const from=await f.locator('#pair').inputValue(),to=options[(options.indexOf(from)+1)%options.length],b=await box('pairSwipe');
    const delta=Math.min(68,b.width-6);A.ok(delta>=54);
    // Keep the original CDP path and distance with physical 24ms cadence. Observe actual hit and
    // transport-in-flight metadata only; no waiting for favorable busy state.
    const attempt={from,to,seqBefore:seq,box:b,delta,paceMs:24,dispatches:[],start:{x:b.x+b.width-3,y:b.y+b.height/2},end:{x:b.x+b.width-3-delta,y:b.y+b.height/2}};
    report.checks.swipeAttempt=attempt;
    const ib=await p.locator('#junTradeFrame').boundingBox();
    attempt.outerHit=await p.evaluate(({start,end})=>[start,end].map(v=>{const z=document.elementFromPoint(v.x,v.y);return {id:z?.id??null,tag:z?.tagName??null}}),attempt);
    attempt.innerHit=await f.evaluate(({start,end,ib})=>{const e=document.getElementById('pairSwipe');return [start,end].map(v=>{const z=document.elementFromPoint(v.x-ib.x,v.y-ib.y);return {id:z?.id??null,tag:z?.tagName??null,strip:!!z&&e.contains(z),touchAction:getComputedStyle(e).touchAction}})},{...attempt,ib});
    attempt.before=await f.evaluate(()=>window.__p1GestureObserve.arm());
    await drag(b.x+b.width-3,b.y+b.height/2,-delta,0,1,attempt);
    attempt.immediatelyAfter=await f.evaluate(()=>window.__p1GestureObserve.receipt());
    await f.waitForFunction(x=>document.querySelector('#pair').value===x,to);
    attempt.reached=await f.evaluate(()=>window.__p1GestureObserve.receipt());
    attempt.nativeProof=require('./focus-native-proof.cjs').nativeSwipe(attempt.reached.events,attempt.before.at,-1);
    A.ok(attempt.outerHit.every(v=>v.id==='junTradeFrame'&&v.tag==='IFRAME')&&attempt.innerHit.every(v=>v.strip&&v.id==='focusPairControl'&&v.touchAction==='none'));
    A.equal(attempt.before.pair,from);A.equal(attempt.reached.current.pair,to);
    A.equal(a(await save(p)).seq,seq);await held('after focus native swap');await measured('focus native swap',false);
    // The exact original near-right-edge movement has succeeded. Test one
    // left-edge return and one center-origin swipe, then distinct gestures
    // that must not change the pair or trading sequence.
    const nativeChecks=report.checks.semanticGestureControls={rightEdge:{expected:to,hit:attempt.innerHit,actual:attempt.reached.current.pair},positive:[],negative:[],tapKeyboard:[]};
    const checkPair=async(label,expected)=>{const v=await f.locator('#pair').inputValue(),n=a(await save(p)).seq;
      A.equal(v,expected,label);A.equal(n,seq,label+' no trading command');A.equal(await f.locator('#confirm').isVisible(),false,label+' no confirmation');return {label,pair:v,seq:n}};
    async function perform(label,x,y,dx,dy,id,expected,cancel=false){
      const movement={paceMs:24,dispatches:[],before:await f.evaluate(()=>window.__p1GestureObserve.snapshot()),label};nativeChecks.positive.push(movement);
      await drag(x,y,dx,dy,id,movement);
      movement.after=await f.evaluate(()=>window.__p1GestureObserve.receipt());
      movement.nativeProof=require('./focus-native-proof.cjs').nativeSwipe(movement.after.events,movement.before.at,Math.sign(dx));
      await f.waitForFunction(v=>document.querySelector('#pair').value===v,expected);
      movement.result=await checkPair(label,expected)
    }
    const strip=await box('pairSwipe'),yc=strip.y+strip.height/2;
    await perform('left edge reverse',strip.x+3,yc,Math.min(68,strip.width-6),0,11,from);
    await perform('center towards next',strip.x+strip.width/2,yc,-68,0,12,to);
    async function rejected(label,operation){
      const before=await f.evaluate(()=>window.__p1GestureObserve.snapshot());
      await operation();const after=await f.evaluate(()=>window.__p1GestureObserve.receipt());
      const proof=require('./focus-native-proof.cjs').negativeGesture(label,after.events,before.at);
      const result=await checkPair(label,to);nativeChecks.negative.push({label,before,after,result,proof})
    }
    await rejected('49px below threshold',()=>drag(strip.x+strip.width-3,yc,-49,0,13,{paceMs:24,dispatches:[]}));
    await rejected('vertical movement',()=>drag(strip.x+strip.width/2,yc,2,72,14,{paceMs:24,dispatches:[]}));
    await rejected('cancelled horizontal movement',async()=>{await send('touchStart',[{x:strip.x+strip.width-3,y:yc,id:15}]);await sleep(24);await send('touchMove',[{x:strip.x+5,y:yc,id:15}]);await sleep(24);await send('touchCancel',[])});
    await rejected('two fingers on strip',async()=>{const x=strip.x+strip.width/2;await send('touchStart',[{x:x-13,y:yc,id:16},{x:x+13,y:yc,id:17}]);await sleep(24);await send('touchMove',[{x:x-28,y:yc,id:16},{x:x+28,y:yc,id:17}]);await sleep(24);await send('touchEnd',[])});
    await click('focusPairControl',false);const tapped=await checkPair('native button tap focus only',to);
    tapped.selectorFocused=await f.locator('#pair').evaluate(e=>document.activeElement===e);nativeChecks.tapKeyboard.push(tapped);A.ok(tapped.selectorFocused);
    await f.locator('#focusPairControl').focus();await p.keyboard.press('Enter');const keyed=await checkPair('keyboard Enter focus only',to);
    keyed.selectorFocused=await f.locator('#pair').evaluate(e=>document.activeElement===e);nativeChecks.tapKeyboard.push(keyed);A.ok(keyed.selectorFocused);
    await f.locator('#frame').selectOption('15');
    await f.waitForFunction(()=>window.__p0Canvas()?.candles>=12);
    const count0=(await readChart()).candles,c=await box('chart'),x=c.x+c.width*.42,y=c.y+c.height*.46;
    await send('touchStart',[{x:x-16,y,id:2},{x:x+16,y,id:3}]);await send('touchMove',[{x:x-35,y,id:2},{x:x+35,y,id:3}]);await send('touchEnd',[]);
    await f.waitForFunction(n=>window.__p0Canvas()?.candles<n,count0);
    const count1=(await readChart()).candles;A.ok(count1<count0);
    await drag(x,y,Math.min(70,c.width*.2),0,4);await f.waitForFunction(()=>!document.querySelector('#latest').disabled);
    const viewBefore=await readChart();A.equal(viewBefore.pair,to);A.equal(viewBefore.frame,'15');A.equal(viewBefore.latest,false);
    await measured('focus zoom and pan',false,false);await shot('focus-before-rotation');
    await p.setViewportSize({width:390,height:844});
    await f.waitForFunction(()=>!document.body.classList.contains('chart-focus')&&document.querySelector('#chartFocusToggle').hidden&&document.querySelector('#focusPairControl').hidden);
    await f.waitForFunction(n=>window.__p0Canvas()?.candles===n,viewBefore.candles);
    const rotated=await readChart();A.equal(rotated.pair,viewBefore.pair);A.equal(rotated.frame,viewBefore.frame);A.equal(rotated.latest,viewBefore.latest);A.notEqual((await normalStatus()).guide,'none');
    await p.setViewportSize({width:t.width,height:t.height});
    await f.locator('#chartFocusToggle').waitFor();A.equal((await readChart()).active,false);
    await focus(true);await f.waitForFunction(n=>window.__p0Canvas()?.candles===n,viewBefore.candles);
    const restored=await readChart();A.equal(restored.pair,viewBefore.pair);A.equal(restored.frame,viewBefore.frame);A.equal(restored.latest,viewBefore.latest);A.equal(restored.candles,viewBefore.candles);A.equal(a(await save(p)).seq,seq);
    await measured('focus after rotation, preserved zoom and pan',false,false);
    await click('latest',false);await f.waitForFunction(()=>document.querySelector('#latest').disabled);
    await click('heldDockJump',false);await f.waitForFunction(()=>!document.body.classList.contains('chart-focus'));A.ok(await f.locator('#heldReadout').isVisible());
    A.equal(a(await save(p)).seq,seq);await focus(true);await measured('refocus after normal held detail',false);
    const ev=await f.evaluate(()=>window.__p0Native());A.ok(ev.some(e=>e.id==='pairSwipe'&&e.name==='pointerdown'&&e.trusted)&&ev.some(e=>e.id==='chart'&&e.name==='touchstart'&&e.trusted&&e.touches===2));
    report.checks.nativeRotation={from,to,countBeforePinch:count0,countAfterPinch:count1,viewBefore,rotated,restored,seqUnchanged:true,events:ev};
   }finally{
    // Always retain actual event/post/response/pair observations even if a
    // later wait times out. Does not substitute a result or change the UI.
    try{report.checks.nativeGestureFinal=await f.evaluate(()=>window.__p1GestureObserve.receipt())}catch(e){report.checks.nativeGestureObservationError=String(e)}
    await d.detach()
   }
  }
  if(mode==='wide'){
   // Explicit return via focus control and existing close detail.
   await focus(false);A.ok(await f.locator('#deskTicket').isVisible());await focus(true);
   await measured('wide explicit focus return and reenter');await shot('wide-focus-ask');
  }
 }else{
  await f.locator('#pair').selectOption(other);await held('normal regression held price');await checkDock('normal regression dock');
  A.equal(await f.locator('#chartFocusToggle').isVisible(),false);A.notEqual((await normalStatus()).guide,'none');
  if(mode==='desktop'){
   await click('jumpPosition');
   const g=await f.evaluate(()=>{const rs=[...document.querySelectorAll('.desk-workbench>.panel')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,margin:getComputedStyle(e).marginTop}});return rs});
   A.ok(g.length===3&&g.every(v=>v.margin==='0px')&&Math.abs(g[0].y-g[1].y)<=1&&Math.abs(g[1].y-g[2].y)<=1&&g[0].right<=g[1].x+1&&g[1].right<=g[2].x+1);
   const detail=f.locator('#reservePanel');if(!await detail.evaluate(e=>e.open))await detail.locator('summary').click();
   const h=a(await save(p)).position,target=h.entry*2;
   await f.locator('#reserveKind').selectOption('limit');await f.locator('#reserveTTL').selectOption('240');await f.locator('#reserveTarget').fill(fmt(target,h.pair));
   const one=await approval('reserveExit',{expectKind:'reserve'});A.equal(a(one).pending.target,target);await f.locator('#reserveTarget').fill(fmt(target+1,h.pair));
   const two=await approval('reserveExit',{expectKind:'replace-reserve'});A.equal(a(two).pending.target,target+1);await approval('reserveCancel',{cancel:true});A.equal(a(await save(p)).pending.id,a(two).pending.id);
   const last=await approval('reserveCancel',{expectKind:'cancel-reserve'});A.equal(a(last).pending,null);A.deepEqual(a(last).position,h);
   report.checks.normalDesktop={threeColumns:g,reservationActual:true,cancelNoReceipt:true,semanticControlHidden:true};
  }else{report.checks.normalPortrait={focusHidden:true,semanticControlHidden:true,dockUnchanged:true,guideVisible:true}}
 }
 // Actual cancel/approve through the same original held-close or PC close.
 const active=focusMode,closeId=active||phone?'heldDockClose':'close';
 if(!active&&phone){await click('jumpChart');await checkDock('normal before close')}
 if(!active&&!phone)await click('jumpPosition');
 const before=await save(p),pos=a(before).position,closeScroll=(await readChart()).mainScroll;
 if(active)await measured('focus before close',(await readChart()).pair===pos.pair);
 await approval(closeId,{cancel:true,scroll:!active,detailPair:pos.pair});
 if(active){A.equal((await readChart()).active,true);A.equal((await readChart()).mainScroll,closeScroll);await held('focus after cancel');await measured('focus cancel still full', (await readChart()).pair===pos.pair)}
 const previous=await save(p),after=await approval(closeId,{expectKind:'close',scroll:!active,detailPair:pos.pair}),z=a(after),j=z.journal.at(-1);
 A.equal(j.order,pos.order);A.equal(j.pair,pos.pair);report.checks.settledPendingSchema=require('./pending-proof.cjs').settledPending(E,after);
 A.equal(z.journal.filter(x=>x.kind==='close'&&x.order===pos.order).length,1);A.equal(j.amount,E.forAccount(z).pnl(z.seed,j.tick,pos,z.scenario));
 A.equal(z.cash-z.debt-a(previous).cash+a(previous).debt,j.amount);A.equal(after.walletYen,previous.walletYen);A.equal(after.lifeSavings,previous.lifeSavings);A.deepEqual(after.cashLedger,previous.cashLedger);
 await f.locator('#heldDock').waitFor({state:'hidden'});
 if(active){
  await measured('flat account whole chart and existing order dock',false,true,false);
  // Existing dockSelect returns to original order ticket, never sends an order.
  const seq=a(after).seq;await click('dockSelect',false);await f.waitForFunction(()=>!document.body.classList.contains('chart-focus'));A.equal(a(await save(p)).seq,seq);
 }
 report.checks.close={actual:true,oneReceipt:true,pair:j.pair,tick:j.tick,realized:j.amount,assetPreserved:true,source:closeId};
 // Actual in-game exit -> local and IndexedDB mirror -> normal reload.
 await tap(p,'subViewBackBtn',t.width);let mir=null;
 for(let i=0;i<90;i++){const y=await mirrored(p);if(y[0]&&y[0]===y[1]&&JSON.stringify(fullFinance(JSON.parse(y[0])))===JSON.stringify(fullFinance(y[2]))){mir=y;break}await sleep(90)}
 A.ok(mir,'full V5 LS/IDB head mirror did not converge');
 const heads=()=>storage.observeFour(p,F),stableFour=(label,opts)=>storage.stableFour(p,F,report,label,opts);
 const pre=await stableFour('before reload',{quiet:600}),durable=JSON.parse(pre.raw[0]),beforeLive=await save(p);E.validate(durable);
 A.deepEqual(fullFinance(durable),fullFinance(beforeLive));A.deepEqual(norm(durable),norm(beforeLive));A.ok(beforeLive.lastSavedAt>=durable.lastSavedAt);
 A.deepEqual(await foreign(p),priorForeign);sameAssets(initial,durable);
 report.checks.reloadPre={...pre,sha:pre.raw.map(hash),liveNormalized:norm(beforeLive)};
 // No fixture writes after seed. Keep the pre-navigation fence immutable and
 // defer owner chronology replay until the real new document has loaded.
 const navigationStart=Date.now(),windowProof={preReadAt:pre.at,navigationStart,preReadToNavigationMs:navigationStart-pre.at,oldDocument:pre.document,oldOrdinal:pre.ordinal,quietMs:600,newDocNaturalWaitMaxMs:15000,ownerVerifierDeferredUntilAfterNavigation:true};
 report.checks.reloadWindow=windowProof;
 await enter(p,url);const enteredAt=Date.now();windowProof.enteredAt=enteredAt;
 // The first matched four values may belong to an unloading old document.
 // Wait for genuine new-document final head and backup completion callbacks.
 const deadline=enteredAt+15000;let post=null,commits=null,attempts=0;
 do{
  post=await stableFour('after reload, before reopening finance',{quiet:600,deadline});attempts++;
  if(!windowProof.firstStable)windowProof.firstStable={at:post.at,document:post.document,ordinal:post.ordinal,rawSHA:post.raw.map(hash)};
  commits=storage.committedFinalInNewDoc(post,pre,report.storageTrace,F);
  if(commits)break;
  windowProof.lastUnattributed={at:post.at,document:post.document,ordinal:post.ordinal,rawSHA:post.raw.map(hash)};await sleep(100)
 }while(Date.now()<deadline);
 windowProof.attempts=attempts;windowProof.finalReadAt=post?.at;windowProof.newDocument=post?.document;windowProof.newOrdinal=post?.ordinal;windowProof.naturalWaitMs=post?.at-enteredAt;windowProof.committedFinal=commits;windowProof.finalRawSHA=post?.raw.map(hash);
 A.ok(commits&&post.document>pre.document&&post.at<=deadline,'new-document natural final actual IDB commit pair required');
 const reloaded=await save(p);report.checks.reloadPost={...post,sha:post.raw.map(hash),live:reloaded};
 const owner=verifyOwnerChain({before:first,after:pre,trace:report.storageTrace,key:F,validate:d=>E.validate(d)});
 report.checks.ownerChain=owner;A.ok(!report.malformedStorageTrace.length&&owner.pass,JSON.stringify(owner.issues));
 const trace=report.storageTrace.filter(r=>r.document>pre.document||r.document===pre.document&&r.ordinal>pre.ordinal);
 const proof=proveReload({before:pre,after:post,trace,live:reloaded,key:F,validate:d=>E.validate(d)});
 report.checks.reload={...proof,financeFieldsExactAfterReload:require('node:util').isDeepStrictEqual(fullFinance(reloaded),fullFinance(durable)),actualGameRoute:true};
 A.ok(!report.malformedStorageTrace.length&&proof.pass,JSON.stringify(proof.issues));A.deepEqual(fullFinance(reloaded),fullFinance(durable));A.deepEqual(await foreign(p),priorForeign);
 f=await frame(p);const restored=await save(p);
 A.deepEqual(a(restored).journal,a(durable).journal);A.equal(a(restored).marketEpoch.seed,a(durable).marketEpoch.seed);A.equal(a(restored).seq,a(durable).seq);A.equal(a(restored).cash,a(durable).cash);A.equal(a(restored).position,null);
 A.deepEqual(await foreign(p),priorForeign);report.checks.reload.marketEpochPreserved=true;report.checks.reload.foreignSaveUnchanged=true;report.checks.reload.afterOpeningFinanceOnlyJournalEpochSeqCashCompared=true;
 if(mode==='gesture'){
  // In the exact width previously constrained to 460px, prove the wider FX
  // selector no longer affects the original university, arcade, or Story sheet.
  await p.setViewportSize({width:667,height:375});
  await tap(p,'subViewBackBtn',667);await p.locator('#repayAllBtn').waitFor();
  await tap(p,'subViewBackBtn',667);await p.locator('#navWarpBtn').waitFor();
  const facilities=[];
  for(const [id,title] of [['locUniv','大学'],['locCenter','ゲームセンター']]){
   await tap(p,'navWarpBtn',667);await p.locator('#'+id).waitFor();await tap(p,id,667);
   await p.locator('#rpgSubView.open #subViewTitle').filter({hasText:title}).waitFor({timeout:35000});
   const x=await p.evaluate(()=>({frame:!!document.getElementById('junTradeFrame'),guide:getComputedStyle(document.getElementById('subGuideSlot')).display,title:document.getElementById('subViewTitle').textContent,back:document.getElementById('subViewBackBtn').getBoundingClientRect().height,viewport:innerWidth,width:document.getElementById('rpgSubView').getBoundingClientRect().width}));
   A.ok(!x.frame&&x.guide!=='none'&&x.back>=44&&x.viewport===667&&Math.abs(x.width-460)<=1);facilities.push(x);
   await tap(p,'subViewBackBtn',667);await p.locator('#navWarpBtn').waitFor();
  }
  const lastFree=await stableFour('free before Story route');
  await enter(p,url.replace('?mode=free','?mode=story'));
  A.equal(await p.locator('#openJunTradeBtn').count(),0);
  const st=await p.evaluate(()=>({frame:!!document.getElementById('junTradeFrame'),guide:getComputedStyle(document.getElementById('subGuideSlot')).display,freeFinance:!!window.__JUN_CORE.getFreeWriterCapability?.().finance,viewport:innerWidth,width:document.getElementById('rpgSubView').getBoundingClientRect().width}));
  A.ok(!st.frame&&!st.freeFinance&&st.guide!=='none'&&st.viewport===667&&Math.abs(st.width-460)<=1);
  A.deepEqual((await heads()).raw,lastFree.raw,'Story route changed Free source');
  report.checks.otherRoutes={facilities,story:st,freeFourRawUnchanged:true};
 }

};
module.exports.prepared=prepared;
