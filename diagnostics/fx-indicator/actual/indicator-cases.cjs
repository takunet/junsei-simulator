'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const B=require('./indicator-browser-observe.cjs'),H=require('./indicator-case-helpers.cjs'),O=require('./indicator-oracle.cjs');
const Storage=require('./storage-browser.cjs'),{norm,proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),a=s=>s.junTradeV1;
const settings={sma:[5,25,75],ema:[12,26],bands:{period:20,multiple:2},rsi:14,macd:{fast:12,slow:26,signal:9}};
const config=mode=>({mode,sma:mode==='price',ema:mode==='price',bands:mode==='price',settings});
const game={version:5,gameMode:'free',day:21,clockMin:540,walletYen:1500000,lifeSavings:220000,junDebt:3300,consumer1Debt:100,consumer2Debt:200,yamikinDebt:300,settledDebt:400,rentArrears:500,balls:92,sandCreditYen:1700,heldPrizes:{gold5000:1,silver1000:2,bronze200:3},cashLedger:[],lastSavedAt:1,sanity:75,addiction:25,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:48,hp:93,commu:60,social:60,timeSlot:0,prologueSeen:true,diary:['independent prior Free fixture'],parlorHeat:90,arrestCount:0,halowsRank:2}};
const go=(E,s,c)=>E.applyReviewed(s,E.token(a(s)),c,c.type==='tick'?null:E.review(s,c));
function fixture(E,shock){
 let s=E.create(structuredClone(game),shock?550:5,'123456789012345678901234');
 s=go(E,s,{type:'deposit',amount:shock?25000:600000});if(!shock)for(let i=0;i<80;i++)s=go(E,s,{type:'tick'});
 return {...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567}
}
module.exports=async function({E,t,p,ctx,url,report,qa,funs}){
 const {seed,enter,frame,save,foreign,fullFinance,sameAssets,tap,F}=funs,validate=s=>E.validate(s),touch=t.width<=980,focus=['narrow','shock','wide'].includes(t.tag),shock=t.tag==='shock',initial=fixture(E,shock);
 await seed(p,initial);const first=await Storage.initialFixture({p,F,report,expected:initial,validate}),foreign0=await foreign(p);
 await enter(p,url);let f=await frame(p);
 const shot=async name=>p.screenshot({path:path.join(qa,t.tag+'-'+t.width+'-'+name+'.png'),animations:'disabled'});
 const pair=shock?'EUR/CHF':t.tag==='tiny'?'USD/CHF':t.tag==='portrait'?'USD/JPY':t.tag==='wide'?'GBP/JPY':'EUR/USD';
 async function button(id,scroll=true){return H.nativeButton(p,f,id,{touch,scroll})}
 async function select(id,value){const l=f.locator('#'+id);await l.scrollIntoViewIfNeeded();await H.hitLocator(p,l);await l.selectOption(String(value))}
 async function approval(id,{cancel=false,kind=null,scroll=true}={}){
  const before=await save(p),n=a(before).seq;const hit=await button(id,scroll);await f.locator('#confirm[open]').waitFor();
  if(cancel){await button('cancelOrder');await f.locator('#confirm').waitFor({state:'hidden'});const z=await save(p);A.equal(a(z).seq,n);A.deepEqual(a(z).position,a(before).position);A.deepEqual(a(z).pending,a(before).pending);A.equal(a(z).cash,a(before).cash);return {cancel:true,hit,seq:n}}
  for(let i=0;i<12;i++){
   const shown=await f.evaluate(()=>({open:document.getElementById('confirm').open,text:document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent}));if(!shown.open)break;
   await button('approve');await f.waitForFunction(v=>!document.getElementById('confirm').open||document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent!==v,shown.text,{timeout:5000});if(!await f.locator('#confirm').isVisible())break
  }
  await p.waitForFunction(n=>__JUN_CORE.getSave().junTradeV1.seq===n+1,n,{timeout:10000});await f.locator('#confirm').waitFor({state:'hidden'});
  const z=await save(p);A.equal(a(z).journal.at(-1).kind,kind);return {cancel:false,hit,before:n,after:a(z).seq,result:z}
 }
 const checkpoints=report.checks.indicator=[];
 await select('pair',pair);await select('size',shock?1000:100);await select('lev',shock?25:3);
 const opened=await approval('long',{kind:'open'});A.equal(a(opened.result).position.pair,pair);report.checks.openActual={pair,seq:opened.after,position:a(opened.result).position};
 if(focus){await button('chartFocusToggle');await f.waitForFunction(()=>document.body.classList.contains('chart-focus'));}else A.equal(await f.locator('#indicatorFocusSettings').isVisible(),false);
 async function held(){
  for(let i=0;i<60;i++){
   const s=await save(p),ac=a(s),h=ac.position;if(!h)return {flat:true};
   const v=await f.evaluate(()=>Object.fromEntries(['heldEntry','heldExit','heldPnl','heldRatio','heldDockPrice','heldDockPnl','heldExitTitle'].map(k=>[k,document.getElementById(k).textContent]))),post=await save(p);if(ac.rev!==a(post).rev){await sleep(60);continue}
   const book=E.forAccount(ac),q=book.quote(ac.seed,ac.tick,h.pair,ac.scenario),m=book.metrics(ac),fmt=n=>(n/10**E.digits(h.pair)).toFixed(E.digits(h.pair)),rate=m.bp===null?'—':(m.bp/100).toFixed(2)+'%',pnl=(m.unrealized>0?'+':'')+'¥'+Math.round(m.unrealized).toLocaleString('ja-JP');
   const want={heldEntry:fmt(h.entry),heldExit:fmt(h.side===1?q.bid:q.ask),heldPnl:pnl,heldRatio:rate,heldDockPrice:fmt(h.side===1?q.bid:q.ask),heldDockPnl:pnl+' · 維持率 '+rate,heldExitTitle:h.side===1?'現在・売値 BID':'現在・買値 ASK'};
   if(require('node:util').isDeepStrictEqual(v,want))return {flat:false,want,v,pair:h.pair,tick:ac.tick,rev:ac.rev,account:structuredClone(ac)};await sleep(60)
  }throw Error('canonical held quote mismatch')
 }
 async function setConfig(c){
  const n=a(await save(p)).seq,hit=await H.openSettings(p,f,focus,touch);await H.applySettings(p,f,c,touch);A.equal(a(await save(p)).seq,n);
  return {hit,unchangedSeq:n}
 }
 if(t.tag==='tiny'){
  const n=a(await save(p)).seq;await H.openSettings(p,f,false,touch);await H.settingField(p,f,'indSmaPeriods','5,5',{touch});await H.nativeButton(p,f,'indicatorApply',{touch});
  A.ok(await f.locator('#indicatorDialog').isVisible()&&await f.locator('#indicatorError').isVisible()&&(await f.locator('#indicatorError').textContent()).length>0);A.equal(a(await save(p)).seq,n);await H.nativeButton(p,f,'indicatorCancel',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});
  await H.openSettings(p,f,false,touch);await H.nativeButton(p,f,'indicatorReset',{touch});await H.nativeButton(p,f,'indicatorApply',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});
  A.equal(await f.locator('#indicatorSettings').getAttribute('aria-pressed'),'false');A.equal(a(await save(p)).seq,n);report.checks.invalidSettingsPreserved=true;report.checks.resetDidNotTrade=true
 }
 async function currentVisible(c){
  let last;
  for(let i=0;i<30;i++){
   const s=await save(p),ac=a(s),ui=await H.readSelection(f),n=await save(p);if(ac.rev!==a(n).rev){await sleep(80);continue}
   if(!ui.latest||/計算中|取得できません/.test(ui.readout)){await sleep(80);continue}
   const data=O.canonicalFromZero(E,ac,{pair:ui.pair,minutes:ui.minutes}),row=O.oracle(data,c.settings).at(-1),want=O.expectedDetail(row,c,E.digits(ui.pair)),prefix=O.quotePrefix(E,ac,ui.pair);
   const tokens=want.rows.map(v=>v.name+' '+v.text),current=await H.visibleIndicatorValues(f,tokens),price=c.mode==='price'?[]:await H.visibleIndicatorValues(f,[prefix]);
   const after=await save(p);if(a(after).rev!==ac.rev){await sleep(80);continue}
   last={want,current,price,prefix,ui,tick:ac.tick,rev:ac.rev,account:structuredClone(ac),rawOracle:row};
   if(!tokens.every(token=>ui.readout.includes(token))){await sleep(80);continue}
   // Price-mode full overlay descriptions may be in native accessible dialog.
   // Oscillator values in focus must be currently visible on the chart/dock,
   // never merely hidden text/title/ellipsis/inside the settings modal.
   if(focus&&c.mode!=='price'){A.ok(price.every(v=>v.visibleBy.length||v.canvas),'oscillator canonical quote prefix is clipped');A.ok(current.every(v=>v.visibleBy.length||v.canvas),'oscillator selected indicator value clipped '+JSON.stringify(current))}
   return last;
  }throw Error('indicator current value did not settle to canonical '+JSON.stringify(last))
 }
 async function verifyMode(c){
  const set=await setConfig(c);await H.awaitReady(f);
  const numeric=await H.matchNumeric({E,page:p,frame:f,save,config:c,touch,focus});const cur=await currentVisible(c);
  const readHeld=await held();let geom=null;
  if(focus){
   for(let i=0;i<40;i++){
    const s=await save(p),ac=a(s),pfx=O.quotePrefix(E,ac,await f.locator('#pair').inputValue());
    try{
     const v=await B.geometry(p,f,{mode:c.mode,expectedQuote:c.mode==='price'?null:pfx,focus:true});
     const n=await save(p);if(ac.rev!==a(n).rev){await sleep(50);continue}geom=v;break
    }catch(e){if(a(await save(p)).rev===ac.rev)throw e;await sleep(50)}
   }
   A.ok(geom,'full plot monitor never stabilized');
  }
  const canvas=await f.evaluate(()=>window.__indicatorCanvasEvidence?.());A.ok(canvas&&canvas.labels.length>0);
  if(c.mode==='price'){A.ok(canvas.labels.some(v=>/^SMA/.test(v.text)));A.ok(canvas.lines.some(v=>['#ee9abf','#76d0ad','#9baaf0'].includes(v.style.toLowerCase())));A.ok(canvas.clips.some(v=>v.some(z=>z.kind==='rect')))}
  if(c.mode==='rsi')A.ok([0,30,50,70,100].every(n=>canvas.labels.some(v=>v.text===String(n))),'RSI axis 0–100 labels');
  if(c.mode==='macd')A.ok(canvas.labels.some(v=>/^0\.0+$/.test(v.text))&&canvas.labels.some(v=>/^-\d+\.\d+$/.test(v.text))&&canvas.labels.some(v=>/^[0-9]+\.\d+$/.test(v.text)),'MACD independent +/-/zero axis');
  checkpoints.push({mode:c.mode,set,numeric,cur,readHeld,geometry:geom,canvas:{labels:canvas.labels,clips:canvas.clips}});
  await shot(c.mode)
 }
 if(shock){
  // Real market500 adverse EUR/CHF 1000x25 at 25,000 cash cuts naturally
  // at 17320 (pure preflight checked entries at ticks1/3/5/10/15/20).
  await verifyMode(config('price'));A.ok(a(await save(p)).tick<17320,'fresh SNB gate must observe adverse position before event');
  await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.journal.at(-1)?.kind==='cut',{},{timeout:65000});
  const cut=await save(p),j=a(cut).journal.at(-1);A.equal(j.tick,17320);A.equal(j.order,a(opened.result).position.order);A.equal(a(cut).position,null);A.ok(a(cut).debt>0&&a(cut).cash===0);
  A.equal(a(cut).journal.filter(r=>r.kind==='cut'&&r.order===j.order).length,1);A.equal(E.forAccount(a(cut)).news(a(cut).seed,a(cut).tick).bulletin.event,'snb15');
  report.checks.naturalLC={actual:true,tick:j.tick,amount:j.amount,debt:a(cut).debt,oneCut:true};await shot('natural-LC-indicator');
 }else{
  if(t.tag==='desktop'){
   await button('jumpPosition');const panel=f.locator('#reservePanel');if(!await panel.evaluate(e=>e.open))await panel.locator('summary').click();
   const h=a(await save(p)).position,target=h.entry*2;await select('reserveKind','limit');await select('reserveTTL','240');
   const l=f.locator('#reserveTarget');await l.scrollIntoViewIfNeeded();await l.fill((target/10**E.digits(h.pair)).toFixed(E.digits(h.pair)));
   const reserve=await approval('reserveExit',{kind:'reserve'});A.equal(a(reserve.result).pending.target,target);report.checks.reserveActual={target,id:a(reserve.result).pending.id};
  }
  for(const m of (t.tag==='tiny'?['rsi']:t.tag==='portrait'?['price','rsi']:t.tag==='wide'?['macd','price']:['price','rsi','macd'])){
   if(!focus){await button('jumpChart');await f.locator('#indicatorSettings').scrollIntoViewIfNeeded()}
   await verifyMode(config(m))
  }
  // Return price mode while an existing real reservation is active; verify
  // original price rail reappears after the oscillator.
  await verifyMode(config('price'));
  if(t.tag==='narrow'){
   const {nativeSwipe,negativeGesture}=require('./focus-native-proof.cjs'),session=await ctx.newCDPSession(p),seq=a(await save(p)).seq;
   const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
   const box=async id=>{const b=await f.locator('#'+id).boundingBox();A.ok(b&&b.width>=44&&b.height>=30);return b};
   const drag=async(x,y,dx,dy,id)=>{await send('touchStart',[{x,y,id}]);for(let i=1;i<=4;i++){await sleep(24);await send('touchMove',[{x:x+dx*i/4,y:y+dy*i/4,id}])}await sleep(24);await send('touchEnd',[])};
   const proof=report.checks.nativeIndicatorSwipe={positive:[],negative:[]};
   function countBodies(){return f.evaluate(()=>{const c=document.getElementById('chart'),ctx=document.createElement('canvas').getContext('2d'),s=getComputedStyle(document.body),col=['--up','--down'].map(k=>{ctx.fillStyle=s.getPropertyValue(k).trim();return String(ctx.fillStyle).toLowerCase()});const right=c.clientWidth-(c.clientWidth<340?82:90);return window.__indicatorCanvasEvidence().rects.filter(v=>col.includes(v.style.toLowerCase())&&v.args[0]>=5&&v.args[0]+v.args[2]<=right+1&&v.args[2]>0&&v.args[1]>=6).length})}
   try{
    const choices=await f.locator('#pair').evaluate(e=>[...e.options].map(x=>x.value)),from=await f.locator('#pair').inputValue(),to=choices[(choices.indexOf(from)+1)%choices.length],b=await box('pairSwipe'),y=b.y+b.height/2;
    const positive=async(label,dx,x,id,expected)=>{const before=await f.evaluate(()=>window.__p1GestureObserve.arm());await drag(x,y,dx,0,id);const raw=await f.evaluate(()=>window.__p1GestureObserve.receipt());const native=nativeSwipe(raw.events,before.at,Math.sign(dx));await f.waitForFunction(v=>document.getElementById('pair').value===v,expected);A.equal(a(await save(p)).seq,seq);await H.awaitReady(f);proof.positive.push({label,before,raw,native,expected});await currentVisible(config('price'))};
    await positive('right edge next',-Math.min(68,b.width-6),b.x+b.width-3,1,to);
    await positive('left edge previous',Math.min(68,b.width-6),b.x+3,2,from);
    await positive('center next',-68,b.x+b.width/2,3,to);
    const negative=async(label,op)=>{const before=await f.evaluate(()=>window.__p1GestureObserve.arm());await op();const raw=await f.evaluate(()=>window.__p1GestureObserve.receipt());const native=negativeGesture(label,raw.events,before.at);A.equal(await f.locator('#pair').inputValue(),to);A.equal(a(await save(p)).seq,seq);proof.negative.push({label,before,raw,native})};
    await negative('49px below threshold',()=>drag(b.x+b.width-3,y,-49,0,4));
    await negative('vertical movement',()=>drag(b.x+b.width/2,y,2,72,5));
    await negative('cancelled horizontal movement',async()=>{await send('touchStart',[{x:b.x+b.width-3,y,id:6}]);await sleep(24);await send('touchMove',[{x:b.x+5,y,id:6}]);await sleep(24);await send('touchCancel',[])});
    await negative('two fingers on strip',async()=>{const x=b.x+b.width/2;await send('touchStart',[{x:x-13,y,id:7},{x:x+13,y,id:8}]);await sleep(24);await send('touchMove',[{x:x-28,y,id:7},{x:x+28,y,id:8}]);await sleep(24);await send('touchEnd',[])});
    await select('frame','15');await H.awaitReady(f);
    const n0=await countBodies(),c=await box('chart'),cx=c.x+c.width*.42,cy=c.y+c.height*.46;
    await send('touchStart',[{x:cx-16,y:cy,id:9},{x:cx+16,y:cy,id:10}]);await send('touchMove',[{x:cx-35,y:cy,id:9},{x:cx+35,y:cy,id:10}]);await send('touchEnd',[]);
    for(let i=0;i<40&&await countBodies()>=n0;i++)await sleep(50);
    const n1=await countBodies();A.ok(n1<n0&&n1>=12);await drag(cx,cy,Math.min(70,c.width*.2),0,11);await f.waitForFunction(()=>!document.getElementById('latest').disabled);
    const state=async()=>({pair:await f.locator('#pair').inputValue(),tf:await f.locator('#frame').inputValue(),candles:await countBodies(),latest:await f.locator('#latest').isDisabled(),pressed:await f.locator('#indicatorFocusSettings').getAttribute('aria-pressed')});
    const before=await state();A.equal(before.pair,to);A.equal(before.tf,'15');A.equal(before.latest,false);
    await p.setViewportSize({width:390,height:844});await f.waitForFunction(()=>!document.body.classList.contains('chart-focus')&&document.getElementById('focusPairControl').hidden);
    A.equal(await f.locator('#indicatorSettings').getAttribute('aria-pressed'),'true');A.equal(await f.locator('#pair').inputValue(),to);A.equal(await f.locator('#frame').inputValue(),'15');
    await p.setViewportSize({width:667,height:375});await f.locator('#chartFocusToggle').waitFor();await H.nativeButton(p,f,'chartFocusToggle',{touch:true,scroll:true});
    await f.waitForFunction(()=>document.body.classList.contains('chart-focus'));
    for(let i=0;i<40&&await countBodies()!==before.candles;i++)await sleep(50);
    const back=await state();A.deepEqual(back,before);A.equal(a(await save(p)).seq,seq);proof.rotation={before,back,n0,n1};
    await H.nativeButton(p,f,'latest',{touch:true,scroll:false});await f.waitForFunction(()=>document.getElementById('latest').disabled);await currentVisible(config('price'));await held();await H.openSettings(p,f,true,touch);await p.keyboard.press('Escape');await f.locator('#indicatorDialog').waitFor({state:'hidden'});A.ok(await f.evaluate(()=>document.body.classList.contains('chart-focus')));A.equal(await f.locator('#indicatorFocusSettings').getAttribute('aria-pressed'),'true');A.equal(a(await save(p)).seq,seq);proof.escapeKeptFocusAndConfig=true;await shot('indicator-rotation')
   }finally{try{proof.lastNative=await f.evaluate(()=>window.__p1GestureObserve.receipt())}catch{}await session.detach()}
  }
  if(t.tag==='desktop'){
   const labels=await f.evaluate(()=>window.__indicatorCanvasEvidence().labels.map(v=>v.text));
   A.ok(labels.some(v=>/^(↑ |↓ )?LIMIT /.test(v)),'existing reservation line missing after price restore');
   await button('jumpPosition');const cancelled=await approval('reserveCancel',{cancel:true});const removed=await approval('reserveCancel',{kind:'cancel-reserve'});
   A.equal(a(removed.result).pending,null);report.checks.reserveRestoredCancel={cancelled,removed:removed.after}
  }
  if(focus)await held();
  const close=await approval(focus||touch?'heldDockClose':'close',{kind:'close',scroll:!focus});A.equal(a(close.result).position,null);report.checks.closeActual={seq:close.after,oneReceipt:true}
 }
 // No additional financial command on indicator changes. Existing owner
 // V5 proof; exit through native parent button, natural mirror/reload.
 await tap(p,'subViewBackBtn',t.width);
 const pre=await Storage.stableFour(p,F,report,'indicator exit before reload',{quiet:600}),durable=JSON.parse(pre.raw[0]),liveBefore=await save(p);
 validate(durable);A.deepEqual(norm(liveBefore),norm(durable));A.deepEqual(await foreign(p),foreign0);sameAssets(initial,durable);
 report.checks.reloadPre={...pre,sha:pre.raw.map(sha),live:liveBefore};
 await enter(p,url);const entered=Date.now(),deadline=entered+15000;let after,commits;
 do{after=await Storage.stableFour(p,F,report,'indicator reload natural commit',{quiet:600,deadline});commits=Storage.committedFinalInNewDoc(after,pre,report.storageTrace,F);if(commits)break;await sleep(100)}while(Date.now()<deadline);
 A.ok(commits&&after.document>pre.document&&after.at<=deadline);const live=await save(p);
 report.checks.reloadPost={...after,sha:after.raw.map(sha),live};report.checks.reloadWindow={entered,deadline,commits,naturalMs:after.at-entered};
 const owner=verifyOwnerChain({before:first,after:pre,trace:report.storageTrace,key:F,validate}),replay=proveReload({before:pre,after,trace:report.storageTrace,live,key:F,validate});
 report.checks.owner=owner;report.checks.reload=replay;A.ok(owner.pass&&replay.pass,JSON.stringify([owner.issues,replay.issues]));A.deepEqual(fullFinance(live),fullFinance(durable));A.deepEqual(await foreign(p),foreign0);
 f=await frame(p);const settingsOff=await f.locator('#indicatorSettings').getAttribute('aria-pressed');A.equal(settingsOff,'false');A.equal(a(await save(p)).seq,a(durable).seq);report.checks.indicatorOffAfterReload=true;
};
module.exports.fixture=fixture;
