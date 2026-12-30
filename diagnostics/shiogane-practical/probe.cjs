'use strict';
const fs=require('node:fs/promises'),fss=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),crypto=require('node:crypto'),{chromium}=require('playwright');
const [root,out]=process.argv.slice(2),MAX_VIDEO=15000000,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const requestLog=[],blocked=[],consoleRows=[],pageErrors=[],faults=[],screens=[],start=new Date().toISOString();let browser,context,page,server,decoy,origin,report=null,video=null,phase='setup',prepReceipt=null,decoyHits=0,wallStarted=0,checkStarted=0,rendererInfo=null,guard=null,preflightConsole=0;
const must=(v,m)=>{if(!v)throw Error(m)},write=(n,obj)=>fs.writeFile(path.join(out,n),JSON.stringify(obj,null,2));
const getServer=handler=>new Promise((resolve,reject)=>{const s=http.createServer(handler);s.once('error',reject);s.listen(0,'127.0.0.1',()=>resolve(s));});
const close=s=>s&&new Promise(resolve=>s.close(resolve));
const MIME={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8'};
const allowed=p=>p==='index.html'||/^[a-z0-9-]+\.mjs$/.test(p)||/^vendor\/(rapier|jolt|three)\/[a-zA-Z0-9.-]+$/.test(p);
const snap=async name=>{if(!page)return;await page.screenshot({path:path.join(out,name),fullPage:true,timeout:10000});screens.push(name);};
const query=async()=>page.evaluate(()=>({status:document.querySelector('#status')?.textContent,evidence:document.querySelector('#evidence')?.textContent,active:document.querySelector('#active')?.textContent,paid:document.querySelector('#paid')?.textContent,front:document.querySelector('#front')?.textContent,balance:document.querySelector('#wallet')?.textContent,startDisabled:document.querySelector('#start')?.disabled,downloadDisabled:document.querySelector('#download')?.disabled,videoHidden:document.querySelector('#video')?.hidden,videoHref:document.querySelector('#video')?.getAttribute('href')?.startsWith('blob:')??false}));
function verifyPreparation(raw){
 const m=raw.metrics,l=raw.ledger,s=m.preparationMotionSamples,settle=m.settleTicks,dry=m.dryTicks;
 must(raw.config.guideTopology==='open-downward-side-rails'&&raw.config.guideInnerWidthD===15&&raw.config.guideOpenBottom===true,'open-bottom guide variant not actual selected config');
 const prep=s.filter(z=>z.label==='retracted-gravity'),tail=prep.slice(-5),dr=s.filter(z=>z.label==='zero-input-motor'),ids=Array.from({length:40},(_,i)=>i+1);
 const expectedSample=x=>x.rows.length===40&&x.rows.map(r=>r.id).slice().sort((a,b)=>a-b).every((id,i)=>id===ids[i])&&x.rows.every(r=>[...r.p,...r.q,...r.v,...r.w].every(Number.isFinite));
 must(settle>=1200&&settle<=2400&&dry===816&&m.nativeInventoryChecks===settle+dry&&m.nativeRemovalChecks===0&&m.outside.length===0&&m.prePlayTerminals.length===0,'preparation actual clock/native ownership');
 must(l.initial===40&&l.active===40&&l.paid===0&&l.balance===200&&l.done.length===0&&l.front===0&&l.pocketsLeft===0&&l.pocketsRight===0,'preparation no-activity ledger');
 must(m.strictAt1200?.tick===1200&&m.strictAt1200.original246FailureRetained===true&&typeof m.strictAt1200.passed==='boolean'&&prep.some(x=>x.settleTick===1200),'old strict threshold independently reported');
 must(prep.length===settle/30&&dr.length===28&&dr.at(-1).dryTick===816&&s.every(expectedSample)&&tail.length===5&&tail.at(-1).settleTick-tail[0].settleTick===120,'full 30-tick sample coverage / exact owners');
 const detailed=s.filter(x=>x.contacts&&x.contacts.allIDDetailRetained),windows=[...prep.filter(x=>x.settleTick>=1080&&x.settleTick<=1200),...tail,...dr.filter(x=>816-x.dryTick<=120)];must(s.filter(x=>x.contacts).every(x=>Array.isArray(x.contacts.id40Contacts)&&Number.isSafeInteger(x.contacts.allIDContactPairCount))&&windows.every(x=>x.contacts?.allIDDetailRetained&&Array.isArray(x.contacts.allIDContacts)&&x.contacts.allIDContacts.length===x.contacts.allIDContactPairCount),'individual native contact/impulse windows not retained');
 must(detailed.every(x=>x.contacts.allIDContacts.every(c=>c.a&&c.b&&Array.isArray(c.points)&&Array.isArray(c.solver)&&c.points.every(p=>Number.isFinite(p.distanceD)&&Number.isFinite(p.depthMm)))), 'individual contact frame malformed');

 const norm=v=>Math.hypot(...v),origin=new Map(tail[0].rows.map(q=>[q.id,q]));let displacement=0,rotation=0,edge=0,lin=0,ang=0;
 for(const sample of tail)for(const q of sample.rows){const a=origin.get(q.id),dx=norm(q.p.map((v,i)=>v-a.p[i])),dq=2*Math.acos(Math.min(1,Math.abs(q.q.reduce((sum,v,i)=>sum+v*a.q[i],0)/(norm(q.q)*norm(a.q)))));displacement=Math.max(displacement,dx);rotation=Math.max(rotation,dq);if(a.p[2]>=12.7||q.p[2]>=12.7)edge=Math.max(edge,q.p[2]-a.p[2],0);lin=Math.max(lin,norm(q.v));ang=Math.max(ang,norm(q.w));}
 const checkDepth=a=>{const d=a.map(x=>x.contacts?.maxMm);must(d.every(Number.isFinite),'unavailable prep contact depth');return Math.max(...d);},depth=checkDepth(tail),dryMax=checkDepth(dr);
 const gate=displacement<=.05&&rotation<=.1&&edge<=.05&&lin<=.5&&ang<=2&&depth<1.6&&dryMax<1.6;must(gate&&m.practicalWindow?.pass&&m.dryDepth?.pass&&m.practicalPreparationPass,'new practical preparation gate not both observed and stated');
 const approx=(a,b)=>Math.abs(a-b)<=1e-8;must(approx(displacement*.0244*1000,m.practicalWindow.maxDisplacementMm)&&approx(rotation,m.practicalWindow.maxRotationRad)&&approx(edge*.0244*1000,m.practicalWindow.maxFrontZoneForwardMm)&&approx(depth,m.practicalWindow.sampledMaxDepthMm)&&approx(dryMax,m.dryDepth.maxMm),'independent sample measure mismatch');
 return{strictAt1200:m.strictAt1200,strictFinal:m.strictSettle,practicalAt1200:m.practicalAt1200,practicalFinal:m.practicalWindow,dryDepth:m.dryDepth,independentSampleGate:gate,settle,dry,sampleCount:s.length,guideTopology:raw.config.guideTopology,guideOpenBottom:raw.config.guideOpenBottom,id40ContactRows:s.filter(x=>x.contacts).reduce((n,x)=>n+x.contacts.id40Contacts.length,0),allIDDetailSamples:detailed.length,movingAt1200:prep.find(x=>x.settleTick===1200).summary,scope:'sampled native state, not continuous proof; original #246 NG remains'};
}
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
  must(!initial.startDisabled,'preparation did not permit legitimate play');must(initial.active==='40'&&initial.paid==='0'&&initial.front==='0'&&initial.balance==='200','initial ownership or balance not exact');const prepBytes=await download('#prepDownload','actual-preparation.json');prepReceipt=verifyPreparation(JSON.parse(prepBytes));await write('preparation-verified.json',prepReceipt);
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
   actualReleaseRoutes:Array.isArray(m?.feedStarts)&&m.feedStarts.length===30&&m.feedStarts.every((e,i)=>e.id===inserted[i]?.id&&Math.abs(e.p.x)<=6.75+1e-5&&Math.abs(e.p.y-2.2)<1e-5&&e.p.z>=2.19-1e-5&&e.p.z<=2.37+1e-5&&Math.abs(e.v.y+.7)<1e-5&&Math.abs(e.v.z-.2)<1e-5&&e.radiusD>.5&&e.p.x+e.radiusD<7.5&&e.p.x-e.radiusD> -7.5),

   prepareTwoDryCycles:m?.dryTicks===816,independentPracticalPreparation:prepReceipt?.independentSampleGate===true&&m?.practicalPreparationPass===true,nativeFaultNone:r?.firstFault==null,conservation:l&&l.initial+l.paid===l.active+done.length&&l.balance===200-l.paid+l.front&&new Set(done.map(x=>x[0])).size===done.length,
   nativeCounts:m&&m.nativeInventoryChecks===m.settleTicks+m.dryTicks+r.runningTick&&m.nativeRemovalChecks===done.length,
   rendered30fps:report.fps>=30,distinctRenderedAtLeast900:report.renderedDistinctPhysicsTicks>=900,receivedCountSeparate:Number.isInteger(report.receivedDistinctPhysicsTicks),
   actualVideoBounded:!!video&&video.bytes===report.video?.bytes&&report.video?.truncated===false&&report.video?.fullThirtySecondWindow===true,
   exteriorNone:!m?.outside?.length,externalNone:blocked.every(x=>x.phase==='fence-preflight')&&decoyHits===0,errorsNone:pageErrors.length===0};
  const stages={actualFeedRelease:m?.feedStarts?.length??0,guideSideContact:m?.guide?.length??0,upper:m?.upper?.length??0,lower:m?.lower?.length??0,stackSample:m?.stacked?.length??0,front:l?.front??0,pocketLeft:l?.pocketsLeft??0,pocketRight:l?.pocketsRight??0,
   depthMaxMm:m?.contactMaxMm??null,p95OfPerSampleP95DepthMm:m?.p95OfPerSampleP95DepthMm??null,depthDefinition:m?.depthStatistic??null};
  const separateQuality={
   ffprobeActualVideoAtLeast30Seconds:video?.verifiedAtLeast30Seconds===true,
   sampledMaxPenetrationBelowOneMedalThickness:Number.isFinite(stages.depthMaxMm)&&stages.depthMaxMm<1.6,
   stackContactSampleObserved:stages.stackSample>0
  };
  const summary={scope:'40 initial Rapier 390x844; synthetic medals only, no production or actual money',checks,stages,separateQuality,basicContinuousPass:Object.values(checks).every(Boolean),naturalFrontObserved:stages.front>0,naturalFeedObserved:stages.upper>0&&stages.lower>0,
   notProductionAccepted: true,prepReceipt,wallSeconds:report.wallSeconds,simSeconds:report.simSeconds,observedBrowserMs:observedWallMs,fps:report.fps,actualRenderFrames:report.actualRenderFrames,renderedDistinctPhysicsTicks:report.renderedDistinctPhysicsTicks,receivedDistinctPhysicsTicks:report.receivedDistinctPhysicsTicks,video,rendererInfo,guard,nativeStepP95:m?.stepP95??null,observationP95:m?.observeP95??null,renderP95:report.renderP95??null};
  await write('summary.json',summary);
  // Zero front/failed feed/low fps are not silently treated as complete.
  if(!summary.basicContinuousPass||!summary.naturalFrontObserved||!summary.naturalFeedObserved||!Object.values(separateQuality).every(Boolean))process.exitCode=3;
 }catch(e){faults.push({phase,error:String(e),stack:e.stack});process.exitCode=2;if(page){try{await snap('fault.png');await write('fault-ui.json',await query());}catch(_){}}}
 finally{await write('audit.json',{start,end:new Date().toISOString(),phase,faults,screens,requestLog,routeBlocked:blocked,pageErrors,consoleRows,guard,rendererInfo,video,hasActualJson:!!report,decoyHits,localRuntimeOnly:true});await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await close(server);await close(decoy);}})();
