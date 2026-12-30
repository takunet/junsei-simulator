'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),A=require('node:assert/strict'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {instrument,qaWebIndex}=require('./instrumentation.cjs'),F=require('./fixed.cjs'),N=require('./natural.cjs'),G=require('./v5.cjs'),matrix=require('./fixed-cases.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),stamp=()=>new Date().toISOString();
const officialScripts=require('./official-scripts.json'),prior=require('./prior-fixed-proof.json'),approved=require('./approved-builds.json'),O=require('./opportunity.cjs'),OppRun=require('./opportunity-run.cjs'),priorR4=require('./prior-r4-actual.json'),oppApproved=require('./opportunity-approved.json');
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
 const ro=O.instrumentOpportunity(qa.observe.runtime),so=O.instrumentOpportunity(qa.observe.single),wo=qaWebIndex(index,rb,ro.bytes,manifest.generated[r].sri);
 A.ok(ro.restoreExact&&so.restoreExact&&wo.restoreExact);
 const opportunity={runtime:ro.bytes,index:wo.bytes,single:so.bytes,proof:{priorObserveRuntimeSHA:ro.originalSHA,priorObserveSingleSHA:so.originalSHA,qaRuntimeSHA:sha(ro.bytes),qaSingleSHA:sha(so.bytes),qaIndexSHA:sha(wo.bytes),restoreExact:true,patchCount:ro.patchCount}};
 A.equal(ro.patchCount,13);A.equal(so.patchCount,13);
 for(const [name,h] of Object.entries(officialScripts))A.equal(sha(fs.readFileSync(path.join(path.resolve(p.scripts),name))),h,'unchanged official cabinet gate '+name);
 const engineSHA=sha(fs.readFileSync(p.engine));A.equal(engineSHA,p.engineSHA);
 const sdir=path.dirname(path.resolve(p.source)),writerPath=path.join(sdir,'free-save-gate.js'),hostPath=path.join(sdir,'v5-finance-host.js'),writerSHA=sha(fs.readFileSync(writerPath)),hostSHA=sha(fs.readFileSync(hostPath));
 A.equal(writerSHA,'641a49cc6334d205df7da5243591825c0610c02d07cec5b56d4dd9d0cd9d2d01');A.equal(hostSHA,'ef1d7c946e5b25033863aa50ca7069d7e6f324139bd6ee06c5e40f78b9762dd9');
 const writer=require(writerPath),financeHost=require(hostPath);
 return {single,dir,allow,manifest,qa,opportunity,runtime:r,engine:require(path.resolve(p.engine)),writer,financeHost,writerSHA,hostSHA,engineSHA,proof:{tree:p.tree,source:SOURCE_SHA[side],runtimeSHA:sha(rb),singleSHA:sha(single),manifestSHA:sha(raw),files:allow.size,qa:Object.fromEntries(Object.entries(qa).map(([k,v])=>[k,v.proof])),engineSHA}};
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
    const m=p.match(/^\/(old|next)\/(untouched|fixed|observe|opportunity)\/(single|web)\/junsei-simulator\/(.*)$/);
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
 if(mode==='opportunity')await context.addInitScript(O.installCollector);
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
  A.deepEqual(builds[k].opportunity.proof,oppApproved.builds[k],'exact independent opportunity instrument bytes');
  builds[k].qa.opportunity=builds[k].opportunity;
 }
 A.equal(sha(fs.readFileSync(path.join(__dirname,'prior-r4-actual.json'))),'9e2b84cd845d74f83fee0c4e3d0597065d73345ba76ace03d5e388ddfab8dbe8');
 A.equal(priorR4.reportSHA,'a105dc8b62db176a30c996af62b777c5497e7bfaf2ee158d83e86c9b32dc7204');
 A.deepEqual(priorR4.counts,{fixedPairs:12,fixedFramePairs:84,naturalContexts:22,actualSpeeds:44,nonTargets:7,promotionObserved:0,promotionRuns:4,relatedRuns:4});
 A.equal(priorR4.status,'NG');A.equal(priorR4.old45sNGPreserved,true);A.equal(priorR4.priorGrade4UnobservedPreserved,true);A.equal(priorR4.part01And02LocallyVerified,false);
 A.deepEqual(Object.values(priorR4.promotionStatuses),Array(4).fill('UNOBSERVED'));
 A.equal(oppApproved.scope,'approved reversible opportunity observation, no product change or actual run');
 const out=path.resolve(cfg.out);fs.mkdirSync(out,{recursive:false});const artifact=artifactWriter(out),host=makeHost(builds);
 await host.begin();const {chromium}=require('playwright');
 const browser=await chromium.launch({headless:true,proxy:{server:host.origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 const report={scope:'R5 limited diagnostic: unchanged product + prior exact fixed/natural/related; old two additional untouched natural; one matched read-only opportunity pair; not product-release grade',
   start:stamp(),builds:Object.fromEntries(Object.entries(builds).map(([k,v])=>[k,{...v.proof,opportunity:v.opportunity.proof}])),
   addedNatural:[],opportunity:[],failures:[],status:'RUNNING',priorFixed:{archiveSHA:prior.archiveSHA,reportSHA:prior.reportSHA,runnerProofSHA:prior.runnerProofSHA,counts:prior.counts},
   priorR3:approved.oldR3,priorR4,approvedNewBuildSHA:APPROVED_SHA};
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
   if(r.opportunityTrace){try{row.opportunityTrace=artifact.raw(tag+'-NG-opportunity-tail',r.opportunityTrace);}catch(x){row.opportunityTraceError=String(x);}}
   if(tag.startsWith('opportunity-r5')&&!r.opportunityTrace?.tailRaw){try{row.opportunityLastReadable=artifact.raw(tag+'-NG-opportunity-last-readable',await r.page.evaluate(()=>({opportunity:window.__qaR5OpportunityRead?.()??null,seals:window.__qaR5SealRaw?.()??null,read:window.__qaRaikoR1Read?.()??null})));}catch(x){row.opportunityLastReadableError=String(x);}}
   try{row.failurePersisted=artifact.raw(tag+'-NG-persisted',{mirrors:await G.persisted(r.page),inactive:await G.inactive(r.page)});}catch(x){row.failurePersistedError=String(x);}
   row.pageErrors=r.errors;row.foreign=r.foreign;row.blocked=r.blocked;row.seedProof=r.seedProof??null;row.titleProof=r.titleProof??null;
  }
  report.failures.push(row);write();
 }
 try{
  const proveFence=require('./fence.cjs')({origin:host.origin,denied:host.denied,isLocalUrl:host.isLocalUrl});report.fence=await proveFence(browser);write();
  const only=matrix.natural.filter(x=>x.side==='old'&&x.width===390&&((x.form==='web'&&x.machine===103)||(x.form==='single'&&x.machine===106)));
  A.equal(only.length,2);A.deepEqual(only.map(x=>['natural',x.side,x.width,x.form,x.machine].join('-')).sort(),priorR4.failedTags.slice().sort());
  for(const {side,width,form,machine} of only){
   const tag=['natural-r5',side,width,form,machine].join('-');let r;
   try{
    r=await open(browser,host,builds,side,'untouched',form,width,machine,{seed:true});
    const x=await N.natural(r,builds[side].engine,r.inert,name=>capture(r,tag+'-'+name),{firstSpeedMaxMs:90000});r.assertClean();
    const raw=artifact.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof});
    report.addedNatural.push({tag,raw,speeds:x.speeds.map(v=>({speed:v.speed,money:v.money,observedReserveMax:v.observedReserveMax,stopped:v.result})),entry:saveSummary(x.entry),save:saveSummary(x.saved),reload:saveSummary(x.reloaded),audioExit:x.exit.exitFinal,old45sNGPreserved:true});
   }catch(e){await failed(tag,e,r||e.qaContext);if(!r&&e.qaContext)await e.qaContext.context.close().catch(()=>{})}
   finally{await r?.context.close().catch(()=>{});write()}
  }
  // One matched 390 Web103 pair, actual physical HESO only. Neither old
  // prior 4 unobserved contexts nor new untouched strict runs are replaced.
  for(const side of ['old','next']){
   const tag=['opportunity-r5',side,'390','web','103'].join('-');let r;
   try{
    r=await open(browser,host,builds,side,'opportunity','web',390,103,{seed:true});
    const x=await OppRun.run(r,builds[side].engine);r.assertClean();
    const raw=artifact.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof});
    report.opportunity.push({tag,status:x.status,raw,actual:x.actual,drained:x.drained,stopReason:x.stopReason,collector:{events:x.tailRaw.opportunity.kept,bytes:x.tailRaw.opportunity.bytes+x.tailRaw.opportunity.tailBytes,overflow:x.tailRaw.opportunity.overflow,errors:x.tailRaw.opportunity.collectorErrors},strictFinal:!!x.strictFinal});
   }catch(e){await failed(tag,e,r||e.qaContext);if(!r&&e.qaContext)await e.qaContext.context.close().catch(()=>{})}
   finally{await r?.context.close().catch(()=>{});write()}
  }
  report.counts={addedNatural:report.addedNatural.length,addedSpeeds:report.addedNatural.reduce((n,x)=>n+x.speeds.length,0),opportunityRuns:report.opportunity.length,opportunityObserved:report.opportunity.filter(x=>x.status==='OBSERVED').length};
  report.retainedPriorCounts=priorR4.counts;report.naturalCoverageCandidate={contexts:priorR4.counts.naturalContexts+report.counts.addedNatural,speeds:priorR4.counts.actualSpeeds+report.counts.addedSpeeds,oldNGPreserved:true};
  report.diagnosticExecutionComplete=report.counts.addedNatural===2&&report.counts.addedSpeeds===4&&report.counts.opportunityRuns===2&&report.opportunity.every(x=>!x.collector.overflow&&x.collector.errors===0&&x.drained&&x.strictFinal)&&report.failures.length===0&&!artifact.capExceeded;
  // Never substitute this matched pair for 4 prior unobserved promotion
  // contexts, and never turn an unobserved real signal into success.
  report.naturalPromotionComplete=false;report.evidenceComplete=false;
  report.status=report.diagnosticExecutionComplete?'NG_PRIOR_GRADE4_UNOBSERVED':'NG';

 }catch(e){await failed('driver',e);report.status='NG';}
 finally{report.end=stamp();write();await browser.close();host.server.close();}
 console.log(JSON.stringify({status:report.status,counts:report.counts,failures:report.failures.length,storage:report.storage}));
 process.exitCode=1; // diagnostic-only, prior grade4 gate unresolved even if both matched opportunities appear
}
module.exports={exactBuild,checkMatrix,makeHost,artifactWriter};
if(require.main===module){execute(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))).catch(e=>{console.error(e);process.exitCode=1});}
