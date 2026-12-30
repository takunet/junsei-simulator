'use strict';
const fs=require('node:fs/promises'),fss=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),crypto=require('node:crypto'),{chromium}=require('playwright');
const [root,out]=process.argv.slice(2),MAX_VIDEO=15000000,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const requestLog=[],blocked=[],consoleRows=[],pageErrors=[],faults=[],screens=[],start=new Date().toISOString();let browser,context,page,server,decoy,origin,report=null,video=null,phase='setup',decoyHits=0,wallStarted=0,checkStarted=0,rendererInfo=null,guard=null,preflightConsole=0;
const must=(v,m)=>{if(!v)throw Error(m)},write=(n,obj)=>fs.writeFile(path.join(out,n),JSON.stringify(obj,null,2));
const getServer=handler=>new Promise((resolve,reject)=>{const s=http.createServer(handler);s.once('error',reject);s.listen(0,'127.0.0.1',()=>resolve(s));});
const close=s=>s&&new Promise(resolve=>s.close(resolve));
const MIME={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8'};
const allowed=p=>p==='index.html'||/^[a-z0-9-]+\.mjs$/.test(p)||/^vendor\/(rapier|jolt|three)\/[a-zA-Z0-9.-]+$/.test(p);
const snap=async name=>{if(!page)return;await page.screenshot({path:path.join(out,name),fullPage:true,timeout:10000});screens.push(name);};
const query=async()=>page.evaluate(()=>({status:document.querySelector('#status')?.textContent,evidence:document.querySelector('#evidence')?.textContent,active:document.querySelector('#active')?.textContent,paid:document.querySelector('#paid')?.textContent,front:document.querySelector('#front')?.textContent,balance:document.querySelector('#wallet')?.textContent,startDisabled:document.querySelector('#start')?.disabled,downloadDisabled:document.querySelector('#download')?.disabled,videoHidden:document.querySelector('#video')?.hidden,videoHref:document.querySelector('#video')?.getAttribute('href')?.startsWith('blob:')??false}));
async function download(selector,file){const d=page.waitForEvent('download',{timeout:10000});await page.locator(selector).click({timeout:10000});const x=await d;await x.saveAs(path.join(out,file));return fs.readFile(path.join(out,file));}
(async()=>{await fs.mkdir(out,{recursive:true});try{
  server=await getServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');const rel=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));requestLog.push({method:req.method,path:rel});if(req.method!=='GET'||!allowed(rel)){res.writeHead(404);res.end();return;}
   const p=path.resolve(root,rel);if(!p.startsWith(path.resolve(root)+path.sep))throw Error('path confinement');const b=await fs.readFile(p);
   res.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream','cache-control':'no-store',
    'content-security-policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'"});res.end(b);
  }catch(e){res.writeHead(500);res.end(String(e));}});
  decoy=await getServer((req,res)=>{decoyHits++;res.end('decoy should receive no request');});origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,acceptDownloads:true,serviceWorkers:'block'});
  await context.route('**/*',async route=>{const u=route.request().url();if(u.startsWith(origin+'/')||u.startsWith('blob:')||u.startsWith('data:'))await route.continue();else {blocked.push({url:u,phase});await route.abort('blockedbyclient');}});
  page=await context.newPage();page.on('pageerror',e=>pageErrors.push({phase,error:String(e)}));page.on('console',m=>{if(consoleRows.length<1500)consoleRows.push({phase,type:m.type(),text:m.text().slice(0,2000)});});
  await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:15000});await page.locator('#prepare').waitFor();
  phase='fence-preflight';const dest='http://127.0.0.1:'+decoy.address().port+'/probe';const denied=await page.evaluate(async url=>{try{await fetch(url,{cache:'no-store'});return false;}catch{return true;}},dest);
  must(denied&&decoyHits===0,'external-origin local decoy fence failed');guard={origin,denied,decoyHits,serviceWorkers:'blocked',csp:'same-origin-only',blockedByRoute:blocked.filter(x=>x.phase==='fence-preflight').length};preflightConsole=consoleRows.length;
  phase='prepare';checkStarted=Date.now();await page.locator('#density').selectOption('40');await page.locator('#engine').selectOption('rapier');await page.locator('#quality').selectOption('low');await page.locator('#diag').uncheck();await page.locator('#record').check();
  await page.locator('#prepare').click();
  await page.waitForFunction(()=>!document.querySelector('#benchmark')?.disabled||!document.querySelector('#download')?.disabled||document.querySelector('#status')?.textContent.startsWith('未合格'),{},{timeout:90000});
  const initial=await query();await write('prepared-ui.json',{waitMs:Date.now()-checkStarted,...initial});await snap('prepared.png');
  rendererInfo=await page.evaluate(()=>{const cv=document.querySelector('#stage canvas'),g=cv?.getContext('webgl2'),d=g?.getExtension('WEBGL_debug_renderer_info');return{ua:navigator.userAgent,viewport:[innerWidth,innerHeight],devicePixelRatio,hardwareConcurrency:navigator.hardwareConcurrency,webgl2:!!g,graphics:g?(d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)):null};});
  must(rendererInfo.webgl2&&rendererInfo.viewport[0]===390,'WebGL2 or 390 viewport missing');
  if(!initial.downloadDisabled){report=JSON.parse(await download('#download','actual.json'));throw Error('physical preparation failed; original retained');}
  must(!initial.startDisabled,'preparation did not permit legitimate play');must(initial.active==='40'&&initial.paid==='0'&&initial.front==='0'&&initial.balance==='200','initial ownership or balance not exact');
  phase='play';wallStarted=Date.now();await page.locator('#benchmark').click();
  await page.waitForFunction(()=>!document.querySelector('#download')?.disabled||document.querySelector('#status')?.textContent.startsWith('未合格'),{},{timeout:42000});
  phase='finish';const observedWallMs=Date.now()-wallStarted;
  // The application stops MediaRecorder on result; wait briefly for final chunk and metadata.
  await page.waitForFunction(()=>document.querySelector('#video')?.hidden===false,{},{timeout:7000}).catch(()=>{});
  const u=await query();await write('end-ui.json',{observedWallMs,...u});await snap('finished.png');
  must(!u.downloadDisabled,'no actual result JSON from browser');const bytes=await download('#download','actual.json');report=JSON.parse(bytes);
  if(u.videoHref){const v=await download('#video','actual-wall.webm');must(v.length<=MAX_VIDEO,'recording exceeds cap');video={bytes:v.length,sha256:sha(v)};
   try{
   const file=path.join(out,'actual-wall.webm'),call=args=>JSON.parse(cp.execFileSync('ffprobe',['-v','error',...args,'-of','json',file],{timeout:5000,encoding:'utf8',maxBuffer:2*1024*1024}));
   video.ffprobe=call(['-show_entries','format=duration,size:stream=codec_name,width,height,avg_frame_rate,nb_frames']);
   const packets=call(['-select_streams','v:0','-show_packets','-show_entries','packet=pts_time,duration_time']).packets||[];
   const starts=packets.map(p=>Number(p.pts_time)),ends=packets.map(p=>Number(p.pts_time)+Number(p.duration_time));
   const valid=packets.length>0&&starts.every(Number.isFinite)&&ends.every(Number.isFinite)&&ends.every((v,i)=>v>=starts[i]);
   const span=valid?Math.max(...ends)-Math.min(...starts):null,fmt=Number(video.ffprobe.format?.duration);
   // A metadata duration alone cannot replace observed video packet timestamps.
   video.ffprobePacketCount=packets.length;video.ffprobePacketSpanSeconds=span;video.ffprobeFormatDurationSeconds=Number.isFinite(fmt)?fmt:null;
   video.verifiedDurationSeconds=valid&&span!==null&&Number.isFinite(span)?(Number.isFinite(fmt)?Math.min(span,fmt):span):null;
   video.verifiedAtLeast30Seconds=video.verifiedDurationSeconds!==null&&video.verifiedDurationSeconds>=30;
  }catch(e){video.ffprobeUnavailable=String(e).slice(0,200);video.verifiedDurationSeconds=null;video.verifiedAtLeast30Seconds=false;}}
  // All these are observations from actually completed browser run, not expected values inserted into the report.
  const r=report.report,m=r?.metrics,l=r?.ledger,events=report.events||[],done=l?.done||[],inserted=events.filter(x=>x.type==='inserted'&&Number.isSafeInteger(x.id));
  const checks={wallThirty:report.wallSeconds>=30&&report.wallSeconds<32,exact3600:r?.runningTick===3600&&report.simSeconds===30,
   initial40:l?.initial===40,thirtyInputs:l?.paid===30&&inserted.length===30&&new Set(inserted.map(x=>x.id)).size===30,
   prepareTwoDryCycles:m?.dryTicks===816,nativeFaultNone:r?.firstFault==null,conservation:l&&l.initial+l.paid===l.active+done.length&&l.balance===200-l.paid+l.front&&new Set(done.map(x=>x[0])).size===done.length,
   nativeCounts:m&&m.nativeInventoryChecks===m.settleTicks+m.dryTicks+r.runningTick&&m.nativeRemovalChecks===done.length,
   rendered30fps:report.fps>=30,distinctRenderedAtLeast900:report.renderedDistinctPhysicsTicks>=900,receivedCountSeparate:Number.isInteger(report.receivedDistinctPhysicsTicks),
   actualVideoBounded:!!video&&video.bytes===report.video?.bytes&&report.video?.truncated===false&&report.video?.fullThirtySecondWindow===true,
   exteriorNone:!m?.outside?.length,externalNone:blocked.every(x=>x.phase==='fence-preflight')&&decoyHits===0,errorsNone:pageErrors.length===0};
  const stages={guide:m?.guide?.length??0,upper:m?.upper?.length??0,lower:m?.lower?.length??0,stackSample:m?.stacked?.length??0,front:l?.front??0,pocketLeft:l?.pocketsLeft??0,pocketRight:l?.pocketsRight??0,
   depthMaxMm:m?.contactMaxMm??null,p95OfPerSampleP95DepthMm:m?.p95OfPerSampleP95DepthMm??null,depthDefinition:m?.depthStatistic??null};
  const separateQuality={
   ffprobeActualVideoAtLeast30Seconds:video?.verifiedAtLeast30Seconds===true,
   sampledMaxPenetrationBelowOneMedalThickness:Number.isFinite(stages.depthMaxMm)&&stages.depthMaxMm<1.6,
   stackContactSampleObserved:stages.stackSample>0
  };
  const summary={scope:'40 initial Rapier 390x844; synthetic medals only, no production or actual money',checks,stages,separateQuality,basicContinuousPass:Object.values(checks).every(Boolean),naturalFrontObserved:stages.front>0,naturalFeedObserved:stages.upper>0&&stages.lower>0,
   notProductionAccepted: true,wallSeconds:report.wallSeconds,simSeconds:report.simSeconds,observedBrowserMs:observedWallMs,fps:report.fps,actualRenderFrames:report.actualRenderFrames,renderedDistinctPhysicsTicks:report.renderedDistinctPhysicsTicks,receivedDistinctPhysicsTicks:report.receivedDistinctPhysicsTicks,video,rendererInfo,guard,nativeStepP95:m?.stepP95??null,observationP95:m?.observeP95??null,renderP95:report.renderP95??null};
  await write('summary.json',summary);
  // Zero front/failed feed/low fps are not silently treated as complete.
  if(!summary.basicContinuousPass||!summary.naturalFrontObserved||!summary.naturalFeedObserved||!Object.values(separateQuality).every(Boolean))process.exitCode=3;
 }catch(e){faults.push({phase,error:String(e),stack:e.stack});process.exitCode=2;if(page){try{await snap('fault.png');await write('fault-ui.json',await query());}catch(_){}}}
 finally{await write('audit.json',{start,end:new Date().toISOString(),phase,faults,screens,requestLog,routeBlocked:blocked,pageErrors,consoleRows,guard,rendererInfo,video,hasActualJson:!!report,decoyHits,localRuntimeOnly:true});await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await close(server);await close(decoy);}})();
