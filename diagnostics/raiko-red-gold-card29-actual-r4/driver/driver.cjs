'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),A=require('node:assert/strict'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {instrument,qaWebIndex}=require('./instrumentation.cjs'),F=require('./fixed.cjs'),N=require('./natural.cjs'),G=require('./v5.cjs'),matrix=require('./fixed-cases.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),stamp=()=>new Date().toISOString();
const officialScripts=require('./official-scripts.json'),prior=require('./prior-fixed-proof.json'),approved=require('./approved-builds.json'),Related=require('./related.cjs');
const APPROVED_SHA='10fa7e075dd85ae9f375d1a34d33d1bb5818a5e90ddcd5b17490364ad7ddbd4d';
const PRIOR_SHA='8e180f3562588e484303e4e86f1bbc43eda213f1f72d828bfca8d2f0a4e9ac09';
const SOURCE_SHA={old:'25feda6be0d0b4436393ebe97c4296d8e8989358679c0c21972b41a741e5643c',next:'6fba201fbf663443ee19cd56efa20aa6c1730bd2298df49b56331b684c4ef34f'};
const expect=(v,m)=>A.ok(v,m);
function exactBuild(side,p){
 const single=fs.readFileSync(path.resolve(p.single)),dir=path.resolve(p.web),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),manifest=JSON.parse(raw);
 expect(/^[0-9a-f]{40}$/.test(p.tree),'missing exact tree');
 A.equal(sha(single),manifest.offlineSha256);A.equal(sha(single),p.singleSHA);A.equal(sha(raw),p.manifestSHA);A.equal(sha(fs.readFileSync(p.source)),SOURCE_SHA[side]);
 const allow=new Map(Object.entries({...manifest.generated,...manifest.staticFiles}));allow.set('web-manifest.json',{sha256:sha(raw),bytes:raw.length});
 for(const [name,e] of allow){const f=path.resolve(dir,name);A.ok(f.startsWith(dir+path.sep));const b=fs.readFileSync(f);A.equal(b.length,e.bytes,name);A.equal(sha(b),e.sha256,name);}
 const runtime=[...allow.keys()].filter(n=>/\/runtime-[a-f0-9]+\.js$/.test(n));A.equal(runtime.length,1);
 const r=runtime[0],rb=fs.readFileSync(path.join(dir,r)),index=fs.readFileSync(path.join(dir,'index.html'));A.equal(sha(rb),p.runtimeSHA);
 const qa={};
 for(const kind of ['fixed','observe']){
   const options={fixed:kind==='fixed'},ri=instrument(rb,options),si=instrument(single,options),wi=qaWebIndex(index,rb,ri.bytes,manifest.generated[r].sri);
   A.ok(ri.restoreExact&&si.restoreExact&&wi.restoreExact);qa[kind]={runtime:ri.bytes,index:wi.bytes,single:si.bytes,proof:{qaRuntimeSHA:sha(ri.bytes),qaSingleSHA:sha(si.bytes),qaIndexSHA:sha(wi.bytes),restoreExact:true}};
 }
 for(const [name,h] of Object.entries(officialScripts))A.equal(sha(fs.readFileSync(path.join(path.resolve(p.scripts),name))),h,'unchanged official cabinet gate '+name);
 const engineSHA=sha(fs.readFileSync(p.engine));A.equal(engineSHA,p.engineSHA);
 const sdir=path.dirname(path.resolve(p.source)),writerPath=path.join(sdir,'free-save-gate.js'),hostPath=path.join(sdir,'v5-finance-host.js'),writerSHA=sha(fs.readFileSync(writerPath)),hostSHA=sha(fs.readFileSync(hostPath));
 A.equal(writerSHA,'641a49cc6334d205df7da5243591825c0610c02d07cec5b56d4dd9d0cd9d2d01');A.equal(hostSHA,'ef1d7c946e5b25033863aa50ca7069d7e6f324139bd6ee06c5e40f78b9762dd9');
 const writer=require(writerPath),financeHost=require(hostPath);
 return {single,dir,allow,manifest,qa,runtime:r,engine:require(path.resolve(p.engine)),writer,financeHost,writerSHA,hostSHA,engineSHA,proof:{tree:p.tree,source:SOURCE_SHA[side],runtimeSHA:sha(rb),singleSHA:sha(single),manifestSHA:sha(raw),files:allow.size,qa:Object.fromEntries(Object.entries(qa).map(([k,v])=>[k,v.proof])),engineSHA}};
}
function saveSummary(v){const {fullMirrorOriginal,inactiveOriginal,storyIDBOriginal,...small}=v;return small;}
function checkMatrix(){
 A.equal(matrix.families.length,20);A.equal(new Set(matrix.families.map(x=>x.family)).size,20);
 A.equal(matrix.groups.length,12);A.equal(matrix.natural.length,24);
 A.equal(matrix.fixedOldNewPairs,240);A.equal(matrix.pairFrameChecks,1680);
 A.equal(new Set(matrix.groups.map(g=>[g.width,g.form,g.speed].join('/'))).size,12);
 A.equal(new Set(matrix.natural.map(g=>[g.side,g.width,g.form,g.machine].join('/'))).size,24);
 for(const g of matrix.groups)A.deepEqual(g.agesMs,F.ages);
}
function mime(n){return ({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json','.bin':'application/octet-stream','.webp':'image/webp','.mp3':'audio/mpeg'})[path.extname(n)]||'application/octet-stream'}
function makeHost(builds){
 let origin='';const denied=[];
 const server=http.createServer((req,res)=>{
   try{
    const url=new URL(req.url,origin||'http://127.0.0.1');
    if(url.origin!==origin){denied.push({method:req.method,url:!url.username&&!url.password?url.origin:'foreign'});res.writeHead(403);res.end('diagnostic proxy denied');return;}
    const p=url.pathname;
    if(p==='/__qa-seed/'||p==='/__qa-network-fence/'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><title>Isolated diagnostic origin</title>');return;}
    if(p==='/__qa-network-fence/sw.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});res.end("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('message',e=>{e.waitUntil(fetch(e.data.url,{mode:'no-cors',cache:'no-store'}).then(r=>e.ports[0].postMessage({type:r.type,status:r.status}),err=>e.ports[0].postMessage({error:String(err)})))});");return;}
    const m=p.match(/^\/(old|next)\/(untouched|fixed|observe)\/(single|web)\/junsei-simulator\/(.*)$/);
    if(!m){res.writeHead(404);res.end();return;}
    const [,side,mode,form,name0]=m,b=builds[side],name=name0||'index.html';let bytes;
    if(form==='single'){
      if(name!=='index.html'){res.writeHead(404);res.end();return;}
      bytes=mode==='untouched'?b.single:b.qa[mode].single;
    }else{
      if(!b.allow.has(name)){res.writeHead(404);res.end();return;}
      if(mode!=='untouched'&&name==='index.html')bytes=b.qa[mode].index;
      if(mode!=='untouched'&&name===b.runtime)bytes=b.qa[mode].runtime;
    }
    res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});
    if(bytes)res.end(bytes);else fs.createReadStream(path.join(b.dir,name)).pipe(res);
   }catch(e){res.writeHead(500);res.end('local host error');}
 });
 server.on('connect',(req,socket)=>{denied.push({method:'CONNECT',url:'foreign tunnel'});socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');});
 return {server,denied,get origin(){return origin},async begin(){await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;return origin},isLocalUrl(u){const t=new URL(u);return t.origin===origin||t.protocol==='data:'||t.protocol==='blob:'&&t.origin===origin}};
}
async function open(browser,host,builds,side,mode,form,width,mach,{seed=false,geometry=false}={}){
 const context=await browser.newContext({viewport:{width,height:{320:568,390:844,1365:920}[width]},isMobile:width<600,hasTouch:width<600,locale:'ja-JP',reducedMotion:'no-preference',serviceWorkers:mode==='untouched'?'allow':'block'});
 const p=await context.newPage();p.setDefaultTimeout(15000);const errors=[],foreign=[],blocked=[],since=host.denied.length;
 p.on('pageerror',e=>errors.push(String(e)));p.on('crash',()=>errors.push('renderer crash'));context.on('request',r=>{if(!host.isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin)});
 await context.route('**/*',async route=>{const r=route.request();if(host.isLocalUrl(r.url())||r.serviceWorker?.())await route.continue();else{blocked.push(new URL(r.url()).origin);await route.abort('blockedbyclient')}});
 if(geometry)await context.addInitScript(()=>{window.__qaRaikoR1Geometry=v=>{if(!v.tuck)window.__qaLastGeometry=v;}});
 const click=async sel=>{const l=p.locator(sel);await l.waitFor({state:'visible'});A.equal(await l.count(),1,sel);A.ok(await l.isEnabled(),sel+' disabled');await(width<600?l.tap():l.click())};
 const r={page:p,context,click,errors,foreign,blocked,assertClean(){A.deepEqual(errors,[]);A.deepEqual(foreign,[]);A.deepEqual(blocked,[]);A.equal(host.denied.length,since,'unexpected proxy egress')}};
 try{
   let fixture=null;
   if(seed){const b=builds[side];fixture=N.makeSeed(b.engine,b.writer,b.financeHost);
     const installed=await N.seed(p,host.origin,fixture,b.writer,b.financeHost,b.engine);r.inert=installed.inert;r.seedProof=installed.proof;
   }
   await p.goto(host.origin+'/'+side+'/'+mode+'/'+form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
   if(!seed){await click('#titleNewGameBtn');await click('#wakeUpSkipBtn');}
   else{
    await p.waitForFunction(()=>!!window.__JUN_CORE||[...document.body.children].some(n=>getComputedStyle(n).zIndex==='2147483647'&&n.querySelector('h2')),null,{timeout:20000});
    const title=await p.evaluate(()=>({core:!!window.__JUN_CORE,guard:[...document.body.children].find(n=>getComputedStyle(n).zIndex==='2147483647'&&n.querySelector('h2'))?.querySelector('h2')?.textContent??null,mode:window.__JUN_CORE?.mode??null}));
    r.titleProof=title;A.equal(title.guard,null,'official save protection present after canonical seed');A.equal(title.core,true);A.equal(title.mode,'free');
    const loaded=await G.snap(p),b=builds[side];A.equal(loaded.freeSaveHeadVersion,1);A.equal(loaded.walletYen,fixture.head.walletYen);A.equal(loaded.lifeSavings,fixture.head.lifeSavings);A.equal(loaded.day,fixture.head.day);A.deepEqual(b.financeHost.validateIntegrated(b.engine,loaded),fixture.head.junTradeV1);
    r.titleProof.loaded={wallet:loaded.walletYen,lifeSavings:loaded.lifeSavings,day:loaded.day,marker:loaded.freeSaveHeadVersion,account:loaded.junTradeV1};
    await click('#titleContinueBtn');
    for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await p.locator('#'+id).isVisible())await click('#'+id);
    if(await p.locator('#rpgSubView.open').isVisible())await click('#subViewBackBtn');
   }
   await click('#omFallbackMapBtn');await click('.om-index [data-place=locPachinko]');await click('.om-route');
   const card='.parlor-mach-card[data-no="'+mach+'"]';if(!await p.locator(card).isVisible()&&await p.locator('#tabPachiFloor').isVisible())await click('#tabPachiFloor');
   await click(card);await click('#sitMachineBtn');await p.locator('#shootBtn').waitFor({state:'visible'});
   A.equal(await p.evaluate(()=>window.__JUN_PACHI_MACHINE?.no),mach);
   if(mode==='untouched')A.equal(await p.evaluate(()=>typeof window.__qaRaikoR1Read),'undefined','unmodified route received probe');
   else A.equal(await p.evaluate(()=>typeof window.__qaRaikoR1Read),'function','missing actual probe');
   const geom=await p.locator('#gameCanvas').evaluate(e=>{const q=e.getBoundingClientRect();return {w:q.width,h:q.height,vw:innerWidth,doc:document.documentElement.scrollWidth,canvas:[e.width,e.height]}});
   A.ok(geom.w>100&&geom.h>60&&geom.w<=width+2&&geom.doc<=geom.vw+2,'cabinet invisible/overflow');
   r.geometry=geom;return r;
 }catch(e){e.qaContext=r;throw e;}
}
function artifactWriter(out,{max=96*1024*1024,imageMax=40*1024*1024,reserve=64*1024}={}){
 // The 96 MiB bound is aggregate output, including old report.json and
 // its simultaneous report.json.tmp. Reserve a small first cap-NG receipt.
 // All raw originals already written survive on cap failure.
 A.ok(max>reserve&&reserve>=512&&imageMax<=max);
 let bytes=0,imageBytes=0,reportBytes=0,emergencyBytes=0,peak=0,capExceeded=false;
 const sum=()=>bytes+reportBytes+emergencyBytes;
 const markCap=(reason,name,requested)=>{
  capExceeded=true;
  if(!emergencyBytes){
   const receipt=Buffer.from(JSON.stringify({status:'NG',reason,name,requested,preservedArtifactBytes:bytes,preservedReportBytes:reportBytes,limit:max,scope:'all output incl report and temporary atomic report',time:stamp()}));
   A.ok(receipt.length<=reserve&&sum()+receipt.length<=max,'reserved NG receipt overflow');
   fs.writeFileSync(path.join(out,'report-cap-NG.json'),receipt,{flag:'wx'});emergencyBytes=receipt.length;peak=Math.max(peak,sum());
  }
 };
 const status=(r=reportBytes,p=peak)=>({artifactBytes:bytes,imageBytes,reportBytes:r,emergencyBytes,totalOnDisk:bytes+r+emergencyBytes,peakIncludingTemporary:p,limit:max,imageLimit:imageMax,emergencyReserve:reserve,capExceeded,scope:'aggregate including simultaneous old/new report.json and emergency NG'});
 function writeReport(report){
  // Calculate size including our own storage receipt. Size stabilizes once
  // decimal byte counts stop changing; reject any unexplained nonconvergence.
  let n=0,data,converged=false,projected=peak;
  for(let i=0;i<12;i++){
    projected=Math.max(peak,sum()+n);
    report.storage=status(n,projected);
    data=Buffer.from(JSON.stringify(report,null,2)+'\n');
    if(data.length===n){converged=true;break;} n=data.length;
  }
  A.ok(converged,'report size accounting did not converge');
  if(bytes+reportBytes+n+reserve>max){
   markCap('aggregate report/temporary cap reached','report.json.tmp',n);report.status='NG';report.evidenceComplete=false;report.storage=status();return false;
  }
  const to=path.join(out,'report.json');fs.writeFileSync(to+'.tmp',data,{flag:'wx'});
  peak=Math.max(peak,sum()+n);A.ok(peak<=max);fs.renameSync(to+'.tmp',to);reportBytes=n;
  A.equal(fs.statSync(to).size,reportBytes);report.storage=status();return true;
 }
 return {save(name,data,{image=false}={}){
  A.match(name,/^[A-Za-z0-9_.-]+$/);A.ok(Buffer.isBuffer(data));
  if(bytes+reportBytes+data.length+reserve>max){markCap('raw artifact cap reached',name,data.length);throw Error('raw artifact cap reached');}
  if(image&&imageBytes+data.length>imageMax){markCap('representative image cap reached',name,data.length);throw Error('representative image cap reached');}
  fs.writeFileSync(path.join(out,name),data,{flag:'wx'});bytes+=data.length;if(image)imageBytes+=data.length;peak=Math.max(peak,sum());A.ok(peak<=max);return {name,bytes:data.length,sha256:sha(data)};
 },raw(name,obj){const plain=Buffer.from(JSON.stringify(obj)),gz=zlib.gzipSync(plain,{level:6});return {...this.save(name+'.json.gz',gz),rawSHA256:sha(plain),rawBytes:plain.length}},writeReport,get total(){return status()},get capExceeded(){return capExceeded}};
}
async function execute(cfg){
 checkMatrix();
 const builds={old:exactBuild('old',cfg.old),next:exactBuild('next',cfg.next)};A.equal(builds.old.engineSHA,builds.next.engineSHA,'FX source changed');A.notEqual(cfg.old.tree,cfg.next.tree);
 A.equal(sha(fs.readFileSync(path.join(__dirname,'prior-fixed-proof.json'))),PRIOR_SHA);A.deepEqual(prior.counts,{fixedPairs:240,fixedFramePairs:1680,naturalContexts:0,actualSpeeds:0,nonTargets:103,promotionObserved:0,promotionRuns:0});
 A.equal(sha(fs.readFileSync(path.join(__dirname,'approved-builds.json'))),APPROVED_SHA);
 A.equal(approved.approvedBase,'6b5dab715a332a49f5a0701e6aeb0707b7105a34');A.equal(approved.approvedTree,'0dc4dcb1abd5a7de4c6d3b0a3db6818b7870f0e9');A.equal(approved.approvedProduct,'368bdcada1887386a8513e1aea04d4551853843d');
 A.equal(approved.actualBuildArtifactSHA,'794c09eeee8e476516f81391d499e469750a633b28165fbeaa95b21002616169');
 A.equal(approved.oldR2PriorFixedSHA,prior.archiveSHA);A.equal(approved.oldR2PriorFixedReportSHA,prior.reportSHA);
 A.equal(approved.oldR3.archiveSHA,'e5706f2930c0d685e951b665e3dd6a1a79ccea8f4eac6c707c10852ab452a06b');
 A.deepEqual(approved.oldR3.counts,{fixedPairs:12,fixedFramePairs:84,naturalContexts:0,actualSpeeds:0,nonTargets:7,promotionObserved:0,promotionRuns:4});A.equal(approved.oldR3.allRepresentativePriorExact,true);
 for(const k of ['old','next']){
  A.deepEqual(builds[k].proof,approved.builds[k],'actual latest product and reversible QA bytes exactly match approved new ancestor');
  A.equal(builds[k].proof.source,prior.builds[k].source,'unchanged prior cabinet source');A.equal(builds[k].proof.engineSHA,prior.builds[k].engineSHA,'unchanged FX engine');
  A.deepEqual(builds[k].manifest.cardPack,approved.card29Pack,'latest card29 pack original');
 }
 const out=path.resolve(cfg.out);fs.mkdirSync(out,{recursive:false});const artifact=artifactWriter(out),host=makeHost(builds);
 await host.begin();const {chromium}=require('playwright');
 const browser=await chromium.launch({headless:true,proxy:{server:host.origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 const report={scope:'QA diagnostic only; exact untouched distro and reversible fixed/observed variants; no actual smartphone',start:stamp(),builds:Object.fromEntries(Object.entries(builds).map(([k,v])=>[k,v.proof])),fixed:[],natural:[],promotions:[],related:[],nonTargets:[],failures:[],images:[],status:'RUNNING',priorFixed:{archiveSHA:prior.archiveSHA,reportSHA:prior.reportSHA,runnerProofSHA:prior.runnerProofSHA,counts:prior.counts,status:'actual prior fixed 240/1680/103 passed, natural 28 entry NG'},priorR3:approved.oldR3,approvedNewBuildSHA:APPROVED_SHA};
 const write=()=>{report.proxyDenied=host.denied;return artifact.writeReport(report)};
 const capture=async(r,tag)=>artifact.save(tag+'.png',await r.page.screenshot(),{image:true});
 async function failed(tag,e,r){
  const row={tag,time:stamp(),error:String(e),stack:e.stack};
  r=r||e.qaContext;
  if(r){
   try{row.snapshot=await capture(r,tag+'-NG')}catch(x){row.snapshotError=String(x)}
   try{row.observer=artifact.raw(tag+'-NG-observer',await r.page.evaluate(()=>({readout:window.__qaReadout??null,seal:window.__qaSeals??null,audio:window.__qaAudio?.()??null,read:window.__qaRaikoR1Read?.()??null,save:window.__JUN_CORE?.getSave?.()??null,guard:[...document.body.children].find(n=>getComputedStyle(n).zIndex==='2147483647'&&n.querySelector('h2'))?.querySelector('h2')?.textContent??null})));}catch(x){row.observerError=String(x)}
   // Preserve partial actual phase data and *all eight* raw mirrors even
   // if strict settlement or normalization throws. Do not discard NG progress.
   if(r.naturalTrace){try{row.naturalTrace=artifact.raw(tag+'-NG-progress',r.naturalTrace);row.cabinetScreenshot=r.naturalTrace.cabinetScreenshot??null;}catch(x){row.naturalTraceError=String(x);}}
   if(r.relatedTrace){try{row.relatedTrace=artifact.raw(tag+'-NG-related-progress',r.relatedTrace);}catch(x){row.relatedTraceError=String(x);}}
   try{row.failurePersisted=artifact.raw(tag+'-NG-persisted',{mirrors:await G.persisted(r.page),inactive:await G.inactive(r.page)});}catch(x){row.failurePersistedError=String(x);}
   row.pageErrors=r.errors;row.foreign=r.foreign;row.blocked=r.blocked;row.seedProof=r.seedProof??null;row.titleProof=r.titleProof??null;
  }
  report.failures.push(row);write();
 }
 const speedHashes=new Map();
 try{
  const proveFence=require('./fence.cjs')({origin:host.origin,denied:host.denied,isLocalUrl:host.isLocalUrl});report.fence=await proveFence(browser);write();
  for(const group of matrix.groups){
   const tag=[group.width,group.form,group.speed+'x'].join('-'),both={};
   try{
    for(const side of ['old','next']){
      both[side]=await open(browser,host,builds,side,'fixed',group.form,group.width,group.machine,{geometry:true});
      const r=both[side],p=r.page;
      await p.waitForFunction(()=>{const f=window.__qaRaikoR1Fixture,g=window.__qaLastGeometry,c=document.getElementById('gameCanvas');return !!f?.sfx.seated&&!!g&&g.canvas[0]===c.width&&g.canvas[1]===c.height&&f.pools.red.every(row=>[row.plate,row.gold].every(id=>{const im=f.images.get(id);return !!im?.complete&&im.naturalWidth>0;}))&&f.pools.blue.some(row=>{const im=f.lowImages.get(row.plate);return !!im?.complete&&im.naturalWidth>0;});},null,{timeout:20000});
      if(group.speed!==1)await r.click('#speedBtn');
      A.equal((await p.locator('#speedBtn').innerText()).trim(),group.speed+'x');
      const loc=await p.evaluate(()=>window.__qaLastGeometry);r.fixed=await F.initFixed(p,loc);
      for(const row of matrix.families)for(const [id,hash] of [[row.red,row.redArtSHA],[row.gold,row.goldArtSHA]])A.equal(r.fixed.art.find(x=>x.id===id)?.sha,hash,'actual decoded art identity');
    }
    const a=both.old,b=both.next;A.deepEqual(a.fixed,b.fixed,'same real cabinet geometry and art');
    const check=async(row,kind,ages)=>{
      const m=kind==='target',baseline=(m?prior.fixedRepresentative:prior.negativeRepresentative).find(x=>x.tag===tag&&x.row===row.family&&x.kind===kind);A.ok(baseline,'missing exact prior fixed representative');const start=Date.now(),contract=await Promise.all([F.start(a.page,row,kind),F.start(b.page,row,kind)]);A.deepEqual(contract[0],contract[1]);
      if(m||['quiet','os-quiet','missing-prior','early'].includes(kind)){A.equal(contract[0].id,row.gold);A.equal(contract[0].red,row.red);A.equal(contract[0].promotion,true);}
      else A.equal(contract[0].promotion,false);
      const frames=[];
      for(const age of ages){
        const representative=group.form==='web'&&((m&&(row.family==='RK037'||(group.width===390&&group.speed===1&&[0,70,400].includes(age))))||(['blue','red-only'].includes(kind)&&age===0));
        const [x,y]=await Promise.all([F.frame(a.page,age,representative),F.frame(b.page,age,representative)]);
        try{
          const c=F.compare(x,y,{target:m&&age<360&&age>=0,row,age,kind,speed:group.speed,geometry:a.fixed});A.deepEqual(JSON.parse(JSON.stringify(c)),baseline.frames.find(v=>v.age===age),'exact prior fixed pixel/hash/geometry/caption not reproduced');frames.push(c);
          if(m){const k=[group.width,group.form,row.family,age].join('/'),v=[c.oldSHA256,c.nextSHA256];if(group.speed===1)speedHashes.set(k,v);else A.deepEqual(v,speedHashes.get(k),'same raw wall time, 1x vs 3x pixel difference');}
          if(representative)for(const [side,v] of [['old',x],['next',y]]){A.ok(v.png);report.images.push({tag,row:row.family,age,side,...artifact.save([tag,row.family,kind,age,side,'roi'].join('-')+'.png',v.png,{image:true})})}
        }catch(e){
          // Save exact failing pair before losing it. Both byte arrays encode
          // the real native pixels; no falsely "pretty" screenshot substituted.
          report.images.push({tag,row:row.family,age,kind,rawFailure:artifact.raw([tag,row.family,kind,age,'NG-RGBA'].join('-'),{w:x.w,h:x.h,old:x.bytes.toString('base64'),next:y.bytes.toString('base64'),oldText:x.texts,nextText:y.texts,oldDraws:x.draws,nextDraws:y.draws})});
          throw e;
        }
      }
      A.deepEqual(contract[0],baseline.contract);A.deepEqual(a.fixed.roi,baseline.geometry);return {tag,row:row.family,kind,contract:contract[0],geometry:a.fixed.roi,frames,priorExact:true,start:new Date(start).toISOString(),end:stamp()};
    };
    // Exactly the prior 12-group representative, not a second full fixed
    // pass. Seven prior negative comparisons under 390/Web/1x only.
    const rep=matrix.families.find(x=>x.family==='RK037');try{report.fixed.push(await check(rep,'target',F.ages));}catch(e){await failed(tag+'-'+rep.family,e,b)}write();
    if(group.width===390&&group.form==='web'&&group.speed===1){
      for(const kind of ['blue','red-only','direct-gold','missing-prior','early']){try{report.nonTargets.push(await check(rep,kind,kind==='early'?[-1]:F.ages));}catch(e){await failed(tag+'-'+kind,e,b)}}
      try{for(const r of Object.values(both))await N.flash(r,'mild');report.nonTargets.push(await check(rep,'quiet',F.ages));}catch(e){await failed(tag+'-quiet',e,b)}
      try{for(const r of Object.values(both)){await N.flash(r,'max');await r.page.emulateMedia({reducedMotion:'reduce'});}report.nonTargets.push(await check(rep,'os-quiet',F.ages));}catch(e){await failed(tag+'-os-quiet',e,b)}
    }
    for(const r of Object.values(both))r.assertClean();write();
   }catch(e){await failed(tag+'-setup',e,e.qaContext||both.next||both.old);if(e.qaContext&&!Object.values(both).includes(e.qaContext))await e.qaContext.context.close().catch(()=>{})}
   finally{for(const r of Object.values(both))await r.context.close().catch(()=>{})}
  }
  for(const spec of matrix.natural){
    const {side,width,form,machine}=spec,tag=['natural',side,width,form,machine].join('-');let r;
    try{
      r=await open(browser,host,builds,side,'untouched',form,width,machine,{seed:true});
      const x=await N.natural(r,builds[side].engine,r.inert,name=>capture(r,tag+'-'+name));r.assertClean();
      const raw=artifact.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof});
      report.natural.push({tag,raw,speeds:x.speeds.map(v=>({speed:v.speed,money:v.money,observedReserveMax:v.observedReserveMax,stopped:v.result})),entry:saveSummary(x.entry),save:saveSummary(x.saved),reload:saveSummary(x.reloaded),screenshot:x.screenshot,audioExit:x.exit.exitFinal});
    }catch(e){await failed(tag,e,r||e.qaContext);if(!r&&e.qaContext)await e.qaContext.context.close().catch(()=>{})}
    finally{await r?.context.close().catch(()=>{});write()}
  }
  for(const side of ['old','next'])for(const [width,form,machine] of [[390,'web',103],[1365,'single',106]]){
   const tag=['promotion',side,width,form,machine].join('-');let r;
   try{
    r=await open(browser,host,builds,side,'observe',form,width,machine,{seed:true});
    const x=await N.promotion(r,name=>capture(r,tag+'-'+name));r.assertClean();const raw=artifact.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof});
    report.promotions.push({tag,status:x.status,raw,observed:x.observed.length});
   }catch(e){await failed(tag,e,r||e.qaContext);if(!r&&e.qaContext)await e.qaContext.context.close().catch(()=>{})}
   finally{await r?.context.close().catch(()=>{});write()}
  }
  // Two distribution forms x old/new, independent real related stock
  // purchase/display and P1 chart focus/cancel. No seed rewrites.
  for(const side of ['old','next'])for(const form of ['web','single']){
    const tag=['related',side,'390',form,'card29-P1'].join('-');let r;
    try{
      r=await open(browser,host,builds,side,'untouched',form,390,103,{seed:true});
      const x=await Related.run(r,builds[side].engine,form,name=>capture(r,tag+'-'+name));A.equal(x.status,'PASS');r.assertClean();
      const raw=artifact.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof});
      report.related.push({tag,raw,card29RealPurchase:x.card29RealPurchase,card29Home:x.card29Home,P1Rotation:x.P1Rotation,P1Cancel:x.P1Cancel,economicsNoOrderOrTransfer:x.economicsNoOrderOrTransfer});
    }catch(e){await failed(tag,e,r||e.qaContext);if(!r&&e.qaContext)await e.qaContext.context.close().catch(()=>{})}
    finally{await r?.context.close().catch(()=>{});write()}
  }
  report.counts={fixedPairs:report.fixed.length,fixedFramePairs:report.fixed.reduce((n,r)=>n+r.frames.length,0),naturalContexts:report.natural.length,actualSpeeds:report.natural.reduce((n,x)=>n+x.speeds.length,0),nonTargets:report.nonTargets.length,promotionObserved:report.promotions.filter(x=>x.status==='observed').length,promotionRuns:report.promotions.length,relatedRuns:report.related.length};
  report.evidenceComplete=report.counts.fixedPairs===12&&report.counts.fixedFramePairs===84&&report.counts.naturalContexts===24&&report.counts.actualSpeeds===48&&report.counts.nonTargets===7&&report.counts.promotionRuns===4&&report.counts.relatedRuns===4&&report.related.every(x=>x.card29RealPurchase&&x.card29Home&&x.P1Rotation&&x.P1Cancel&&x.economicsNoOrderOrTransfer)&&report.failures.length===0&&!artifact.capExceeded;
  report.naturalPromotionComplete=report.counts.promotionObserved===4;
  report.status=report.evidenceComplete?(report.naturalPromotionComplete?'PASS':'COMPLETE_FIXED_AND_NATURAL_BASE_PROMOTION_UNOBSERVED'):'NG';
 }catch(e){await failed('driver',e);report.status='NG';}
 finally{report.end=stamp();write();await browser.close();host.server.close();}
 console.log(JSON.stringify({status:report.status,counts:report.counts,failures:report.failures.length,storage:report.storage}));
 if(report.status!=='PASS')process.exitCode=1; // root must explicitly adjudicate any UNOBSERVED, never silently green
}
module.exports={exactBuild,checkMatrix,makeHost,artifactWriter};
if(require.main===module){execute(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))).catch(e=>{console.error(e);process.exitCode=1});}
