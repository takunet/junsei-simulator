'use strict';
/* Called by the formal game's existing synthetic Web/standalone runner.
   Unrun in this isolated phase. No clock modification, no injected market
   commands, no DOM/price replacement. Record whole browser context with
   recordVideo at native size; do not clip or speed up. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function({tag='live-loss',width,p,ctx,url,origin,funs,fixt,gameRoot,report,artifactDir}){
 const {save,tap,frame,confirm,seed,enter,mirrored,fullFinance,foreign,sameAssets}=funs;
 const E=require(gameRoot+'/on/src/jun-finance-lifecycle-engine.js'),T=require('./jun-market-tape-v1.js');
 const u=new URL(url);A.ok(['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&u.origin===origin,'local synthetic distribution only');
 A.ok(p.video(),'open browser context with recordVideo before any navigation');
 const sd=550,run='123456789012345678901234',pair='EUR/CHF',fund=120000,
       side=tag==='live-gain'?-1:1,qty=tag==='auto-lc'?10000:1000,
       lev=tag==='auto-lc'?25:5,start=E.START,tape=T.createTape(sd,start),
       initialNews=tape.latestNews(start+117);
 A.equal(initialNews.event,'snb15');const onset=initialNews.onset;
 const source=E.create({...structuredClone(fixt),walletYen:1500000,lifeSavings:220000,cashLedger:[]},sd,run),
 old={...source,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:Math.floor(Date.now()/1000)-1,lastSavedAt:1234567};
 // Initial untraded account with a known seed is the only chosen input;
 // the instrument never advances its clock, arms an event or sets positions.
 A.equal(old.junTradeV1.tick,start);A.equal(old.junTradeV1.position,null);
 const rows=[],phases=new Set(),sleep=x=>new Promise(r=>setTimeout(r,x)),
 fmt=(x,pair)=> (x/10**E.digits(pair)).toFixed(E.digits(pair)),yen=n=>'¥'+Math.round(n).toLocaleString('ja-JP'),signed=n=>(n>0?'+':'')+yen(n);
 const wall0=Date.now();await seed(p,old);const foreign0=await foreign(p);await enter(p,url);let f=await frame(p);
 A.equal(await f.locator('#armSNB').count(),0);
 // Observe native engine promotion on the first natural tick. Faster phone
 // input can precede that tick; legacy-compatible pre-first-tick orders stay valid.
 await p.waitForFunction(()=>{const a=__JUN_CORE.getSave().junTradeV1;return a?.v===6&&a.marketEpoch?.alg===2},{},{timeout:10000});
 const activation=await save(p);A.equal(activation.junTradeV1.seed,sd);A.equal(activation.junTradeV1.run,run);A.equal(activation.junTradeV1.marketEpoch.since,start);A.ok(activation.junTradeV1.tick>start&&activation.junTradeV1.tick<onset-9);A.equal(activation.junTradeV1.seq,0);A.equal(activation.junTradeV1.cash,0);A.equal(activation.junTradeV1.position,null);A.equal(activation.walletYen,old.walletYen);A.equal(activation.lifeSavings,old.lifeSavings);report.nativeActivation={naturalTick:activation.junTradeV1.tick,alg:activation.junTradeV1.marketEpoch.alg,since:start,seed:sd,run,seq:0};
 await f.locator('#pair').selectOption(pair);await f.locator('#amount').fill(String(fund));await confirm(f,'deposit');
 await p.waitForFunction(n=>__JUN_CORE.getSave().junTradeV1.cash===n,fund);
 await f.locator('#size').selectOption(String(qty));await f.locator('#lev').selectOption(String(lev));await confirm(f,side===1?'long':'short');
 await p.waitForFunction(x=>{const a=__JUN_CORE.getSave().junTradeV1;return a.position?.side===x.side&&a.position?.size===x.qty},{side,qty});const held=await save(p),pos=held.junTradeV1.position;
 A.ok(held.junTradeV1.tick<onset-9,'not enough natural pre-shock holding time');
 A.equal(held.walletYen,old.walletYen-fund);A.equal(held.lifeSavings,old.lifeSavings);A.equal(held.junTradeV1.marketEpoch.alg,2);A.equal(held.junTradeV1.marketEpoch.since,start);
 await tap(f,'jumpChart',width);
 const view=()=>f.evaluate(()=>{const t=id=>document.getElementById(id).textContent,
  rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width,height:r.height}},
  pnlNode=[...document.getElementById('stats').querySelectorAll('dt')].find(x=>x.textContent==='含み損益').nextElementSibling,pr=pnlNode.getBoundingClientRect(),stats=Object.fromEntries([...document.getElementById('stats').querySelectorAll('dt')].map(e=>[e.textContent,e.nextElementSibling.textContent]));
  return {pair:document.getElementById('pair').value,bid:t('bid'),ask:t('ask'),mid:t('last'),head:t('marketStripTitle'),tag:t('marketStripTag'),stats,
   news:rect('marketStrip'),plot:rect('chart'),profit:{top:pr.top,bottom:pr.bottom,width:pr.width,height:pr.height},viewport:innerHeight,documentWidth:document.documentElement.scrollWidth,width:innerWidth,
   indices:Array.from({length:8},(_,i)=>t('mIndexValue'+i)),status:t('status')}
 });
 let last=-1,recordStart=Date.now(),jumped=false;
 const deadline=Date.now()+120000;
 while(last<onset+47&&Date.now()<deadline){
  const x=await save(p),a=x.junTradeV1,draw=await view(),y=await save(p);if(a.rev!==y.junTradeV1.rev||a.tick===last){await sleep(120);continue}
  const m=E.forAccount(a),q=m.quote(sd,a.tick,pair,a.scenario),n=m.news(sd,a.tick),b=n.bulletin,mm=m.metrics(a),title=b&&b.tick>=n.published.tick?b.title:n.published.title;
  if(draw.pair!==pair||draw.bid!==fmt(q.bid,pair)||draw.ask!==fmt(q.ask,pair)||draw.mid!==fmt(q.mid,pair)||draw.head!==title||draw.stats['含み損益']!==signed(mm.unrealized)||draw.stats['累計確定損益']!==signed(a.realized)){await sleep(100);continue}
  A.ok(draw.documentWidth<=draw.width+1,'actual horizontal overflow');
  A.deepEqual(draw.indices,n.indices.map(x=>x.value.toFixed(2)+(x.unit==='%'?'%':'')));
  if(b?.event==='snb15')phases.add(b.phase);
  const r={t:a.tick,wall:Date.now(),rev:a.rev,quote:q,headline:draw.head,news:b?.event==='snb15'?b.phase:null,indices:n.indices,unrealized:mm.unrealized,realized:a.realized,position:a.position,cash:a.cash,debt:a.debt,ui:draw};
  rows.push(r);last=a.tick;
  // User-visible mobile P/L is lower on the page. Use the existing native
  // section link once after witnessing the shock, recording the whole scroll.
  if(width<800&&!jumped&&last>=onset+5){await f.locator('#jumpPosition').tap();jumped=true}
  await sleep(120)
 }
 const immediately=rows.find(x=>x.t===onset),before=rows.find(x=>x.t===onset-1);
 A.ok(immediately&&before&&before.position,'captured actual holding immediately before the exact natural event');
 A.ok(immediately.quote.mid<before.quote.mid*.96&&immediately.quote.ask-immediately.quote.bid>before.quote.ask-before.quote.bid);
 A.ok(immediately.headline.includes('スイス中銀')&&phases.size===4);A.ok(last>=onset+47);
 const elapsed=Date.now()-recordStart;A.ok(elapsed>=((last-rows[0].t)-2)*1000&&elapsed>=30000,'continuous natural market seconds');
 if(tag==='auto-lc'){A.equal(immediately.position,null);A.ok(immediately.realized<0&&immediately.debt>0)}
 else {A.ok(immediately.position);A.ok(side===1?immediately.unrealized<before.unrealized:immediately.unrealized>before.unrealized)}
 const shot=rows.find(x=>x.t===onset);A.ok(shot.ui.news.top>=0&&shot.ui.news.bottom<=shot.ui.viewport,'shock headline actually on screen');
 if(width>=1040)A.ok(shot.ui.profit.top>=0&&shot.ui.profit.bottom<=shot.ui.viewport,'profit panel reachable in same desktop viewport');
 if(width<800)A.ok(rows.some(x=>x.t>onset&&x.ui.profit.top>=0&&x.ui.profit.bottom<=x.ui.viewport),'profit shown after native mobile position jump');
 // Finish with a real decision, then leave the view and check persistent V5.
 let current=await save(p);if(current.junTradeV1.position){await confirm(f,'close');await p.waitForFunction(()=>!__JUN_CORE.getSave().junTradeV1.position);current=await save(p);const j=current.junTradeV1.journal.at(-1),at=E.forAccount(current.junTradeV1);A.equal(j.amount,at.pnl(sd,j.tick,pos,current.junTradeV1.scenario))}
 if(tag==='auto-lc')A.equal(current.junTradeV1.journal.filter(j=>j.kind==='cut').length,1);
 for(const r of rows){A.ok(r.wall>=wall0);A.ok(r.quote.bid<r.quote.ask)}
 await tap(p,'subViewBackBtn',width);const closedView=await save(p);A.equal(closedView.junTradeV1.seq,current.junTradeV1.seq);A.equal(closedView.junTradeV1.cash,current.junTradeV1.cash);A.equal(closedView.junTradeV1.debt,current.junTradeV1.debt);E.validate(closedView);let mirror;for(let k=0;k<80;k++){const z=await mirrored(p);if(z[0]&&z[0]===z[1]){mirror=JSON.parse(z[0]);break}await sleep(100)}
 A.ok(mirror,'V5 head has not mirrored');A.deepEqual(fullFinance(mirror),fullFinance(closedView));A.deepEqual(await foreign(p),foreign0);sameAssets(old,mirror);A.equal(mirror.version,5);
 const reportData={tag,width,syntheticFree:true,seed:sd,recordStartUTC:new Date(wall0).toISOString(),continuousReadMs:elapsed,phaseProof:[...phases],sourceOnset:onset,sequence:rows,settlement:current.junTradeV1.journal.at(-1),mirroredFinance:fullFinance(mirror),recordVideo:true,videoFinalization:'close context, obtain p.video().path(); verify unedited actual video block PTS span (optional ffprobe packet cross-check) and SHA256; neither shorten nor accelerate'};
 fs.writeFileSync(path.join(artifactDir,'market-continuous-'+tag+'-'+width+'.json'),JSON.stringify(reportData,null,2));
 report.marketContinuous={pass:true,seed:sd,onset,from:rows[0].t,to:last,elapsed,phases:[...phases],preAndShock:true,videoRecorded:true,requiresClosedContextPathAndSHA:true};
 return report.marketContinuous;
};
