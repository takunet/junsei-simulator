'use strict';
// Not launched by this lane. 390/1365 independent browser contexts per run.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const html=path.resolve(process.env.SINGLE_HTML||path.join(__dirname,'with-cabinet-one-carriage.html'));
const out=process.env.SINGLE_SHOTS&&path.resolve(process.env.SINGLE_SHOTS);
if(out)fs.mkdirSync(out,{recursive:true});
const events=['insert','land-carriage','ride-reversal','carrier-edge','land-main','same-face-contact','main-edge','outlet'];
async function run(browser,w,h,touch){
  const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:w,height:h},isMobile:touch,
    hasTouch:touch,locale:'ja-JP',deviceScaleFactor:1});
  const page=await context.newPage(),errors=[],net=[];page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('renderer crashed'));
  await context.route('**/*',r=>{
    const request=r.request().url();
    if(request==='http://localhost/')return r.fulfill({path:html,contentType:'text/html; charset=utf-8'});
    if(/^https?:/.test(request))net.push(request);
    return r.abort();
  });
  const q=x=>page.locator('#'+x),hit=name=>touch?q(name).tap():q(name).click();
  const shown=(k,v)=>page.locator('#proof[data-'+k+'="'+v+'"]').waitFor();
  const stats=()=>page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,
    targets:[...document.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height),
    storage:Object.keys(localStorage).concat(Object.keys(sessionStorage))}));
  try{
    await page.goto('http://localhost/',{waitUntil:'domcontentloaded'});
    await shown('epoch','trial-1');await shown('shot','front');
    await q('viewport').scrollIntoViewIfNeeded();
    const geo=await q('viewport').evaluate(node=>{
      const box=node.closest('.physical-mount'),canvas=node.querySelector('#deck'),glass=box.querySelector('.cabinet-paint-front');
      const r=node.getBoundingClientRect(),s=glass.getBoundingClientRect(),ctx=glass.getContext('2d');
      return {shape:node.dataset.paintMode,field:[r.width,r.height],opaque:getComputedStyle(node).backgroundColor,
        same:[...['x','y','width','height']].every(k=>Math.abs(r[k]-canvas.getBoundingClientRect()[k])<.1),
        apertures:[.17,.50,.83].map(t=>ctx.getImageData(Math.floor((r.x-s.x+r.width*t)*glass.width/s.width),
          Math.floor((r.y-s.y+r.height*.7)*glass.height/s.height),1,1).data[3])};
    });
    assert.equal(geo.shape,'headOn');assert.deepEqual(geo.apertures,[0,0,0]);
    assert.equal(geo.same,true);assert.match(geo.opaque,/rgba\(0, 0, 0, 0\)|transparent/);
    assert.ok(geo.field[0]>=240&&geo.field[1]>=252);
    await page.evaluate(capture=>{
      const main=document.querySelector('#proof'),deck=document.querySelector('#deck'),wrap=deck.closest('.physical-mount');
      const back=wrap.querySelector('.cabinet-paint-back'),front=wrap.querySelector('.cabinet-paint-front');
      const frames=window.__singleReadOnlyQa={front:{},side:{}};
      const composite=()=>{
        const r=wrap.getBoundingClientRect(),f=deck.getBoundingClientRect(),canvas=document.createElement('canvas');
        canvas.width=Math.round(r.width);canvas.height=Math.round(r.height);
        const ctx=canvas.getContext('2d');ctx.fillStyle='#203339';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(back,0,0,canvas.width,canvas.height);
        ctx.drawImage(deck,f.x-r.x,f.y-r.y,f.width,f.height);
        ctx.drawImage(front,0,0,canvas.width,canvas.height);
        return canvas.toDataURL('image/png');
      };
      const record=()=>{
        const d=main.dataset;
        if(!d.tracked||d.epoch!==(d.shot==='front'?'trial-1':'trial-2'))return;
        const view=frames[d.shot],tick=+d.tick,y=+d.y;
        const conditions={ride:d.physicsEvent==='ride-reversal',air:d.poseStage==='upper-air'&&y>.065&&y<.247,
          land:d.physicsEvent==='land-main',push:d.physicsEvent==='same-face-contact',receive:d.physicsEvent==='outlet'};
        for(const [k,ok] of Object.entries(conditions))if(ok&&!view[k])
          view[k]={tick,key:d.tracked,carriageZ:+d.carriageZ,y,z:+d.z,pixels:capture?composite():null};
      };
      new MutationObserver(record).observe(main,{attributes:true});
    },!!out);
    for(const shot of ['front','side']){
      if(shot==='side'){await hit('side');await shown('shot','side');await hit('reset');await shown('epoch','trial-2');}
      else if(out)await page.screenshot({path:path.join(out,w+'-page-front-initial.jpg'),type:'jpeg',quality:91,fullPage:true});
      await hit('insert');await shown('physics-event','outlet');
      assert.equal(await q('inserted').textContent(),'1');assert.equal(await q('receiver').textContent(),'1');
      const observed=await q('track').evaluate(el=>Array.from(el.children).map(li=>({
        name:li.dataset.event,key:li.dataset.key,tick:+li.dataset.tick,v:+li.dataset.carriageVelocity})));
      assert.deepEqual(observed.map(e=>e.name),events);
      assert.equal(new Set(observed.map(e=>e.key)).size,1);
      assert.ok(observed.find(e=>e.name==='carrier-edge').v<0);
      assert.ok(observed.find(e=>e.name==='same-face-contact').v>0);
      if(out)await page.screenshot({path:path.join(out,w+'-page-'+shot+'-receiver.jpg'),type:'jpeg',quality:91,fullPage:true});
    }
    const proof=await page.evaluate(()=>window.__singleReadOnlyQa);
    for(const [shot,clips] of Object.entries(proof)){
      assert.deepEqual(Object.keys(clips),['ride','air','land','push','receive']);
      assert.ok(clips.push.tick>clips.land.tick&&clips.receive.tick>clips.push.tick);
      assert.ok(clips.air.y>.065&&clips.air.y<.247);
      if(out)for(const [k,value] of Object.entries(clips)){
        assert.match(value.pixels,/^data:image\/png;base64,/);
        fs.writeFileSync(path.join(out,w+'-'+shot+'-'+k+'.png'),Buffer.from(value.pixels.split(',')[1],'base64'));
      }
    }
    const layout=await stats();assert.equal(layout.width,w);assert.ok(layout.scroll<=w+1);assert.ok(layout.targets.every(n=>n>=44));
    assert.deepEqual(layout.storage,[]);assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
    console.log('SHIOGANE_SINGLE_CABINET_BROWSER_OK',JSON.stringify({w,geo,layout,proof:Object.fromEntries(Object.entries(proof).map(([k,v])=>[k,Object.keys(v)]))}));
  }catch(e){
    if(out)await page.screenshot({path:path.join(out,w+'-fail.jpg'),timeout:2500}).catch(()=>{});
    console.error('SHIOGANE_SINGLE_CABINET_BROWSER_FAIL',JSON.stringify({w,errors,net,phase:await q('proof').evaluate(el=>({...el.dataset})).catch(()=>null)}));
    throw e;
  }finally{await context.close();}
}
(async()=>{
 const opts={headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage']};
 if(process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
 const browser=await chromium.launch(opts);
 try{
   for(const [w,h,t] of [[390,852,true],[1365,900,false]])if(!process.env.SINGLE_WIDTH||w===+process.env.SINGLE_WIDTH)await run(browser,w,h,t);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
