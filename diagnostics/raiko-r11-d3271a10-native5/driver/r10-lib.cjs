'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),A=require('node:assert/strict'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {qaWebIndex}=require('./instrumentation.cjs'),N=require('./natural.cjs'),G=require('./v5.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),stamp=()=>new Date().toISOString();
const officialScripts=require('./official-scripts.json'),R10=require('./probe-r10.cjs'),Cause=require('./cause-probe.cjs');
const SOURCE_SHA={old:'6d06215f69b9fa94a5d5f68909c2417456cb6155ffb664df505572807ec55393',next:'6006796204e19a01108d74474560e5c2433d53b7e726b6836248d173cf06c2c3'};
const CAST_SHA={old:'c02624af2c83123e26f397c8da30009713efbd16d17b631a5fc28fba14ff3c1b',next:'848013f2f69c085d2e033f1e5995a728f44fe7681c4813bcbe54887666dea130'};
const expect=(v,m)=>A.ok(v,m);
function exactBuild(side,p){
 const single=fs.readFileSync(path.resolve(p.single)),dir=path.resolve(p.web),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),manifest=JSON.parse(raw);
 expect(/^[0-9a-f]{40}$/.test(p.tree),'missing exact tree');
 A.equal(sha(single),manifest.offlineSha256);A.equal(sha(single),p.singleSHA);A.equal(sha(raw),p.manifestSHA);A.equal(sha(fs.readFileSync(p.source)),SOURCE_SHA[side]);A.equal(sha(fs.readFileSync(path.join(path.dirname(path.resolve(p.source)),'cabinet_show_cast.js'))),CAST_SHA[side]);
 const allow=new Map(Object.entries({...manifest.generated,...manifest.staticFiles}));allow.set('web-manifest.json',{sha256:sha(raw),bytes:raw.length});
 for(const [name,e] of allow){const f=path.resolve(dir,name);A.ok(f.startsWith(dir+path.sep));const b=fs.readFileSync(f);A.equal(b.length,e.bytes,name);A.equal(sha(b),e.sha256,name);}
 const runtime=[...allow.keys()].filter(n=>/\/runtime-[a-f0-9]+\.js$/.test(n));A.equal(runtime.length,1);
 const r=runtime[0],rb=fs.readFileSync(path.join(dir,r)),index=fs.readFileSync(path.join(dir,'index.html'));A.equal(sha(rb),p.runtimeSHA);
 const low=[...allow.keys()].filter(n=>/\/raiko-low-[a-f0-9]+\.js$/.test(n));A.equal(low.length,1);
 const catalog=fs.readFileSync(path.join(path.dirname(path.resolve(p.source)),'art','raiko103-ordinary','asset-catalog.json'));
 const follow=fs.readFileSync(path.join(path.dirname(path.resolve(p.source)),'art','raiko103-ordinary-followup','asset-catalog.json'));
 A.equal(sha(catalog),'c7d361d43c35d6b9466c76275bef88bb49973a8317060d197102d463da7c4387');
 A.equal(sha(follow),'0ed408987ae95ff1d034c8385d19c0facde4da4ffd1513c6ad2530e078ff04f3');
 A.equal(sha(fs.readFileSync(path.join(dir,low[0]))),'238af240cff929cc1b191598b21e2c41e59bbd06bfa8e2ed0b802adc0a7663aa');
 
 const qa={};
 if(side==='next'||side==='old'){
   for(const [mode,fixed,count]of [['r10observe',false,7],['fixedr10',true,7]]){
     let ri=R10.instrument(rb,{side,fixed}),si=R10.instrument(single,{side,fixed});
     A.equal(ri.patchCount,count);A.equal(si.patchCount,count);A.ok(ri.restoreExact&&si.restoreExact);
     if(side==='next'&&!fixed){const a=Cause.instrument(ri.bytes),b=Cause.instrument(si.bytes);A.equal(a.patchCount,13);A.equal(b.patchCount,13);A.ok(a.restoreExact&&b.restoreExact);ri={...ri,bytes:a.bytes,patchCount:ri.patchCount+a.patchCount};si={...si,bytes:b.bytes,patchCount:si.patchCount+b.patchCount};}
     A.equal(ri.patchCount,si.patchCount);
     const wi=qaWebIndex(index,rb,ri.bytes,manifest.generated[r].sri);A.ok(wi.restoreExact);
     qa[mode]={runtime:ri.bytes,index:wi.bytes,single:si.bytes,proof:{qaRuntimeSHA:sha(ri.bytes),qaSingleSHA:sha(si.bytes),qaIndexSHA:sha(wi.bytes),restoreExact:true,patchCount:ri.patchCount,fixedOnly:fixed}};
   }
 }
 for(const [name,h] of Object.entries(officialScripts)){
  const expected=h;
  A.equal(sha(fs.readFileSync(path.join(path.resolve(p.scripts),name))),expected,'official gate '+name);
 }
 const engineSHA=sha(fs.readFileSync(p.engine));A.equal(engineSHA,p.engineSHA);
 const sdir=path.dirname(path.resolve(p.source)),writerPath=path.join(sdir,'free-save-gate.js'),hostPath=path.join(sdir,'v5-finance-host.js'),writerSHA=sha(fs.readFileSync(writerPath)),hostSHA=sha(fs.readFileSync(hostPath));
 A.equal(writerSHA,'df07ae07a0ea4fd38c135d8c3eb0be5fa33b2a6f14c7af50f143ba960e84b187');A.equal(hostSHA,'ca5d364d80efaf626ac6fa2d6079d80882d28f163f4e14dbcf26f962bb505947');
 const writer=require(writerPath),financeHost=require(hostPath);
 return {single,dir,allow,manifest,qa,runtime:r,engine:require(path.resolve(p.engine)),writer,financeHost,writerSHA,hostSHA,engineSHA,proof:{tree:p.tree,source:SOURCE_SHA[side],castSource:CAST_SHA[side],runtimeSHA:sha(rb),singleSHA:sha(single),manifestSHA:sha(raw),files:allow.size,qa:Object.fromEntries(Object.entries(qa).map(([k,v])=>[k,v.proof])),engineSHA}};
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
    const m=p.match(/^\/(old|next)\/(untouched|r10observe|fixedr10)\/(single|web)\/junsei-simulator\/(.*)$/);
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
 if(mode==='r10observe'||mode==='fixedr10')await context.addInitScript(R10.installCollector);
 if(mode==='r10observe'&&side==='next')await context.addInitScript(Cause.installCollector);
 if(mode==='fixedr10')await context.addInitScript(()=>{window.__qaR10Geometry=v=>{if(!v.tuck)window.__qaR10LiveGeometry=v;}});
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
   if(mode==='untouched')A.equal(await p.evaluate(()=>typeof window.__qaR10Raw),'undefined','unmodified route received probe');
   else A.equal(await p.evaluate(()=>typeof window.__qaR10Raw),'function','observer absent');
   if(mode==='r10observe')A.equal(await p.evaluate(()=>typeof window.__qaR10Fixed),'undefined','fixture API in natural route');
   if(mode==='fixedr10')A.equal(await p.evaluate(()=>typeof window.__qaR10Fixed),'object','fixture API absent');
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

module.exports={exactBuild,makeHost,open,artifactWriter};
