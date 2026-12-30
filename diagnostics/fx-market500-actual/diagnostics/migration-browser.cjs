'use strict';
/* Non-merge formal runner instrument template; static syntax only until official
   latest main/ON build/P0 controls are bound and the parent grants one runner.
   Use previous proven R5 network, V5 and WebM harness; never mutate live game data. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{prepare}=require('./precondition-old-market.cjs'),Storage=require('./storage-browser.cjs'),View=require('./view-visibility.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),a=x=>x.junTradeV1,action=(M,s,c)=>M.applyReviewed(s,M.token(a(s)),c,c.type==='tick'?null:M.review(s,c)),tick=(M,s)=>action(M,s,{type:'tick'}),equal=(x,y)=>A.deepEqual(x,y);
module.exports=async function migrationBrowser(args){
 const {tag,width,p,ctx,url,origin,funs,fixt,gameRoot,report,artifactDir}=args,
 {save,frame,seed,enter,foreign,sameAssets,F}=funs,
 E=require(path.join(gameRoot,'on/src/jun-finance-lifecycle-engine.js')),H=require(path.join(gameRoot,'on/src/v5-finance-host.js')),
 O2=require(path.join(gameRoot,'legacy/src/jun-finance-lifecycle-engine.js')),
 // Fixed independent predecessor 446 source is supplied from preserved candidate,
 // not presented as previously published. The official old397 source is from the
 // actual verified latest source tree and retained by the wrapper.
 O3=require('./diagnostic-only-446-engine.js'),T=require('./tape-v4.cjs');
 const u=new URL(url);A.ok(['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&u.origin===origin,'synthetic local distribution only');
 const {source,expected}=prepare({tag,old397:O2,old446:O3,candidate:E,tape:T,free:fixt}),{cfg,seedTick,boundary,onset,legacyEpochKey}=expected,sd=cfg.seed,pair=cfg.pair,
 fmt=(x,sym=pair)=>(x/10**E.digits(sym)).toFixed(E.digits(sym)),yen=n=>'¥'+Math.round(n).toLocaleString('ja-JP'),signed=n=>(n>0?'+':'')+yen(n),rows=[],phases=new Set(),
 nativeActions=[],outfile=path.join(artifactDir,`migration-${tag}-${width}.json`),wall0=Date.now(),initial={...source,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(wall0/1000)-1,lastSavedAt:1234567};
 let oracle=structuredClone(source),last=-1,verification=null;
 A.equal(initial.junTradeV1.tick,seedTick);if(cfg.video)A.ok(p.video(),'record from context creation, not after event');
 // Read-only expected values from the same canonical engine. The oracle is an
 // isolated process variable; no oracle state is injected into the browser.
 function replayTo(t){while(a(oracle).tick<t)oracle=tick(E,oracle);A.equal(a(oracle).tick,t);return oracle}
 function assertParent(x){const expectedState=replayTo(a(x).tick);equal(a(x),a(expectedState));A.equal(x.walletYen,expectedState.walletYen);A.equal(x.lifeSavings,expectedState.lifeSavings);equal(x.cashLedger,expectedState.cashLedger);E.validate(x)}
 const storageObserver=await Storage.installOwnerObserver(p,F,report),validate=d=>H.validateIntegrated(E,d);
 const receipt=(final=false)=>fs.writeFileSync(outfile,JSON.stringify({tag,syntheticFree:true,expected,wall0,rows,nativeActions,verification,storageTraceCount:storageObserver.trace.length,...(final?{storage:report.market500ReloadProof??null,migrationOwner:report.market500MigrationOwnerProof??null,storageTrace:storageObserver.trace}: {})},null,2));
 await seed(p,initial);
 const fixtureFour=await Storage.initialFixture({p,F,report,expected:initial,validate}),other0=await foreign(p);await enter(p,url);let f=await frame(p);A.equal(await f.locator('#armSNB').count(),0);
 const loc=id=>f.locator('#'+id),bring=x=>View.bringVisible(f,p,ctx,width,typeof x==='string'?loc(x):x,nativeActions),press=x=>View.press(f,p,ctx,width,typeof x==='string'?loc(x):x,nativeActions),confirm=id=>View.confirm(f,p,ctx,width,id,nativeActions);
 await press('jumpChart');await bring('pair');await loc('pair').selectOption(pair);
 // deskJump only scrolls to the section start. It is not proof of news being
 // actually visible. Use measured user-driven native scrolling until both the
 // real strip and title are unobscured inside the main/dock clipped view.
 const initialNewsVisible=await bring('marketStrip'),initialTitleVisible=await bring('marketStripTitle');
 report.market500InitialVisual={initialNewsVisible,initialTitleVisible};

 const deadline=Date.now()+Math.max(65000,((onset??boundary)+cfg.endAfter+30-seedTick)*1000||65000);
 const view=()=>f.evaluate(()=>{const el=id=>document.getElementById(id),t=id=>el(id).textContent,shown=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility==='visible',rect=id=>{const e=el(id),r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {top:r.top,bottom:r.bottom,width:r.width,height:r.height,display:cs.display,visibility:cs.visibility,hidden:e.hidden}},stats=Object.fromEntries([...document.getElementById('stats').querySelectorAll('dt')].map(e=>[e.textContent,e.nextElementSibling.textContent]));return {pair:document.getElementById('pair').value,bid:t('bid'),ask:t('ask'),mid:t('last'),headline:t('marketStripTitle'),stats,credit:t('marketCreditCount'),catalogue:t('marketCatalogueHint'),source:t('marketHistory'),fact:t('marketFact'),href:document.getElementById('marketSourceLink').getAttribute('href'),indices:Array.from({length:8},(_,i)=>t('mIndexValue'+i)),indexNames:Array.from({length:8},(_,i)=>t('mIndexName'+i)),indicesShown:shown(el('marketIndices'))&&Array.from({length:8},(_,i)=>shown(el('mIndexName'+i))&&shown(el('mIndexValue'+i))).every(Boolean),indexHeading:el('marketIndices').querySelector('h3').textContent,heldPnl:t('heldPnl'),heldDockPnl:t('heldDockPnl'),heldEntry:t('heldEntry'),heldExit:t('heldExit'),heldDockPrice:t('heldDockPrice'),news:rect('marketStrip'),plot:rect('chart'),profit:rect('heldPnl'),dockProfit:rect('heldDockPnl'),dock:rect('heldDock'),viewport:innerHeight,documentWidth:document.documentElement.scrollWidth,width:innerWidth}});
 const end=onset===null?boundary+4:onset+cfg.endAfter;
 try{
  while(last<end&&Date.now()<deadline){
   const x=await save(p),z=a(x),draw=await view(),stripVisibility=await View.inspect(f,p,loc('marketStrip')),titleVisibility=await View.inspect(f,p,loc('marketStripTitle')),y=await save(p);if(z.rev!==a(y).rev||z.tick===last){await sleep(95);continue}
   assertParent(x);const m=E.forAccount(z),q=m.quote(sd,z.tick,pair,z.scenario),n=m.news(sd,z.tick),mm=m.metrics(z),b=n.bulletin,title=b&&b.tick>=n.published.tick?b.title:n.published.title;
   if(draw.pair!==pair||draw.bid!==fmt(q.bid)||draw.ask!==fmt(q.ask)||draw.mid!==fmt(q.mid)||draw.headline!==title||draw.stats['含み損益']!==signed(mm.unrealized)||draw.stats['累計確定損益']!==signed(z.realized)){await sleep(80);continue}
   const cat=m.tapeCatalogueCount;A.ok(draw.documentWidth<=draw.width+1);A.ok(draw.catalogue.includes(cat+'件')&&draw.credit.includes(String(cat-370)+'件'));A.deepEqual(draw.indices,n.indices.map(x=>x.value.toFixed(2)+(x.unit==='%'?'%':'')));A.deepEqual(draw.indexNames,n.indices.map(x=>x.name.replace('（ゲーム）','')));A.ok(draw.indicesShown&&/ゲーム内/.test(draw.indexHeading),'all eight real index rows and game label rendered, not hidden');
   if(z.position){A.equal(draw.heldPnl,signed(mm.unrealized));A.ok(draw.heldDockPnl.startsWith(signed(mm.unrealized)+' ·'));A.equal(draw.heldEntry,fmt(z.position.entry,z.position.pair));A.equal(draw.heldExit,fmt(z.position.side===1?q.bid:q.ask,z.position.pair));A.equal(draw.heldDockPrice,draw.heldExit)}
   if(cfg.event&&b?.event===cfg.event){phases.add(b.phase);if(b.historicFact){A.ok(draw.fact.includes(b.historicFact)&&draw.fact.includes('模擬値'));A.equal(draw.href,b.source);if(b.evidenceScope)A.ok(draw.source.includes(b.evidenceScope))}}
   rows.push({tick:z.tick,wall:Date.now(),rev:z.rev,revAfter:a(y).rev,seq:z.seq,epoch:structuredClone(z.marketEpoch),quote:q,bulletin:b,indices:n.indices,unrealized:mm.unrealized,realized:z.realized,cash:z.cash,debt:z.debt,position:structuredClone(z.position),pending:structuredClone(z.pending),journal:structuredClone(z.journal),draw,stripVisibility,titleVisibility});last=z.tick;receipt();await sleep(95)
  }
  A.ok(last>=end,'timeout waiting for natural market');const beforeBoundary=rows.find(r=>r.tick===boundary),afterBoundary=rows.find(r=>r.tick===boundary+1);
  A.ok(beforeBoundary&&afterBoundary,'exact natural market boundary captured in both UI and parent');
  A.equal(beforeBoundary.epoch[legacyEpochKey],undefined);A.equal(afterBoundary.epoch[legacyEpochKey].alg,4);A.equal(afterBoundary.epoch[legacyEpochKey].since,boundary);equal(beforeBoundary.position,afterBoundary.position);equal(beforeBoundary.pending,afterBoundary.pending);equal(beforeBoundary.journal,afterBoundary.journal);
  A.ok(rows[0].tick<boundary,'observed actual old state before transition');const observed=rows.at(-1).wall-rows[0].wall;A.ok(observed>=Math.max(0,(last-rows[0].tick-2)*1000),'natural time only');
  if(cfg.event){
   const pre=rows.find(r=>r.tick===onset-1),at=rows.find(r=>r.tick===onset);
   A.ok(pre&&at&&pre.position&&pre.pending);A.equal(at.bulletin.event,cfg.event);A.ok((at.quote.mid-pre.quote.mid)*cfg.eventDirection>0);A.ok(at.quote.ask-at.quote.bid>pre.quote.ask-pre.quote.bid);A.ok(at.stripVisibility.visible&&at.titleVisibility.visible,'actual same-revision news strip/title clipped or obstructed at shock');
   if(cfg.video){A.equal(phases.size,4);A.ok(observed>=30000,'real observation at least 30 seconds');}
   if(cfg.lc){A.equal(at.position,null);A.equal(at.pending,null);A.ok(at.debt>0);A.equal(at.journal.filter(j=>j.kind==='cut').length,1);A.ok(!at.journal.some(j=>j.kind==='reserve-close'))}
   else {A.ok(at.position&&at.pending);if(cfg.expectedPnL)A.equal(Math.sign(at.unrealized),cfg.expectedPnL);if(cfg.indirect)A.match(at.draw.source,/間接波及のみ.*直接FXショック未確認/);}
   // Open native news detail, verify rendered citation and eight index values
   // within the same market revision, then use a real related-pair button.
   await press('marketStripOpen');await loc('marketFact').waitFor({state:'visible'});
   // Every observation must contain all actual rendered eight names/values at
   // one parent revision. For narrow/landscape scrolling the first and last
   // values may be witnessed in separate native viewports; each is independently
   // fenced to its own exact same-revision complete index grid.
   async function visibleIndex(id){
    await bring(id);
    for(let k=0;k<50;k++){const x=await save(p),z=a(x),n=E.forAccount(z).news(sd,z.tick),d=await view(),v=await View.inspect(f,p,loc(id)),y=await save(p);
     if(z.rev===a(y).rev&&n.bulletin?.event===cfg.event&&d.indicesShown&&/ゲーム内/.test(d.indexHeading)&&d.indices.every((q,i)=>q===n.indices[i].value.toFixed(2)+(n.indices[i].unit==='%'?'%':''))&&d.indexNames.every((q,i)=>q===n.indices[i].name.replace('（ゲーム）',''))&&v.visible){return {target:id,tick:z.tick,rev:z.rev,revAfter:a(y).rev,seq:z.seq,allEightRendered:true,names:d.indexNames,values:d.indices,canonical:n.indices,heading:d.indexHeading,visible:v}}await sleep(80)
    }throw Error('native index endpoint and all eight real same-revision display missing '+id)
   }
   const firstIndexVisible=await visibleIndex('mIndexValue0'),lastIndexVisible=await visibleIndex('mIndexValue7');
   A.equal(firstIndexVisible.seq,lastIndexVisible.seq);
   const factVisible=await bring('marketFact'),sourceVisible=await bring('marketSourceLink');
   A.ok(factVisible.visible&&sourceVisible.visible);
   let detailAligned=null;for(let k=0;k<50;k++){
    const x=await save(p),z=a(x),n=E.forAccount(z).news(sd,z.tick),d=await view(),y=await save(p);
    if(z.rev===a(y).rev&&n.bulletin?.event===cfg.event&&d.href===n.bulletin.source&&d.fact.includes(n.bulletin.historicFact)&&d.indicesShown&&/ゲーム内/.test(d.indexHeading)&&d.indexNames.every((v,i)=>v===n.indices[i].name.replace('（ゲーム）',''))&&d.indices.every((v,i)=>v===n.indices[i].value.toFixed(2)+(n.indices[i].unit==='%'?'%':''))){detailAligned={tick:z.tick,rev:z.rev,revAfter:a(y).rev,seq:z.seq,news:n.bulletin,indices:n.indices,ui:d.indices,names:d.indexNames,allEightRendered:true,indexHeading:d.indexHeading};break}
    await sleep(80)
   }A.ok(detailAligned,'source/fact/all eight index values must align at one revision');
   A.match(await loc('marketFact').textContent(),/模擬値/);const seq=detailAligned.seq;
   const buttons=f.locator('#marketPairs button');let btn;
   for(let i=0;i<await buttons.count();i++){const item=buttons.nth(i),sym=(await item.textContent()).trim();if(sym!==pair){btn={item,sym};break}}
   A.ok(btn,'related pair distinct from held pair');const relatedTap=await press(btn.item);
   A.equal(await loc('pair').inputValue(),btn.sym);A.equal(a(await save(p)).seq,seq);
   // Native news→chart handler is observed as-is, then user scroll only when
   // necessary to fully see the actual canvas. Do not force focus/scroll DOM.
   const canvasImmediatelyAfterNative=await View.inspectChart(f,p,width,loc('chart'));
   // On landscape the P0 main can be shorter than the canvas itself. Verify
   // actual displayed price separately; never label a clipped plot fully visible.
   const priceAfterUserScroll=await bring('last');let visiblePrice=null;
   for(let k=0;k<50;k++){const x=await save(p),z=a(x),q=E.forAccount(z).quote(sd,z.tick,btn.sym,z.scenario),d=await view(),price=await View.inspect(f,p,loc('last')),y=await save(p);
    if(z.rev===a(y).rev&&d.pair===btn.sym&&d.mid===fmt(q.mid,btn.sym)&&price.visible){A.equal(z.seq,seq);visiblePrice={rev:z.rev,tick:z.tick,quote:q,price};break}await sleep(80)}
   A.ok(visiblePrice,'related pair current price physically visible and canonical');
   const canvasAfterUserScroll=await View.bringChart(f,p,ctx,width,loc('chart'),nativeActions);
   A.ok(canvasAfterUserScroll.plot.pass,'related canvas must meet explicit full or restricted landscape reachable area');
   let matched=null;for(let k=0;k<50;k++){const x=await save(p),z=a(x),q=E.forAccount(z).quote(sd,z.tick,btn.sym,z.scenario),d=await view(),canvas=await View.inspectChart(f,p,width,loc('chart')),y=await save(p);
     if(z.rev===a(y).rev&&d.pair===btn.sym&&d.bid===fmt(q.bid,btn.sym)&&d.ask===fmt(q.ask,btn.sym)&&d.mid===fmt(q.mid,btn.sym)&&canvas.plot.pass){matched={rev:z.rev,tick:z.tick,pair:btn.sym,quote:q,canvas,displayMode:canvas.plot.displayMode};A.equal(z.seq,seq);break}await sleep(80)}
   A.ok(matched,'visible native related chart canonical price and unchanged economic sequence');
   report.market500NewsAndChart={factVisible,sourceVisible,firstIndexVisible,lastIndexVisible,detailAligned,relatedTap,canvasImmediatelyAfterNative,priceAfterUserScroll,visiblePrice,canvasAfterUserScroll,matched,shockStrip:at.stripVisibility,shockTitle:at.titleVisibility,nativeJumpAloneFullCanvasVisible:canvasImmediatelyAfterNative.plot.fullCanvasVisible,actualPlotMode:matched.displayMode};
   await bring('pair');await loc('pair').selectOption(pair);
   if(!cfg.lc&&cfg.video){await press('jumpHeld');const profit=await bring('heldPnl');A.ok(profit.visible,'P0 held P&L on screen');if(View.phone(width)){const dock=await View.inspect(f,p,loc('heldDockPnl'));A.ok(dock.visible,'P0 mobile held summary on screen')}}

  }
  // Preserve old pending/holding entirely through boundary; then use the live
  // cancellation and close confirmation controls. The old pending itself must
  // not be settled twice or silently deleted. LC case already did native cut.
  let current=await save(p),oldPos=a(current).position;
  if(tag==='indirect-397-500-ash10'&&a(current).pending&&oldPos){
   const prev=a(current),targetBefore=await View.inspect(f,p,loc('reserveCancel'));
   await loc('heldDockJump').evaluate(e=>{window.__market500NavEvents=[];for(const type of ['pointerdown','touchstart','click'])e.addEventListener(type,x=>window.__market500NavEvents.push({type:x.type,trusted:x.isTrusted,pointerType:x.pointerType??null}),{capture:true,once:true})});
   const heldTap=await press('heldDockJump'),events=await f.evaluate(()=>window.__market500NavEvents);
   A.ok(events.some(x=>x.type==='click'&&x.trusted)&&events.some(x=>x.trusted&&(x.type==='touchstart'||x.pointerType==='touch')),'actual trusted touch on existing P0 held navigation');
   const heading=await bring(f.locator('#deskPosition h2')),targetAfter=await View.inspect(f,p,loc('reserveCancel')),next=a(await save(p));
   A.equal(next.seq,prev.seq);equal(next.position,prev.position);equal(next.pending,prev.pending);
   A.ok(heldTap.visible&&heading.visible&&targetAfter.mainScroll>targetBefore.mainScroll&&targetAfter.rect.top<targetBefore.rect.top,'native P0 held jump approaches existing reservation control');
   report.market500ReserveNavigation={heldTap,events,heading,targetBefore,targetAfter,seqBefore:prev.seq,seqAfter:next.seq,positionAndPendingUnchanged:true};
  }
  if(a(current).pending){const prior=a(current),pid=prior.pending.id;if(!await loc('reserveCancel').isVisible())await press(f.locator('#reservePanel summary'));await confirm('reserveCancel');await p.waitForFunction(()=>!__JUN_CORE.getSave().junTradeV1.pending);current=await save(p);const j=a(current).journal.at(-1);A.equal(j.kind,'cancel-reserve');A.equal(j.order,pid);equal(a(current).position,prior.position)}
  if(oldPos){await confirm(View.phone(width)?'heldDockClose':'close');await p.waitForFunction(()=>!__JUN_CORE.getSave().junTradeV1.position);current=await save(p);const j=a(current).journal.at(-1);A.equal(j.kind,'close');A.equal(j.amount,E.forAccount(a(current)).pnl(sd,j.tick,oldPos,a(current).scenario));A.equal(a(current).journal.filter(x=>x.kind==='close'&&x.order===oldPos.order).length,1)}
  if(cfg.lc)A.equal(a(current).journal.filter(j=>j.kind==='cut').length,1);
  if(View.phone(width))await p.locator('#subViewBackBtn').tap();else await p.locator('#subViewBackBtn').click();
  const saved=await Storage.proveClosedReload({p,F,url,report,observer:storageObserver,initial:fixtureFour,save,enter,foreign,foreign0:other0,sameAssets,initialGame:initial,validate});
  const mirror=saved.durable,reloaded=saved.reloaded;
  A.equal(a(mirror).seq,a(current).seq);A.equal(a(mirror).cash,a(current).cash);A.equal(a(mirror).debt,a(current).debt);equal(a(mirror).marketEpoch,a(current).marketEpoch);
  A.ok(saved.owner.pass&&saved.reload.pass&&report.market500OtherGamesUnchanged);

  verification={seed:sd,base:cfg.mode,boundary,onset,event:cfg.event||null,observed,phases:[...phases],capturedBeforeAfter:true,nativeSourceRelatedChart:!!cfg.event,actualSettlement:true,mirrorAndReload:true,completeFourRawAndOwnerGenerations:true,normalizedWholeV5:true,otherGamesPreserved:true,video:!!cfg.video,pass:true};report.migration=verification;
 }finally{receipt(true)}
 return report.migration;
};
