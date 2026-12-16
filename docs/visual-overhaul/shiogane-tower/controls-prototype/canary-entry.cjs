'use strict';
// Separate-runner browser acceptance only; no injected state or game save.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const html=path.resolve(process.env.TOWER_HTML||path.join(__dirname,'index.html'));
const origin='http://localhost',shots=process.env.TOWER_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const menu=[{width:390,height:825,touch:true},{width:1365,height:900,touch:false}];
async function flow(browser,{width,height,touch}){
 const c=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height},
   deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference',locale:'ja-JP'});
 const p=await c.newPage(),errors=[],external=[];
 let stage='load';
 p.on('pageerror',e=>errors.push(e.message));
 p.on('crash',()=>errors.push('renderer crashed'));
 p.setDefaultTimeout(9000);
 await c.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===origin&&u.pathname==='/'&&r.request().isNavigationRequest())return r.fulfill({path:html,contentType:'text/html; charset=utf-8'});
   if(/^http(s)?:$/.test(u.protocol)&&u.origin!==origin)external.push(u.origin);
   return r.abort();
 });
 const q=id=>p.locator('#'+id),hit=id=>touch?q(id).tap():q(id).click();
 const read=()=>p.evaluate(()=>Object.fromEntries(['orbs','fieldCount','trayCount','leftCount','rightCount','unassigned','duplicates']
   .map(x=>[x,document.getElementById(x).textContent])));
 const goal=(phase)=>p.locator('#floor:not([hidden])[data-phase="'+phase+'"][data-busy="false"]').waitFor({state:'visible'});
 const baseRead={orbs:'0 / 3',fieldCount:'0',trayCount:'0',leftCount:'0',rightCount:'0',unassigned:'0',duplicates:'0'};
 const picture=async tag=>{
   if(shots)await p.screenshot({path:path.join(shots,width+'-'+tag+'.jpg'),type:'jpeg',quality:88});
 };
 const storage=()=>p.evaluate(()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)}));
 async function chooseAndInsert(n){
   await hit('insert');
   if(n===3)await goal('satellite');
   else{
     await p.waitForFunction(count=>document.getElementById('orbs').textContent===count+' / 3',n);
     await goal('field');
   }
   assert.equal((await read()).orbs,n+' / 3');
 }
 async function three(){
   for(let i=1;i<=3;i++)await chooseAndInsert(i);
 }
 try{
   await p.goto(origin+'/',{waitUntil:'domcontentloaded'});
   assert.match(await p.title(),/潮鋼タワー/);
   checkStorage(await storage());
   await hit('start');await goal('field');
   assert.deepEqual(await read(),baseRead);
   stage='aim';
   const board=q('surface');
   await board.scrollIntoViewIfNeeded();
   const box=await board.boundingBox();
   assert.ok(box&&box.width>220);
   if(touch)await p.touchscreen.tap(box.x+box.width*.83,box.y+box.height*.37);
   else await p.mouse.click(box.x+box.width*.83,box.y+box.height*.37);
   assert.equal(await q('aimRight').getAttribute('aria-checked'),'true');
   assert.deepEqual(await read(),baseRead,'aiming never inserts');
   if(touch)await hit('aimCenter');
   else {await q('aimRight').focus();await p.keyboard.press('ArrowLeft');}
   assert.equal(await q('aimCenter').getAttribute('aria-checked'),'true');
   const dims=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,
     actions:[...document.querySelectorAll('#aimChoices button,#insert,#exit')].map(x=>x.getBoundingClientRect().height)}));
   assert.ok(dims.width===width&&dims.scroll<=dims.width+1&&dims.actions.every(h=>h>=44),JSON.stringify(dims));

   stage='three orbs + optional reroute';
   await three();await hit('reroute');await goal('field');
   assert.deepEqual(await read(),baseRead);
   await three();await hit('beginSatellite');await goal('cradle');
   assert.equal((await read()).trayCount,'0');
   await picture('satellite-to-cradle');

   stage='build two layers then settle';
   await hit('build');await goal('cradle');
   await p.waitForFunction(()=>document.getElementById('fieldCount').textContent==='10');
   assert.equal((await read()).trayCount,'0');
   await hit('build');await goal('field');
   assert.deepEqual(await read(),{...baseRead,fieldCount:'18'});
   await picture('tower-standing');

   stage='push then central and both sides';
   await hit('insert');
   await p.waitForFunction(()=>document.getElementById('surface').dataset.cue==='crash'||
     document.getElementById('trayCount').textContent==='10');
   const intermediate=await read();
   assert.ok(['0','10'].includes(intermediate.trayCount),'sweep does not award other values');
   await goal('field');
   const final=await read();
   assert.deepEqual(final,{...baseRead,trayCount:'10',leftCount:'4',rightCount:'4',duplicates:'2'});
   assert.equal(await q('floor').getAttribute('data-last-failure'),'');
   await picture('group-counts');

   stage='reduced motion';
   if(!touch)await hit('motion');
   assert.equal(await p.locator('html').getAttribute('data-reduced'),'true');
   assert.equal(await L(p,'.plank').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
   await q('exit').scrollIntoViewIfNeeded();
   await hit('exit');await q('lobby').waitFor();
   assert.match(await q('exitReceipt').innerText(),/退出しました。中央 10枚、左 4枚、右 4枚/);

   stage='restart, escape while stack pending';
   await hit('start');await goal('field');assert.deepEqual(await read(),baseRead);
   await three();await hit('beginSatellite');await goal('cradle');
   await hit('build');await p.keyboard.press('Escape');
   await q('lobby').waitFor();
   assert.match(await q('exitReceipt').innerText(),/Escで試作を終了/);
   await hit('start');await goal('field');await new Promise(r=>setTimeout(r,260));
   assert.deepEqual(await read(),baseRead);
   await hit('back');await q('lobby').waitFor();
   assert.match(await q('exitReceipt').innerText(),/試作入口に戻りました/);

   stage='browser back, no persistence';
   await hit('start');await goal('field');
   await chooseAndInsert(1);
   await p.goBack();await q('lobby').waitFor();
   assert.match(await q('exitReceipt').innerText(),/ブラウザで戻りました/);
   await p.reload();await q('lobby').waitFor();checkStorage(await storage());
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('SHIOGANE_CANARY_ENTRY_OK',JSON.stringify({width,touch,final,dims,errors,external}));
 }catch(e){
   if(shots&&!p.isClosed())await p.screenshot({path:path.join(shots,width+'-failed.jpg'),type:'jpeg',timeout:3000}).catch(()=>{});
   const counters=await read().catch(()=>null);
   console.error('SHIOGANE_CANARY_ENTRY_FAILED',JSON.stringify({width,stage,counters,errors,external}));
   throw e;
 }finally{await c.close();}
}
const L=(p,s)=>p.locator(s);
const checkStorage=value=>assert.deepEqual(value,{local:[],session:[]});
(async()=>{
 const opts={headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage']};
 if(process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
 const b=await chromium.launch(opts);
 try{for(const c of menu)if(!process.env.TOWER_WIDTH||c.width===Number(process.env.TOWER_WIDTH))await flow(b,c);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
