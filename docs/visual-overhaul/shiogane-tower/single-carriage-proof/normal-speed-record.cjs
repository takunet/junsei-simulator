'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright');
const HTML=path.resolve(process.env.SHIO_SINGLE_HTML||path.join(__dirname,'index.html'));
const shots=process.env.SHIO_SINGLE_SHOTS, video=process.env.SHIO_SINGLE_VIDEO;
if(shots)fs.mkdirSync(shots,{recursive:true});
const origin='http://127.0.0.1:4391';
const order=['insert','land-carriage','ride-reversal','carrier-edge','land-main','same-face-contact','main-edge','outlet'];
const wanted=['land-carriage','carrier-edge','land-main','same-face-contact','outlet'];
async function test(browser,width,height){
 const touch=width===390, trace=[],errors=[],other=[];
 const c=await browser.newContext({offline:true,serviceWorkers:'block',locale:'ja-JP',hasTouch:touch,isMobile:touch,
   viewport:{width,height},deviceScaleFactor:1,
   ...(video?{recordVideo:{dir:video,size:{width,height}}}:{})});
 await c.route('**/*',r=>{
   if(r.request().url()===origin+'/'&&r.request().isNavigationRequest())return r.fulfill({path:HTML,contentType:'text/html; charset=utf-8'});
   if(/^https?:/.test(r.request().url()))other.push(r.request().url());
   return r.abort();
 });
 const p=await c.newPage(), q=id=>p.locator('#'+id),hit=id=>touch?q(id).tap():q(id).click();
 p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('renderer crashed'));p.setDefaultTimeout(30000);
 const capture=async(tag)=>{if(shots)await q('deck').screenshot({path:path.join(shots,width+'-'+tag+'.png'),animations:'disabled'});};
 let began=0;
 async function trial(shot,num){
   await hit('reset');await hit(shot);
   assert.equal(await q(shot).getAttribute('aria-pressed'),'true');
   assert.equal(await q('receiver').innerText(),'0');
   assert.equal(await q('inserted').innerText(),'0');
   if(shots&&num<2){
    await p.evaluate(k=>{
      const root=document.getElementById('proof'),can=document.getElementById('deck'),keys=new Set(k);
      window.__qaFrames={};if(window.__qaMemo)window.__qaMemo.disconnect();
      const watch=new MutationObserver(()=>{
        const t=root.dataset.physicsEvent;
        if(keys.has(t)&&!window.__qaFrames[t])window.__qaFrames[t]={pixels:can.toDataURL('image/png'),tick:Number(root.dataset.tick),pose:root.dataset.poseStage,shot:root.dataset.shot};
      });
      watch.observe(root,{attributes:true,attributeFilter:['data-physics-event']});window.__qaMemo=watch;
    },wanted);
   }
   if(!began)began=Date.now();
   await hit('insert');
   await p.waitForFunction(()=>document.getElementById('receiver').textContent==='1');
   const list=await p.locator('#track li').evaluateAll(e=>e.map(n=>({event:n.dataset.event,key:n.dataset.key,tick:Number(n.dataset.tick),velocity:Number(n.dataset.carriageVelocity)})));
   assert.deepEqual(list.map(x=>x.event),order);
   assert.equal(new Set(list.map(x=>x.key)).size,1,'one and the same live medal');
   assert.ok(list[3].velocity<0,'the moving top retreats when its edge releases the medal');
   assert.ok(list[5].velocity>0,'the same carriage advances when its front contacts the lower medal');
   assert.ok(list[4].tick>list[3].tick&&list[7].tick>list[6].tick,'physically distinct falls, not instant transfer');
   assert.equal(await q('proof').getAttribute('data-running'),'false');
   const stop=await q('proof').getAttribute('data-tick');await p.waitForTimeout(230);
   assert.equal(await q('proof').getAttribute('data-tick'),stop);
   assert.equal(await q('receiver').innerText(),'1');
   if(shots&&num<2){
     const f=await p.evaluate(()=>window.__qaFrames);for(const stage of wanted){
       assert.match(f[stage]?.pixels??'',/^data:image\/png;base64,/);
       fs.writeFileSync(path.join(shots,width+'-'+shot+'-'+stage+'.png'),Buffer.from(f[stage].pixels.split(',')[1],'base64'));
     }
     await capture(shot+'-finished');
   }
   trace.push({shot,list});
 }
 try{
   await p.goto(origin+'/',{waitUntil:'domcontentloaded'});assert.match(await p.title(),/一体型プッシャー/);
   await hit('motor');await p.waitForTimeout(550);assert.equal(await q('receiver').innerText(),'0');
   await hit('motor');
   await capture('empty');
   await trial('front',0);await trial('side',1);
   if(video){for(let n=2;Date.now()-began<31000&&n<9;n++)await trial(n%2?'side':'front',n);assert.ok(Date.now()-began>=30000,'at least 30 continuous seconds of reproduced normal operations');}
   const ui=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth, storage:Object.keys(localStorage).concat(Object.keys(sessionStorage))}));
   assert.equal(ui.width,width);assert.ok(ui.scroll<=width+1);assert.deepEqual(ui.storage,[]);
   assert.deepEqual(other,[]);assert.deepEqual(errors,[]);
   console.log('SHIO_SINGLE_CARRIAGE_REAL_BROWSER_OK',JSON.stringify({width,trace,ui,elapsedMs:Date.now()-began}));
 }catch(e){if(shots)await p.screenshot({path:path.join(shots,width+'-failed.png'),fullPage:true}).catch(()=>{});throw e;}
 finally{await c.close();}
}
(async()=>{const b=await chromium.launch();try{
 for(const [w,h] of [[390,852],[1365,900]])if(!process.env.SHIO_SINGLE_WIDTH||+process.env.SHIO_SINGLE_WIDTH===w)await test(b,w,h);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
