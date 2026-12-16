'use strict';
// Independent canary: visible taps or keyboard; no economy/save integration.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const input=path.resolve(process.env.TOWER_UI_HTML||'evidence/mobile-ui-connected-cabinet.html');
const bytes=fs.readFileSync(input);
const sha=createHash('sha256').update(bytes).digest('hex');
const expected=process.env.TOWER_UI_SHA;
if(expected)assert.equal(sha,expected,'exact independent HTML');
for(const id of ['data-tower-ui="compact"','towerStats','surface','aimLeft','insert','leftCount','trayCount','rightCount'])
  assert(bytes.includes(Buffer.from(id)),'missing UI checkpoint '+id);
const targets=[
  {id:'320-touch-reduce',width:320,height:568,touch:true,motion:'reduce'},
  {id:'390-touch',width:390,height:844,touch:true,motion:'no-preference'},
  {id:'1365-keys',width:1365,height:900,touch:false,motion:'no-preference'},
  {id:'1365-keys-reduce',width:1365,height:900,touch:false,motion:'reduce'}
].filter(item=>!process.env.TOWER_UI_WIDTH||String(item.width)===process.env.TOWER_UI_WIDTH);
assert(targets.length>0,'unsupported TOWER_UI_WIDTH');
if(process.argv.includes('--preflight')){
 assert(expected,'supply TOWER_UI_SHA for an exact preflight');
 console.log('SHIOGANE_MOBILE_UI_PREFLIGHT_OK',JSON.stringify({input,sha,targets,browser:'not started'}));
 process.exit(0);
}
const {chromium}=require('playwright');
const root='http://localhost/';
const out=path.resolve(process.env.TOWER_UI_RESULTS||'mobile-ui-playwright-results');
const empty={orbs:'0 / 3',field:0,tray:0,left:0,right:0,duplicates:0};
async function run(browser,check){
 const {id,width,height,touch,motion}=check;
 const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height},isMobile:touch,
   hasTouch:touch,deviceScaleFactor:1,locale:'ja-JP',reducedMotion:motion,colorScheme:'dark'});
 const errors=[],remote=[];
 const dir=path.join(out,id);fs.mkdirSync(dir,{recursive:true});
 const result={...check,artifact:sha,phase:'load',geometry:[],screens:[],checks:[],errors,remote,status:'failed'};
 await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===new URL(root).origin&&u.pathname==='/'&&r.request().isNavigationRequest())
     return r.fulfill({status:200,body:bytes,contentType:'text/html; charset=utf-8'});
   if(/^https?:$/.test(u.protocol))remote.push(u.origin);
   return r.abort();
 });
 const p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 p.setDefaultTimeout(16000);
 const q=id=>p.locator('#'+id);
 const act=id=>touch?q(id).tap():press(id);
 const phase=label=>result.phase=label;
 const read=()=>p.evaluate(()=>{
   const value=id=>document.getElementById(id).textContent;
   return {orbs:value('orbs'),field:+value('fieldCount'),tray:+value('trayCount'),
     left:+value('leftCount'),right:+value('rightCount'),duplicates:+value('duplicates')};
 });
 const go=state=>p.locator('#floor:not([hidden])[data-phase="'+state+'"][data-busy="false"]').waitFor({state:'visible'});
 const screenshot=async(tag,fullPage=false)=>{
   const n=tag+'.png';
   await p.screenshot({path:path.join(dir,n),animations:'disabled',caret:'hide',timeout:11000,fullPage});
   result.screens.push(n);
 };
 async function press(id){
   for(let i=0;i<18;i++){
     if(await p.evaluate(id=>document.activeElement?.id===id,id)){
       await p.keyboard.press('Enter');return;
     }
     await p.keyboard.press('Tab');
   }
   throw Error('Keyboard Tab never reached '+id);
 }
 const expectMotion=async desired=>{
   assert.equal(await q('motion').getAttribute('aria-pressed'),String(desired));
   assert.equal(await p.locator('html').getAttribute('data-reduced'),String(desired));
 };
 const geometry=async(tag,initial=false)=>{
   const g=await p.evaluate(()=>{
     const all=s=>[...document.querySelectorAll(s)];
     const box=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,right:b.right};};
     const show=e=>!!e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
     const surface=document.getElementById('surface'), target=box(surface);
     const cover=surface.closest('.physical-mount[data-cabinet="true"]'), shell=box(cover);
     const pane=cover?.querySelector('.cabinet-paint-front');
     let outlets=[];
     if(cover&&pane){
       const shape=window.__JUN_SHIOGANE_FRAME.layoutCabinet(0,0,cover.clientWidth,cover.clientHeight);
       const painter=pane.getContext('2d');
       const r=box(pane);
       outlets=shape.ports.map(o=>{
         const x=o.x+o.w/2,y=o.y+o.h/2;
         return {x:r.x+o.x,y:r.y+o.y,w:o.w,h:o.h,bottom:r.y+o.y+o.h,right:r.x+o.x+o.w,
           alpha:painter.getImageData(Math.floor(x*pane.width/r.w),Math.floor(y*pane.height/r.h),1,1).data[3],
           reachable:document.elementFromPoint(r.x+x,r.y+y)?.closest('.physical-mount')===cover};
       });
     } else outlets=all('#surface .ports span').map(e=>{
       const r=box(e);
       return {...r,reachable:document.elementFromPoint(r.x+r.w*.5,r.y+r.h*.5)?.closest('#surface')===surface};
     });
     const targets=all('#aimChoices button,.ui-control-bank .actions button,#motion,#back,#exit,#towerStats summary')
       .filter(show).map(e=>({
         id:e.id||'summary',...box(e),
         hit:(()=>{
           const r=e.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;
           return document.elementFromPoint(x,y)?.closest('button,summary')===e;
         })()
       }));
     const controls=box(document.querySelector('.ui-control-bank')), status=box(document.getElementById('message'));
     const receipt=box(document.querySelector('.ui-receipts'));
     const aim=[.17,.5,.83].map(f=>document.elementFromPoint(target.x+f*target.w,target.y+target.h*.48)?.closest('#surface')===surface);
     return {scroll:document.documentElement.scrollWidth,width:innerWidth,height:innerHeight,
       scrollY,target,shell,deck:box(surface.querySelector('.physical-deck')),outlets,targets,controls,receipt,status,aim,
       statsOpen:document.getElementById('towerStats').open};
   });
   result.geometry.push({tag,...g});
   assert.equal(g.width,width);
   assert(g.scroll<=width+1,tag+' horizontal overflow');
   assert(g.targets.every(t=>t.w>=43.99&&t.h>=43.99),tag+' controls need 44×44 CSS px');
   assert(g.receipt.y>=((g.shell??g.target).bottom-.4),tag+' receipt overlays casing or board');
   assert(g.controls.y>=g.receipt.bottom-.4,tag+' controls cover the receipt');
   assert.equal(g.outlets.length,3);
   assert(g.outlets.every(o=>o.w>26&&o.h>13&&o.bottom<=g.receipt.y+.4),tag+' outlet missing/covered');
   if(g.shell){
     assert(g.outlets.every(o=>o.alpha===0),tag+' all 3 protective openings remain transparent');
     assert(g.deck&&Math.abs(g.deck.w-g.target.w)<2&&Math.abs(g.deck.h-g.target.h)<2,tag+' preserve opening projection');
   }
   if(initial){
     assert(g.scrollY<=1,'first controls must not require scrolling');
     assert.deepEqual(g.aim,[true,true,true],tag+' touch positions reach the original board');
     assert(g.outlets.every(o=>o.reachable&&o.bottom<=g.height),tag+' outlets seen, unobstructed within first view');
     const actions=g.targets.filter(t=>['aimLeft','aimCenter','aimRight','insert'].includes(t.id));
     assert.equal(actions.length,4);
     assert(actions.every(t=>t.hit&&t.bottom<=g.height+1),'directions and insert visible and hit-testable without scrolling');
     assert(g.status.bottom<=g.height+1,'the opening status stays near the controls and within the initial view');
     assert.equal(g.statsOpen,false);
   }
   return g;
 };
 try{
   await p.goto(root,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>document.fonts?.ready);
   await expectMotion(motion==='reduce');
   if(motion==='no-preference'){
     await act('motion');await expectMotion(true);
     await act('motion');await expectMotion(false);
   }
   phase('first viewport, targets, opening, and folded mock statistics');
   await act('start');await go('field');
   const physical=await q('surface').getAttribute('data-view')==='physical';
   const cabinet=await p.locator('.physical-mount[data-cabinet="true"]').count()>0;
   if(process.env.TOWER_UI_MODE)assert.equal(cabinet?'framed':physical?'unframed':'scripted',process.env.TOWER_UI_MODE);
   result.cabinet=cabinet;result.physical=physical;
   if(cabinet)await p.locator('.cabinet-paint-front').waitFor({state:'visible'});
   assert.deepEqual(await read(),empty);
   assert.equal(await q('towerStats').getAttribute('open'),null);
   assert.equal(await q('fieldCount').isVisible(),false,'mock secondary statistic is genuinely collapsed');
   const open=await geometry('first',true);
   await screenshot('first-viewport');

   phase('normal touch and keyboard aiming');
   if(touch){
     const t=open.target;
     await p.touchscreen.tap(t.x+t.w*.82,t.y+t.h*.49);
     assert.equal(await q('aimRight').getAttribute('aria-checked'),'true');
     await act('aimLeft');assert.equal(await q('aimLeft').getAttribute('aria-checked'),'true');
     await act('aimCenter');
   }else{
     await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'aimCenter');
     await p.keyboard.press('ArrowRight');assert.equal(await q('aimRight').getAttribute('aria-checked'),'true');
     await p.keyboard.press('Home');assert.equal(await q('aimLeft').getAttribute('aria-checked'),'true');
     await p.keyboard.press('ArrowRight');
   }
   assert.equal(await q('aimCenter').getAttribute('aria-checked'),'true');
   assert.deepEqual(await read(),empty,'aiming is not a medal input');

   phase('3 orbs, satellite, and construction');
   for(let i=1;i<=3;i++){
     await act('insert');await go(i<3?'field':'satellite');
     assert.equal((await read()).orbs,i+' / 3');
   }
   assert.equal(await q('aimChoices').isVisible(),false,'unavailable directions hidden only during satellite');
   await geometry('satellite');
   await screenshot('satellite');
   await act('beginSatellite');await go('cradle');
   await act('build');await go('cradle');assert.equal((await read()).field,10);
   await act('build');await go('field');assert.equal((await read()).field,18);
   assert.equal(await q('aimChoices').isVisible(),true);

   phase('press panel, visible receipts, and inspect mock verification');
   for(let n=0;n<(physical?3:1);n++){await act('insert');await go('field');}
   assert.deepEqual(await read(),{...empty,tray:10,left:4,right:4,duplicates:2},'unchanged mock ledger');
   assert.equal(await q('floor').getAttribute('data-last-failure'),'');
   await geometry('receipt');
   await screenshot('receipt');
   const summary=q('towerStats').locator('summary'), body=q('eventTrail');
   if(touch)await summary.tap();
   else{
     for(let i=0;i<18;i++){
       if(await summary.evaluate(el=>document.activeElement===el))break;
       await p.keyboard.press('Tab');
     }
     assert(await summary.evaluate(el=>document.activeElement===el),'keyboard reaches native disclosure');
     await p.keyboard.press('Enter');
   }
   assert(await q('towerStats').evaluate(el=>el.open));
   assert(await q('fieldCount').isVisible());assert.equal(await body.locator('li').filter({hasText:/^groupCrossed/}).count(),3);
   await screenshot('mock-verification',true);
   if(touch)await summary.tap();else await p.keyboard.press('Space');
   assert.equal(await q('towerStats').getAttribute('open'),null);
   assert(await q('trayCount').isVisible(),'folding statistics does not hide the actual receipt');
   await expectMotion(motion==='reduce');

   phase('exit and reopen with no saved medals');
   if(touch)await act('exit');else await p.keyboard.press('Escape');
   await q('lobby').waitFor({state:'visible'});
   assert.match(await q('exitReceipt').innerText(),/中央 10枚、左 4枚、右 4枚/);
   await act('start');await go('field');
   assert.deepEqual(await read(),empty);
   assert.deepEqual(await p.evaluate(()=>[...Object.keys(localStorage),...Object.keys(sessionStorage)]),[]);
   assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
   result.status='passed';
 }catch(error){
   result.error=String(error.stack||error);
   await screenshot('failed',true).catch(()=>{});
 }finally{
   await ctx.close();
   fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(result,null,2)+'\n');
 }
 console.log(result.status==='passed'?'SHIOGANE_MOBILE_UI_BROWSER_OK':'SHIOGANE_MOBILE_UI_BROWSER_FAILED',
   JSON.stringify({id,result:result.status,phase:result.phase,sha,physical:result.physical,cabinet:result.cabinet,error:result.error}));
 return result;
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const opts={headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage']};
 if(process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
 const browser=await chromium.launch(opts);
 const results=[];
 try{for(const target of targets)results.push(await run(browser,target));}
 finally{
   await browser.close();
   fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({sha,input,chromium:browser.version(),
     results:results.map(r=>({id:r.id,status:r.status,phase:r.phase,error:r.error}))},null,2)+'\n');
 }
 if(results.some(r=>r.status!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
