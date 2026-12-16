'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const {performance} = require('node:perf_hooks');
const {chromium} = require('playwright');
const out=process.env.SOAK_RESULTS, html=process.env.SOAK_HTML, release=process.env.SOAK_RELEASE, expected=process.env.SOAK_BLOB;
if(!out||!html||!release||!expected)throw Error('Missing pinned soak inputs');
fs.mkdirSync(out,{recursive:true});
const content = fs.readFileSync(html);
const sha = crypto.createHash('sha1').update('blob '+content.length+'\0').update(content).digest('hex');
if(sha!==expected)throw Error('deployed blob mismatch: '+sha);
const origin='http://127.0.0.1:38963', sec=1000, goal=30*60*sec;
const eventFile=out+'/events.jsonl', metricsFile=out+'/metrics.jsonl';
const framePacing=process.env.SOAK_FRAME_PACING==='1'?require('./soak-frame-pacing.cjs').createFramePacing(out):null;
const observe=(kind,fn)=>framePacing?framePacing.observe(kind,fn):fn();
const realEpoch=()=>new Date().toISOString();
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const catalogue={}; let primaryElapsed, realStart=performance.now(), start=0, live=true, failed, startedAt='', browser,context;
let activity=0,blocked=0,visits=0,crashes=0,pageErrors=0,consoleErrors=0,consoleWarnings=0;
let page,cdp,browserCDP,phase='startup',sampler=Promise.resolve(),clock,hostClock,hostChain=Promise.resolve(),startingStorage;
function report(to,values){fs.appendFileSync(to,JSON.stringify({at:realEpoch(),elapsedSec:start?+((performance.now()-start)/1000).toFixed(3):null,...values})+'\n');}
const note=(type,v={})=>report(eventFile,{type,...v});
const saw=(label,detail={})=>{activity++;catalogue[label]=(catalogue[label]||0)+1;note('action',{label,detail});};
function fatal(message) {
  if(!failed)failed=String(message);
  live=false;
}
process.on('SIGTERM',()=>{fatal('SIGTERM / environment interruption');note('interrupted',{failed});});
process.on('SIGINT',()=>{fatal('SIGINT / stopped');note('interrupted',{failed});});
const hostSample=reason=>observe('host-sample',()=>hostDiagnostic(reason));
async function hostDiagnostic(reason){
 const fsinfo={};
 for(const p of ['/tmp','/dev/shm',process.env.TMPDIR||'/workspace']){
  try{const f=fs.statfsSync(p);fsinfo[p]={freeBytes:f.bavail*f.bsize,totalBytes:f.blocks*f.bsize};}
  catch(e){fsinfo[p]={error:e.code};}
 }
 const meminfo={};
 for(const p of ['/proc/meminfo','/sys/fs/cgroup/memory.current','/sys/fs/cgroup/memory.events','/sys/fs/cgroup/memory.events.local']){
  try{const raw=fs.readFileSync(p,'utf8');meminfo[p]=p.endsWith('meminfo')?raw.split('\n').filter(l=>/^(MemAvailable|MemTotal|Shmem|SwapFree):/.test(l)):raw.trim();}
  catch(e){meminfo[p]={error:e.code};}
 }
 let chrome;
 try{
  chrome=(await browserCDP.send('SystemInfo.getProcessInfo')).processInfo.map(p=>{
   const mem={};
   try{
    for(const field of fs.readFileSync('/proc/'+p.id+'/status','utf8').split('\n'))
      if(/^(VmRSS|RssAnon|RssFile|RssShmem|VmHWM):/.test(field)){
        const [key,value]=field.split(':');mem[key+'KiB']=parseInt(value,10);
      }
   }catch(e){mem.err=e.code;}
   return {...p,mem};
  });
 }catch(e){chrome={error:String(e)};}
 report(out+'/host.jsonl',{type:'host_sample',reason,phase,fs:fsinfo,memory:meminfo,chrome});
}
const sample=reason=>observe('cdp-sample',()=>cdpDiagnostic(reason));
async function cdpDiagnostic(reason) {
  const stat=(await cdp.send('Performance.getMetrics')).metrics;
  const statMap=Object.fromEntries(stat.map(e=>[e.name,e.value]));
  const dom=await cdp.send('Memory.getDOMCounters');
  const storage=await cdp.send('Storage.getUsageAndQuota',{origin});
  const before=framePacing?.clock();
  const observed=await page.evaluate(probe=>{
    const pacing=probe?window[probe.key]:null;
    let probeError=null,frameClock=null;
    try{if(pacing&&probe.reason==='finish')pacing.stop();}
    catch(e){probeError=String(e);}
    const s=window.__JUN_CORE?.getSave?.(), t=window.__JUN_3D?.getTownState?.();
    const keys=Object.keys(localStorage).sort();
    const ls=Object.fromEntries(keys.map(k=>[k,(localStorage.getItem(k)||'').length]));
    const saveKey=keys.find(k=>k.includes('::free_life_v1')&&!/backup|slots|manual/i.test(k));
    let saved=null;
    if(saveKey)try{const p=JSON.parse(localStorage.getItem(saveKey));saved={version:p.version,day:p.day,lastSavedAt:p.lastSavedAt,mode:p.gameMode}}catch(e){saved={parseError:e.message}};
    const app={mode:window.__JUN_CORE?.mode,day:s?.day,slot:s?.rpg?.timeSlot,saveVersion:s?.version,lastSavedAt:s?.lastSavedAt,
      wallet:s?.walletYen,hp:s?.rpg?.hp,touch:navigator.maxTouchPoints,viewport:[innerWidth,innerHeight],
      townWebgl:document.querySelector('[data-town-webgl]')?.dataset?.townWebgl||null, pos:t?[t.junX,t.junZ].map(n=>+(Number(n).toFixed(3))):null,
      activeView:document.getElementById('rpgSubView')?.classList.contains('open')?document.getElementById('subViewTitle')?.textContent:null,
      visibility:document.visibilityState,screenElements:document.getElementsByTagName('*').length, localStorage:ls, localSave:saved};
    try{
      if(pacing&&probe.reason==='baseline')pacing.start();
      frameClock=pacing?.calibration();
    }catch(e){probeError=String(e);}
    return probe?{app,frameClock,probeError}:app;
  },framePacing?{key:'__JUNSEI_HOSTED_FRAME_PACING_V1__',reason}:null);
  const app=framePacing?observed.app:observed;
  if(framePacing){
    framePacing.observation(observed.frameClock,before,framePacing.clock());
    if(observed.probeError)framePacing.issue(observed.probeError);
  }
  const row={type:'sample',reason,phase,activity,blocked,visits,crashes,pageErrors,consoleErrors,consoleWarnings,
    jsHeapUsed:statMap.JSHeapUsedSize,jsHeapTotal:statMap.JSHeapTotalSize,
    metrics:Object.fromEntries(['Documents','Frames','Nodes','JSEventListeners','LayoutCount','RecalcStyleCount','ScriptDuration','TaskDuration'].map(k=>[k,statMap[k]])),
    dom,storage:{usage:storage.usage,quota:storage.quota,usageBreakdown:storage.usageBreakdown},app};
  report(metricsFile,row);
  if(reason==='baseline')startingStorage=app.localStorage;
  return row;
}
const q=id=>page.locator('#'+id);
async function tap(id,timeout=6500){await q(id).tap({timeout});}
async function shown(id,timeout=8000){await q(id).waitFor({state:'visible',timeout});}
async function close() {
  if(await page.locator('#rpgSubView.open').count()) {
    await tap('subViewBackBtn');
    await page.locator('#rpgSubView.open').waitFor({state:'detached',timeout:5000});
  }
}
async function warp(id,destination) {
  await close();await tap('navWarpBtn');await tap(id);
  if(destination)await shown(destination);
  else await page.locator('#rpgSubView.open').waitFor({state:'visible',timeout:9500});
  visits++;
}
async function move(i) {
  await close();
  const get=()=>page.evaluate(()=>{const t=window.__JUN_3D?.getTownState?.();return t?[t.junX,t.junZ]:null});
  const a=await get(), j=await q('joyBase').boundingBox();
  if(!a||!j)throw Error('town or existing joystick not displayed');
  let d=[[27,0],[-27,0],[0,27],[0,-27]][i%4], result;
  for(let k=0;k<4;k++){
    const f={x:j.x+j.width*.5,y:j.y+j.height*.5,id:9};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[f]});
    try {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:f.x+d[0],y:f.y+d[1],id:f.id}]});
      await pause(960);
    } finally {await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    result=await get();
    if(Math.hypot(result[0]-a[0],result[1]-a[1])>=.15)break;
    d=[-d[1],d[0]];
  }
  if(!result||Math.hypot(result[0]-a[0],result[1]-a[1])<.15)throw Error('all joystick inputs at one position got no observed displacement');
  saw('joystick.walk',{before:a,after:result});
}
async function phone(i) {
  await close();await tap('navPhoneBtn');
  const id=i%2===0?'phoneWeatherBtn':'phoneCalendarBtn';await shown(id);await tap(id);
  if(id==='phoneWeatherBtn')await page.locator('[data-forecast-day]').first().waitFor({state:'visible',timeout:4200});
  else await page.getByText('尾道の予定表',{exact:true}).waitFor({state:'visible',timeout:4200});
  await pause(1200);saw(i%2===0?'phone.weather':'phone.calendar');await close();
}
async function fishing(i) {
  await warp('locQuay','quayFishing');await tap('quayFishing');await shown('fishCast');
  const renderer=await page.locator('.onomichi-fishing-scene').getAttribute('data-renderer').catch(()=>null);
  if(await q('fishCast').isEnabled()) {
    await tap('fishCast');
    await page.locator('.shore-sim:not([data-phase="setup"])').waitFor({state:'visible',timeout:8500});
    await pause(2500);
    const stage=await page.locator('.shore-sim').getAttribute('data-phase');
    if(stage==='bite'&&await q('fishStrike').isEnabled()) {await tap('fishStrike');await pause(1250);}
    saw('quay.fishing_cast',{renderer,stage});
  } else saw('quay.fishing_setup',{renderer,disabled:true});
  await close();
}
async function market() {
  await warp('locHalows','junMarketCanvas');await pause(2600);
  const state=await page.locator('#subViewTitle').textContent();
  saw('facility.halows',{state});await close();
}
async function arcade() {
  await warp('locCenter');await pause(1800);
  const state=await page.locator('#subViewTitle').textContent();
  if(!/ゲームセンター/.test(state))throw Error('arcade did not open: '+state);
  saw('facility.arcade',{state});await close();
}
async function house() {
  await warp('locHome','homeQuay');await pause(1500);
  saw('facility.home',{state:await page.locator('#subViewTitle').textContent()});await close();
}
async function task(name,fn) {
  if(!live||performance.now()-start>=goal)return;
  phase=name;
  if(framePacing)framePacing.mark(name,performance.now());
  try{await fn();}
  catch(e){
    blocked++;note('operation_error',{phase,message:String(e).slice(0,1200)});
    if(blocked===1)await observe('existing-screenshot',()=>page.screenshot({path:out+'/first-operation-error.png',timeout:6000})).catch(()=>{});
    if(page.isClosed()||crashes){fatal(e);return;}
    await close().catch(e=>note('recovery_error',{phase,message:String(e).slice(0,700)}));
  }
  await pause(720);
}
(async()=>{
 const launchStart=realEpoch();
 note('launch',{blob:sha,bytes:content.length,origin,goalSec:goal/sec,clock:'node:performance.now monotonic real-time',browser:'pinned Playwright Chromium',release,browserTmp:process.env.TMPDIR,launchStart});
 browser=await chromium.launch({headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage'],args:['--enable-unsafe-swiftshader','--no-sandbox']});
 browserCDP=await browser.newBrowserCDPSession();
 browserCDP.on('Target.targetCrashed',e=>note('cdp_target_crashed',e));
 await browserCDP.send('Target.setDiscoverTargets',{discover:true});
 await hostSample('startup');
 hostClock=setInterval(()=>{hostChain=hostChain.then(()=>hostSample('30sec')).catch(e=>note('host_sample_error',{error:String(e)}));},30*sec);
 browser.on('disconnected',()=>{if(live){crashes++;note('browser_disconnect');fatal('browser disconnected');}});
 context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'no-preference',offline:true});
 await context.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===origin&&u.pathname==='/'){await r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:content});}
   else {if(u.protocol==='http:'||u.protocol==='https:') note('blocked_request',{protocol:u.protocol,host:u.host,path:u.pathname});
     await r.abort();}
 });
 page=await context.newPage();
 if(framePacing)await framePacing.install(page);
 page.on('crash',()=>{crashes++;note('tab_crash',{phase});fatal('Chromium tab crashed');});
 page.on('pageerror',e=>{pageErrors++;note('page_error',{phase,message:e.message});});
 page.on('console',m=>{
   if(m.type()==='error')consoleErrors++;
   else if(m.type()==='warning')consoleWarnings++;
   else return;
   if(consoleErrors+consoleWarnings<=120)note('console_'+m.type(),{phase,text:m.text().slice(0,700)});
 });
 cdp=await context.newCDPSession(page);
 await cdp.send('Performance.enable');
 await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:35_000});
 await tap('modeFreeLink',20_000);await page.waitForURL('**/?mode=free',{timeout:25_000});
 await tap('titleNewGameBtn',23_000);await tap('wakeUpStartBtn',23_000);await close();
 await shown('navPhoneBtn',18_000);await shown('navWarpBtn');
 start=performance.now();startedAt=realEpoch();phase='town baseline';note('continuous_play_start',{startedAt});
 const baseline=await sample('baseline');
 if(baseline.app.mode!=='free'||baseline.app.viewport[0]!==390||!baseline.app.touch)throw Error('wrong mode or touch viewport');
 clock=setInterval(()=>{sampler=sampler.then(()=>page.isClosed()?null:sample('5min')).catch(e=>note('sample_error',{phase,error:String(e)}));},5*60*sec);
 let i=0;
 while(live&&performance.now()-start<goal){
   await task('town joystick',()=>move(i));
   await task('in-game smartphone',()=>phone(i));
   await task('shore fishing',()=>fishing(i));
   await task('halows',market);
   await task('arcade',arcade);
   await task('home',house);
   if(i===0)await observe('existing-screenshot',()=>page.screenshot({path:out+'/first-loop.jpg',type:'jpeg',quality:77,timeout:6000})).catch(()=>{});
   i++;
 }
 primaryElapsed=performance.now()-start;
 live=false;
 clearInterval(clock);await sampler;
 if(!page.isClosed()&&!failed)await sample('finish');
})().catch(e=>{fatal(e.stack||e);note('fatal',{phase,failed});})
.finally(async()=>{
 live=false;
 clearInterval(clock);clearInterval(hostClock);
 await hostChain;
 if(browserCDP)await hostSample(failed?'terminal_failure':'terminal_success').catch(()=>{});
 if(primaryElapsed===undefined)primaryElapsed=start?performance.now()-start:0;
 const result={status:!failed&&primaryElapsed>=goal?'completed':'incomplete',actualSec:+(primaryElapsed/1000).toFixed(3),
   startedAt,finishedAt:realEpoch(),totalProcessSec:+((performance.now()-realStart)/1000).toFixed(3),release,blob:sha,
   activity,blocked,visits,crashes,pageErrors,consoleErrors,consoleWarnings,catalogue,startingStorage,failed};
 fs.writeFileSync(out+'/summary.json',JSON.stringify(result,null,2)+'\n');
 note('end',result);
 if(framePacing)await framePacing.export(page,start,primaryElapsed,goal,sha,result.status).catch(e=>{
   // Probe evidence failure never rewrites the original soak result.
   console.warn('Separate frame pacing observer output failed: '+String(e));
 });
 await context?.close().catch(()=>{});
 await browser?.close().catch(()=>{});
 if(result.status==='incomplete')process.exitCode=1;
});
