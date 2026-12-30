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
 const mode=t.tag==='natural-shock-pocket'?'shock':(t.tag==='news-and-reservation'||t.tag==='mobile-impact')?'news':t.tag==='landscape-gesture'?'gesture':'desktop';
 // Use the identical official fixture. Top frame initialization is never used
 // to change an order, quote, clock, market event or user-facing control.
 const seedGame={version:5,gameMode:'free',day:21,clockMin:540,walletYen:1500000,lifeSavings:220000,junDebt:3300,consumer1Debt:100,consumer2Debt:200,yamikinDebt:300,settledDebt:400,rentArrears:500,balls:92,sandCreditYen:1700,heldPrizes:{gold5000:1,silver1000:2,bronze200:3},cashLedger:[],lastSavedAt:1,sanity:75,addiction:25,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:48,hp:93,commu:60,social:60,timeSlot:0,prologueSeen:true,diary:['旧Free fixture'],parlorHeat:90,arrestCount:0,halowsRank:2}};
 let initial=mode==='news'?ordinaryNewsFixture(E,seedGame):prepared(E,seedGame,mode==='shock'?550:5,mode==='shock'?0:80);
 // News fixture is an explicitly pre-existing, legitimate published event;
 // only the fresh shock case counts a naturally elapsed event at runtime.
 await seed(p,linked(initial));const priorForeign=await foreign(p);await enter(p,url);let f=await frame(p);
 A.equal(await f.locator('#armSNB').count(),0);
 report.checks.actualFrame=await f.evaluate(()=>({width:innerWidth,height:innerHeight,screen:document.documentElement.scrollWidth,mainWidth:document.querySelector('main').clientWidth,mainScroll:document.querySelector('main').scrollWidth}));
 A.ok(report.checks.actualFrame.mainScroll<=report.checks.actualFrame.mainWidth+1,'scrolling main must not overflow horizontally');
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
    return {selected:d('pair').value,entry:x('heldEntry'),current:x('heldExit'),profit:x('heldPnl'),ratio:x('heldRatio'),kind:x('heldExitTitle'),dockPair:x('heldDockPair'),dockPnl:x('heldDockPnl'),dockPrice:x('heldDockPrice'),readoutHidden:d('heldReadout').hidden,dockHidden:d('heldDock').hidden,closeDisabled:d('heldDockClose').disabled}});
   const n=await save(p);if(a(s).rev!==a(n).rev){await sleep(60);continue}
   const want=canonicalHeld(s,ui);last={actual:ui,want};
   if(ui.entry===want.entry&&ui.current===want.current&&ui.profit===want.pnl&&ui.ratio===want.ratio&&ui.kind===want.kind&&ui.dockPair===want.dockPair&&ui.dockPnl===want.dockPnl&&ui.dockPrice===want.current&&!ui.readoutHidden&&!ui.dockHidden&&!ui.closeDisabled){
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
 // First real position opened through current ticket or verified lower dock.
 await click('jumpTicket');const pair=mode==='shock'?'EUR/CHF':mode==='news'?'USD/JPY':mode==='gesture'?'GBP/JPY':'EUR/USD',side=mode==='news'?-1:1;
 await f.locator('#pair').selectOption(pair);await f.locator('#size').selectOption('100');await f.locator('#lev').selectOption('3');
 if(mode==='desktop'||mode==='gesture'){const plain=await save(p),v=E.forAccount(a(plain)),n=v.news(a(plain).seed,a(plain).tick);A.equal(n.bulletin,null,'ordinary cases must start with no market shock');report.checks.normalMarket={tick:a(plain).tick,bulletin:null}}
 let opened=await approval(phone?(side===1?'dockBuy':'dockSell'):(side===1?'long':'short'),{expectKind:'open',scroll:!phone});
 A.equal(a(opened).position.pair,pair);A.equal(a(opened).position.side,side);A.equal(a(opened).position.size,100);A.equal(a(opened).position.lev,3);
 await click('jumpChart');await held('opened ordinary');await checkDock('opened ordinary');
 // The same position must render using held-pair prices while another pair is selected.
 const others=E.PAIRS.filter(x=>x!==pair),other=others[0];
 await f.locator('#pair').selectOption(other);await held('held pair different from selected chart');await checkDock('different selected pair');
 if(t.tag==='mobile-impact'){
  // Only the desktop CSS correction can affect this width. Preserve the
  // original complete 390 gate instead of re-running it as a new full case.
  const before=await save(p),g=await geom();await click('marketStripOpen');
  await f.locator('#marketIndices').waitFor();await f.locator('#marketPairs button').first().waitFor();
  await held('mobile impact unchanged held while existing news detail open');await checkDock('mobile impact detail');
  const after=await save(p),margins=await f.evaluate(()=>({desktopMedia:matchMedia('(min-width:791px)').matches,margins:[...document.querySelectorAll('.desk-workbench>.panel')].map(e=>getComputedStyle(e).marginTop),columns:getComputedStyle(document.querySelector('.desk-workbench')).gridTemplateColumns}));
  A.equal(margins.desktopMedia,false);A.deepEqual(margins.margins,['0px','13px','13px']);
  A.equal(a(before).seq,a(after).seq);A.deepEqual(a(before).position,a(after).position);A.equal(a(before).cash,a(after).cash);A.equal(before.walletYen,after.walletYen);A.equal(before.lifeSavings,after.lifeSavings);A.deepEqual(before.cashLedger,after.cashLedger);
  report.checks.mobileImpact={...margins,actual:true,held:!!a(after).position,sequenceUnchanged:true,walletAndCashUnchanged:true,dockNonOverlapping:true,previousFull390Retained:true };
  await shot('mobile-impact-news-held');return;
 }
 if(mode==='shock'){
  A.ok(a(await save(p)).tick<E.START+40,'must observe actual market before the shock');
  const pre=await held('before natural shock');await shot('before-natural-shock');const g0=await geom();
  await p.waitForFunction(t=>__JUN_CORE.getSave().junTradeV1.tick>=t,E.START+40,{timeout:65000});
  await f.locator('#marketStripTitle').filter({hasText:/スイス/}).waitFor({timeout:12000});
  const post=await held('after natural SNB'),g1=await geom(),book=E.forAccount(a(post.s)),news=book.news(550,a(post.s).tick);
  A.equal(news.bulletin.event,'snb15');A.equal(news.bulletin.onset,E.START+40);A.equal(news.indices.length,8);A.notEqual(post.want.current,pre.want.current);
  A.ok(Math.abs(g0.mainScroll-g1.mainScroll)<=1,'shock changed scroll position');await checkDock('shock no manual scrolling');await shot('after-natural-shock');
  report.checks.naturalShock={startTick:a(initial).tick,before:pre.want,after:post.want,scrollBefore:g0.mainScroll,scrollAfter:g1.mainScroll,displayedNews:news.bulletin.title,onset:news.bulletin.onset,actualElapsedFromFresh:true,indices:news.indices.length};
  await f.locator('#pair').selectOption(pair);await held('shock chart and held pair aligned');await checkDock('shock chart selected');await shot('after-natural-shock-chart');
 }
 if(mode==='desktop'){
  // Measure PC workbench as delivered. Existing P0 is 3 panels, not tabs.
  const initial=await f.evaluate(()=>({workbenchTop:document.querySelector('.desk-workbench').getBoundingClientRect().top,viewport:innerHeight,heldReadoutTop:document.querySelector('#heldReadout').getBoundingClientRect().top,heldReadoutBottom:document.querySelector('#heldReadout').getBoundingClientRect().bottom}));
  await click('jumpTicket');await click('jumpHeld');const w=await f.evaluate(()=>{
   const b=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
   return {w:b(document.querySelector('.desk-workbench')),position:b(document.querySelector('#deskPosition')),reserve:b(document.querySelector('#reservePanel')),journal:b(document.querySelector('#journal').closest('section')),columns:getComputedStyle(document.querySelector('.desk-workbench')).gridTemplateColumns};
  });
  report.checks.desktopWorkbench={...w,initial,quickHeldInInitialViewport:initial.heldReadoutTop>=0&&initial.heldReadoutBottom<=initial.viewport,layout:'three columns; separate tabs and pinned PC held readout are future criteria',computedMargins:await f.evaluate(()=>[...document.querySelectorAll('.desk-workbench>.panel')].map(e=>getComputedStyle(e).marginTop))};
  await shot('desktop-workbench');
  A.ok(w.position.right<=w.reserve.x+1&&w.reserve.right<=w.journal.x+1&&Math.abs(w.position.y-w.reserve.y)<=1&&Math.abs(w.reserve.y-w.journal.y)<=1);
  A.deepEqual(report.checks.desktopWorkbench.computedMargins,['0px','0px','0px']);
 }
 if(mode==='news'){
  // This is a published WTI fixture, distinct from the naturally elapsed SNB case.
  await click('marketStripOpen');await f.locator('#marketIndices').waitFor();await f.locator('#marketSourceLink').waitFor();await f.locator('#marketPairs button').first().waitFor();
  let aligned=null;
  for(let i=0;i<80;i++){
   const s=await save(p),z=a(s),V=E.forAccount(z),n=V.news(z.seed,z.tick),ui=await f.evaluate(()=>({
    title:document.querySelector('#headline').textContent,
    src:document.querySelector('#marketSourceLink').getAttribute('href'),
    pairs:[...document.querySelectorAll('#marketPairs button')].map(b=>({text:b.textContent,disabled:b.disabled})),
    indices:Array.from({length:8},(_,i)=>({name:document.getElementById('mIndexName'+i).textContent,value:document.getElementById('mIndexValue'+i).textContent})),
    selected:document.getElementById('pair').value
   })),end=await save(p);
   if(a(end).rev!==z.rev){await sleep(60);continue}
   const choices=symList(E,z,n),expectedIndices=n.indices.map(v=>({name:v.name.replace('（ゲーム）',''),value:v.value.toFixed(2)+(v.unit==='%'?'%':'')}));
   if(n.bulletin?.event!=='wti20'||ui.title!==n.bulletin.title||ui.src!==n.bulletin.source){await sleep(60);continue}
   A.deepEqual(ui.indices,expectedIndices);A.deepEqual(ui.pairs.map(x=>x.text),choices);A.ok(ui.pairs.every(x=>!x.disabled));aligned={s,ui,choices};break;
  }
  A.ok(aligned,'existing news detail / 8 indices / related navigation');
  await checkDock('market detail fixed dock');await shot('published-news-held');
  const chosen=aligned.choices.find(x=>x!==aligned.ui.selected);A.ok(chosen);
  const btn=f.locator('#marketPairs button').filter({hasText:new RegExp('^'+chosen+'$')});await btn.scrollIntoViewIfNeeded();
  A.ok(await btn.evaluate(e=>{const b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===e||e.contains(hit)}));
  const seq=a(await save(p)).seq;await btn.tap();await f.waitForFunction(pair=>document.getElementById('pair').value===pair,chosen);
  A.equal(a(await save(p)).seq,seq);await held('related pair differs from held');await checkDock('related chart fixed dock');
  report.checks.news={publishedFixture:true,indices:aligned.ui.indices,source:aligned.ui.src,related:chosen,seqUnchanged:true,existingDetailNavigationOnly:true};
 }
 if(mode==='gesture'){
  await click('jumpChart');await f.locator('#pairSwipe').scrollIntoViewIfNeeded();
  const before=await save(p),seq=a(before).seq,arr=await f.locator('#pair').evaluate(e=>[...e.options].map(o=>o.value)),from=await f.locator('#pair').inputValue(),want=arr[(arr.indexOf(from)+1)%arr.length],d=await ctx.newCDPSession(p);
  async function visibleBox(sel){
   const loc=f.locator(sel);await loc.scrollIntoViewIfNeeded();const b=await loc.boundingBox(),fb=await p.locator('#junTradeFrame').boundingBox(),mb=await f.locator('body>main').boundingBox(),vp=p.viewportSize();
   A.ok(b&&fb&&mb&&vp);const left=Math.max(b.x,fb.x,mb.x,0),right=Math.min(b.x+b.width,fb.x+fb.width,mb.x+mb.width,vp.width),top=Math.max(b.y,fb.y,mb.y,0),bottom=Math.min(b.y+b.height,fb.y+fb.height,mb.y+mb.height,vp.height);
   A.ok(right-left>144&&bottom-top>20,sel+' visible region too small');
   return {x:(left+right)/2,y:(top+bottom)/2,w:right-left,h:bottom-top,verticalTop:top,verticalBottom:bottom};
  }
  const send=(type,touchPoints)=>d.send('Input.dispatchTouchEvent',{type,touchPoints});
  const drag=async (x,y,dx,dy,id)=>{await send('touchStart',[{x,y,id}]);for(let i=1;i<=4;i++)await send('touchMove',[{x:x+dx*i/4,y:y+dy*i/4,id}]);await send('touchEnd',[])};
  try{
   await f.evaluate(()=>window.__p0Clear());let b=await visibleBox('#pairSwipe');
   await drag(b.x+45,b.y,-90,1,1);await f.waitForFunction(s=>document.getElementById('pair').value===s,want);A.equal(a(await save(p)).seq,seq);
   b=await visibleBox('#pairSwipe');await drag(b.x,b.y,2,b.y>=80?-72:72,2);A.equal(await f.locator('#pair').inputValue(),want);A.equal(a(await save(p)).seq,seq);
   b=await visibleBox('#pairSwipe');await send('touchStart',[{x:b.x-16,y:b.y,id:3},{x:b.x+16,y:b.y,id:4}]);await send('touchMove',[{x:b.x-40,y:b.y,id:3},{x:b.x+40,y:b.y,id:4}]);await send('touchEnd',[]);A.equal(await f.locator('#pair').inputValue(),want);A.equal(a(await save(p)).seq,seq);
   await f.locator('#chart').scrollIntoViewIfNeeded();await f.waitForFunction(()=>window.__p0Canvas()?.candles>=12);
   const n1=await f.evaluate(()=>window.__p0Canvas().candles);b=await visibleBox('#chart');
   await send('touchStart',[{x:b.x-17,y:b.y,id:5},{x:b.x+17,y:b.y,id:6}]);await send('touchMove',[{x:b.x-35,y:b.y,id:5},{x:b.x+35,y:b.y,id:6}]);await send('touchEnd',[]);
   await f.waitForFunction(n=>window.__p0Canvas()?.candles<n,n1);const n2=await f.evaluate(()=>window.__p0Canvas().candles);A.ok(n2<n1);A.equal(await f.locator('#pair').inputValue(),want);A.equal(a(await save(p)).seq,seq);
   b=await visibleBox('#chart');await drag(b.x-b.w*.20,b.y,b.w*.40,0,7);await f.waitForFunction(()=>!document.getElementById('latest').disabled);await click('latest');await f.waitForFunction(()=>document.getElementById('latest').disabled);A.equal(await f.locator('#pair').inputValue(),want);A.equal(a(await save(p)).seq,seq);
   const events=await f.evaluate(()=>window.__p0Native());A.ok(events.some(e=>e.id==='pairSwipe'&&e.name==='pointerdown'&&e.trusted)&&events.some(e=>e.id==='chart'&&e.name==='touchstart'&&e.trusted&&e.touches===2));
   report.checks.nativeGestures={from,to:want,verticalNoSwitch:true,twoFingerStripNoSwitch:true,pinchCandlesBefore:n1,pinchCandlesAfter:n2,pinchNoSwitch:true,panLatestNoSwitch:true,seqBefore:seq,seqAfter:a(await save(p)).seq,events};
  }finally{await d.detach()}
  await held('after actual landscape gestures');await checkDock('after landscape gestures');await shot('landscape-held');
  const beforeFocus=await save(p),seqBeforeFocus=a(beforeFocus).seq;
  await click('jumpBank');await click('amount');
  A.ok(await f.locator('#amount').evaluate(e=>document.activeElement===e),'actual mobile input focused');
  A.equal(await f.locator('body>.dock').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  await click('jumpTicket');A.equal(a(await save(p)).seq,seqBeforeFocus);
  await checkDock('numeric focus release');report.checks.numericFocus={actualNativeInput:true,hiddenDock:true,noEconomicMutation:true};

 }
 // Explicit actual reservation creation, change, cancelled dialog, and real
 // cancellation in desktop/news. Other widths still execute ordinary close.
 if(mode==='desktop'||mode==='news'){
  await click('jumpPosition');const h=a(await save(p)).position;A.ok(h);
  if(!await f.locator('#reservePanel').evaluate(e=>e.open)){const summary=f.locator('#reservePanel summary');if(phone)await summary.tap();else await summary.click()}
  const target=h.side===1?h.entry*2:Math.floor(h.entry/2);
  await f.locator('#reserveKind').selectOption('limit');await f.locator('#reserveTTL').selectOption('240');await f.locator('#reserveTarget').fill(fmt(target,h.pair));
  if(phone)A.equal(await f.locator('body>.dock').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  const one=await approval('reserveExit',{expectKind:'reserve'}),r=a(one).pending;A.equal(r.intent,'exit');A.equal(r.position,h.order);A.equal(r.target,target);A.equal(r.kind,'limit');A.deepEqual(a(one).position,h);
  const change=target+(h.side===1?1:-1);await f.locator('#reserveTarget').fill(fmt(change,h.pair));
  const two=await approval('reserveExit',{expectKind:'replace-reserve'}),p2=a(two).pending;A.equal(p2.id,r.id+1);A.equal(p2.target,change);A.equal(p2.position,h.order);
  await approval('reserveCancel',{cancel:true});const current=await save(p);A.equal(a(current).pending.id,p2.id);
  const last=await approval('reserveCancel',{expectKind:'cancel-reserve'});A.equal(a(last).pending,null);A.deepEqual(a(last).position,h);A.equal(a(last).cash,a(opened).cash);A.equal(last.walletYen,opened.walletYen);A.equal(last.lifeSavings,opened.lifeSavings);
  report.checks.reservation={first:r.id,replacement:p2.id,targets:[target,change],backKept:true,cancellationActual:true,noPayout:true};
  await held('after reservation change/cancel');
 }
 // The current trade pair can differ. Actual held dock triggers old close confirmation.
 if(phone){await click('jumpChart');await checkDock('before real close')}
 else{await click('jumpTicket');await click('jumpHeld')}
 const closeId=phone?'heldDockClose':'close',startClose=await save(p),pos=a(startClose).position,closeScroll=(await geom()).mainScroll;
 await approval(closeId,{cancel:true,scroll:!phone,detailPair:pos.pair});
 if(phone){const g=await geom();A.ok(Math.abs(g.mainScroll-closeScroll)<=1,'close/back unexpectedly scrolled main');await checkDock('cancel close no scroll')}
 const before=await save(p),after=await approval(closeId,{expectKind:'close',scroll:!phone,detailPair:pos.pair}),z=a(after),j=z.journal.at(-1);
 A.equal(j.order,pos.order);A.equal(j.pair,pos.pair);report.checks.settledPendingSchema=require('./pending-proof.cjs').settledPending(E,after);A.equal(z.journal.filter(j=>j.kind==='close'&&j.order===pos.order).length,1);
 A.equal(j.amount,E.forAccount(z).pnl(z.seed,j.tick,pos,z.scenario));
 A.equal(z.cash-z.debt-a(before).cash+a(before).debt,j.amount);A.equal(after.walletYen,before.walletYen);A.equal(after.lifeSavings,before.lifeSavings);A.deepEqual(after.cashLedger,before.cashLedger);
 await f.waitForFunction(()=>document.getElementById('heldDock').hidden&&document.getElementById('heldReadout').hidden&&document.querySelector('body>.dock').dataset.held==='false');await f.locator('#heldDock').waitFor({state:'hidden'});
 if(phone){A.ok(await f.locator('#dockBuy').isVisible());A.ok(await f.locator('#dockSell').isVisible())}
 report.checks.close={actual:true,oneReceipt:true,pair:j.pair,tick:j.tick,realized:j.amount,assetPreserved:true,source:closeId};
 // Actual in-game exit -> local and IndexedDB mirror -> normal reload.
 await tap(p,'subViewBackBtn',t.width);let mir=null;
 for(let i=0;i<90;i++){const y=await mirrored(p);if(y[0]&&y[0]===y[1]&&JSON.stringify(fullFinance(JSON.parse(y[0])))===JSON.stringify(fullFinance(y[2]))){mir=y;break}await sleep(90)}
 A.ok(mir,'full V5 LS/IDB head mirror did not converge');
 const heads=async()=>p.evaluate(async F=>{const raw=localStorage.getItem(F),backup=localStorage.getItem(F+'::backup');const pair=await new Promise((ok,no)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>no(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('saves','readonly'),s=t.objectStore('saves'),h=s.get(F),b=s.get(F+'::backup');t.oncomplete=()=>{db.close();ok([h.result,b.result])};t.onerror=()=>{db.close();no(t.error)}}});return {raw:[raw,backup,...pair],at:Date.now(),document:performance.timeOrigin,ordinal:window.__p0SaveOrdinal?.()}},F);
 async function stableFour(label){let last=null;for(let i=0;i<80;i++){const x=await heads();if(x.raw.every(v=>typeof v==='string')&&x.raw[0]===x.raw[2]&&x.raw[1]===x.raw[3]&&Number.isSafeInteger(x.ordinal)&&last&&x.document===last.document&&x.ordinal===last.ordinal&&x.raw.every((v,j)=>v===last.raw[j]))return x;last=x;await sleep(100)}
  (report.checks.rawMirrorFailure??=[]).push({label,last});throw Error('V5 head/backup mirror did not converge '+label)}
 const pre=await stableFour('before reload'),durable=JSON.parse(pre.raw[0]);E.validate(durable);A.deepEqual(fullFinance(durable),fullFinance(await save(p)));A.deepEqual(await foreign(p),priorForeign);sameAssets(initial,durable);
 report.checks.reloadPre={at:pre.at,document:pre.document,ordinal:pre.ordinal,raw:pre.raw,sha:pre.raw.map(hash)};
 await enter(p,url);
 const post=await stableFour('after reload, before reopening finance'),reloaded=await save(p);
 report.checks.reloadPost={at:post.at,document:post.document,ordinal:post.ordinal,raw:post.raw,sha:post.raw.map(hash)};
 const trace=report.storageTrace.filter(r=>r.document>pre.document||r.document===pre.document&&r.ordinal>pre.ordinal);
 const proof=require('./reload-proof.cjs').proveReload({before:pre,after:post,trace,live:reloaded,key:F,validate:d=>E.validate(d)});
 report.checks.reload={...proof,financeFieldsExactAfterReload:require('node:util').isDeepStrictEqual(fullFinance(reloaded),fullFinance(durable)),actualGameRoute:true};
 A.ok(proof.pass,JSON.stringify(proof.issues));A.deepEqual(fullFinance(reloaded),fullFinance(durable));A.deepEqual(await foreign(p),priorForeign);
 f=await frame(p);const restored=await save(p);
 A.deepEqual(a(restored).journal,a(durable).journal);A.equal(a(restored).marketEpoch.seed,a(durable).marketEpoch.seed);A.equal(a(restored).seq,a(durable).seq);A.equal(a(restored).cash,a(durable).cash);A.equal(a(restored).position,null);
 A.deepEqual(await foreign(p),priorForeign);report.checks.reload.marketEpochPreserved=true;report.checks.reload.foreignSaveUnchanged=true;report.checks.reload.afterOpeningFinanceOnlyJournalEpochSeqCashCompared=true;
};
module.exports.prepared=prepared;module.exports.ordinaryNewsFixture=ordinaryNewsFixture;module.exports.symList=symList;
