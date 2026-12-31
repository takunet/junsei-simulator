'use strict';
// Isolated product/browser test only. This module does not join production.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib'),crypto=require('node:crypto');
const N=require('./natural.cjs'),G=require('./v5.cjs'),Exit=require('./exit-contract.cjs');
const cfg=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),scope=process.argv[3];A.equal(scope,'paid','R4 single supplement only');const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const builds={};
for(const side of ['old','next']){
 const p=cfg[side],dir=path.resolve(p.web),single=fs.readFileSync(p.single),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),m=JSON.parse(raw);A.equal(sha(single),m.offlineSha256);A.equal(sha(single),p.singleSHA);A.equal(sha(raw),p.manifestSHA);
 const allow=new Map(Object.entries({...m.generated,...m.staticFiles}));allow.set('web-manifest.json',{bytes:raw.length,sha256:sha(raw)});A.equal(allow.size,46);
 for(const [n,e] of allow){const q=path.resolve(dir,n);A.ok(q.startsWith(dir+path.sep));const b=fs.readFileSync(q);A.equal(b.length,e.bytes);A.equal(sha(b),e.sha256);}
 const rt=[...allow.keys()].filter(n=>n.includes('/runtime-'));A.equal(rt.length,1);A.equal(sha(fs.readFileSync(path.join(dir,rt[0]))),p.runtimeSHA);
 const S=path.resolve(p.sourcePath);builds[side]={dir,single,allow,m,engine:require(path.join(S,'jun-finance-lifecycle-engine.js')),writer:require(path.join(S,'free-save-gate.js')),financeHost:require(path.join(S,'v5-finance-host.js')),rt:rt[0]};
}
A.notEqual(cfg.old.runtimeSHA,cfg.next.runtimeSHA);A.deepEqual(builds.old.m.cardPack,builds.next.m.cardPack);
const out=path.resolve(cfg.out,scope);fs.mkdirSync(out,{recursive:true});
const report={scope,start:new Date().toISOString(),base:cfg.base,productTree:cfg.productTree,naturalUntouched:true,rows:[],failures:[],status:'RUNNING'};
let total=0;function save(n,b){A.match(n,/^[a-zA-Z0-9._-]+$/);A.ok(!fs.existsSync(path.join(out,n)));A.ok(total+b.length<58*1024*1024,'raw cap - originals retained');fs.writeFileSync(path.join(out,n),b,{flag:'wx'});total+=b.length;return {name:n,bytes:b.length,sha256:sha(b)};}
function raw(n,v){return save(n+'.json.gz',zlib.gzipSync(Buffer.from(JSON.stringify(v))))}
function persist(){const f=path.join(out,'report.json');fs.writeFileSync(f+'.tmp',JSON.stringify(report,null,1));fs.renameSync(f+'.tmp',f)}
const denied=[];
let origin='';
const mime=n=>({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json','.bin':'application/octet-stream','.webp':'image/webp','.mp3':'audio/mpeg'})[path.extname(n)]||'application/octet-stream';
const server=http.createServer((req,res)=>{
 try{const u=new URL(req.url,origin);if(u.origin!==origin){denied.push({method:req.method,url:u.origin});res.writeHead(403);return res.end('blocked')}
 const p=u.pathname;
 if(p==='/__qa-seed/'||p==='/__qa-network-fence/'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});return res.end('<!doctype html><title>Isolated layout test</title>')}
 if(p==='/__qa-network-fence/sw.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});return res.end("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('message',e=>{e.waitUntil(fetch(e.data.url,{mode:'no-cors',cache:'no-store'}).then(r=>e.ports[0].postMessage({type:r.type,status:r.status}),err=>e.ports[0].postMessage({error:String(err)})))});")}
 const m=p.match(/^\/(old|next)\/(single|web)\/junsei-simulator\/(.*)$/);if(!m){res.writeHead(404);return res.end()}
 const b=builds[m[1]],name=m[3]||'index.html';
 if(m[2]==='single'){if(name!=='index.html'){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});return res.end(b.single)}
 if(!b.allow.has(name)){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});fs.createReadStream(path.join(b.dir,name)).pipe(res);
 }catch(e){res.writeHead(500);res.end('local host error')}
});server.on('connect',(req,socket)=>{denied.push({method:'CONNECT',url:'foreign tunnel'});socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')});
const isLocalUrl=u=>{const q=new URL(u);return q.origin===origin||q.protocol==='data:'||q.protocol==='blob:'&&q.origin===origin};
const widths=[{id:'320',w:320,h:568,touch:true},{id:'360',w:360,h:640,touch:true},{id:'390',w:390,h:844,touch:true},{id:'pc',w:1365,h:768,touch:false}];
async function open(browser,side,form,c){
 const b=builds[side],context=await browser.newContext({viewport:{width:c.w,height:c.h},hasTouch:c.touch,isMobile:c.touch,locale:'ja-JP',reducedMotion:c.w===320?'reduce':'no-preference',serviceWorkers:'allow'}),page=await context.newPage();page.setDefaultTimeout(16000);
 const errors=[],foreign=[],blocked=[],since=denied.length;
 page.on('pageerror',e=>errors.push(String(e)));page.on('crash',()=>errors.push('renderer crash'));context.on('request',r=>{if(!isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin)});
 await context.route('**/*',async route=>{const r=route.request();if(isLocalUrl(r.url())||r.serviceWorker?.())await route.continue();else{blocked.push(new URL(r.url()).origin);await route.abort('blockedbyclient')}});
 const click=async sel=>{const l=page.locator(sel);await l.waitFor({state:'visible'});A.equal(await l.count(),1,sel);A.ok(await l.isEnabled(),sel+' disabled');await(c.touch?l.tap():l.click())};
 const r={page,context,click,errors,foreign,blocked,assertClean(){A.deepEqual(errors,[]);A.deepEqual(foreign,[]);A.deepEqual(blocked,[]);A.equal(denied.length,since)}};
 try{
  const fixture=N.makeSeed(b.engine,b.writer,b.financeHost);const installed=await N.seed(page,origin,fixture,b.writer,b.financeHost,b.engine);r.inert=installed.inert;r.seedProof=installed.proof;
  await page.goto(origin+'/'+side+'/'+form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__JUN_CORE||[...document.body.children].some(n=>getComputedStyle(n).zIndex==='2147483647'&&n.querySelector('h2')),null,{timeout:20000});
  const loaded=await G.snap(page);A.equal(loaded.freeSaveHeadVersion,1);A.equal(loaded.walletYen,fixture.head.walletYen);A.deepEqual(b.financeHost.validateIntegrated(b.engine,loaded),fixture.head.junTradeV1);
  await click('#titleContinueBtn');
  for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await page.locator('#'+id).isVisible())await click('#'+id);
  if(await page.locator('#rpgSubView.open').isVisible())await click('#subViewBackBtn');
  if(await page.locator('#navWarpBtn').isVisible()){
   await click('#navWarpBtn');await click('#locCenter');
  }else{
   await click('#omFallbackMapBtn');await click('.om-index [data-place=locCenter]');await click('.om-route');
  }
  await click('[data-tab="smart"]');
  await page.locator('#gcSbStart').waitFor({state:'visible'});
  const canvas=page.locator('#centerCanvas');await canvas.waitFor({state:'visible'});
  const ui=await page.evaluate(()=>{const el=document.querySelector('#centerCanvas'),b=el.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,canvas:[el.width,el.height],doc:document.documentElement.scrollWidth,viewport:[innerWidth,innerHeight]}});
  A.ok(ui.x>=-1&&ui.x+ui.w<=c.w+1&&ui.doc<=c.w+1);A.ok(Math.abs(ui.w/ui.h-1.2)<.015,'board display aspect')
  r.ui=ui;return r;
 }catch(e){e.qaContext=r;throw e;}
}
async function control(r,sel){
 const l=r.page.locator(sel);await l.scrollIntoViewIfNeeded();const v=await l.evaluate(e=>{const a=e.getBoundingClientRect();const hit=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return {x:a.x,y:a.y,w:a.width,h:a.height,hit:!!hit&&e.contains(hit),visible:e.checkVisibility(),viewport:[innerWidth,innerHeight]}});A.ok(v.visible&&v.w>=43.99&&v.h>=43.99&&v.hit,sel+' touch geometry');A.ok(v.x>=-1&&v.x+v.w<=v.viewport[0]+1);return v;
}
function financeSame(before,after,engine,host){A.equal(after.walletYen,before.walletYen);A.deepEqual(after.junTradeV1,before.junTradeV1);A.deepEqual(host.validateIntegrated(engine,after),host.validateIntegrated(engine,before));A.equal(after.lifeSavings,before.lifeSavings);}
const medals=s=>s.rpg.medals;
async function fps(r,c){
 // No canvas interception or product state mutation during measurement.
 const p=r.page;await p.locator('#centerCanvas').scrollIntoViewIfNeeded();
 await p.waitForTimeout(300);
 const v=await p.evaluate(async()=>{const samples=[],tasks=[],start=performance.now();let observer=null;
 try{observer=new PerformanceObserver(l=>{for(const x of l.getEntries())tasks.push({start:x.startTime,duration:x.duration});});observer.observe({type:'longtask',buffered:false});}catch{}
 await new Promise(resolve=>{let last=null;function frame(now){if(last!==null)samples.push(now-last);last=now;if(now-start>=30000)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});observer?.disconnect();return {samples,tasks,elapsed:performance.now()-start,visible:document.visibilityState};});
 A.ok(v.elapsed>=30000&&v.visible==='visible');const s=v.samples.slice().sort((a,b)=>a-b);const total=s.reduce((a,v)=>a+v,0),f=s.length*1000/total,p95=s[Math.floor((s.length-1)*.95)];
 A.ok(Number.isFinite(f)&&Number.isFinite(p95)&&f>=30,'30fps minimum not observed');return {...v,fps:f,p95Ms:p95,width:c.w};
}
async function inputProbe(r){
 await r.page.evaluate(()=>{
  const events=[],types=['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','touchstart','touchend','touchcancel','click','keydown','keyup'];let overflow=false;
  const handlers=[];
  for(const type of types)for(const phase of ['capture','bubble']){
   const f=e=>{
    const button=document.getElementById('gcSbLaunch'),spring=document.getElementById('gcSpring');
    if(!button)return;const touch=e.changedTouches?.[0],x=touch?.clientX??e.clientX??null,y=touch?.clientY??e.clientY??null,id=e.pointerId??null;
    if(events.length>=2400){overflow=true;return;}
    const hit=x!==null&&y!==null?document.elementFromPoint(x,y):null,rect=button.getBoundingClientRect();
    events.push({type,phase,t:performance.now(),target:e.target?.id||e.target?.tagName,launchTarget:button.contains(e.target),springTarget:!!spring?.contains(e.target),pointerId:id,pointerType:e.pointerType??null,isPrimary:e.isPrimary??null,detail:e.detail??null,button:e.button??null,defaultPrevented:e.defaultPrevented,trusted:e.isTrusted,x,y,hit:hit?.id||hit?.tagName||null,hitLaunch:!!hit&&button.contains(hit),captured:id!==null&&button.hasPointerCapture(id),disabled:button.disabled,launch:button.textContent,rect:{x:rect.x,y:rect.y,w:rect.width,h:rect.height},key:e.key??null,sourceTouch:e.sourceCapabilities?.firesTouchEvents??null});};
   document.addEventListener(type,f,{capture:phase==='capture',passive:true});handlers.push([type,f,phase==='capture']);
  }
  window.__qaInputEvents=()=>({events:structuredClone(events),overflow});
  window.__qaInputRestore=()=>{for(const [type,f,c]of handlers)document.removeEventListener(type,f,c);delete window.__qaInputEvents;delete window.__qaInputRestore;};
 });
}
async function paid(r,side,form,c,b,cap){
 const p=r.page,trace={ui:r.ui,controls:{}};r.trace=trace;
 for(const id of ['gcPower','gcSpring','gcSbStart'])trace.controls[id]=await control(r,'#'+id);
 trace.beforeBuy=await G.snap(p);A.ok(Number.isSafeInteger(medals(trace.beforeBuy)));
 if(medals(trace.beforeBuy)<20){await r.click('#gcBuy');trace.afterBuy=await G.snap(p);A.equal(medals(trace.afterBuy),medals(trace.beforeBuy)+100);A.equal(trace.afterBuy.walletYen,trace.beforeBuy.walletYen-1000);A.deepEqual(trace.afterBuy.junTradeV1,trace.beforeBuy.junTradeV1);}
 trace.before=await G.snap(p);A.ok(medals(trace.before)>=20);
 await p.locator('#centerCanvas').scrollIntoViewIfNeeded();
 await cap('idle');
 // Real R3 FPS3 previously verified and separately preserved; no repeated idle observation.
 await p.evaluate(kind=>{
  const g=window.__JUN_CORE.sfx,proto=CanvasRenderingContext2D.prototype;
  const orig={fill:proto.fillText,arc:proto.arc,img:proto.drawImage,bell:g.smartPocketBell,tone:g.tone};
  const q={paidBells:0,launchTones:0,landTones:0,status:[],frames:[],active:false,balls:[],lit:[],lastScore:null,overflow:false};
  const add=(a,v)=>{if(a.length>=6000){q.overflow=true;return;}a.push(v)};
  const ctx=x=>x.canvas?.id==='centerCanvas';
  g.smartPocketBell=function(...a){q.paidBells++;return orig.bell?.apply(this,a);};
  g.tone=function(f,...a){if(f===180&&a[0]===.075)q.launchTones++;if(f>=754&&f<=1069&&a[0]===.046)q.landTones++;return orig.tone?.call(this,f,...a);};
  proto.fillText=function(...a){const v=orig.fill.apply(this,a);if(!ctx(this))return v;
   if(typeof a[0]==='string'&&/^残り\s*\d+\s*球/.test(a[0])){
    if(q.active)add(q.frames,{t:performance.now(),label:q.lastScore,balls:q.balls,lit:q.lit});
    q.active=true;q.lastScore=a[0];q.balls=[];q.lit=[];
   }else if(/^(5|10|30|100)$/.test(String(a[0]))&&['#652012','#37291f'].includes(this.fillStyle))add(q.lit,Number(a[0]));
   return v;
  };
  proto.arc=function(...a){const v=orig.arc.apply(this,a);if(kind==='old'&&ctx(this)&&q.active&&a[2]===8.5)add(q.balls,{x:a[0],y:a[1],shadowPair:true});return v;};
  proto.drawImage=function(...a){const v=orig.img.apply(this,a);if(kind==='next'&&ctx(this)&&q.active&&a.length===5&&a[0].width===48&&a[0].height===48&&a[3]===24&&a[4]===24)add(q.balls,{x:a[1]+12,y:a[2]+12});return v;};
  const node=document.querySelector('#gcMsg');let prev=node.textContent;const ob=new MutationObserver(()=>{const cur=node.textContent;if(cur!==prev){prev=cur;add(q.status,{t:performance.now(),text:cur})}});ob.observe(node,{childList:true,characterData:true,subtree:true});
  window.__qaSmartTrace=()=>structuredClone(q);
  window.__qaSmartRestore=()=>{ob.disconnect();g.smartPocketBell=orig.bell;g.tone=orig.tone;proto.fillText=orig.fill;proto.arc=orig.arc;proto.drawImage=orig.img;delete window.__qaSmartRestore;delete window.__qaSmartTrace;};
 },side);
 await r.click('#gcSbStart');
 await inputProbe(r);
 trace.afterStart=await G.snap(p);A.equal(medals(trace.afterStart),medals(trace.before)-20);financeSame(trace.before,trace.afterStart,b.engine,b.financeHost);
 trace.controls.gcSbLaunch=await control(r,'#gcSbLaunch');
 const rail=p.locator('#gcSpring');await rail.scrollIntoViewIfNeeded();const box=await rail.boundingBox();
 const cd=await r.context.newCDPSession(p);
 const drag=async(cancel)=>{
  await rail.scrollIntoViewIfNeeded();const b=await rail.boundingBox(),x=b.x+18,y=b.y+b.height/2,dx=b.width-40;
  if(c.touch){
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y}]});await cd.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y,{steps:8});
   if(cancel)await p.mouse.move(x,y,{steps:5});
   await p.mouse.up();
  }
 };
 // Candidate button cancellation and movement use physical input events only.
 if(scope==='paid'){
  const btn=p.locator('#gcSbLaunch');await btn.scrollIntoViewIfNeeded();const clickRect=await control(r,'#gcSbLaunch'),point={x:clickRect.x+clickRect.w/2,y:clickRect.y+clickRect.h/2};
  if(c.touch){
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await p.waitForTimeout(90);await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForTimeout(420);
   A.equal(await p.evaluate(()=>window.__qaSmartTrace().launchTones),0,'touchcancel must not launch');
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await p.waitForTimeout(85);await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+22,y:point.y}]});await p.waitForTimeout(85);await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await p.mouse.move(point.x,point.y);await p.mouse.down();await p.mouse.move(point.x+22,point.y,{steps:4});await p.mouse.move(point.x,point.y,{steps:4});await p.mouse.up();
  }
  await p.waitForTimeout(420);A.equal(await p.evaluate(()=>window.__qaSmartTrace().launchTones),0,'movement must not launch');A.match(await btn.textContent(),/残10/);
  await rail.scrollIntoViewIfNeeded();
 }
 // PC spring cancellation by return-to-zero; touch uses native cancellation.
 await drag(true);A.match(await p.locator('#gcSbLaunch').textContent(),/残10/);A.equal(await p.locator('#gcPower').inputValue(),'62');
 await drag(false);A.match(await p.locator('#gcSbLaunch').textContent(),/残9/);A.equal(await p.locator('#gcPower').inputValue(),'100');
 await cap('first-ball');
 trace.taps=[];
 // Exactly one controlled native touch start/end per remaining ball, at a
 // human interval. Verify each shot by its actual launch-audio call and UI.
 // If one native input does not fire, fail immediately; never retry or inject.
 await p.waitForTimeout(420);
 A.equal(await p.evaluate(()=>window.__qaSmartTrace().launchTones),1,'first real drag did not launch exactly once');
 if(scope==='witness'){
  const l=p.locator('#gcSbLaunch');await l.scrollIntoViewIfNeeded();await p.waitForTimeout(120);
  const t=await control(r,'#gcSbLaunch'),point={x:t.x+t.w/2,y:t.y+t.h/2},begin=await p.evaluate(()=>performance.now());
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await p.waitForTimeout(85);await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(3100);
  trace.witness={point,begin,afterCount:await p.evaluate(()=>window.__qaSmartTrace().launchTones),afterText:await l.textContent()};
  trace.inputEvents=await p.evaluate(()=>window.__qaInputEvents());A.equal(trace.inputEvents.overflow,false);A.ok(trace.inputEvents.events.some(e=>e.t>=begin-5&&['touchstart','pointerdown','click'].includes(e.type)),'native event sequence absent');
  trace.observer=await p.evaluate(()=>window.__qaSmartTrace());await p.evaluate(()=>{window.__qaSmartRestore();window.__qaInputRestore()});
  A.ok([1,2].includes(trace.witness.afterCount),'witness duplicated input');await cap('witness-result');return trace;
 }
 for(let i=0;i<9;i++){
  const l=p.locator('#gcSbLaunch');await l.scrollIntoViewIfNeeded();await p.waitForTimeout(120);
  const beforeText=await l.textContent(),beforeCount=await p.evaluate(()=>window.__qaSmartTrace().launchTones);
  A.match(beforeText,new RegExp('残'+(9-i)+'\\)'));A.equal(beforeCount,1+i);
  const target=await control(r,'#gcSbLaunch'),point={x:target.x+target.w/2,y:target.y+target.h/2};
  const record={ordinal:i+2,beforeText,beforeCount,point,downAt:await p.evaluate(()=>performance.now())};trace.taps.push(record);
  if(c.touch){
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await p.waitForTimeout(i===0?620:85);
   if(i===0)A.equal(await p.evaluate(()=>window.__qaSmartTrace().launchTones),beforeCount,'long press must not fire before release');
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else if(i<2){
   await p.mouse.move(point.x,point.y);await p.mouse.down();await p.waitForTimeout(i===0?620:85);
   if(i===0)A.equal(await p.evaluate(()=>window.__qaSmartTrace().launchTones),beforeCount,'mouse hold fired prematurely');await p.mouse.up();
  }else await l.press('Enter');
  record.upAt=await p.evaluate(()=>performance.now());
  await p.waitForFunction(w=>window.__qaSmartTrace().launchTones===w,2+i,{timeout:3000,polling:50});
  record.afterCount=await p.evaluate(()=>window.__qaSmartTrace().launchTones);record.afterText=await l.textContent();
  if(i<8)A.match(record.afterText,new RegExp('残'+(8-i)+'\\)'));else A.ok(/集計中|残0/.test(record.afterText)&&await l.isDisabled(),'last launch not accounted');
  A.equal(record.afterCount,beforeCount+1);
  await p.waitForTimeout(420);
 }
 A.equal(trace.taps.length,9);A.equal(await p.evaluate(()=>window.__qaSmartTrace().launchTones),10);
 await p.waitForFunction(()=>!document.querySelector('#gcSbStart').disabled,null,{timeout:18000});
 const result=await p.locator('#gcMsg').textContent(),m=result.match(/終了\s*(\d+)点\s*→\s*\+(\d+)メダル/);A.ok(m,result);
 trace.result={text:result,score:Number(m[1]),payout:Number(m[2])};A.equal(trace.result.payout,Math.floor(trace.result.score/12));
 trace.immediate=await G.snap(p);A.equal(medals(trace.immediate),medals(trace.before)-20+trace.result.payout);financeSame(trace.before,trace.immediate,b.engine,b.financeHost);
 await p.waitForTimeout(1100);trace.after=await G.snap(p);A.equal(medals(trace.after),medals(trace.immediate),'late duplicate payout');financeSame(trace.before,trace.after,b.engine,b.financeHost);
 trace.observer=await p.evaluate(()=>window.__qaSmartTrace());trace.inputEvents=await p.evaluate(()=>window.__qaInputEvents());await p.evaluate(()=>{window.__qaSmartRestore();window.__qaInputRestore()});A.equal(trace.observer.overflow,false);A.equal(trace.inputEvents.overflow,false);A.equal(trace.observer.paidBells,10);A.equal(trace.observer.launchTones,10);
 for(const [i,t]of trace.taps.entries()){
  const events=trace.inputEvents.events.filter(e=>e.t>=t.downAt-4&&e.t<=t.upAt+300&&e.launchTarget&&e.trusted);
  if(c.touch||i<2){const down=events.find(e=>e.type==='pointerdown'&&e.phase==='capture'),up=events.find(e=>e.type==='pointerup'&&e.phase==='capture'&&e.pointerId===down?.pointerId);A.ok(down&&up&&up.captured&&!down.disabled,'actual same primary pointer capture/release absent');}
  else A.ok(events.some(e=>e.type==='click'&&e.detail===0),'native keyboard click missing');
 }
 const nonempty=trace.observer.frames.filter(f=>f.balls.length>0);A.ok(nonempty.length>2,'native ball frames absent');const clean=nonempty.flatMap(f=>side==='old'?f.balls.filter((_,i)=>i%2===1):f.balls);
 A.ok(clean.length>2&&clean.every(v=>v.x>=-10&&v.x<=346&&v.y>=-30&&v.y<=290),'actual painted native ball bounds');
 A.ok(trace.observer.frames.some(f=>f.lit.length),'no actual painted gate highlight');await p.locator('#centerCanvas').scrollIntoViewIfNeeded();await cap('result');
 await r.click('#subViewBackBtn');
 const final=await G.snap(p);trace.final=final;A.equal(medals(final),medals(trace.after));
 // Play already settled with exact wallet unchanged. The separate native
 // close advances one slot; validate its actual diary and exact ledger only.
 trace.exitEvent=Exit.verifyExit(trace.after,final);
 A.deepEqual(b.financeHost.validateIntegrated(b.engine,trace.after),b.financeHost.validateIntegrated(b.engine,final));
 trace.save=await G.strictSave(p,'paid-final',final,r.inert);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.__JUN_CORE);
 const restored=await G.snap(p);A.deepEqual(restored,final,'entire canonical V5 body reload');financeSame(final,restored,b.engine,b.financeHost);trace.reloaded=restored;
 trace.reloadedSave=await G.strictSave(p,'paid-reload',restored,r.inert);
 return trace;
}
async function free(r,side,c,b,cap){
 const p=r.page,trace={ui:r.ui,controls:{}};r.trace=trace;
 trace.before=await G.snap(p);trace.beforeCanonical=await G.strictSave(p,'free-before',trace.before,r.inert);trace.beforeMirrors=await G.persisted(p);
 await r.click('#gcSmartTrial');await r.click('#bellFree');
 const canvas=p.locator('#bellBoard');await canvas.scrollIntoViewIfNeeded();await cap('free-board');
 trace.controls.bellShoot=await control(r,'#bellShoot');trace.controls.bellDeposit=await control(r,'#bellDeposit');trace.controls.bellFinish=await control(r,'#bellFinish');
 const shot=p.locator('#bellShoot');await p.evaluate(()=>{
  const g=window.__JUN_CORE.sfx,old=g.smartPocketBell,tone=g.tone,q={bells:0,returns:0,levels:[],hits:[]},held=document.querySelector('#bellLeft'),status=document.querySelector('#bellStatus');
  g.smartPocketBell=function(...a){q.bells++;return old?.apply(this,a);};g.tone=function(f,...a){if(f===1030&&a[0]===.054)q.returns++;return tone?.call(this,f,...a);};
  let prev;const obs=new MutationObserver(()=>{const t=status.textContent,m=t.match(/入賞！ ([23])球/);if(m&&t!==prev)q.hits.push([Number(m[1]),Number(held.textContent)]);prev=t;});obs.observe(status,{childList:true,characterData:true,subtree:true});
  const count=new MutationObserver(()=>q.levels.push(Number(held.textContent)));count.observe(held,{childList:true,characterData:true,subtree:true});
  window.__qaFree=()=>structuredClone(q);window.__qaFreeRestore=()=>{obs.disconnect();count.disconnect();g.smartPocketBell=old;g.tone=tone;delete window.__qaFree;delete window.__qaFreeRestore;};
 });
 const cd=c.touch?await r.context.newCDPSession(p):null;let n=0,evidence;
 for(const hold of [210,380,490,640,240,790,320,420,500,600,700,760]){
  await p.waitForFunction(()=>document.querySelector('#bellShoot').getAttribute('aria-disabled')==='false');await shot.scrollIntoViewIfNeeded();
  if(cd){const a=await shot.boundingBox(),point={x:a.x+a.width/2,y:a.y+a.height/2};await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await p.waitForTimeout(hold);await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await shot.focus();await p.keyboard.down('Space');await p.waitForTimeout(hold);await p.keyboard.up('Space');}
  n++;await p.waitForTimeout(2650);evidence=await p.evaluate(()=>window.__qaFree());if(evidence.bells)break;
 }
 A.ok(evidence.bells>=1,'no physical hit observed');A.ok(evidence.levels.every((v,i,a)=>i===0||Math.abs(v-a[i-1])===1),'natural return did not step one ball at a time');
 const left=Number(await p.locator('#bellLeft').textContent()),bank=Number(await p.locator('#bellCount').textContent()),deposit=left>1?Math.min(5,left-1):0;
 if(deposit){await r.click('#bellDeposit');A.equal(Number(await p.locator('#bellCount').textContent()),bank+deposit);}
 await r.click('#bellFinish');await p.waitForFunction(()=>!document.querySelector('#bellCard').hidden&&/合計/.test(document.querySelector('#bellHeading').textContent),null,{timeout:18000});
 const result=await p.locator('#bellSummary').textContent(),m=result.match(/(\d+)球発射、(\d+)回入賞（＋(\d+)球）\n手元(\d+)球・預け(\d+)球/);A.ok(m,result);
 const [,fired,hits,won,remaining,saved]=m.map(Number);evidence=await p.evaluate(()=>window.__qaFree());await p.evaluate(()=>window.__qaFreeRestore());
 A.equal(fired,n);A.equal(hits,evidence.bells);A.equal(won,evidence.returns);A.equal(remaining+saved,30-fired+won);A.equal(saved,bank+deposit);
 trace.round={fired,hits,won,remaining,saved,deposit,evidence,result};await cap('free-result');
 await r.click('#bellBack');await r.click('#gcSmartTrial');A.equal(await p.locator('#bellLeft').textContent(),'30');await r.click('#bellBack');
 await r.click('[data-tab="medal"]');await r.click('[data-tab="smart"]');trace.after=await G.snap(p);A.deepEqual(trace.after,trace.before);A.deepEqual(await G.inactive(p),r.inert);trace.afterCanonical=await G.strictSave(p,'free-after',trace.after,r.inert);trace.afterMirrors=await G.persisted(p);for(const k of ['local','session'])if(trace.beforeMirrors[k]&&trace.afterMirrors[k])A.equal(G.norm(G.bodyWithoutStamp(trace.beforeMirrors[k])),G.norm(G.bodyWithoutStamp(trace.afterMirrors[k])),'free operation changed saved body '+k);financeSame(trace.before,trace.after,b.engine,b.financeHost);
 return trace;
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;const {chromium}=require('playwright');let browser;
 try{
  browser=await chromium.launch({headless:true,proxy:{server:origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
  report.fence=await require('./fence.cjs')({origin,denied,isLocalUrl})(browser);const fenceCount=denied.length;persist();
  for(const c of widths)for(const form of ['web','single'])for(const side of ['old','next']){
   if(!(scope==='paid'&&side==='next'&&form==='web'&&c.id==='390'))continue;
   const tag=[side,form,c.id].join('-');let r;
   try{
    r=await open(browser,side,form,c);const cap=async label=>save(tag+'-'+label+'.png',await r.page.screenshot());const trace=scope==='free'?await free(r,side,c,builds[side],cap):await paid(r,side,form,c,builds[side],cap);
    r.assertClean();const vraw=raw(tag,{trace,seedProof:r.seedProof});report.rows.push({tag,status:scope==='witness'?'OBSERVED':'PASS',raw:vraw,witness:trace.witness??null,fps:trace.fps?{fps:trace.fps.fps,p95Ms:trace.fps.p95Ms}:null,score:trace.result??null,free:trace.round??null});
   }catch(e){r=r||e.qaContext;const error={tag,error:String(e),stack:e.stack};if(r){try{error.shot=save(tag+'-NG.png',await r.page.screenshot());error.partial=raw(tag+'-NG',{trace:r.trace??null,liveDiagnostic:await r.page.evaluate(()=>({input:window.__qaInputEvents?.()??null,paid:window.__qaSmartTrace?.()??null,free:window.__qaFree?.()??null,message:document.querySelector('#gcMsg')?.textContent??null,launch:document.querySelector('#gcSbLaunch')?.textContent??null,bellHeading:document.querySelector('#bellHeading')?.textContent??null,bellSummary:document.querySelector('#bellSummary')?.textContent??null})).catch(()=>null),pageErrors:r.errors,foreign:r.foreign,blocked:r.blocked});}catch(e2){error.retentionError=String(e2);}}report.failures.push(error);}
   finally{await r?.context.close().catch(()=>{});persist();}
  }
  A.equal(denied.length,fenceCount,'unexpected network');A.equal(report.rows.length,1,'R4 single native supplement coverage incomplete');A.ok(!report.failures.length);report.status='PASS';
 }catch(e){report.status='NG';report.failures.push({tag:'scope',error:String(e),stack:e.stack});process.exitCode=1;}
 finally{report.end=new Date().toISOString();persist();await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
