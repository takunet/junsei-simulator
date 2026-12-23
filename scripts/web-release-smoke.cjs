'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),web=path.resolve(process.argv[2]||''),basePath='/junsei-simulator/';
assert(fs.existsSync(path.join(web,'web-manifest.json')));
let split=false,missing=null;
const type=n=>({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'}[path.extname(n)]||'application/octet-stream');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith(basePath)){res.writeHead(404);res.end();return;}
 const relative=url.pathname.slice(basePath.length)||'index.html';if(relative===missing){res.writeHead(503);res.end();return;}const dir=split?web:root;const file=path.resolve(dir,relative);
 if(!file.startsWith(dir+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':type(file),'Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
});
function save(p){return p.evaluate(()=>{const s=window.__JUN_CORE.getSave();return {walletYen:s.walletYen,balls:s.balls,sandCreditYen:s.sandCreditYen,mode:window.__JUN_CORE.mode,scene:window.__JUN_PACHI_MACHINE?.no??null,keys:Object.keys(s).length};});}
async function seat(page,{resume=false}={}){
 const initial=resume?'#titleContinueBtn':'#titleNewGameBtn';
 await page.locator(initial).tap({timeout:20000});
 for(const s of ['#wakeUpSkipBtn','#omFallbackMapBtn','.om-index [data-place=locPachinko]','.om-route','.parlor-mach-card[data-no="103"]','#sitMachineBtn']){
   if(s==='#wakeUpSkipBtn'&&resume&&!await page.locator(s).isVisible())continue;
   if(s.startsWith('.parlor-mach-card')&&!await page.locator(s).isVisible()&&await page.locator('#tabPachiFloor').isVisible())await page.locator('#tabPachiFloor').tap();
   await page.locator(s).tap({timeout:15000});
 }
 await page.waitForSelector('#shootBtn',{state:'visible',timeout:15000});
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)); const origin='http://127.0.0.1:'+server.address().port, url=origin+basePath+'?mode=free';
 const browser=await chromium.launch({...(process.env.WEB_CHROME_BIN?{executablePath:process.env.WEB_CHROME_BIN}:{}),headless:true,args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage']});
 const rows=[],missingCases=[];const expectedCounts=JSON.parse(fs.readFileSync(path.join(web,'web-manifest.json'),'utf8')).resourceCounts;
 try{
 for(const width of [320,390]){
  split=false;
  const context=await browser.newContext({viewport:{width,height:width===320?568:844},isMobile:true,hasTouch:true});
  const page=await context.newPage();const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>requests.push(r.url()));
  await page.goto(url,{waitUntil:'load'});await seat(page);
  const start=await save(page);
  await page.locator('#loanBallsBtn').tap();
  await page.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,start.balls);
  const loan=await save(page);assert.equal(start.walletYen-loan.walletYen,1000);assert.equal(loan.balls-start.balls,125);
  await page.locator('#shootBtn').tap();
  let shot=await save(page); assert(shot.balls<=loan.balls);
  await page.locator('#pachiFloorBtn').tap();const before=await save(page);
  const oldBank=await page.evaluate(()=>Object.keys(window.__JUN_CORE.sfx.bundled).sort());
  assert.equal(oldBank.length,expectedCounts.bank);
  const saveBefore=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('junchan')).sort());
  split=true;
  await page.goto(url,{waitUntil:'load'});await page.waitForSelector('#titleContinueBtn',{state:'visible'});
  const after=await save(page);assert.equal(after.walletYen,before.walletYen);assert.equal(after.balls,before.balls);assert.equal(after.sandCreditYen,before.sandCreditYen);
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('junchan')).sort()),saveBefore);
  const asset=await page.evaluate(()=>Object.fromEntries(Object.entries(window.__JUN_WEB_ASSETS).map(([k,v])=>[k,Object.keys(v).length])));
  assert.deepEqual(asset,expectedCounts);
  // Confirm decoded WebAudio samples via app's normal seat/loan path (not synthetic audio data).
  await seat(page,{resume:true});
  const webBefore=await save(page); await page.locator('#loanBallsBtn').tap(); await page.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,webBefore.balls); const webLoan=await save(page);assert.equal(webLoan.balls-webBefore.balls,125);
  assert.deepEqual(await page.evaluate(()=>Object.keys(window.__JUN_CORE.sfx.bundled).sort()),oldBank);
  await page.waitForFunction(()=>['S100','S57','S61','S76','clink2','smart-pocket-bell'].every(k=>window.__JUN_CORE.sfx.samples[k] instanceof AudioBuffer));
  await page.locator('#shootBtn').tap();await page.locator('#pachiFloorBtn').tap();
  const cacheState=await page.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready;
   const names=await caches.keys();const current=names.find(n=>n.startsWith('junsei-web:'));
   return {active:reg.active?.state,cacheCount:(await(await caches.open(current)).keys()).length,controller:!!navigator.serviceWorker.controller};
  });
  assert(cacheState.cacheCount>=Object.keys(JSON.parse(fs.readFileSync(path.join(web,'web-manifest.json'),'utf8')).generated).length+2);assert.equal(cacheState.active,'activated');
  await context.setOffline(true);await page.goto(url,{waitUntil:'load'});await page.waitForSelector('#titleContinueBtn',{state:'visible'});
  const offlineAssets=await page.evaluate(()=>Object.keys(window.__JUN_WEB_ASSETS).length);
  assert.equal(offlineAssets,4);assert(await page.evaluate(()=>!!window.__JUN_CORE));
  const offline=await save(page);await seat(page,{resume:true});const offlineBefore=await save(page);await page.locator('#shootBtn').tap();await page.waitForFunction(n=>window.__JUN_CORE.getSave().balls<n,offlineBefore.balls);const offlineShot=await save(page);await page.locator('#pachiFloorBtn').tap();
  const onlyLocal=requests.filter(n=>!n.startsWith(origin)&&!n.startsWith('data:')&&!n.startsWith('blob:'));
  assert.deepEqual(onlyLocal,[]);assert.deepEqual(errors,[]);
  rows.push({width,start,loan,shot,before,after,asset,webBefore,webLoan,cacheState,offline,offlineShot,requestCount:requests.length,errors});
  await context.close();
 }
 // Simulate unavailable data and runtime files: the page shows a visible retry
 // message even when the main JS never executed. No user's save is involved.
 for(const prefix of ['assets/jun-web/audio-','assets/jun-web/runtime-']){
   const manifest=JSON.parse(fs.readFileSync(path.join(web,'web-manifest.json'),'utf8'));
   missing=Object.keys(manifest.generated).find(n=>n.startsWith(prefix));assert(missing);
   split=true;const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();
   await page.goto(url,{waitUntil:'load'});await page.getByRole('alert').filter({hasText:'ゲームの読み込みが完了しませんでした。'}).waitFor({state:'visible'});
   assert(await page.getByRole('button',{name:'もう一度読み込む'}).isVisible());
   assert.equal(await page.evaluate(()=>Boolean(window.__JUN_CORE)),false);
   const unavailable=missing;missing=null;
   await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.getByRole('button',{name:'もう一度読み込む'}).click()]);
   await page.waitForFunction(()=>Boolean(window.__JUN_CORE));assert.equal(await page.locator('#jun-web-load-error').count(),0);
   missingCases.push({missing:unavailable,visibleRetry:true,coreNotStarted:true,retryRecovered:true});await context.close();
 }
 }finally{await browser.close();server.close();}
 console.log(JSON.stringify({rows,missingCases},null,2));
})().catch(e=>{console.error(e.stack);server.close();process.exitCode=1;});
