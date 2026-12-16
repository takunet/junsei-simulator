'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {parseArgs}=require('node:util');
const {performance}=require('node:perf_hooks');
const {setTimeout:delay}=require('node:timers/promises');
const {installMemoryProbe,memorySample}=require('./playwright-memory-probe.cjs');
const {installVboProbe}=require('./playwright-vbo-probe.cjs');

const RELEASE='ffc23bbfeb56a6b4cad355023f9b243bd3366966';
const BLOB='e404ba8c0996a2a4fe48922b0939a7d38dd0079b';
const ENTRY='http://127.0.0.1/?mode=free';
const VIEW={width:390,height:844};
const CLOSE_MILESTONES=[0,2000,15000];

function configuration(argv){
  const {values}=parseArgs({args:argv,options:{html:{type:'string'},output:{type:'string'},
    dpr:{type:'string',default:'all'},rounds:{type:'string',default:'3'},executable:{type:'string'},
    'verify-inputs':{type:'boolean'},stock:{type:'boolean'},audio:{type:'boolean'}}});
  assert.ok(['all','1','2'].includes(values.dpr),'--dpr must be 1, 2 or all');
  assert.ok(/^[1-6]$/.test(values.rounds),'Use --rounds 1 to 6; this runner is not a long soak');
  assert.ok(values.html,'Specify --html /absolute/path/to/pinned-index.html');
  const input=path.resolve(values.html),bytes=fs.readFileSync(input);
  assert.ok(bytes.length<=32*1024*1024,'Expected the pinned standalone HTML');
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,BLOB,'The input must be the exact generated ffc23bb HTML (not the published page URL or staged later candidate)');
  const root=values.output?path.resolve(values.output):null;
  if(!values['verify-inputs'])assert.ok(root,'Specify a new/empty --output directory');
  const plan={release:RELEASE,blob,file:input,size:bytes.length,
    sha256:createHash('sha256').update(bytes).digest('hex'),view:VIEW,dprs:values.dpr==='all'?[1,2]:[Number(values.dpr)],
    rounds:values.audio?1:Number(values.rounds),scenario:values.audio?'cabinet-audio-only':'fish-town-market-town',
    diagnosticProbe:!values.stock,closeMs:CLOSE_MILESTONES,isolation:'one fresh offline Chromium/profile per DPR'};
  return {bytes,plan,root,executable:values.executable,preflight:!!values['verify-inputs']};
}

function linuxProcessBytes(pid){
  if(!Number.isSafeInteger(pid)||pid<1)return {status:'unavailable',reason:'invalid PID'};
  const safeRead=f=>fs.readFileSync('/proc/'+pid+'/'+f,'utf8');
  try{
    const status=safeRead('status');
    const name=status.match(/^Name:\s*(.+)$/m)?.[1]||'';
    // A CDP PID may be from another namespace. Do not confuse a host process with the browser.
    if(!/chrome|chromium|headless/i.test(name))return{status:'unavailable',reason:'PID not identifiable as local Chromium'};
    const value=(text,key)=>{
      const line=text.split('\n').find(l=>l.startsWith(key+':'));
      const found=line?.match(/:\s*(\d+)\s+kB\s*$/);
      return found?Number(found[1])*1024:null;
    };
    const rss=value(status,'VmRSS');
    let pss,pssReason;
    try { pss=value(safeRead('smaps_rollup'),'Pss');if(pss==null)pssReason='Pss field missing'; }
    catch(err){ pss=null;pssReason=err.code||'read failed'; }
    return {status:rss==null?'unavailable':'observed',name,rssBytes:rss,pssBytes:pss,
      rssReason:rss==null?'VmRSS field missing':null,pssReason:pssReason??null,
      hwmBytes:value(status,'VmHWM')};
  }catch(err){return{status:'unavailable',reason:err.code||'proc status read failed'};}
}
async function processSample(browserCDP,error){
  if(!browserCDP)return {status:'unavailable',reason:error||'browser CDP session unavailable',processes:[]};
  try {
    const {processInfo}=await browserCDP.send('SystemInfo.getProcessInfo');
    if(!Array.isArray(processInfo))return{status:'unavailable',reason:'no Chromium process list',processes:[]};
    const processes=processInfo.filter(p=>/browser|renderer|gpu/i.test(p.type))
      .map(p=>({type:p.type,pid:p.id,cpuSeconds:p.cpuTime,os:linuxProcessBytes(p.id)}));
    const classes={};
    for(const [family,re] of Object.entries({renderer:/renderer/i,gpu:/gpu/i,browser:/^browser$/i})){
      const members=processes.filter(p=>re.test(p.type));
      classes[family]=members.length?{status:members.some(p=>p.os.status==='observed')?'observed':'unavailable',
        reason:members.every(p=>p.os.status!=='observed')?'proc files unreadable or PID not resolvable':null,
        pidCount:members.length}:{status:'unavailable',reason:'process type not reported',pidCount:0};
    }
    return {status:processes.some(p=>p.os.status==='observed')?'observed':'unavailable',classes,processes,
      attribution:'Chrome browser lifetime: every renderer/GPU/browser PID reported by browser CDP, not a proven PID-to-page mapping; do not sum shared RSS'};
  } catch(err){return{status:'unavailable',reason:String(err.message||err),processes:[]};}
}
function resourcesOf(result,withProbe){
  const app=result.app||{};
  const dom=(app.domCanvas||[]).reduce((a,c)=>{
    const size=Number.isFinite(c.width*c.height)?4*c.width*c.height:0;
    a.total+=size;if(c.visible)a.visible+=size;if(c.inSubview)a.lastSubview+=size;
    return a;
  },{total:0,visible:0,lastSubview:0});
  const observedCanvas=app.knownCanvas;
  const resultCanvas={status:app.domCanvas?'observed':'unavailable',domCanvases:app.domCanvas||[],nominalOneRgba8BackingBytes:dom,
    observedCanvases:Array.isArray(observedCanvas)?observedCanvas:null,
    nominalTrackedDetachedBytes:Array.isArray(observedCanvas)?observedCanvas.filter(c=>!c.connected).reduce((n,c)=>n+c.nominalOneColorBytes,0):null,
    offscreenStatus:Array.isArray(observedCanvas)?'observed weakly':'unavailable (requires probe and WeakRef)',
    contextRequests:app.canvasContextCountSinceLaunch??null};
  return {canvas:resultCanvas,
    pcm:app.audio?{status:'observed',...app.audio}:{status:'unavailable',reason:withProbe?'probe unavailable':'stock run (no decode observers)'}};
}
function waitMs(until){return delay(Math.max(0,until-performance.now()));}

async function profile({chromium,settings,dpr,append}) {
  const {plan,bytes}=settings,withProbe=plan.diagnosticProbe;
  const launch={headless:true,args:['--enable-unsafe-swiftshader']};
  if(settings.executable)launch.executablePath=path.resolve(settings.executable);
  const result={dpr,status:'failed',samples:0,visits:[],pageErrors:[],routeBlocked:0,chromium:null};
  let browser,browserCDP,browserCdpError,context,crashed=false;
  try{
    browser=await chromium.launch(launch);
    result.chromium=browser.version();
    try {browserCDP=await browser.newBrowserCDPSession();}
    catch(error){browserCdpError=String(error.message||error);}
    const scope={viewport:VIEW,deviceScaleFactor:dpr,isMobile:true,hasTouch:true,locale:'ja-JP',
      timezoneId:'Asia/Tokyo',offline:true,serviceWorkers:'block',acceptDownloads:false,reducedMotion:'no-preference'};
    context=await browser.newContext(scope);
    let served=false;
    await context.route('**/*',route=>{
      const request=route.request();
      if(!served&&request.isNavigationRequest()&&request.method()==='GET'&&request.url()===ENTRY){
        served=true;
        return route.fulfill({status:200,body:bytes,contentType:'text/html; charset=utf-8'});
      }
      result.routeBlocked++;
      return route.abort();
    });
    if(withProbe){
      await context.addInitScript(installMemoryProbe);
      await context.addInitScript(installVboProbe);
    }
    const page=await context.newPage();
    page.setDefaultTimeout(24000);
    page.on('pageerror',e=>{
      result.pageErrors.push(e.message);
      append('events',{dpr,type:'pageerror',error:e.message});
    });
    page.on('crash',()=>{crashed=true;append('events',{dpr,type:'page-crash'});});
    let cdp,cdpError;
    try {cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');}
    catch(error){cdpError=String(error.message||error);}
    const thisPage=cdp||{send(){throw new Error(cdpError||'page CDP unavailable');}};
    const hit=(id)=>page.locator('#'+id).tap();
    const visible=(selector)=>page.locator(selector).waitFor({state:'visible'});
    const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
    const clock=()=>page.evaluate(()=>{
      const c=window.__JUN_CORE,s=c?.getSave(),r=s?.rpg;
      return {mode:c?.mode,day:s?.day,slot:r?.timeSlot,clock:window.__JUN_TOWN_CLOCK?.read(s)?.label,
        wallet:s?.walletYen,hp:r?.hp,cabinetClock:s?.clockMin};
    });
    const state=()=>page.evaluate(()=>{
      const t=window.__JUN_3D?.getTownState?.(), sfx=window.__JUN_CORE?.sfx, b=sfx?.activeCustomBgm?.buffer;
      return {townWebGL:document.querySelector('#town3dCanvas')?.dataset.townWebgl||null,
        townPosition:t?[t.junX,t.junZ]:null,
        fishingRenderer:document.querySelector('.onomichi-fishing-scene')?.dataset.renderer||null,
        activeSubView:!!document.querySelector('#rpgSubView.open'),
        marketState:document.querySelector('#rpgSubView.open #junMarketCanvas')?
          (document.querySelector('#rpgSubView.open .jun-market-fallback')?'fallback':'3D panel'):null,
        viewport:[innerWidth,innerHeight,devicePixelRatio],track:sfx?.trackId??null,
        activeCabinetPcm:b?{bytes:4*b.length*b.numberOfChannels,frames:b.length,channels:b.numberOfChannels,hz:b.sampleRate}:null};
    });
    async function sample(label,round=null,facility=null,closedAt=null,targetMs=null){
      if(crashed||page.isClosed())throw new Error('page unavailable during '+label);
      const mark=performance.now(), offset=closedAt==null?null:Math.round(mark-closedAt);
      const [metrics,host,gl,screen]=await Promise.all([
        memorySample({page,cdp:thisPage,label,withProbe}),
        processSample(browserCDP,browserCdpError),
        withProbe?page.evaluate(()=>window.__JUN_VBO_OBSERVE?.snapshot()||
          {status:'unavailable',reason:'WebGL buffer observer is missing'}):Promise.resolve({status:'unavailable',reason:'stock run'}),
        state()
      ]);
      const logical=resourcesOf(metrics,withProbe);
      logical.vbo=gl;
      if(!withProbe&&screen.activeCabinetPcm)
        logical.pcm={status:'partial',activeCabinetPcm:screen.activeCabinetPcm,reason:'no probe: only the existing playing track'};
      const row={label,dpr,round,facility,at:metrics.at,targetMs,actualMsAfterClose:offset,screen,
        measuredInMs:Math.round(performance.now()-mark),processMemory:host,logical,
        jsAndDom:{jsHeapUsed:metrics.jsHeapUsed??null,jsHeapTotal:metrics.jsHeapTotal??null,dom:metrics.dom,engineStorage:metrics.engineStorage}};
      result.samples++;
      append('metrics',row);
      if(label==='postClose-15s'||label==='ready')
        console.log('DPR',dpr,'run',round||'-',facility||'-',label,'rss',host.classes?.renderer?.status||host.status,
          'canvas',logical.canvas.nominalOneRgba8BackingBytes.visible,'vbo',gl.status,'track',screen.track);
      return row;
    }
    async function close(){
      await hit('subViewBackBtn');
      const ended=performance.now();  // After the real tap event and synchronous cleanup, before waits or metrics.
      await page.locator('#rpgSubView.open').waitFor({state:'detached'});
      return ended;
    }
    async function aftermath(round,facility,closedAt){
      const measurements=[];
      for(const ms of CLOSE_MILESTONES){
        await waitMs(closedAt+ms);
        const row=await sample(ms===0?'postClose-0s':ms===2000?'postClose-2s':'postClose-15s',round,facility,closedAt,ms);
        measurements.push(row.actualMsAfterClose);
        assert.equal(row.screen.activeSubView,false,'must measure the returned town');
      }
      return measurements;
    }
    async function warp(target,to){
      assert.equal(await page.locator('#rpgSubView.open').count(),0,'warp must start from town');
      await hit('navWarpBtn');await hit(target);await visible(to);
    }
    await page.goto(ENTRY,{waitUntil:'domcontentloaded'});
    await visible('#modeFreeLink[aria-current="page"]');
    await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await visible('#homeCookingQuickBtn');await close();
    await frames();
    const stable=await clock(), first=await sample('townBaseline');
    assert.deepEqual([stable.mode,stable.day,stable.slot,stable.clock,stable.wallet],['free',1,0,'09:00',30000],
      'fixture unexpectedly changed from ordinary new free life');
    assert.deepEqual(first.screen.viewport,[VIEW.width,VIEW.height,dpr],'incorrect viewport or DPR');

    if(plan.scenario==='cabinet-audio-only'){
      await warp('locPachinko','[data-no="103"]');
      await page.locator('[data-no="103"]').tap();
      await hit('sitMachineBtn');
      await page.waitForFunction(()=>window.__JUN_CORE?.sfx?.trackId==='M09'&&window.__JUN_CORE.sfx.activeCustomBgm?.buffer?.duration>100);
      const liveAudio=await sample('playing',1,'pachinko-103');
      assert.equal(liveAudio.screen.track,'M09');
      await hit('pachiFloorBtn');
      await visible('#tabPachiFloor');
      const back=performance.now();
      const afterTrack=await sample('leftCabinet',1,'pachinko-103',back,0);
      assert.equal(afterTrack.screen.track,null,'cabinet track did not stop');
      const ms=await aftermath(1,'pachinko-103',await close());
      result.visits.push({round:1,facility:'pachinko-103',track:'M09',measurementsMs:ms,kind:'separate normal seat/leave, no play'});
    } else {
      for(let round=1;round<=plan.rounds;round++){
        for(const facility of ['fishing','halows']){
          assert.deepEqual(await clock(),stable,'entry changed free-life time, funds or HP');
          await sample('townBefore',round,facility);
          if(facility==='fishing'){
            await warp('locQuay','#quayFishing');await hit('quayFishing');
            await visible('#fishCast');
            await page.locator('.onomichi-fishing-scene[data-renderer]').waitFor({state:'attached'});
          }else{
            await warp('locHalows','#junMarketBuy');
            await visible('#rpgSubView.open .jun-market-stage');
          }
          await frames();
          const ready=await sample('ready',round,facility);
          assert.equal(ready.screen.activeSubView,true,'facility view failed to stay open');
          const branch=facility==='fishing'?ready.screen.fishingRenderer:ready.screen.marketState;
          assert.ok(branch,'active renderer/fallback not classified for '+facility);
          const observedGl=ready.logical.vbo.rows?.some(r=>r.canvasId==='junMarketCanvas'&&!r.lost);
          const ms=await aftermath(round,facility,await close());
          assert.deepEqual(await clock(),stable,'facility visit changed free-life time, funds or HP');
          result.visits.push({round,temperature:round===1?'cold':'warm',facility,branch,
            observedMarketGL:facility==='halows'?(observedGl??null):null,measurementsMs:ms});
        }
      }
    }
    assert.deepEqual(result.pageErrors,[],'application reported uncaught errors');
    result.status='completed';
  } catch(error){result.error=String(error.stack||error);append('events',{dpr,type:'failure',error:result.error});}
  finally{
    await context?.close().catch(()=>{});
    await browser?.close().catch(()=>{});
  }
  return result;
}
async function main(argv){
  const settings=configuration(argv);
  if(settings.preflight){console.log(JSON.stringify({...settings.plan,browser:'not started'},null,2));return;}
  const {chromium}=require('playwright');
  const {root,plan}=settings;
  fs.mkdirSync(root,{recursive:true});
  assert.deepEqual(fs.readdirSync(root),[],'Output must be empty; do not overwrite measurements');
  const append=(file,row)=>fs.appendFileSync(path.join(root,file+'.jsonl'),JSON.stringify({recordedAt:new Date().toISOString(),...row})+'\n');
  const summary={plan,status:'running',began:new Date().toISOString(),profiles:[],
    caveat:'Short observation, process/JS/logical resources are separate. No leak or release verdict.'};
  const save=()=>fs.writeFileSync(path.join(root,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  save();
  for(const dpr of plan.dprs){
    summary.profiles.push(await profile({chromium,settings,dpr,append}));
    save();
  }
  const ok=summary.profiles.every(p=>p.status==='completed');
  summary.status=ok?'completed':'incomplete';
  summary.ended=new Date().toISOString();save();
  if(!ok)process.exitCode=1;
  console.log(summary.status,root);
}
if(require.main===module)main(process.argv.slice(2)).catch(error=>{console.error(error.stack||error);process.exitCode=1;});
module.exports={configuration,linuxProcessBytes,processSample,resourcesOf};
