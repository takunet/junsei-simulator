'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),A=require('node:assert/strict'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {instrument,qaWebIndex}=require('./instrumentation.cjs'),F=require('./fixed.cjs'),N=require('./natural.cjs'),G=require('./v5.cjs'),matrix=require('./fixed-cases.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),stamp=()=>new Date().toISOString();
const officialScripts=require('./official-scripts.json'),R7=require('./probe-r7.cjs'),C=require('./collector-r7.cjs');
const SOURCE_SHA={old:'2045275477c565e61b0d99c5a47b4f241156e7b406254d35ecdbd1d3eb46d7c3',next:'f9715d1e4713d8f63e8a7d8e57b9c8a7e302f97df50d780da537bcb35903a817'};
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
 if(side==='next'){
   // Natural observation: no fixture API, read-only explicit QA anchors.
   const ri=R7.instrument(rb),si=R7.instrument(single),wi=qaWebIndex(index,rb,ri.bytes,manifest.generated[r].sri);
   A.ok(ri.restoreExact&&si.restoreExact&&wi.restoreExact);A.equal(ri.patchCount,25);A.equal(si.patchCount,25);
   qa.r7observe={runtime:ri.bytes,index:wi.bytes,single:si.bytes,proof:{qaRuntimeSHA:sha(ri.bytes),qaSingleSHA:sha(si.bytes),qaIndexSHA:sha(wi.bytes),restoreExact:true,patchCount:ri.patchCount}};
   // Fixed offscreen image/voice fixture: never the natural route. The
   // original fixed API is added only to this local diagnostic copy.
   const fi=instrument(ri.bytes,{fixed:true}),fsi=instrument(si.bytes,{fixed:true}),fwi=qaWebIndex(index,rb,fi.bytes,manifest.generated[r].sri);
   A.ok(fi.restoreExact&&fsi.restoreExact&&fwi.restoreExact);
   qa.fixedvoice={runtime:fi.bytes,index:fwi.bytes,single:fsi.bytes,proof:{qaRuntimeSHA:sha(fi.bytes),qaSingleSHA:sha(fsi.bytes),qaIndexSHA:sha(fwi.bytes),restoreExact:true,probePatchCount:ri.patchCount,fixedPatchCount:fi.patches}};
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
    const m=p.match(/^\/(old|next)\/(untouched|r7observe|fixedvoice)\/(single|web)\/junsei-simulator\/(.*)$/);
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
 const height={320:568,390:844,667:375,1365:920}[width],touch=width<=667;A.ok(height);
 const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'ja-JP',reducedMotion:'no-preference',serviceWorkers:mode==='untouched'?'allow':'block'});
 const p=await context.newPage();p.setDefaultTimeout(15000);const errors=[],foreign=[],blocked=[],since=host.denied.length;
 p.on('pageerror',e=>errors.push(String(e)));p.on('crash',()=>errors.push('renderer crash'));context.on('request',r=>{if(!host.isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin)});
 await context.route('**/*',async route=>{const r=route.request();if(host.isLocalUrl(r.url())||r.serviceWorker?.())await route.continue();else{blocked.push(new URL(r.url()).origin);await route.abort('blockedbyclient')}});
 if(mode==='r7observe'||mode==='fixedvoice')await context.addInitScript(C.installCollector);
 if(geometry)await context.addInitScript(()=>{window.__qaRaikoR1Geometry=v=>{if(!v.tuck)window.__qaLastGeometry=v;}});
 const click=async sel=>{const l=p.locator(sel);await l.waitFor({state:'visible'});A.equal(await l.count(),1,sel);A.ok(await l.isEnabled(),sel+' disabled');await(touch?l.tap():l.click())};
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
   if(mode==='untouched')A.equal(await p.evaluate(()=>typeof window.__qaR7Passive),'undefined','unmodified route received probe');
   else A.equal(await p.evaluate(()=>typeof window.__qaR7Passive),'function','missing read-only R7 probe');
   if(mode==='r7observe')A.equal(await p.evaluate(()=>typeof window.__qaRaikoR1Fixture),'undefined','fixture API in natural route');
   if(mode==='fixedvoice')A.equal(await p.evaluate(()=>typeof window.__qaRaikoR1Fixture),'object','fixture API absent');
   const geom=await p.locator('#gameCanvas').evaluate(e=>{const q=e.getBoundingClientRect();return {w:q.width,h:q.height,vw:innerWidth,doc:document.documentElement.scrollWidth,canvas:[e.width,e.height]}});
   A.ok(geom.w>100&&geom.h>60&&geom.w<=width+2&&geom.doc<=geom.vw+2,'cabinet invisible/overflow');if(width===667)A.ok(geom.w>=190,'landscape game not preserved');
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

module.exports={exactBuild,makeHost,open,artifactWriter,checkMatrix};
