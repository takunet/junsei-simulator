'use strict';
// Trusted one-click, normal-speed measurement and recording. No injection of
// game state, no artificial clock, no direct access to the live solver.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const html=path.resolve(process.env.TOWER_HTML||path.join(__dirname,'index.html'));
const pics=process.env.TOWER_SHOTS,video=process.env.TOWER_VIDEO;
for(const dir of [pics,video].filter(Boolean))fs.mkdirSync(dir,{recursive:true});
const url='http://localhost';
const expected=['insert','land-carriage','ride-reversal','carrier-edge','land-main','same-face-contact','main-edge','outlet'];
const stageNames=['carriage','in-air','main-rest','push','lower-air','outlet'];
async function run(browser,w,h,touch){
 const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:w,height:h},
   hasTouch:touch,isMobile:touch,deviceScaleFactor:1,locale:'ja-JP',
   ...(video?{recordVideo:{dir:video,size:{width:w,height:h}}}:{})});
 const p=await ctx.newPage(),errs=[],external=[];
 let stage='load',videoPath;
 const hit=id=>touch?p.locator('#'+id).tap():p.locator('#'+id).click();
 const counts=()=>p.evaluate(()=>[+document.querySelector('#inserted').textContent,+document.querySelector('#receiver').textContent]);
 const goal=(attr,val)=>p.locator('#proof[data-'+attr+'="'+val+'"]').waitFor();
 p.setDefaultTimeout(20000);
 p.on('pageerror',e=>errs.push(e.message));p.on('crash',()=>errs.push('renderer crashed'));
 await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===url&&u.pathname==='/')return r.fulfill({path:html,contentType:'text/html; charset=utf-8'});
   if(/^https?:$/.test(u.protocol))external.push(u.href);
   return r.abort();
 });
 try{
  await p.goto(url+'/',{waitUntil:'domcontentloaded'});
  assert.match(await p.title(),/一体型プッシャー/);assert.deepEqual(await counts(),[0,0]);
  const dims=await p.evaluate(()=>{
    const r=document.getElementById('deck').getBoundingClientRect();
    return {w:innerWidth,scroll:document.documentElement.scrollWidth,deck:[r.width,r.height],
     targets:[...document.querySelectorAll('button')].map(e=>e.getBoundingClientRect().height)};
  });
  assert.equal(dims.w,w);assert.ok(dims.scroll<=w+1&&dims.deck[0]>300&&dims.deck[1]>=250&&dims.targets.every(x=>x>=44),JSON.stringify(dims));
  stage='move without a coin';
  await hit('motor');await goal('running','true');
  await p.waitForFunction(()=>+document.querySelector('#proof').dataset.tick>=34);
  assert.ok(+(await p.locator('#proof').getAttribute('data-carriage-z'))>1.80);
  assert.deepEqual(await counts(),[0,0]);
  await hit('motor');await goal('running','false');
  await hit('reset');await goal('tick','0');
  assert.deepEqual(await counts(),[0,0]);
  const result={};
  const views=process.env.TOWER_SHOT?[process.env.TOWER_SHOT]:['front','side'];
  for(const shot of views){
   assert(['front','side'].includes(shot));
   stage=shot+': visible one coin reproduction';
   await hit(shot);await goal('shot',shot);
   const d=await p.locator('#proof').getAttribute('data-epoch');
   await p.evaluate(({snap,epoch})=>{
    window.__proofObserver?.disconnect();
    const root=document.getElementById('proof'),canvas=document.getElementById('deck'),seen=Object.create(null);
    window.__proofFrames=seen;
    const observe=()=>{
      const d=root.dataset,y=+d.y;
      if(d.epoch!==epoch||!d.tracked||d.tick==='0')return;
      const tests={
        carriage:d.poseStage==='carrier'&&d.support==='carrier'&&Number(d.tick)>46,
        'in-air':d.poseStage==='upper-air'&&d.support===''&&y>.075&&y<.228,
        'main-rest':d.poseStage==='main'&&d.support==='main'&&d.physicsEvent==='land-main',
        push:d.physicsEvent==='same-face-contact'&&d.poseStage==='main',
        'lower-air':d.poseStage==='lower-air'&&y<-.05&&y>-.57,
        outlet:d.poseStage==='outlet'&&d.support==='receiver'
      };
      for(const [name,ok] of Object.entries(tests))if(ok&&!Object.hasOwn(seen,name))
        seen[name]={tick:+d.tick,key:d.tracked,y,position:d.z,paint:snap?canvas.toDataURL('image/png'):null};
    };
    const watch=new MutationObserver(observe);
    watch.observe(root,{attributes:true});window.__proofObserver=watch;
   },{snap:!!pics,epoch:d});
   await hit('insert');await goal('physics-event','outlet');
   assert.deepEqual(await counts(),[1,1]);
   assert.equal(await p.locator('#proof').getAttribute('data-running'),'false');
   const trace=await p.locator('#track li').evaluateAll(list=>list.map(x=>({
     type:x.dataset.event,key:x.dataset.key,tick:+x.dataset.tick,velocity:+x.dataset.carriageVelocity
   })));
   assert.deepEqual(trace.map(x=>x.type),expected);
   assert.deepEqual(trace.map(x=>x.tick),[0,17,142,213,227,339,425,446]);
   assert.equal(new Set(trace.map(x=>x.key)).size,1);
   assert.ok(trace[3].velocity< -1&&trace[5].velocity>1);
   const pictures=await p.evaluate(()=>window.__proofFrames);
   for(const name of stageNames){
     const frame=pictures[name];
     assert.ok(frame&&frame.key===trace[0].key,'missing real painted '+shot+'/'+name);
     if(pics)fs.writeFileSync(path.join(pics,w+'-'+shot+'-'+name+'.png'),Buffer.from(frame.paint.split(',')[1],'base64'));
   }
   if(pics)await p.screenshot({path:path.join(pics,w+'-'+shot+'-receipt.jpg'),type:'jpeg',quality:91,fullPage:true});
   result[shot]={events:trace,frames:stageNames.map(n=>[n,pictures[n].tick,pictures[n].y])};
   stage=shot+': start fresh';
   await hit('reset');await goal('tick','0');
   assert.notEqual(await p.locator('#proof').getAttribute('data-epoch'),d);
   assert.deepEqual(await counts(),[0,0]);assert.equal(await p.locator('#track li').count(),0);
  }
  assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).concat(Object.keys(sessionStorage))),[]);
  assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
  console.log('SHIOGANE_ONE_CARRIAGE_BROWSER_OK',JSON.stringify({w,touch,dims,result,errs,external}));
 }catch(e){
  if(pics)await p.screenshot({path:path.join(pics,w+'-failed.jpg'),timeout:2000}).catch(()=>{});
  console.error('SHIOGANE_ONE_CARRIAGE_BROWSER_FAILED',JSON.stringify({w,touch,stage,errs,external,
   counts:await counts().catch(()=>null),dataset:await p.locator('#proof').evaluate(x=>({...x.dataset})).catch(()=>null)}));
  throw e;
 }finally{
  const rec=p.video();
  await ctx.close();
  if(rec){
   const expected=path.join(video,w+'-'+(touch?'touch':'mouse')+'.webm');
   await rec.saveAs(expected);
   // Playwright writes a temporary filename as well; do not remove it from the shared runner.
   videoPath=expected;
  }
  if(videoPath)console.log('SHIOGANE_ONE_CARRIAGE_VIDEO',videoPath);
 }
}
(async()=>{
 const opt={headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage']};
 if(process.env.CHROMIUM_PATH)opt.executablePath=process.env.CHROMIUM_PATH;
 const b=await chromium.launch(opt);
 try{for(const [w,h,t] of [[390,852,true],[1365,900,false]])
  if(!process.env.TOWER_WIDTH||Number(process.env.TOWER_WIDTH)===w)await run(b,w,h,t);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
