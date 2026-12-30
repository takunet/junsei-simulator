'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{offlineMarket}=require('./offline-proof.cjs');
module.exports=async function({tag,width,p,ctx,url,origin,funs,fixt,gameRoot,report,artifactDir,release,offline}){
 const {save,tap,frame,confirm,seed,enter,mirrored,foreign,fullFinance,sameAssets,F}=funs,
 E=require(gameRoot+'/on/src/jun-finance-lifecycle-engine.js'),O=require(gameRoot+'/legacy/src/jun-finance-lifecycle-engine.js'),T=require('./jun-market-tape-v1.js'),
 sd=550,run='123456789012345678901234',a=s=>s.junTradeV1,go=(M,s,c)=>M.applyReviewed(s,M.token(a(s)),c,c.type==='tick'?null:M.review(s,c)),
 tick=(M,s)=>go(M,s,{type:'tick'}),fmt=(n,pair)=>(n/10**E.digits(pair)).toFixed(E.digits(pair)),sleep=ms=>new Promise(r=>setTimeout(r,ms)),
 live=(s)=>E.forAccount(a(s)),price=(s,pair,side)=>{const q=live(s).quote(a(s).seed,a(s).tick,pair,a(s).scenario);return side===1?q.ask:q.bid},
 total=s=>s.walletYen+s.lifeSavings+a(s).cash-a(s).debt,
 linked=s=>({...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567});
 const isolated=()=>({...structuredClone(fixt),walletYen:1500000,lifeSavings:220000,cashLedger:[]});
 function prepared(seed=sd,amount=900000,steps=0,M=E){let s=M.create(isolated(),seed,run);if(amount)s=go(M,s,{type:'deposit',amount});for(let i=0;i<steps;i++)s=tick(M,s);return s}
 function reserve(s,pair,kind,side,target,ttl=80){const h=a(s).position;return {type:a(s).pending?'replace-reserve':'reserve',intent:h?'exit':'entry',pair:h?h.pair:pair,kind,side:h?-h.side:side,size:h?h.size:1000,lev:h?h.lev:5,position:h?h.order:null,target,ttl,...(a(s).pending?{reserveId:a(s).pending.id}:{})}}
 const trigger=(kind,side,price,target)=>kind==='limit'?(price-target)*side<=0:(price-target)*side>=0;
 function findPlan(s,pair,side,kind,lead=23,max=105){const sign=kind==='limit'?-side:side;let high=sign*price(s,pair,side),q=s;
  for(let i=1;i<=max;i++){q=tick(E,q);const x=sign*price(q,pair,side);if(i>=lead&&x>high)return {target:(high+1)*sign,expected:a(q).tick};high=Math.max(high,x)}
  throw Error('no independently replayed natural trigger');
 }
 function firstTrigger(s,d){let q=s;for(let i=a(s).tick+1;i<d.expires;i++){q=tick(E,q);if(trigger(d.kind,d.side,price(q,d.pair,d.side),d.target))return i}return null}
 async function begin(s){await seed(p,linked(s));const previous=await foreign(p);await enter(p,url);const f=await frame(p);A.equal(await f.locator('#armSNB').count(),0);return {f,previous}}
 async function waitMirror(){let z;for(let i=0;i<90;i++){z=await mirrored(p);if(z[0]&&z[0]===z[1]&&JSON.stringify(fullFinance(JSON.parse(z[0])))===JSON.stringify(fullFinance(z[2])))return z;await sleep(90)}throw Error('complete V5 mirrors did not converge')}
 async function finish(f,original){await tap(p,'subViewBackBtn',width);const z=await waitMirror(),raw=z[0],before=JSON.parse(raw);E.validate(before);A.deepEqual(await foreign(p),original);await enter(p,url);A.deepEqual(fullFinance(await save(p)),fullFinance(before));f=await frame(p);const after=await save(p);A.deepEqual(a(before).journal,a(after).journal);A.equal(a(before).seq,a(after).seq);A.equal(a(before).marketEpoch?.seed,a(after).marketEpoch?.seed);return {mirrorSHA:require('node:crypto').createHash('sha256').update(raw).digest('hex'),bytes:Buffer.byteLength(raw),reloaded:true,before:fullFinance(before)}}
 async function show(f,c){
  if(!await f.locator('#reservePanel').evaluate(x=>x.open))await f.locator('#reservePanel summary').click();
  await f.locator('#pair').selectOption(c.pair);if(c.intent==='entry'){await f.locator('#size').selectOption(String(c.size));await f.locator('#lev').selectOption(String(c.lev))}
  await f.locator('#reserveKind').selectOption(c.kind);await f.locator('#reserveTTL').selectOption(String(c.ttl));await f.locator('#reserveTarget').fill(fmt(c.target,c.pair));
  return c.intent==='exit'?'reserveExit':c.side===1?'reserveBuy':'reserveSell'
 }
 async function heldQuote(f,pair){
  for(let i=0;i<40;i++){const s=await save(p),d=await f.evaluate(()=>({pair:document.querySelector('#pair').value,bid:document.querySelector('#bid').textContent,ask:document.querySelector('#ask').textContent,mid:document.querySelector('#last').textContent,dockBid:document.querySelector('#dockBid').textContent,dockAsk:document.querySelector('#dockAsk').textContent})),n=await save(p);
   if(a(s).rev===a(n).rev&&d.pair===pair){const q=live(s).quote(a(s).seed,a(s).tick,pair,a(s).scenario);if(d.bid===fmt(q.bid,pair)&&d.ask===fmt(q.ask,pair)&&d.mid===fmt(q.mid,pair)){A.equal(d.dockBid,d.bid);A.equal(d.dockAsk,d.ask);return {tick:a(s).tick,quote:q,view:d}}}await sleep(100)
  }throw Error('child did not show canonical current bid/ask')
 }
 async function placed(f,c){const id=await show(f,c),before=await save(p);await confirm(f,id);await p.waitForFunction(seq=>__JUN_CORE.getSave().junTradeV1.pending?.id===seq,before.junTradeV1.seq+1);const s=await save(p),d=a(s).pending;A.equal(a(s).v,6);A.equal(a(s).nativeMarketVersion,5);A.equal(s.walletYen,before.walletYen);A.equal(s.lifeSavings,before.lifeSavings);A.equal(a(s).cash,a(before).cash);A.deepEqual(a(s).position,a(before).position);return {s,d,before}}
 async function filled(f,r,want){
  const t=firstTrigger(r.s,r.d);A.ok(t!==null&&t>r.d.created,'natural target within TTL');
  await p.waitForFunction(id=>__JUN_CORE.getSave().junTradeV1.seq>id,r.d.id,{timeout:120000});
  const s=await save(p),j=a(s).journal.at(-1);A.equal(j.kind,want);A.equal(j.tick,t);A.equal(j.order,r.d.id);A.equal(j.opened.price,live(s).execPrice(a(s).seed,j.tick,r.d,a(s).scenario));A.equal(j.opened.slippage,((j.opened.price-r.d.target)*r.d.side)||0);A.equal(Object.is(j.opened.slippage,-0),false);A.equal(a(s).pending,null);A.equal(a(s).journal.filter(x=>x.kind===want&&x.order===r.d.id).length,1);await heldQuote(f,r.d.pair);
  return {s,j}
 }
 if(tag==='ui-rail'){
  const {f,previous}=await begin(prepared(391,900000,4));const pairs=E.PAIRS,quotes=[];
  for(const pair of pairs){await f.locator('#pair').selectOption(pair);quotes.push(await heldQuote(f,pair))}
  A.equal(quotes.length,30);await f.locator('#pair').selectOption('EUR/USD');
  const geo=await f.evaluate(()=>{const r=x=>{const y=x.getBoundingClientRect();return {top:y.top,bottom:y.bottom,width:y.width,height:y.height}};return {dock:r(document.querySelector('body>.dock')),main:r(document.querySelector('body>main')),view:innerHeight,scroll:document.documentElement.scrollWidth,width:innerWidth}});
  A.ok(geo.dock.top>=geo.main.bottom-1&&geo.dock.bottom<=geo.view+1&&geo.scroll<=geo.width+1,'bottom dock is a nonoverlapping sibling');
  const initial=await save(p),seq=a(initial).seq;await tap(f,'dockBuy',width);await f.locator('#confirm[open]').waitFor();
  const hit=await f.evaluate(()=>{const e=document.querySelector('#cancelOrder'),r=e.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x===e||e.contains(x)});A.ok(hit);await tap(f,'cancelOrder',width);await f.locator('#confirm').waitFor({state:'hidden'});A.equal(a(await save(p)).seq,seq);
  await f.locator('#amount').fill('10000');await f.locator('#amount').focus();A.equal(await f.locator('body>.dock').evaluate(e=>getComputedStyle(e).visibility),'hidden');await f.locator('#jumpChart').tap();
  await f.locator('#chart').scrollIntoViewIfNeeded();const box=await f.locator('#chart').boundingBox(),cx=box.x+box.width*.38,cy=box.y+box.height*.50,cdp=await ctx.newCDPSession(p);
  try{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx-17,y:cy,id:1},{x:cx+17,y:cy,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx-35,y:cy,id:1},{x:cx+35,y:cy,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const x=box.x+box.width*.20;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:cy,id:3}]});for(let i=1;i<=4;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+box.width*.42*i/4,y:cy,id:3}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await f.waitForFunction(()=>!document.getElementById('latest').disabled);await f.locator('#latest').tap();await f.waitForFunction(()=>document.getElementById('latest').disabled)}finally{await cdp.detach()}
  await heldQuote(f,'EUR/USD');
  report.market={realPairs:quotes.length,nonoverlappingDock:geo,inputFocusDockHidden:true,cancelNoSequenceChange:true,nativePinchPanLatest:true,reload:await finish(f,previous)};return
 }
 if(tag==='ordinary-news'){
  const ordinarySeed=23,expected=T.createTape(ordinarySeed,E.START).latestNews(E.START+117);
  A.equal(expected.event,'wti20');const source=prepared(ordinarySeed,0,0,O),{f,previous}=await begin(source);
  A.equal(a(await save(p)).seed,ordinarySeed);
  await p.waitForFunction(t=>__JUN_CORE.getSave().junTradeV1.tick>=t,expected.onset,{timeout:60000});
  await f.locator('#marketStripTitle').filter({hasText:/WTI|原油/}).waitFor({timeout:8000});
  await tap(f,'marketStripOpen',width);
  await f.locator('#marketIndices').waitFor({state:'visible'});await f.locator('#marketSource').waitFor({state:'visible'});
  await f.locator('#marketSourceLink').waitFor({state:'visible'});await f.locator('#marketPairs button').first().waitFor({state:'visible'});
  // Align rendered UI with the exact committed revision before checking all
  // current values. Wait for a normal render; never inject price/news in DOM.
  let aligned=null;
  for(let i=0;i<80&&!aligned;i++){
   const before=await save(p),acc=a(before),book=live(before),n=book.news(ordinarySeed,acc.tick),b=book.marketFrame(acc.tick).bulletin;
   const ui=await f.evaluate(()=>{
    const el=id=>document.getElementById(id),t=id=>el(id).textContent,
      shown=e=>!!e&&e.getClientRects().length>0&&!e.hidden&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
    return {headline:t('marketStripTitle'),fullHeadline:t('headline'),history:t('marketHistory'),source:el('marketSourceLink').getAttribute('href'),
      sourcesShown:shown(el('marketSource'))&&shown(el('marketSourceLink')),indicesShown:shown(el('marketIndices')),
      indexHeading:el('marketIndices').querySelector('h3').textContent,
      indices:Array.from({length:8},(_,j)=>({name:t('mIndexName'+j),value:t('mIndexValue'+j),shown:shown(el('mIndexName'+j))&&shown(el('mIndexValue'+j))})),
      choices:[...el('marketPairs').querySelectorAll('button')].map(e=>({pair:e.textContent,shown:shown(e),disabled:e.disabled})),chartPair:el('pair').value};
   });
   const after=await save(p);if(acc.rev!==a(after).rev){await sleep(100);continue}
   if(b?.event!=='wti20'||b.tick<n.published.tick||ui.headline!==b.title||ui.fullHeadline!==b.title){await sleep(100);continue}
   // Once committed revision is aligned, wrong/missing output is a failure.
   A.equal(b.event,expected.event);A.equal(b.onset,expected.onset);A.equal(b.originYear,2020);
   A.ok(ui.indicesShown&&ui.sourcesShown,'index panel and source link actually rendered');
   A.match(ui.indexHeading,/ゲーム内/);A.equal(n.indices.length,8);A.equal(ui.indices.length,8);
   A.deepEqual(ui.indices,n.indices.map(x=>({name:x.name.replace('（ゲーム）',''),value:x.value.toFixed(2)+(x.unit==='%'?'%':''),shown:true})));
   A.equal(ui.source,b.source);A.equal(ui.source,expected.source);
   A.ok(ui.history.includes(String(b.originYear))&&ui.history.includes(b.eventName)&&ui.history.includes(b.label)&&ui.history.includes('模擬速報'),'historical provenance / generated market distinct in UI');
   A.ok(ui.choices.length>0&&ui.choices.every(x=>x.shown&&!x.disabled),'related pair controls present and enabled');
   aligned={before,bulletin:b,display:ui,indices:n.indices,rev:acc.rev,tick:acc.tick};
  }
  A.ok(aligned,'no same-revision WTI headline / eight indices / source / related chart display');
  const preClick=await save(p),b=aligned.bulletin,score=pair=>pair.split('/').reduce((sum,c)=>{const i=b.affected.indexOf(c);return sum+(i===0?100:i===1?40:i>=0?Math.max(1,20-i*2):0)},0),
    want=E.PAIRS.filter(p=>score(p)>0).sort((x,y)=>score(y)-score(x)).slice(0,3);
  A.deepEqual(aligned.display.choices.map(x=>x.pair),want);
  const chosen=want.find(p=>p!==aligned.display.chartPair);A.ok(chosen,'need a different related pair to prove navigation');
  const target=f.locator('#marketPairs button').filter({hasText:new RegExp('^'+chosen+'$')});
  await target.waitFor({state:'visible'});A.ok(await target.isEnabled());await target.tap();
  await f.waitForFunction(pair=>document.getElementById('pair').value===pair,chosen);
  const clicked=await heldQuote(f,chosen),afterClick=await save(p);
  A.equal(clicked.view.pair,chosen);A.equal(a(afterClick).seq,a(preClick).seq);A.equal(a(afterClick).cash,0);A.equal(a(afterClick).position,null);A.equal(a(afterClick).funding,0);A.equal(afterClick.walletYen,source.walletYen);A.equal(afterClick.lifeSavings,source.lifeSavings);
  report.market={ordinaryByOwnSeed:b,zeroFundedPosition:true,sameCommittedRevision:{rev:aligned.rev,tick:aligned.tick,allEightActualValues:aligned.display.indices,canonicalIndices:aligned.indices,historicalLabel:aligned.display.history,sourceHref:aligned.display.source,indexHeading:aligned.display.indexHeading},relatedChart:{requiredNativeTap:true,from:aligned.display.chartPair,to:chosen,actualCanonicalQuote:clicked,seqBefore:a(preClick).seq,seqAfter:a(afterClick).seq},reload:await finish(f,previous)};return
 }
 if(tag==='legacy-active'){
  let old=prepared(391,300000,0,O);old=go(O,old,{type:'scenario',id:O.SNB_ID});const originalScenario=a(old).scenario,end=originalScenario.armedAt+O.SNB_WAIT+O.SNB_RECOVERY;while(a(old).tick<end-14)old=tick(O,old);
  const {f,previous}=await begin(old);A.equal(a(await save(p)).v,4);A.match(await f.locator('#snbBanner').innerText(),/旧SNB進行/);
  await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.v===6,{},{timeout:45000});const s=await save(p);
  A.equal(a(s).marketEpoch.since,end);A.deepEqual(a(s).scenario,originalScenario);A.deepEqual(a(s).journal,a(old).journal);A.equal(s.walletYen,old.walletYen);A.equal(a(s).cash,a(old).cash);A.ok(!await f.locator('#snbBanner').isVisible());
  report.market={oldNativeVersion:4,migratedOnce:true,epoch:a(s).marketEpoch,reload:await finish(f,previous)};return
 }
 if(tag==='auto-lc'){
  const fixture=prepared(sd,120000,2),{f,previous}=await begin(fixture),pair='EUR/CHF',onset=T.createTape(sd,E.START).latestNews(E.START+117).onset;
  await f.locator('#pair').selectOption(pair);await f.locator('#size').selectOption('10000');await f.locator('#lev').selectOption('25');await confirm(f,'long');
  await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.position?.size===10000);let s=await save(p),pos=a(s).position,min=price(s,pair,-1),q=s;
  while(a(q).tick<onset-1){q=tick(E,q);min=Math.min(min,price(q,pair,-1))}
  // Need quote at onset but high leverages can auto-liquidate; fixture clone is
  // only diagnostic, production progresses with its own wall-clock ticks.
  const shock=tick(E,q),post=price(shock,pair,-1),target=Math.floor((min+post)/2);A.ok(target<price(s,pair,-1)&&post<target);
  let c=reserve(s,pair,'stop',-1,target,80);const r=await placed(f,c);A.ok(a(r.s).tick<onset-5);
  await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.position===null,{},{timeout:90000});
  const done=await save(p),j=a(done).journal.at(-1);A.equal(j.kind,'cut');A.equal(j.tick,onset);A.equal(j.amount,live(done).pnl(sd,onset,pos,a(done).scenario));A.ok(a(done).debt>0);A.equal(a(done).pending,null);A.equal(a(done).journal.filter(j=>j.kind==='cut').length,1);A.ok(!a(done).journal.some(j=>j.kind==='reserve-close'));
  await f.locator('#amount').fill(String(a(done).debt));await f.locator('#pocket').selectOption('wallet');await confirm(f,'deposit');await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.debt===0);
  const repaid=await save(p);A.equal(repaid.walletYen,done.walletYen-a(done).debt);A.equal(a(repaid).journal.filter(x=>x.kind==='cut').length,1);report.market={actualNaturalLCBeatsStop:true,fill:j,deficit:a(done).debt,reload:await finish(f,previous)};return
 }
 if(tag==='offline-reload'){
  const {f,previous}=await begin(prepared(sd,900000,4));await f.locator('#pair').selectOption('USD/JPY');const before=await heldQuote(f,'USD/JPY');await tap(p,'subViewBackBtn',width);const z=await waitMirror(),saved=JSON.parse(z[0]);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const n=await offlineMarket({p,ctx,url,origin,offline,saved,gameRoot,report,check:async()=>{
   await enter(p,url);A.deepEqual(fullFinance(await save(p)),fullFinance(saved));const child=await frame(p);await child.locator('#pair').selectOption('USD/JPY');const first=await save(p);await p.waitForFunction(t=>__JUN_CORE.getSave().junTradeV1.tick>=t+3,a(first).tick);const after=await save(p);A.equal(a(after).marketEpoch.seed,a(saved).marketEpoch.seed);A.equal(after.walletYen,saved.walletYen);A.equal(after.lifeSavings,saved.lifeSavings);A.equal(a(after).cash,a(saved).cash);A.equal(a(after).debt,a(saved).debt);A.deepEqual(a(after).journal,a(saved).journal);A.equal(a(after).seq,a(saved).seq);await heldQuote(child,'USD/JPY');A.deepEqual(await foreign(p),previous);await tap(p,'subViewBackBtn',width);const mirror=await waitMirror(),durable=JSON.parse(mirror[0]);E.validate(durable);A.deepEqual(fullFinance(durable),fullFinance(mirror[2]));A.equal(a(durable).marketEpoch.seed,a(saved).marketEpoch.seed);A.deepEqual(a(durable).journal,a(saved).journal);A.equal(durable.walletYen,saved.walletYen);A.equal(durable.lifeSavings,saved.lifeSavings);A.equal(a(durable).cash,a(saved).cash);return {offlineLiveAdvance:a(after).tick-a(first).tick,offlineQuotesExact:true,reloadedExactV5:true,saved:fullFinance(saved),durable:fullFinance(durable)};
  }});report.market={before,...n};return
 }

 if(tag==='expiry'||tag==='margin-reject'){
  const {f,previous}=await begin(prepared(391,100000,80));let s=await save(p),pair='USD/JPY',kind=tag==='expiry'?'limit':'stop',choice=tag==='expiry'?{target:1}:findPlan(s,pair,1,kind,28,120),c=reserve(s,pair,kind,1,choice.target,tag==='expiry'?20:240),r=await placed(f,c);
  if(tag==='margin-reject'){await f.locator('#amount').fill('100000');await f.locator('#pocket').selectOption('wallet');await confirm(f,'withdraw');await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.cash===0);A.ok(a(await save(p)).tick<choice.expected)}
  await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.pending===null,{},{timeout:130000});const d=await save(p),j=a(d).journal.at(-1);
  A.equal(j.kind,tag==='expiry'?'reserve-expire':'reserve-reject');A.equal(a(d).position,null);A.equal(j.order,r.d.id);if(tag==='expiry')A.equal(j.tick,r.d.expires);else A.equal(j.tick,choice.expected);report.market={terminal:j,reload:await finish(f,previous)};return
 }
 const options={
  'entry-limit':{pair:'USD/JPY',kind:'limit',side:1,exit:false},
  'entry-stop':{pair:'EUR/CHF',kind:'stop',side:-1,exit:false,gap:true},
  'exit-limit':{pair:'CAD/CHF',kind:'limit',side:-1,exit:true},
  'exit-stop':{pair:'GBP/JPY',kind:'stop',side:1,exit:true}
 }[tag];A.ok(options,'unknown market case '+tag);const {pair,kind,side,exit,gap}=options;
 let ss=prepared(gap?sd:391,900000,gap?3:80);if(exit)ss=go(E,ss,{type:'open',pair,side:-side,size:1000,lev:5});
 const {f,previous}=await begin(ss);
 if(tag==='entry-limit'){let s=await save(p),trial=await placed(f,reserve(s,pair,'limit',1,1,240));const q=await save(p);await tap(f,'reserveCancel',width);await f.locator('#confirm[open]').waitFor();await tap(f,'cancelOrder',width);await f.locator('#confirm').waitFor({state:'hidden'});A.equal(a(await save(p)).pending.id,trial.d.id);let changed=await placed(f,reserve(await save(p),pair,'limit',1,2,240));A.equal(changed.d.id,trial.d.id+1);await confirm(f,'reserveCancel');await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.pending===null);report.cancelModify={backLeftOriginal:true,newId:changed.d.id,oldId:trial.d.id,actualCancel:true}}
 let s=await save(p),choice;
 if(gap){const onset=T.createTape(sd,E.START).latestNews(E.START+117).onset;let q=s,min=price(s,pair,-1);while(a(q).tick<onset-1){q=tick(E,q);min=Math.min(min,price(q,pair,-1))}const n=tick(E,q),post=price(n,pair,-1);choice={target:Math.floor((min+post)/2),expected:onset};A.ok(choice.target<price(s,pair,-1)&&post<choice.target)}
 else choice=findPlan(s,pair,side,kind,18,200);
 const r=await placed(f,reserve(s,pair,kind,side,choice.target,240));A.equal(firstTrigger(r.s,r.d),choice.expected);
 await heldQuote(f,pair);const result=await filled(f,r,exit?'reserve-close':'reserve-open');if(gap)A.ok(result.j.opened.slippage>0);
 if(!exit){await confirm(f,'close');await p.waitForFunction(()=>__JUN_CORE.getSave().junTradeV1.position===null)}
 report.market={kind,exit,actual:result.j,gap:!!gap,zeroPreserved:Object.is(result.j.opened.slippage,-0)===false,reload:await finish(f,previous)};
};
