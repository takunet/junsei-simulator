'use strict';const assert=require('node:assert/strict');
// Isolated Playwright diagnostic. Native drawing is recorded, never substituted.
module.exports=async function({p,ctx,url,funs,width,release,gameRoot,report,artifactDir}){
 const {save,tap,frame,confirm,seed,enter,mirrored,exactMirror,foreign,sameAssets,fullFinance}=funs,E=require(gameRoot+'/on/src/jun-finance-lifecycle-engine.js'),pause=ms=>new Promise(r=>setTimeout(r,ms));
 const pair=width===320?'USD/JPY':width===390?'EUR/USD':'GBP/JPY',side=width===390?-1:1,fmt=(v,p=pair)=>(v/10**E.digits(p)).toFixed(E.digits(p));
 await p.addInitScript(()=>{
  const P=CanvasRenderingContext2D.prototype,states=new WeakMap();const active=ctx=>ctx.canvas?.id==='chart';
  const state=ctx=>{let s=states.get(ctx);if(!s){s={labels:[],strokes:[],path:[]};states.set(ctx,s)}return s};
  const wrap=(name,handler)=>{const old=P[name];P[name]=function(...args){if(active(this))handler(this,args);return old.apply(this,args)}};
  wrap('clearRect',(ctx,args)=>{if(args[0]===0&&args[1]===0){states.set(ctx,{labels:[],strokes:[],path:[]})}});
  wrap('fillText',(ctx,[text,x,y,maxWidth])=>state(ctx).labels.push({text:String(text),x,y,maxWidth:maxWidth??null}));
  wrap('beginPath',ctx=>{state(ctx).path=[]});wrap('moveTo',(ctx,[x,y])=>{state(ctx).path.push([x,y])});wrap('lineTo',(ctx,[x,y])=>{state(ctx).path.push([x,y])});
  wrap('stroke',ctx=>{const s=state(ctx);s.strokes.push({dash:ctx.getLineDash(),points:s.path.slice()})});
  const trace=[];window.__railEvents=()=>trace.slice();window.__railClear=()=>{trace.length=0};
  for(const name of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','touchstart','touchend','touchcancel','click'])document.addEventListener(name,e=>{
   const id=e.target?.closest?.('#chart,#latest')?.id||e.target?.id||e.target?.tagName||null;trace.push({name,id,trusted:e.isTrusted,pointerType:e.pointerType??null,pointerId:e.pointerId??null,x:e.clientX??e.changedTouches?.[0]?.clientX??null,y:e.clientY??e.changedTouches?.[0]?.clientY??null,disabled:document.getElementById('latest')?.disabled??null,held:typeof e.pointerId==='number'?document.getElementById('chart')?.hasPointerCapture(e.pointerId):null});if(trace.length>256)trace.shift();
  },{capture:true,passive:true});
  window.__railRead=()=>{const C=document.getElementById('chart'),ctx=C?.getContext('2d');if(!ctx)return null;const labels=states.get(ctx)?.labels||[],strokes=states.get(ctx)?.strokes||[];return {labels,strokes,w:C.clientWidth,h:C.clientHeight,ohlc:document.getElementById('ohlc').textContent,last:document.getElementById('last').textContent,bid:document.getElementById('bid').textContent,ask:document.getElementById('ask').textContent,selected:document.getElementById('pair').value,tf:+document.getElementById('frame').value,history:!document.getElementById('latest').disabled}}
 });
 const rows=s=>s.labels.filter(x=>/(?:BID|ASK|ENTRY) /.test(x.text));
 const wicks=s=>s.strokes.filter(x=>x.dash.length===0&&x.points.length===2&&Math.abs(x.points[0][0]-x.points[1][0])<1e-8&&x.points[0][0]>6&&x.points[0][0]<s.w-(s.w<340?82:90));
 const read=async f=>{const s=await f.evaluate(()=>window.__railRead?.());assert(s);return s};
 const select=async(f,id,value)=>{await f.locator('#'+id).selectOption(String(value))};
 await seed(p);const unrelated=await foreign(p);await enter(p,url);const before=await save(p);
 let f=await frame(p);assert.equal((await save(p)).junTradeV1.cash,0);await select(f,'pair',pair);await f.locator('#amount').fill('30000');await confirm(f,'deposit');await p.waitForFunction(w=>__JUN_CORE.getSave().walletYen===w,before.walletYen-30000);await confirm(f,side===1?'long':'short');await p.waitForFunction(()=>!!__JUN_CORE.getSave().junTradeV1.position);
 const position=(await save(p)).junTradeV1.position;assert.equal(position.pair,pair);assert.equal(position.side,side);
 async function liveSample(){for(let i=0;i<35;i++){const a=(await save(p)).junTradeV1,s=await read(f),b=(await save(p)).junTradeV1;if(a.tick===b.tick&&a.rev===b.rev&&s.selected===pair&&!s.history){const q=E.quote(a.seed,a.tick,pair);if(s.bid===fmt(q.bid)&&s.ask===fmt(q.ask)&&s.last===fmt(q.mid))return {a,s,q}}await pause(35)}throw Error('Could not observe the same rendered and authoritative market generation')}
 async function chartCheck(tf){await select(f,'frame',tf);const {a,s,q}=await liveSample();assert.equal(s.tf,tf);const n=wicks(s).length,expected=E.candles(a.seed,pair,a.tick,tf,n);assert(n>=12&&n<=110);assert(s.w>40);const last=expected.at(-1);const four='始 '+fmt(last.open)+'　高 '+fmt(last.high)+'　安 '+fmt(last.low)+'　終 '+fmt(last.close);assert(s.ohlc.endsWith(four),JSON.stringify({shown:s.ohlc,expected:four}));const w=s.w,h=s.h,right=w-(w<340?82:90);let min=Math.min(...expected.map(r=>r.low)),max=Math.max(...expected.map(r=>r.high)),r=Math.max(max-min,20);min-=Math.ceil(r*.09);max+=Math.ceil(r*.09);const y=v=>12+(max-v)*(h-36)/(max-min);const marks=[['BID',q.bid],['ASK',q.ask],['ENTRY',a.position.entry]],labels=rows(s),dashes=s.strokes.filter(x=>x.dash.join(',')==='4,3');assert.equal(labels.length,3);let lines=0;
  for(const [p,v]of marks){const yy=y(v),edge=yy<12?'↑ ':yy>h-24?'↓ ':'';const label=labels.find(l=>l.text===edge+p+' '+fmt(v));assert(label,JSON.stringify({p,v,labels}));assert(label.x>=right&&label.x+label.maxWidth<=w);if(!edge){assert(dashes.some(x=>x.points.length===2&&Math.abs(x.points[0][1]-yy)<1e-6&&Math.abs(x.points[1][1]-yy)<1e-6));lines++}}
  const ys=labels.map(l=>l.y).sort((a,b)=>a-b);for(let i=1;i<ys.length;i++)assert(ys[i]-ys[i-1]>=19-1e-6);assert.equal(dashes.length,lines);return {tf,n,labels:labels.map(l=>[l.text,l.y]),actualLines:lines,ohlc:s.ohlc,authoritativeTick:a.tick}
 }
 const checks=[];for(const tf of [1,5,15,30,60])checks.push(await chartCheck(tf));report.fiveTimeframes=checks;
 await select(f,'frame',5);const zoomBefore=wicks((await liveSample()).s).length;
 await f.locator('#chart').scrollIntoViewIfNeeded();const bb=await f.locator('#chart').boundingBox();assert(bb&&bb.width>80&&bb.height>100);
 let cdp=null;await f.evaluate(()=>window.__railClear());
 if(width<600){
  cdp=await ctx.newCDPSession(p);const x=bb.x+bb.width*.40,y=bb.y+bb.height*.53;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-19,y,id:1},{x:x+19,y,id:2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-36,y,id:1},{x:x+36,y,id:2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }else{await p.mouse.move(bb.x+bb.width*.40,bb.y+bb.height*.53);await p.mouse.wheel(0,-120)}
 const zoomAfter=wicks((await liveSample()).s).length;assert(zoomAfter<zoomBefore,'native pinch/wheel must show fewer candles');report.zoom={before:zoomBefore,after:zoomAfter};
 if(width<600){
  const x=bb.x+bb.width*.22,y=bb.y+bb.height*.55;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  for(let i=1;i<=4;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+bb.width*.42*i/4,y,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }else{await p.mouse.move(bb.x+bb.width*.22,bb.y+bb.height*.55);await p.mouse.down();await p.mouse.move(bb.x+bb.width*.64,bb.y+bb.height*.55,{steps:5});await p.mouse.up()}
 await f.waitForFunction(()=>!document.getElementById('latest').disabled);const historical=await read(f);assert.deepEqual(rows(historical).map(l=>l.text.match(/ENTRY|ASK|BID/)[0]),['ENTRY']);report.historical=rows(historical).map(l=>l.text);report.gestureEvents=await f.evaluate(()=>window.__railEvents());const latest=f.locator('#latest');await latest.scrollIntoViewIfNeeded();const hit=await latest.evaluate(el=>{const b=el.getBoundingClientRect();return {id:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')?.id,disabled:el.disabled,rect:[b.x,b.y,b.width,b.height]}});report.latestHit=hit;assert.equal(hit.id,'latest');assert.equal(hit.disabled,false);await f.evaluate(()=>window.__railClear());try{
  if(cdp){const b=await latest.boundingBox();assert(b);const x=b.x+b.width/2,y=b.y+b.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:7}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else await tap(f,'latest',width);
  await f.waitForFunction(()=>document.getElementById('latest').disabled,undefined,{timeout:3000});
  const delivered=await f.evaluate(()=>window.__railEvents());assert(delivered.some(e=>e.id==='latest'&&e.name==='click'&&e.trusted),'native trusted latest click required');
 }finally{report.latestEvents=await f.evaluate(()=>window.__railEvents());report.latestDisabled=await latest.isDisabled();if(cdp)await cdp.detach()}
 
 const another=E.PAIRS.find(p=>p!==pair);await select(f,'pair',another);assert(!rows(await read(f)).some(l=>l.text.includes('ENTRY')));await select(f,'pair',pair);await liveSample();
 if(artifactDir)await f.locator('#chart').screenshot({path:require('node:path').join(artifactDir,'rail-'+width+'-'+release+'.png'),animations:'disabled'});
 // The pre-existing confirmation is the execution-side price, not chart MID.
 const priorTicket=(await save(p)).junTradeV1;await tap(f,'close',width);await f.locator('#confirm[open]').waitFor();
 const detail=await f.locator('#detail').innerText();assert(detail.includes(pair));assert(detail.includes(side===1?'買い':'売り'));assert.match(detail,/評価損益/);const laterTicket=(await save(p)).junTradeV1;let correctSide=false;for(let t=Math.max(E.START,priorTicket.tick-1);t<=laterTicket.tick;t++){const quote=E.quote(priorTicket.seed,t,pair),price=side===1?quote.bid:quote.ask;if(detail.includes(fmt(price)+' で決済')){correctSide=true;break}}assert(correctSide,'quote-side close preview must use BID for long, ASK for short');for(let i=0;i<12&&await f.locator('#confirm').isVisible();i++)await tap(f,'approve',width);
 await p.waitForFunction(()=>!__JUN_CORE.getSave().junTradeV1.position);
 const a=await save(p),j=a.junTradeV1.journal.at(-1);assert.equal(j.kind,'close');assert.equal(j.order,position.order);assert.equal(j.amount,E.pnl(a.junTradeV1.seed,j.tick,position));assert.equal(a.junTradeV1.cash,30000+j.amount);assert.equal(a.junTradeV1.journal.filter(x=>x.kind==='close').length,1);
 await f.locator('#amount').fill('1000');await confirm(f,'withdraw');await p.waitForFunction(w=>__JUN_CORE.getSave().walletYen===w,before.walletYen-29000);await tap(p,'subViewBackBtn',390);let both;for(let i=0;i<60;i++){both=await mirrored(p);if(both[0]&&both[0]===both[1])break;await pause(50)}const durable=exactMirror(...both);assert.equal(durable.junTradeV1.journal.at(-1).kind,'withdraw');sameAssets(before,durable);await enter(p,url);const restored=await save(p);assert.deepEqual(fullFinance(restored),fullFinance(durable));assert.deepEqual(await foreign(p),unrelated);
 report.evidence={width,release,pair,side,checks,correctSidePreview:true,zoomBefore,zoomAfter,historicalLabels:rows(historical).map(x=>x.text),confirmation:detail,closedOnce:true,pnl:j.amount,sharedHeadAndIDB:true,unrelatedUnchanged:true};
}
