'use strict';
// Isolated diagnostic proposal. Run only after exact approved candidate build.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright');
const cfg=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=path.resolve(cfg.out);
fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const builds={};
for(const key of ['old','next']){
 const p=cfg[key],single=fs.readFileSync(p.single),dir=path.resolve(p.web),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),manifest=JSON.parse(raw);
 assert.equal(sha(single),manifest.offlineSha256,key+' standalone not exact');
 assert.equal(sha(raw),p.manifestSHA,key+' wrong web manifest');
 const allow=new Map(Object.entries({...manifest.generated,...manifest.staticFiles}));allow.set('web-manifest.json',{sha256:sha(raw),bytes:raw.length});
 for(const [n,e] of allow){const f=path.resolve(dir,n);assert(f.startsWith(dir+path.sep));const b=fs.readFileSync(f);assert.equal(b.length,e.bytes,n);assert.equal(sha(b),e.sha256,n);}
 builds[key]={single,dir,allow,manifest};
}
const stageIds=['matsuri','shotengai','genba','kokuryu'];
function instrument(b){
 let h=b.toString('utf8');
 const replace=(a,c)=>{assert.equal(h.split(a).length,2,'unique QA injection anchor: '+a);h=h.replace(a,c)};
 replace('  function renderBoard() {',`  window.__qaRaikoFixture={game,sfx,STAGES,renderBoard,save:()=>saveData};
  function renderBoard() {`);
 replace('    stageScene.last=t;\n    return true;',`    stageScene.last=t;
    window.__qaStagePaint?.({col,stage,group,action,t,room});
    return true;`);
 replace('  window.__JUN_PACHI_IDLE_2D=Object.freeze({draw});',`  window.__JUN_PACHI_IDLE_2D=Object.freeze({draw(c,o){
    const ok=draw(c,o);if(ok)window.__qaIdleCapture?.(c,o);return ok;
  }});`);
 return Buffer.from(h,'utf8');
}
for(const b of Object.values(builds))b.fixed=instrument(b.single);
const mime=n=>({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json','.bin':'application/octet-stream'}[path.extname(n)]||'application/octet-stream');
// Chromium sends every non-excluded network request, including SW requests,
// to the same self-owned local HTTP server as a rejecting proxy. No forwarding.
const denied=[];
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,origin||'http://127.0.0.1');
 if(url.origin!==origin){denied.push({method:req.method,url:!url.username&&!url.password?url.origin:'foreign'});res.writeHead(403);res.end('diagnostic proxy denied');return;}
 const p=url.pathname;
 if(p==='/__qa-network-fence/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Network fence diagnostic</title>');return;}
 if(p==='/__qa-network-fence/sw.js'){
  res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});
  res.end("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('message',e=>{e.waitUntil(fetch(e.data.url,{mode:'no-cors',cache:'no-store'}).then(r=>e.ports[0].postMessage({type:r.type,status:r.status}),err=>e.ports[0].postMessage({error:String(err)})))});");
  return;
 }
 const m=p.match(/^\/(old|next)\/(fixed|single|web)\/junsei-simulator\/(.*)$/);
 if(!m){res.writeHead(404);res.end();return;}
 const [_,key,kind,name0]=m,b=builds[key],name=name0||'index.html';
 if(kind!=='web'){
  if(name!=='index.html'){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});res.end(b[kind]);return;
 }
 if(!b.allow.has(name)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});fs.createReadStream(path.join(b.dir,name)).pipe(res);
});
server.on('connect',(req,socket)=>{denied.push({method:'CONNECT',url:'foreign tunnel'});socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');});
function installFreeze(){
 const raf=window.requestAnimationFrame.bind(window),nativeNow=performance.now.bind(performance);
 let frozen=false,t=0;
 window.requestAnimationFrame=fn=>raf(now=>{if(!frozen)fn(now)});
 performance.now=()=>frozen?t:nativeNow();
 window.__qaFreeze=(n)=>{frozen=true;t=n};
 window.__qaSetTime=n=>{t=n};
}
function installObserver(){
 const obs={active:false,last:null,samples:[],frames:[]};
 window.__qaRaikoPerf=obs;
 Object.defineProperty(window,'__JUN_PACHI_IDLE_2D',{configurable:true,get:()=>obs.wrapped,set:v=>{
  obs.wrapped=Object.freeze({draw(c,o){
   const start=performance.now(),ok=v.draw(c,o),end=performance.now();
   const stamp=((o.t%(13.4+4.1))%(13.4)+13.4)%13.4;
   const target=ok&&o.berthRope&&o.lifeRoom>0&&['matsuri','shotengai','genba','kokuryu'].includes(o.lifeStage)&&o.t%(13.4+4.1)<13.4&&stamp>=3.4&&stamp<10;
   obs.last={...o,target,ok,at:end};
   if(obs.active&&target)obs.samples.push(end-start);
   return ok;
  }});
 }});
}
// Observe actual successful WebAudio starts inside existing cabinet methods.
// No sound is forced, sampled from speakers, or scheduled by the test.
function installCabinetAudioObserver(){
 const s=window.__JUN_CORE.sfx;
 if(!s||!s.ctx||!window.AudioBufferSourceNode)return false;
 const proto=AudioBufferSourceNode.prototype,originalStart=proto.start,originalStop=proto.stop;
 let activeMethod=null,serial=0;
 const events=[],nodes=new WeakMap(),calls={};
 const emit=(kind,detail)=>events.push({kind,at:performance.now(),...detail});
 for(const method of ['shoot','nailClink','raikoStartFoley','stopPachinkoFoley','stopCabinetSamples']){
  const fn=s[method];if(typeof fn!=='function')continue;
  s[method]=function(...args){
   calls[method]=(calls[method]||0)+1;
   if(method.startsWith('stop'))emit('stopMethod',{method});
   const previous=activeMethod;activeMethod=method;
   try{return fn.apply(this,args)}finally{activeMethod=previous;}
  };
 }
 proto.start=function(...args){
  const result=originalStart.apply(this,args);
  if(activeMethod&&['shoot','nailClink','raikoStartFoley'].includes(activeMethod)){
   const id=++serial,buffer=this.buffer;
   let peak=0;
   if(buffer&&buffer.length){const pcm=buffer.getChannelData(0);for(let i=0;i<pcm.length;i+=Math.max(1,Math.floor(pcm.length/64)))peak=Math.max(peak,Math.abs(pcm[i]));}
   nodes.set(this,id);
   emit('start',{id,method:activeMethod,context:this.context.state,duration:buffer?.duration||0,peak});
   this.addEventListener('ended',()=>emit('ended',{id}),{once:true});
  }
  return result;
 };
 proto.stop=function(...args){
  const result=originalStop.apply(this,args),id=nodes.get(this);
  if(id)emit('stop',{id,method:activeMethod});
  return result;
 };
 window.__qaCabinetAudio=()=>({
  calls:{...calls},events:events.slice(),seated:!!s.seated,
  legacyCabinetSamples:s.cabinetSamples?.size??0,bgmMode:s.bgmMode,context:s.ctx.state
 });
 return true;
}
let origin='';
const isLocalUrl=u=>{const t=new URL(u);return t.origin===origin||t.protocol==='data:'||t.protocol==='blob:'&&t.origin===origin;};
// A self-owned second local origin proves both page-route denial and SW
// proxy denial. No public host, account, or user data participates.
async function proveFence(browser){
 let decoyHits=0;const decoy=http.createServer((req,res)=>{decoyHits++;res.writeHead(200,{'Access-Control-Allow-Origin':'*'});res.end('should never reach decoy');});
 await new Promise(resolve=>decoy.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+decoy.address().port;
 const context=await browser.newContext({serviceWorkers:'allow'});let pageBlocked=0;
 try{
  await context.route('**/*',async route=>{const req=route.request();if(isLocalUrl(req.url())||req.serviceWorker?.())await route.continue();else{pageBlocked++;await route.abort('blockedbyclient');}});
  const page=await context.newPage();await page.goto(origin+'/__qa-network-fence/');
  const direct=await page.evaluate(u=>fetch(u+'/page',{cache:'no-store'}).then(()=>false,()=>true),url);
  assert.equal(direct,true);assert(pageBlocked>=1);assert.equal(decoyHits,0);
  const since=denied.length;
  const worker=await page.evaluate(async u=>{
   const reg=await navigator.serviceWorker.register('/__qa-network-fence/sw.js');
   await navigator.serviceWorker.ready;
   if(!reg.active)throw Error('SW preflight did not activate');
   return new Promise((resolve,reject)=>{const ch=new MessageChannel(),timer=setTimeout(()=>{ch.port1.close();reject(Error('SW probe timed out'));},8000);
    ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data);};
    reg.active.postMessage({url:u+'/sw-probe'},[ch.port2]);
   });
  },url);
  const swProxyDenials=denied.slice(since).filter(e=>e.url===url).length;
  assert(swProxyDenials>=1,'SW probe must be denied by local proxy');assert.equal(decoyHits,0,'decoy received external network access');
  return {pageBlocked,swProxyDenials,decoyHits,worker};
 }finally{await context.close();await new Promise(resolve=>{decoy.close(resolve);decoy.closeAllConnections?.();});}
}
const widthHeight=w=>w===320?568:w===390?844:920;
async function open(browser,key,form,width,mach){
 const context=await browser.newContext({viewport:{width,height:widthHeight(width)},hasTouch:width<600,isMobile:width<600,reducedMotion:'no-preference',locale:'ja-JP',serviceWorkers:'allow'});
 const page=await context.newPage(),errors=[],foreign=[],blocked=[];
 const record=u=>{if(!isLocalUrl(u))foreign.push({origin:new URL(u).origin,protocol:new URL(u).protocol})};
 context.on('request',r=>record(r.url()));
 page.on('pageerror',e=>errors.push(String(e)));
 // Page/context requests are aborted, SW network requests additionally hit
 // the deny-only local proxy. Browser background transport is never forwarded.
 await context.route('**/*',async route=>{
  const req=route.request(),u=req.url();
  if(isLocalUrl(u))await route.continue();
  else if(req.serviceWorker?.()){blocked.push(new URL(u).origin);await route.continue();} // deny-only proxy validates SW-originated transport
  else{blocked.push(new URL(u).origin);await route.abort('blockedbyclient');}
 });
 if(form==='fixed')await context.addInitScript(installFreeze);else await context.addInitScript(installObserver);
 const click=async sel=>{const l=page.locator(sel);await l.waitFor({state:'visible',timeout:15000});assert.equal(await l.count(),1,sel);await (width<600?l.tap({timeout:15000}):l.click({timeout:15000}));};
 try{
  await page.goto(origin+'/'+key+'/'+form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  await click('#titleNewGameBtn');await click('#wakeUpSkipBtn');
  // Reuse the known working ordinary map route in web-release-smoke.cjs.
  await click('#omFallbackMapBtn');await click('.om-index [data-place=locPachinko]');await click('.om-route');
  const card='.parlor-mach-card[data-no="'+mach+'"]';
  if(!await page.locator(card).isVisible()&&await page.locator('#tabPachiFloor').isVisible())await click('#tabPachiFloor');
  await click(card);await click('#sitMachineBtn');
  await page.waitForSelector('#shootBtn',{state:'visible',timeout:15000});
  assert.equal(await page.evaluate(()=>window.__JUN_PACHI_MACHINE?.no),mach);
  return {context,page,click,errors,foreign,blocked};
 }catch(e){await page.screenshot({path:path.join(out,key+'-'+form+'-'+width+'-'+mach+'-entry-NG.png')}).catch(()=>{});await context.close();throw e;}
}
function diff(a,b){assert.equal(a.length,b.length);let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n/(a.length/4);}
async function fixed(browser,key,mach){
 const w=390,r=await open(browser,key,'fixed',w,mach),tag=key+'-fixed-'+mach;
 try{
  await r.page.waitForFunction(()=>!!window.__qaRaikoFixture&&!!window.__JUN_PACHI_IDLE_2D,null,{timeout:15000});
  // Natural one-time receipt that the actual embedded stage atlas is decoded.
  await r.page.evaluate(()=>{window.__qaReadyStage=false;window.__qaPriorFlash=window.__qaRaikoFixture.save().settings.flashLevel;window.__qaRaikoFixture.save().settings.flashLevel='max';window.__qaStagePaint=()=>{window.__qaReadyStage=true};});
  await r.page.waitForFunction(()=>window.__qaReadyStage===true,null,{timeout:22000});
  const data=await r.page.evaluate(()=>{
   const f=window.__qaRaikoFixture,g=f.game;const saved=f.save(),prior=window.__qaPriorFlash;
   assertLocal(g.reelState==='idle','expected idle after real seat');saved.settings.flashLevel='max';
   window.__qaFreeze(17000);g.shake=0;g.revabullTimer=0;g.zoomPunch=0;
   let captures=[],painted=[],take=false,log=[];
   window.__qaStagePaint=x=>painted.push(x);
   window.__qaIdleCapture=(c,o)=>{
    if(!take)return;
    const m=c.getTransform();
    assertLocal(Math.abs(m.b)<1e-6&&Math.abs(m.c)<1e-6,'unexpected rotated movie');
    const x=Math.max(0,Math.floor(m.e)),y=Math.max(0,Math.floor(m.f)),w=Math.min(c.canvas.width-x,Math.ceil(m.a*o.w)),h=Math.min(c.canvas.height-y,Math.ceil(m.d*o.h));
    assertLocal(w>16&&h>16,'movie zero');
    const pixels=c.getImageData(x,y,w,h).data;let s='';
    for(let k=0;k<pixels.length;k+=8192)s+=String.fromCharCode(...pixels.subarray(k,k+8192));
    captures.push({w,h,bytes:btoa(s),lifeStage:o.lifeStage,lifeRoom:o.lifeRoom===Infinity?'Infinity':o.lifeRoom,t:o.t});
   };
   function assertLocal(v,msg){if(!v)throw Error(msg);}
   const realRandom=Math.random,priorTime=g.time,priorStage=g.stageIdx,priorLine=g.gsLineTimer;
   const savedBefore=JSON.stringify(saved);
   try{
    for(let stage=0;stage<4;stage++){
     let seed=0xacc118;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
     g.stageIdx=stage;painted=[];captures=[];
     for(let i=0;i<64;i++){g.time=3.45+i/60;window.__qaSetTime(17000+i*1000/60);take=[8,47,59].includes(i);f.renderBoard();}
     assertLocal(painted.length>30&&painted.every(v=>v.stage===f.STAGES[stage].id),'the intended four-stage movie never painted');
     assertLocal(captures.length===3,'missing fixed ROI');
     log.push({kind:'target',stage:f.STAGES[stage].id,paintCount:painted.length,captures});
    }
    for(const c of [{kind:'harbor',t:.1,line:0},{kind:'ferry',t:10.4,line:0},{kind:'signal',t:13.8,line:0},{kind:'priority',t:4.1,line:1}]){
     Math.random=()=>.5;painted=[];captures=[];g.stageIdx=0;g.time=c.t;g.gsLineTimer=c.line;window.__qaSetTime(18000);take=true;f.renderBoard();take=false;g.gsLineTimer=priorLine;
     assertLocal(painted.length===0,'non-target ordinary movie painted over priority '+c.kind);
     assertLocal(captures.length===1,'missing non-target movie '+c.kind);
     log.push({kind:c.kind,stage:'matsuri',paintCount:0,captures});
    }
    assertLocal(JSON.stringify(saved)===savedBefore,'presentation unexpectedly mutated saved game');
   }finally{saved.settings.flashLevel=prior;Math.random=realRandom;g.time=priorTime;g.stageIdx=priorStage;g.gsLineTimer=priorLine;window.__qaIdleCapture=null;window.__qaStagePaint=null;}
   return log;
  });
  for(const row of data)for(const [i,c] of row.captures.entries()){
   const bytes=Buffer.from(c.bytes,'base64');assert.equal(bytes.length,c.w*c.h*4);const name=tag+'-'+row.kind+'-'+row.stage+'-'+i+'.rgba';fs.writeFileSync(path.join(out,name),bytes);c.file=name;c.sha256=sha(bytes);delete c.bytes;
  }
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);assert.deepEqual(r.blocked,[]);
  return {tag,mach,rows:data};
 }catch(e){await r.page.screenshot({path:path.join(out,tag+'-NG.png')}).catch(()=>{});throw e;}finally{await r.context.close();}
}
async function natural(browser,key,form,width,mach){
 const r=await open(browser,key,form,width,mach),tag=[key,form,width,mach].join('-'),p=r.page;
 const save=()=>p.evaluate(()=>{const s=window.__JUN_CORE.getSave();return {wallet:s.walletYen,balls:s.balls,sand:s.sandCreditYen,mode:window.__JUN_CORE.mode,day:s.day,totalSpins:s.totalSpins,totalInvested:s.totalInvestedYen}});
 try{
  // Natural wall-time timing, no pixel read, fixed RAF, or forced game state.
  await p.waitForFunction(()=>window.__qaRaikoPerf?.last?.target,null,{timeout:22000});
  const time=await p.evaluate(()=>new Promise(resolve=>{
   const q=window.__qaRaikoPerf;q.samples=[];q.active=true;const start=performance.now(),frames=[];
   function tick(t){frames.push(t);if(performance.now()-start>=5000){q.active=false;resolve({ms:performance.now()-start,frames,draws:q.samples.slice()});}else requestAnimationFrame(tick)}
   requestAnimationFrame(tick);
  }));
  assert(time.draws.length>=8,'insufficient natural ordinary drawing samples');
  const sort=time.draws.slice().sort((a,b)=>a-b),fps=(time.frames.length-1)*1000/Math.max(1,time.frames.at(-1)-time.frames[0]);
  const timing={wallMs:time.ms,frameCount:time.frames.length,framesPerSecond:fps,ordinarySamples:sort.length,drawP50Ms:sort[Math.floor((sort.length-1)*.5)],drawP95Ms:sort[Math.floor((sort.length-1)*.95)],drawMaxMs:sort.at(-1)};
  const initial=await save();
  await r.click('#speedBtn');assert.equal((await p.locator('#speedBtn').innerText()).trim(),'3x');
  await r.click('#loanBallsBtn');await p.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,initial.balls,{timeout:20000});
  const loan=await save();assert.equal(initial.wallet-loan.wallet,1000);
  assert.equal(await p.evaluate(installCabinetAudioObserver),true,'cabinet audio observation unavailable');
  await r.click('#shootBtn');await p.waitForFunction(n=>window.__JUN_CORE.getSave().balls<n,loan.balls,{timeout:15000});
  await p.waitForFunction(()=>window.__qaCabinetAudio?.().events.some(e=>e.kind==='start'&&e.method==='shoot'&&e.context==='running'&&e.duration>0&&e.peak>0),null,{timeout:3000});
  const shot=await save();await r.click('#speedBtn');assert.equal((await p.locator('#speedBtn').innerText()).trim(),'1x');
  const audioBefore=await p.evaluate(()=>window.__qaCabinetAudio());
  await r.click('#pachiFloorBtn');
  await p.waitForFunction(()=>{const a=window.__qaCabinetAudio();return !a.seated&&a.calls.stopPachinkoFoley>0&&a.calls.stopCabinetSamples>0&&a.legacyCabinetSamples===0&&a.events.filter(e=>e.kind==='start').every(e=>a.events.some(t=>t.id===e.id&&(t.kind==='ended'||t.kind==='stop')))},null,{timeout:3000});
  await p.waitForTimeout(350);
  const audioAfter=await p.evaluate(()=>window.__qaCabinetAudio());
  const exitAt=audioAfter.events.find(e=>e.kind==='stopMethod'&&e.method==='stopPachinkoFoley')?.at;
  assert(Number.isFinite(exitAt),'missing actual exit-stop boundary');
  assert(!audioAfter.events.some(e=>e.kind==='start'&&e.at>=exitAt),'cabinet voice started after exit stop');
  const pendingBefore=audioBefore.events.filter(e=>e.kind==='start'&&!audioBefore.events.some(t=>t.id===e.id&&(t.kind==='ended'||t.kind==='stop'))).map(e=>e.id);
  const interruptedAtExit=audioAfter.events.filter(e=>e.kind==='stop'&&e.method==='stopPachinkoFoley'&&pendingBefore.includes(e.id)).map(e=>e.id);
  const sound={scope:'Natural in-game cabinet source start and observed source lifecycle; not human listening or all sound channels',pendingBefore,interruptedAtExit,before:audioBefore,after:audioAfter};
  const before=await save();
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#titleContinueBtn',{state:'visible',timeout:20000});
  const after=await save();for(const k of ['wallet','balls','sand','mode','totalInvested'])assert.equal(after[k],before[k],k+' save after reload '+tag);
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.foreign,[]);assert.deepEqual(r.blocked,[]);
  return {tag,initial,loan,shot,before,after,sound,timing};
 }catch(e){await p.screenshot({path:path.join(out,tag+'-NG.png')}).catch(()=>{});throw e;}finally{await r.context.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,proxy:{server:origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 const report={mode:'diagnostic only; deny-only same-origin proxy with context abort',fixed:[],comparisons:[],natural:[],failures:[],proxyDenied:denied};
 const run=async(tag,fn)=>{try{return await fn()}catch(e){report.failures.push({tag,error:String(e),stack:e.stack});return null}};
 try{
  report.networkFence=await run('local-network-fence',()=>proveFence(browser));
  for(const mach of [103,106]){
   if(report.failures.length)break;
   const a=await run('old-fixed-'+mach,()=>fixed(browser,'old',mach)),b=await run('next-fixed-'+mach,()=>fixed(browser,'next',mach));
   if(!a||!b)break;report.fixed.push(a,b);
   await run('compare-'+mach,async()=>{for(let i=0;i<a.rows.length;i++){
    const x=a.rows[i],y=b.rows[i];assert.equal(x.kind,y.kind);assert.equal(x.stage,y.stage);assert.equal(x.captures.length,y.captures.length);
    const diffs=x.captures.map((c,j)=>{const d=y.captures[j];assert.equal(c.w,d.w);assert.equal(c.h,d.h);return diff(fs.readFileSync(path.join(out,c.file)),fs.readFileSync(path.join(out,d.file)))});
    if(x.kind==='target')assert(diffs.at(-1)>.04,'no visible LCD improvement');else assert(diffs.every(v=>v===0),'non-target LCD changed');
    report.comparisons.push({mach,kind:x.kind,stage:x.stage,diffs});
   }});if(report.failures.length)break;
  }
  naturalLoop: for(const width of cfg.widths??[320,390,1365])for(const form of ['web','single'])for(const mach of [103,106])for(const key of ['old','next']){
   if(report.failures.length)break naturalLoop;const tag=[key,form,width,mach].join('-'),n=await run(tag,()=>natural(browser,key,form,width,mach));if(n)report.natural.push(n);
  }
 }finally{await browser.close();server.close();}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({fixed:report.fixed.length,comparisons:report.comparisons.length,natural:report.natural.length,failures:report.failures}));
 if(report.failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
