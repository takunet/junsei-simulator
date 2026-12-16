'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const src=path.join(__dirname,'index.html'), out=process.env.EVIDENCE||path.join(__dirname,'evidence');
assert.equal(createHash('sha256').update(fs.readFileSync(src)).digest('hex'),'e43c7c8aedb87c3fc8879d21d38c2cee696c1b27bf5c0dde6f225ef089740005');
fs.mkdirSync(out,{recursive:true});
const url='http://127.0.0.1:4317/';
const width=Number(process.env.VIEWPORT||390), height=width===390?852:900, touch=width===390;
(async()=>{
 const browser=await chromium.launch(); let c;
 try{
  const errors=[],extra=[],notices=[];
  c=await browser.newContext({offline:true,serviceWorkers:'block',locale:'ja-JP',hasTouch:touch,isMobile:touch,viewport:{width,height},deviceScaleFactor:1,recordVideo:{dir:out,size:{width,height}}});
  await c.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({path:src,contentType:'text/html; charset=utf-8'}):(extra.push(r.request().url()),r.abort()));
  const p=await c.newPage(),q=id=>p.locator('#'+id),hit=id=>touch?q(id).tap():q(id).click();
  p.on('pageerror',e=>errors.push(e.message)); p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(25000);
  await p.goto(url);assert.match(await p.title(),/潮鋼タワー/);
  let begin;
  for(let trial=0;trial<8&&(trial<2||Date.now()-begin<31500);trial++){
   const which=trial%2===0?'front':'side';
   await hit('reset');await hit(which);
   assert.equal(await q(which).getAttribute('aria-pressed'),'true');
   await p.evaluate(()=>{
    const proof=document.getElementById('proof'),host=document.getElementById('viewport'),can=document.getElementById('deck');
    window.__w?.disconnect();const snaps=window.__snaps={};const meta=window.__meta={};
    function watch(){const d=proof.dataset,h=host.dataset;const tick=+d.tick;
     const store=k=>{if(!snaps[k]){meta[k]={tick,shown:+h.lipDrawn,hidden:+h.hiddenBodies};snaps[k]=can.toDataURL('image/png');}};
     if(+d.top>=7)store('pile');if(d.airUpper==='true'&&d.split)store('upper');
     if(d.shot==='front'&&+h.lipDrawn>0) store('slit');
     if(d.airLower==='true')store('lower');
     if(+d.internalOutlet>0)store('hidden');
    }
    window.__w=new MutationObserver(watch);window.__w.observe(proof,{attributes:true});
   });
   for(let j=0;j<8;j++)await hit('insert');
   assert.equal(await q('waiting').textContent(),'8');assert.equal(await q('inserted').textContent(),'0');
   if(begin===undefined)begin=Date.now();
   await hit('motor');
   await p.waitForFunction(()=>document.getElementById('proof').dataset.complete==='true');
   await hit('motor');
   const state=await p.evaluate(()=>{
    const attr={...document.getElementById('proof').dataset};
    const view={...document.getElementById('viewport').dataset};
    const events=[...document.querySelectorAll('#track li')].map(e=>({...e.dataset}));
    return {attr,view,events,meta:window.__meta,files:window.__snaps,storage:[...Object.keys(localStorage),...Object.keys(sessionStorage)],overflow:document.documentElement.scrollWidth-innerWidth};
   });
   const {attr,view,events,meta,files,storage,overflow}=state;
   assert.equal(attr.shot,which);assert.equal(attr.running,'false');assert.equal(await q('inserted').textContent(),'8');
   assert.ok(+attr.topPeak>=7&&attr.kept.split(',').length>=6);
   assert.ok(events.filter(e=>e.event==='main-chain').length>=2);
   const keys=[...attr.activeKeys.split(',').filter(Boolean),...attr.outletKeys.split(',').filter(Boolean)];
   assert.equal(keys.length,8);assert.equal(new Set(keys).size,8);
   assert.equal(await q('compact-outlet').textContent(),'1');
   if(which==='front'){assert.ok(meta.slit.shown>0);assert.equal(meta.hidden.shown,0);assert.ok(meta.hidden.hidden>0);assert.ok(meta.slit.tick<meta.hidden.tick);}
   assert.ok(meta.upper&&meta.lower&&meta.pile);
   assert.deepEqual(storage,[]);assert.ok(overflow<=1);
   if(trial<2)for(const [k,s] of Object.entries(files))fs.writeFileSync(path.join(out,width+'-'+which+'-'+k+'.png'),Buffer.from(s.split(',')[1],'base64'));
   if(trial<2)await p.locator('.physical-mount').screenshot({path:path.join(out,width+'-'+which+'-cabinet.png')});
   notices.push({which,attr,view,events,meta});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(extra,[]);assert.ok(Date.now()-begin>=30000);
  console.log('SHIOGANE_WIDE_HIDDEN_REAL_BROWSER_OK',JSON.stringify({width,touch,notices,elapsedMs:Date.now()-begin}));
 }finally{if(c)await c.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
