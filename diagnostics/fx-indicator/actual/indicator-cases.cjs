'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const B=require('./indicator-browser-observe.cjs'),H=require('./indicator-case-helpers.cjs'),O=require('./indicator-oracle.cjs'),P=require('./preference-proof.cjs');
const Storage=require('./storage-browser.cjs'),{norm,proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),a=s=>s.junTradeV1;
const config=mode=>P.config(mode);
const game={version:5,gameMode:'free',day:21,clockMin:540,walletYen:1500000,lifeSavings:220000,junDebt:3300,consumer1Debt:100,consumer2Debt:200,yamikinDebt:300,settledDebt:400,rentArrears:500,balls:92,sandCreditYen:1700,heldPrizes:{gold5000:1,silver1000:2,bronze200:3},cashLedger:[],lastSavedAt:1,sanity:75,addiction:25,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:48,hp:93,commu:60,social:60,timeSlot:0,prologueSeen:true,diary:['independent prior Free fixture'],parlorHeat:90,arrestCount:0,halowsRank:2}};
const go=(E,s,c)=>E.applyReviewed(s,E.token(a(s)),c,c.type==='tick'?null:E.review(s,c));
function fixture(E,shock){
 let s=E.create(structuredClone(game),shock?550:5,'123456789012345678901234');
 s=go(E,s,{type:'deposit',amount:shock?25000:600000});if(!shock)for(let i=0;i<80;i++)s=go(E,s,{type:'tick'});
 return {...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567}
}
module.exports=async function({E,t,p,ctx,url,report,qa,funs}){
 const {seed,enter,frame,save,foreign,fullFinance,sameAssets,tap,F}=funs,validate=s=>E.validate(s),touch=t.width<=980,focus=['narrow','shock','wide'].includes(t.tag),shock=t.tag==='shock',initial=fixture(E,shock);
 await seed(p,initial);if(t.tag==='portrait')await p.evaluate(key=>localStorage.setItem(key,'invalid-old-preference-fixture'),P.KEY);const first=await Storage.initialFixture({p,F,report,expected:initial,validate}),foreign0=await foreign(p);
 await enter(p,url);let f=await frame(p);
 const shot=async name=>p.screenshot({path:path.join(qa,t.tag+'-'+t.width+'-'+name+'.png'),animations:'disabled'});
 const pair=shock?'EUR/CHF':t.tag==='tiny'?'USD/CHF':t.tag==='portrait'?'USD/JPY':t.tag==='wide'?'GBP/JPY':'EUR/USD';
 async function button(id,scroll=true){return H.nativeButton(p,f,id,{touch,scroll})}
 async function select(id,value){const l=f.locator('#'+id);await l.scrollIntoViewIfNeeded();await H.hitLocator(p,l);await l.selectOption(String(value))}
 async function approval(id,{cancel=false,kind=null,scroll=true}={}){
  const before=await save(p),n=a(before).seq;const hit=await button(id,scroll);await f.locator('#confirm[open]').waitFor();
  if(cancel){const cancelHit=await button('cancelOrder');await f.locator('#confirm').waitFor({state:'hidden'});const z=await save(p);const scope=d=>({seq:a(d).seq,position:a(d).position,pendingPresent:Object.hasOwn(a(d),'pending'),pending:a(d).pending??null,cash:a(d).cash,journal:a(d).journal});A.deepEqual(scope(z),scope(before));return {cancel:true,hit,cancelHit,seq:n,before:scope(before),after:scope(z),dialogClosed:true}}
  for(let i=0;i<12;i++){
   const shown=await f.evaluate(()=>({open:document.getElementById('confirm').open,text:document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent}));if(!shown.open)break;
   await button('approve');await f.waitForFunction(v=>!document.getElementById('confirm').open||document.getElementById('dialogtitle').textContent+'|'+document.getElementById('detail').textContent!==v,shown.text,{timeout:5000});if(!await f.locator('#confirm').isVisible())break
  }
  await p.waitForFunction(n=>__JUN_CORE.getSave().junTradeV1.seq===n+1,n,{timeout:10000});await f.locator('#confirm').waitFor({state:'hidden'});
  const z=await save(p);A.equal(a(z).journal.at(-1).kind,kind);return {cancel:false,hit,before:n,after:a(z).seq,result:z}
 }
 const checkpoints=report.checks.indicator=[];report.checks.paintRawBeforeAssertions=[];
 const widthCalibration=await f.evaluate(()=>{const c=document.createElement('canvas').getContext('2d');return [1,1.35,1.8,2.4].map(requested=>{c.lineWidth=requested;return {requested,actual:c.lineWidth}})});report.checks.browserWidthCalibration=widthCalibration;P.checkWidthCalibration(widthCalibration);
 if(t.tag==='portrait'){const prior=await P.capture(p);A.equal(prior.raw,'invalid-old-preference-fixture');await H.openSettings(p,f,false,touch);A.ok((await f.locator('#indicatorPreferenceStatus').textContent()).includes('不正なため初期値'));A.deepEqual(await H.readConfig(f),P.defaults());await H.nativeButton(p,f,'indicatorCancel',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});const after=await P.capture(p);P.checkNoWrites(prior,after);report.checks.invalidOldPref={prior,after};}
 await select('pair',pair);await select('size',shock?1000:100);await select('lev',shock?25:3);
 const cancelledFirst=await approval('long',{cancel:true});require('./native-button-proof.cjs').verifyEarlyCancel(cancelledFirst);report.checks.cancelFirst=cancelledFirst;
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
  const n=a(await save(p)).seq,before=await P.capture(p),hit=await H.openSettings(p,f,focus,touch);await H.applySettings(p,f,c,touch);A.equal(a(await save(p)).seq,n);const pref=P.checkSaved(before,await P.capture(p),c);return {hit,unchangedSeq:n,pref}
 }
 if(t.tag==='tiny'){
  const n=a(await save(p)).seq,prefBefore=await P.capture(p);A.equal(prefBefore.raw,null);await H.openSettings(p,f,false,touch);await H.settingField(p,f,'indSmaPeriods','5,5',{touch});await H.nativeButton(p,f,'indicatorApply',{touch});
  A.ok(await f.locator('#indicatorDialog').isVisible()&&await f.locator('#indicatorError').isVisible()&&(await f.locator('#indicatorError').textContent()).length>0);A.equal(a(await save(p)).seq,n);await H.nativeButton(p,f,'indicatorCancel',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});
  await H.openSettings(p,f,false,touch);await H.nativeButton(p,f,'indicatorReset',{touch});await H.nativeButton(p,f,'indicatorApply',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});
  A.equal(await f.locator('#indicatorSettings').getAttribute('aria-pressed'),'false');A.equal(a(await save(p)).seq,n);report.checks.invalidSettingsPreserved=true;report.checks.resetDidNotTrade=true;report.checks.resetPref=P.checkSaved(prefBefore,await P.capture(p),P.defaults())
 }
 async function currentVisible(c,rawEvidence=null){
  let last;
  for(let i=0;i<30;i++){
   const s=await save(p),ac=a(s),ui=await H.readSelection(f),n=await save(p);if(ac.rev!==a(n).rev){await sleep(80);continue}
   if(!ui.latest||/計算中|取得できません/.test(ui.readout)){await sleep(80);continue}
   const data=O.canonicalFromZero(E,ac,{pair:ui.pair,minutes:ui.minutes}),row=O.oracle(data,c.settings).at(-1),want=O.expectedDetail(row,c,E.digits(ui.pair)),prefix=O.quotePrefix(E,ac,ui.pair);
   const tokens=want.rows.map(v=>v.name+' '+v.text),current=await H.visibleIndicatorValues(f,tokens),price=c.mode==='price'?[]:await H.visibleIndicatorValues(f,[prefix]);
   const canvas=await f.evaluate(()=>window.__indicatorCanvasEvidence?.());const macdRows=c.mode==='macd'?O.oracle(data,c.settings).slice(-44):null;const after=await save(p);if(a(after).rev!==ac.rev){await sleep(80);continue}
   last={want,current,price,prefix,ui,tick:ac.tick,rev:ac.rev,account:structuredClone(ac),rawOracle:row,canvas,macdRows};if(rawEvidence)rawEvidence.currentVisibleObservation=last;
   if(!tokens.every(token=>ui.readout.includes(token))){await sleep(80);continue}
   // Price-mode full overlay descriptions may be in native accessible dialog.
   // Oscillator values in focus must be currently visible on the chart/dock,
   // never merely hidden text/title/ellipsis/inside the settings modal.
   if(focus&&c.mode!=='price'){A.ok(price.every(v=>v.visibleBy.length||v.canvas),'oscillator canonical quote prefix is clipped');A.ok(current.every(v=>v.visibleBy.length||v.canvas),'oscillator selected indicator value clipped '+JSON.stringify(current))}
   return last;
  }throw Error('indicator current value did not settle to canonical '+JSON.stringify(last))
 }
 async function verifyMode(c){
  const set=await setConfig(c);
  // Preserve an early source-backed observation even if ready/numeric/current visibility fail.
  const rawPaint={mode:c.mode,config:c,preferenceACK:set.pref,lightMode:await f.evaluate(()=>document.body.classList.contains('light')),geometryPending:true};report.checks.paintRawBeforeAssertions.push(rawPaint);const idx=report.checks.paintRawBeforeAssertions.length;
  rawPaint.initialCanvas=await f.evaluate(()=>window.__indicatorCanvasEvidence?.());rawPaint.initialUI=await H.readSelection(f);
  await H.awaitReady(f);rawPaint.readyCanvas=await f.evaluate(()=>window.__indicatorCanvasEvidence?.());rawPaint.readyUI=await H.readSelection(f);
  const numeric=await H.matchNumeric({E,page:p,frame:f,save,config:c,touch,focus});rawPaint.numeric=numeric;
  try{await shot('mode-before-current-'+idx+'-'+c.mode);rawPaint.preCurrentPagePixels=t.tag+'-'+t.width+'-mode-before-current-'+idx+'-'+c.mode+'.png'}catch(e){rawPaint.preCurrentPagePixelsError=String(e.message||e)}
  const cur=await currentVisible(c,rawPaint);Object.assign(rawPaint,{canonicalRevision:cur.rev,canonicalTick:cur.tick,canvas:cur.canvas,selected:cur.ui,visibleValues:cur.current,visibleQuote:cur.price});try{await shot('raw-before-assert-'+idx+'-'+c.mode);rawPaint.pagePixels=t.tag+'-'+t.width+'-raw-before-assert-'+idx+'-'+c.mode+'.png'}catch(e){rawPaint.pagePixelsError=String(e.message||e)}
  try{const fp=path.join(qa,t.tag+'-'+t.width+'-raw-chart-'+idx+'-'+c.mode+'.png');await f.locator('#chart').screenshot({path:fp,animations:'disabled',timeout:6000});rawPaint.chartPixels=path.basename(fp)}catch(e){rawPaint.chartPixelsError=String(e.message||e)}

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
  const canvas=cur.canvas;delete cur.canvas;A.ok(canvas&&canvas.labels.length>0);
  if(c.mode==='price'){A.ok(canvas.labels.some(v=>/^SMA/.test(v.text)));A.ok(canvas.lines.some(v=>['#ee9abf','#76d0ad','#9baaf0'].includes(v.style.toLowerCase())));A.ok(canvas.clips.some(v=>v.some(z=>z.kind==='rect')))}
  if(c.mode==='rsi')A.ok([0,30,50,70,100].every(n=>canvas.labels.some(v=>v.text===String(n))),'RSI axis 0–100 labels');
  if(c.mode==='macd')A.ok(canvas.labels.some(v=>/^0\.0+$/.test(v.text))&&canvas.labels.some(v=>/^-\d+\.\d+$/.test(v.text))&&canvas.labels.some(v=>/^[0-9]+\.\d+$/.test(v.text)),'MACD independent +/-/zero axis');
  const lightMode=rawPaint.lightMode,paintRows=P.paintScope(E,cur.account,cur.ui.pair,cur.ui.minutes,c);rawPaint.paintScope=paintRows;const paint=P.checkPaint(canvas,c,lightMode,paintRows);rawPaint.paintVerified=paint;rawPaint.geometryPending=false;let candleOrder=null;if(c.mode==='price'){const g=await f.evaluate(()=>{const c=document.getElementById('chart'),ctx=document.createElement('canvas').getContext('2d'),s=getComputedStyle(document.body),colors=['--up','--down'].map(k=>{ctx.fillStyle=s.getPropertyValue(k).trim();return String(ctx.fillStyle).toLowerCase()});return {colors,width:c.clientWidth}});candleOrder={...P.checkCandleOrder(canvas,paint,g.colors,g.width),...g}}let selectedGeometry=null;if(c.mode!=='price'){const tokens=cur.want.rows.map(v=>v.name+' '+v.text);const labels=tokens.map(t=>canvas.labels.find(l=>l.text===t&&l.y===18));A.ok(labels.every(Boolean),'selected indicator values not on actual y18 legend');const cw=await f.locator('#chart').evaluate(e=>e.clientWidth);A.ok(labels.every(l=>l.left>=0&&l.right<=cw+1&&l.bottom<=27&&parseFloat(l.font)>=10));for(let i=1;i<labels.length;i++)A.ok(labels[i-1].right<=labels[i].left+1,'indicator labels overlap');selectedGeometry={tokens,labels,canvasWidth:cw}}
const histGeometry=c.mode==='macd'?P.checkHistogram(canvas,cur.macdRows,c,lightMode):null;checkpoints.push({mode:c.mode,set,numeric,cur,readHeld,geometry:geom,paint,lightMode,candleOrder,selectedGeometry,histGeometry,paintScope:paintRows,canvas:{labels:canvas.labels,clips:canvas.clips,clipEvents:canvas.clipEvents,lines:canvas.lines,rects:canvas.rects}});
  await shot(c.mode)
 }
 const finalConfig=shock?P.config('price',{styles:P.defaultStyles()}):config('price');
 if(shock){
  // Real market500 adverse EUR/CHF 1000x25 at 25,000 cash cuts naturally
  // at 17320 (pure preflight checked entries at ticks1/3/5/10/15/20).
  await verifyMode(finalConfig);A.ok(a(await save(p)).tick<17320,'fresh SNB gate must observe adverse position before event');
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
  if(t.tag==='portrait'){
   // Native offline operation on loaded actual app and authorized preference-only adapter.
   const accountBefore=a(await save(p)).seq,oldPref=await P.capture(p);await ctx.setOffline(true);
   try{await p.waitForFunction(()=>navigator.onLine===false);const changed=structuredClone(config('price'));changed.styles.sma1={color:'gold',width:1};const hit=await H.openSettings(p,f,false,touch);await H.applySettings(p,f,changed,touch);const applied=P.checkSaved(oldPref,await P.capture(p),changed);A.equal(a(await save(p)).seq,accountBefore);const restoreBefore=await P.capture(p);await H.openSettings(p,f,false,touch);await H.applySettings(p,f,config('price'),touch);report.checks.offlinePrefs={actualNavigatorOffline:true,hit,applied,restored:P.checkSaved(restoreBefore,await P.capture(p),config('price'))};}
   finally{await ctx.setOffline(false)}
   const base=await P.capture(p),denied=structuredClone(config('price'));denied.styles.sma1={color:'silver',width:1.8};await p.evaluate(()=>window.__indicatorPrefProbe.deny(true));
   try{await H.openSettings(p,f,false,touch);const detail=f.locator('#indStyleDetails');if(!await detail.evaluate(e=>e.open)){const q=detail.locator('summary');await H.hitLocator(p,q);await q.tap()}await H.settingField(p,f,'indColor_sma1','silver',{touch});await H.settingField(p,f,'indWidth_sma1','1.8',{touch});await H.nativeButton(p,f,'indicatorApply',{touch});await f.waitForFunction(()=>document.getElementById('indicatorPreferenceStatus').textContent.includes('端末保存できません'));A.ok(await f.locator('#indicatorDialog').isVisible()&&await f.locator('#indicatorCancel').isEnabled());const proof=P.checkDenied(base,await P.capture(p),denied);await H.nativeButton(p,f,'indicatorCancel',{touch});await f.locator('#indicatorDialog').waitFor({state:'hidden'});A.equal(a(await save(p)).seq,accountBefore);const deniedCanvas=await f.evaluate(()=>window.__indicatorCanvasEvidence()),deniedLight=await f.evaluate(()=>document.body.classList.contains('light'));report.checks.storageDenied={proof,dialogStayedOpen:true,nativeCancel:true,paintRawBeforeAssertion:deniedCanvas,config:denied,lightMode:deniedLight};const deniedCurrent=await currentVisible(denied,report.checks.storageDenied),deniedRows=P.paintScope(E,deniedCurrent.account,deniedCurrent.ui.pair,deniedCurrent.ui.minutes,denied);Object.assign(report.checks.storageDenied,{initialPaintRaw:deniedCanvas,paintRawBeforeAssertion:deniedCurrent.canvas,paintScope:deniedRows});report.checks.storageDenied.presentationOnlyPaint=P.checkPaint(deniedCurrent.canvas,denied,deniedLight,deniedRows);}
   finally{await p.evaluate(()=>window.__indicatorPrefProbe.deny(false))}
   // Open a real second document while the primary financial owner is active. It may not acquire a writer.
   const pref=await P.capture(p),peer=await ctx.newPage(),peerErrors=[];peer.on('pageerror',e=>peerErrors.push(e.message));
   try{await peer.goto(url,{waitUntil:'domcontentloaded'});const heading=peer.getByRole('heading',{name:'別のタブで自由生活をプレイ中',exact:true});await heading.waitFor({timeout:15000});const peerState=await peer.evaluate(()=>({heading:[...document.querySelectorAll('h2')].find(e=>e.textContent==='別のタブで自由生活をプレイ中')?.textContent,finance:!!document.getElementById('junTradeFrame'),core:!!window.__JUN_CORE,pref:window.__indicatorPrefProbe.snapshot(),freeWrites:window.__p0SaveOrdinal?.()}));A.ok(!peerState.finance&&peerState.freeWrites===0&&peerState.pref.raw===pref.raw&&peerState.pref.events.every(v=>v.op==='read'));A.deepEqual(peerErrors,[]);A.equal(a(await save(p)).seq,accountBefore);report.checks.peerPrefs={peerState,primaryBefore:pref,primaryAfter:await P.capture(p),peerErrors};}
   finally{await peer.close()}
  }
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
 const prefBeforeReload=await P.capture(p);A.deepEqual(JSON.parse(prefBeforeReload.raw),P.pack(finalConfig));await tap(p,'subViewBackBtn',t.width);
 const pre=await Storage.stableFour(p,F,report,'indicator exit before reload',{quiet:600}),durable=JSON.parse(pre.raw[0]),liveBefore=await save(p);
 validate(durable);A.deepEqual(norm(liveBefore),norm(durable));A.deepEqual(await foreign(p),foreign0);sameAssets(initial,durable);
 report.checks.reloadPre={...pre,sha:pre.raw.map(sha),live:liveBefore};
 await enter(p,url);const entered=Date.now(),deadline=entered+15000;let after,commits;
 do{after=await Storage.stableFour(p,F,report,'indicator reload natural commit',{quiet:600,deadline});commits=Storage.committedFinalInNewDoc(after,pre,report.storageTrace,F);if(commits)break;await sleep(100)}while(Date.now()<deadline);
 A.ok(commits&&after.document>pre.document&&after.at<=deadline);const live=await save(p);
 report.checks.reloadPost={...after,sha:after.raw.map(sha),live};report.checks.reloadWindow={entered,deadline,commits,naturalMs:after.at-entered};
 const owner=verifyOwnerChain({before:first,after:pre,trace:report.storageTrace,key:F,validate}),replay=proveReload({before:pre,after,trace:report.storageTrace,live,key:F,validate});
 report.checks.owner=owner;report.checks.reload=replay;A.ok(owner.pass&&replay.pass,JSON.stringify([owner.issues,replay.issues]));A.deepEqual(fullFinance(live),fullFinance(durable));A.deepEqual(await foreign(p),foreign0);
 f=await frame(p);report.checks.preferenceRestored=await H.verifyRestored({page:p,frame:f,config:finalConfig,focus:false,touch,before:prefBeforeReload});A.equal(a(await save(p)).seq,a(durable).seq);
};
module.exports.fixture=fixture;
