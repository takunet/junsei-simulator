'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const html=path.resolve(process.env.TOWER_HTML||path.join(__dirname,'index.html'));
const shots=process.env.TOWER_SHOTS;if(shots)fs.mkdirSync(shots,{recursive:true});
async function test(browser,width,height,touch){
 const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
 const p=await c.newPage(),errs=[],outside=[];let stage='load';
 const base='http://localhost',hit=id=>touch?p.locator('#'+id).tap():p.locator('#'+id).click();
 const q=id=>p.locator('#'+id);
 const stat=()=>p.evaluate(()=>Object.fromEntries(['waiting','inserted','on-top','on-main','airborne','receiver'].map(k=>[k,+document.getElementById(k).textContent])));
 p.setDefaultTimeout(18000);p.on('pageerror',e=>errs.push(e.message));p.on('crash',()=>errs.push('renderer crashed'));
 await c.route('**/*',r=>{
   if(r.request().url()===base+'/')return r.fulfill({path:html,contentType:'text/html; charset=utf-8'});
   if(/^https?:/.test(r.request().url()))outside.push(r.request().url());
   return r.abort();
 });
 try{
  await p.goto(base+'/',{waitUntil:'domcontentloaded'});
  assert.match(await p.title(),/複数枚/);
  assert.deepEqual(Object.values(await stat()),[0,0,0,0,0,0]);
  stage='human inputs in stopped position, no hidden inserts';
  await hit('aim-left');assert.equal(await q('aim-left').getAttribute('aria-pressed'),'true');
  await hit('aim-center');assert.equal(await q('aim-center').getAttribute('aria-pressed'),'true');
  for(let i=1;i<=8;i++){await hit('insert');assert.equal((await stat()).waiting,i);}
  assert.equal((await stat()).inserted,0);assert.equal(await q('insert').isDisabled(),true);
  await hit(touch?'side':'front');
  await p.evaluate(({save,field})=>{
    const root=document.querySelector('#proof'),deck=document.getElementById('deck'),seen=Object.create(null);
    window.__multiProof=seen;
    const probe=()=>{
      const d=root.dataset;
      const fall=!!d.split,chain=Number(d.links)>0;
      const f={loaded:Number(d.top)===8,partial:fall&&d.kept.split(',').length===7&&d.airUpper==='true',
        lower:Number(d.onMain)>=2,chain,finish:d.complete==='true'&&d.outletKeys.split(',').length>=3};
      for(const [k,yes] of Object.entries(f))if(yes&&!Object.hasOwn(seen,k)){
         seen[k]={tick:+d.tick,data:{...d},png:save?deck.toDataURL('image/png'):null};
      }
    };
    new MutationObserver(probe).observe(root,{attributes:true});probe();
  },{save:!!shots});
  await hit('motor');
  stage='8 real moving medals, partial fall, chain and conservation';
  await p.waitForFunction(()=>Number(document.querySelector('#proof').dataset.tick)>=1000);
  const data=await q('proof').evaluate(e=>({...e.dataset})),s=await stat();
  assert.equal(data.topPeak,'8');assert.equal(data.split,'coin:1');assert.equal(data.kept.split(',').length,7);
  assert.equal(data.links,'2');assert.equal(data.motionNormal,'true');
  assert.deepEqual(s,{waiting:0,inserted:8,'on-top':5,'on-main':0,airborne:0,receiver:3});
  assert.equal(new Set((data.activeKeys+','+data.outletKeys).split(',')).size,8);
  const read=await p.evaluate(()=>window.__multiProof);
  for(const key of ['loaded','partial','lower','chain','finish']){
   assert.ok(read[key],'unfilmed stage '+key);
   if(shots)fs.writeFileSync(path.join(shots,width+'-'+key+'.png'),Buffer.from(read[key].png.split(',')[1],'base64'));
  }
  if(shots)await p.screenshot({path:path.join(shots,width+'-whole.jpg'),fullPage:true,type:'jpeg',quality:90});
  stage='stop/return, storage, responsive sizing';
  await hit('motor');const frozen=await q('proof').getAttribute('data-tick');
  await p.waitForTimeout(250);assert.equal(await q('proof').getAttribute('data-tick'),frozen);
  await hit('reset');assert.deepEqual(Object.values(await stat()),[0,0,0,0,0,0]);
  assert.notEqual(await q('proof').getAttribute('data-epoch'),data.epoch);
  const dims=await p.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,
    sizes:[...document.querySelectorAll('button')].map(e=>e.getBoundingClientRect().height),
    persisted:Object.keys(localStorage).concat(Object.keys(sessionStorage))}));
  assert.equal(dims.w,width);assert.ok(dims.sw<=width+1&&dims.sizes.every(n=>n>=44));assert.deepEqual(dims.persisted,[]);
  assert.deepEqual(errs,[]);assert.deepEqual(outside,[]);
  console.log('SHIOGANE_MULTIMEDAL_BROWSER_OK',JSON.stringify({width,touch,final:s,
    photographed:Object.keys(read),kept:data.kept.split(','),errors:errs,dims}));
 }catch(e){
  if(shots)await p.screenshot({path:path.join(shots,width+'-failure.png'),timeout:3000}).catch(()=>{});
  console.error('SHIOGANE_MULTIMEDAL_BROWSER_FAILED',JSON.stringify({width,touch,stage,errs,outside,
    counts:await stat().catch(()=>null),meta:await q('proof').evaluate(e=>({...e.dataset})).catch(()=>null)}));throw e;
 }finally{await c.close();}
}
(async()=>{
 const o={headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage']};
 if(process.env.CHROMIUM_PATH)o.executablePath=process.env.CHROMIUM_PATH;
 const b=await chromium.launch(o);
 try{for(const [w,h,t] of [[390,852,true],[1365,900,false]])if(!process.env.TOWER_WIDTH||+process.env.TOWER_WIDTH===w)await test(b,w,h,t);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
