'use strict';
const assertion=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const data=path.resolve(process.env.TOWER_HTML||path.join(__dirname,'index.html'));
const shots=process.env.TOWER_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const URL0='http://localhost';
async function test(browser,width,height,touch){
 const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height},hasTouch:touch,isMobile:touch,
   deviceScaleFactor:1,locale:'ja-JP',...(process.env.TOWER_VIDEO?{recordVideo:{dir:process.env.TOWER_VIDEO,size:{width,height}}}:{})});
 const p=await ctx.newPage(),errors=[],net=[];
 let stage='load';
 p.setDefaultTimeout(45000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('crash',()=>errors.push('renderer crashed'));
 await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===URL0&&u.pathname==='/')return r.fulfill({path:data,contentType:'text/html; charset=utf-8'});
   if(/^https?:$/.test(u.protocol))net.push(u.href);
   return r.abort();
 });
 const q=id=>p.locator('#'+id);
 const hit=id=>touch?q(id).tap():q(id).click();
 const metrics=()=>p.evaluate(()=>Object.fromEntries(['initial','entered','upper','flight','lower','outlets'].map(k=>[k,+document.getElementById(k).textContent])));
 const goal=(attr,val)=>p.locator('#demo[data-'+attr+'="'+val+'"]').waitFor();
 const snapshot=async tag=>{
   if(shots)await p.screenshot({path:path.join(shots,width+'-'+tag+'.jpg'),type:'jpeg',quality:92,fullPage:true});
 };
 try{
  await p.goto(URL0+'/',{waitUntil:'domcontentloaded'});
  assertion.match(await p.title(),/小メダル二段プッシャー/);
  await goal('epoch','1');
  assertion.deepEqual(await metrics(),{initial:51,entered:0,upper:17,flight:0,lower:34,outlets:0});
  await snapshot('initial');
  stage='real one-medal input and pause';
  const vp=q('viewport');await vp.scrollIntoViewIfNeeded();
  const b=await vp.boundingBox();
  assertion.ok(b.width>=300&&b.height>=260);
  const x=b.x+b.width*.84,y=b.y+b.height*.33;
  if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
  assertion.equal(await q('right').getAttribute('aria-pressed'),'true');
  await hit('center');
  await hit('insert');
  await p.waitForFunction(()=>document.querySelector('#entered').textContent==='1');
  await p.waitForFunction(()=>document.querySelector('li[data-event="land-upper"][data-origin="inserted"]'));
  const enters=await metrics();assertion.equal(enters.entered,1);assertion.equal(enters.outlets,0);
  await snapshot('one-piece');
  await hit('pause');await goal('paused','true');
  const t=await q('demo').getAttribute('data-tick');
  await p.waitForTimeout(230);assertion.equal(await q('demo').getAttribute('data-tick'),t);
  await hit('pause');await goal('paused','false');
  stage='fixed reproduction from public debug controls';
  await q('diagnostics').locator('summary').click();
  await hit('speed');assertion.equal(await q('speed').getAttribute('aria-pressed'),'true');
  await p.evaluate(capture=>{
    const el=document.getElementById('demo'),canvas=document.getElementById('deck');
    const out=Object.create(null);window.__pusherQa=out;
    const picture=()=>{
      if(el.dataset.epoch!=='2')return;
      const data=el.dataset;
      const soil={
        pooled:Number(document.getElementById('upper').textContent)>=19,
        upperEdge:Number(data.upperLip)>0,
        freeFlight:!!data.airObservation,
        lowerSettled:Number(data.landLower)>0,
        lowerEdge:Number(data.lowerLip)>0,
        receiver: data.proof==='true'
      };
      for(const [key,ok] of Object.entries(soil))if(ok&&!Object.hasOwn(out,key)){
        out[key]={tick:+data.tick,key:data.airObservation||data.watchedKey,airY:data.airY,pixels:capture?canvas.toDataURL('image/png'):null};
      }
    };
    new MutationObserver(picture).observe(el,{attributes:true});
  },!!shots);
  await hit('script');await goal('epoch','2');await goal('scripted','true');
  await goal('proof','true');
  await goal('scripted','false');
  const seen=await p.evaluate(()=>window.__pusherQa),at=await metrics();
  assertion.equal(at.entered,100);
  assertion.ok(at.upper>=20&&at.lower>=60&&at.outlets>0);
  assertion.equal(at.upper+at.flight+at.lower+at.outlets,at.initial+at.entered);
  for(const k of ['pooled','upperEdge','freeFlight','lowerSettled','lowerEdge','receiver'])assertion.ok(seen[k],k+' was not actually drawn');
  assertion.ok(+seen.freeFlight.airY>.08&&+seen.freeFlight.airY<.24);
  if(shots)for(const [k,value] of Object.entries(seen)){
    assertion.match(value.pixels,/^data:image\/png;base64,/);
    fs.writeFileSync(path.join(shots,width+'-'+k+'.png'),Buffer.from(value.pixels.split(',')[1],'base64'));
  }
  await snapshot('finished');
  stage='new entry, reflow, storage';
  await hit('clear');await goal('epoch','3');
  assertion.equal((await metrics()).entered,0);
  const size=await p.evaluate(()=>({inner:innerWidth,scroll:document.documentElement.scrollWidth,targets:
    [...document.querySelectorAll('#left,#center,#right,#insert,#pause,#clear')].map(x=>x.getBoundingClientRect().height),
    storage:Object.keys(localStorage).concat(Object.keys(sessionStorage))}));
  assertion.equal(size.inner,width);assertion.ok(size.scroll<=width+1);assertion.ok(size.targets.every(n=>n>=44));
  assertion.deepEqual(size.storage,[]);assertion.deepEqual(errors,[]);assertion.deepEqual(net,[]);
  console.log('SHIOGANE_TWO_TIER_BROWSER_OK',JSON.stringify({width,touch,at,saw:Object.keys(seen),size,errors,net}));
 }catch(e){
  if(shots)await p.screenshot({path:path.join(shots,width+'-failed.jpg'),timeout:3000}).catch(()=>{});
  console.error('SHIOGANE_TWO_TIER_BROWSER_FAILED',JSON.stringify({width,touch,stage,errors,net,
    counts:await metrics().catch(()=>null),data:await q('demo').evaluate(el=>({...el.dataset})).catch(()=>null)}));
  throw e;
 }finally{await ctx.close();}
}
(async()=>{
 const opt={headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage']};
 if(process.env.CHROMIUM_PATH)opt.executablePath=process.env.CHROMIUM_PATH;
 const b=await chromium.launch(opt);
 try{
   for(const [w,h,t] of [[390,852,true],[1365,900,false]])
     if(!process.env.TOWER_WIDTH||w===Number(process.env.TOWER_WIDTH))await test(b,w,h,t);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
