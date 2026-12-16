'use strict';
// Hosted-only capture. No WAN, saved sessions, runtime variant toggles or deploy.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const flags=new Map(), opts=['variants','output','mode','order','seconds','sizes','verify-inputs'];
for(let i=2;i<process.argv.length;i++){
  const flag=process.argv[i],key=flag.slice(2);
  assert.ok(flag.startsWith('--')&&opts.includes(key)&&!flags.has(key),'Unknown/duplicate '+flag);
  const val=key==='verify-inputs'?true:process.argv[++i];
  assert.ok(val&&(val===true||!val.startsWith('--')),'Missing '+flag);
  flags.set(key,val);
}
const dir=path.resolve(flags.get('variants')||'variants'), stat=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
const order=(flags.get('order')||'A,C,E').split(',');
assert.ok(['ACE','AE'].includes([...order].sort().join('')),'Use A,C,E or A,E in a controlled order');
const run=flags.get('mode')||'all', seconds=Number(flags.get('seconds')||20);
assert.ok(['all','images','perf','negative'].includes(run));
assert.ok(Number.isInteger(seconds)&&seconds>=5&&seconds<=60);
const out=path.resolve(flags.get('output')||'hosted-output');
const variants=order.map(tag=>{
  const row=stat.variants.find(r=>r.variant===tag);
  assert.ok(row,'Missing variant '+tag);
  const body=fs.readFileSync(path.join(dir,tag+'.html'));
  const blob=createHash('sha1').update('blob '+body.length+'\0').update(body).digest('hex');
  assert.equal(blob,row.blob,tag+' provenance mismatch');
  if(tag==='A')assert.equal(blob,'ee875f2aa5506dd4acbcb1c7f078cbf94b532638','A must be published cbac5fe');
  assert.equal(createHash('sha256').update(body).digest('hex'),row.sha256,tag+' SHA-256 mismatch');
  if(tag==='C')assert.equal(blob,'674e1b31bf1d2d7e5cfd60394722e8ce8a377187','Prior C must be exact');
  if(tag==='E')assert.equal(blob,'78dc27b23e0edb133a627b75d281af93b5bd7e0b','Window-lite E must be exact');
  return {tag,body,blob};
});
const chosenSizes=(flags.get('sizes')||'390,1365').split(',');
assert.ok(chosenSizes.length===new Set(chosenSizes).size&&chosenSizes.every(x=>['390','1365'].includes(x)));
const sizes=[{width:390,height:844,touch:true},{width:1365,height:900,touch:false}]
  .filter(s=>chosenSizes.includes(String(s.width)));
const phases=run==='all'?['morning','night','reduced','perf']:run==='images'?['morning','night']:run==='negative'?['reduced']:[run];
const origin='http://localhost/?mode=free';
const profileKey='junchan_gamble_rpg_v7::free_life_v1';

function observeGL(config){
  if(window!==window.top||location.href!==config.origin)return;
  if(config.night&&!localStorage.getItem(config.key))localStorage.setItem(config.key,JSON.stringify({
    version:5,gameMode:'free',day:1,walletYen:30000,clockMin:1260,
    settings:{sound:false,bgm:false,ambience:false,flashLevel:'max'},
    rpg:{career:'student',timeSlot:3,hp:82,prologueSeen:true,diary:[]}
  }));
  const probe=window.__MATERIAL_CAPTURE={serial:0,vp:null,lab:null,beam:null,sash:null,sample:null};
  const names=['getUniformLocation','uniform1f','uniform2f','uniformMatrix4fv','clear','drawArrays','drawElements'];
  const initial=[window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean)
    .map(proto=>[proto,Object.fromEntries(names.map(k=>[k,proto[k]]))]);
  const apt=gl=>gl.canvas?.classList?.contains('apt-canvas');
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&probe.sample)probe.sample.hidden=true;});
  for(const [proto,methods] of initial){
    const ids=new WeakMap();
    const hook=(name,fn)=>{
      const native=methods[name];
      if(typeof native==='function')Object.defineProperty(proto,name,{configurable:true,writable:true,
        value:function(...a){return fn.call(this,native,a);}});
    };
    hook('getUniformLocation',function(fn,a){
      const value=fn.apply(this,a);
      if(value&&apt(this)&&['uLabLight','uVP','uMorningFloor'].includes(a[1]))ids.set(value,a[1]);
      return value;
    });
    hook('uniform1f',function(fn,a){
      if(apt(this)){
        const name=ids.get(a[0]);
        if(name==='uLabLight')probe.lab=a[1];
        if(name==='uMorningFloor'){probe.beam=a[1];probe.sash=a[1]===2?1:0;}
      }
      return fn.apply(this,a);
    });
    hook('uniform2f',function(fn,a){
      if(apt(this)&&ids.get(a[0])==='uMorningFloor'){probe.beam=a[1];probe.sash=a[2];}
      return fn.apply(this,a);
    });
    hook('uniformMatrix4fv',function(fn,a){
      if(!probe.sample&&apt(this)&&ids.get(a[0])==='uVP'){
        probe.serial++;probe.vp=Array.from(a[2]);
      }
      return fn.apply(this,a);
    });
    hook('clear',function(fn,a){
      if(probe.sample&&apt(this)&&(a[0]&0x4100)===0x4100)probe.sample.frames.push([performance.now(),0,0]);
      return fn.apply(this,a);
    });
    for(const name of ['drawArrays','drawElements'])hook(name,function(fn,a){
      if(probe.sample&&apt(this)){
        const row=probe.sample.frames.at(-1);
        if(row){row[1]++;row[2]+=a[name==='drawArrays'?2:1]||0;}
      }
      return fn.apply(this,a);
    });
  }
}

async function shotCase(browser,build,{width,height,touch},phase){
  const reduced=phase==='reduced', sandbox=await browser.newContext({
    offline:true,serviceWorkers:'block',acceptDownloads:false,viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,
    locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:reduced?'reduce':'no-preference'});
  const p=await sandbox.newPage(), errors=[];
  const result={variant:build.tag,phase,width,height,entry:phase==='night'?'isolated DAY1 slot3 fixture + normal home entrance':'normal new Free Life + wake',
    files:[],errors,status:'failed'};
  const prefix=build.tag+'-'+width+'-'+phase;
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  try{
    let served=false;
    await sandbox.route('**/*',r=>{
      const q=r.request();
      if(!served&&q.url()===origin&&q.isNavigationRequest()&&q.method()==='GET'){
        served=true;return r.fulfill({body:build.body,contentType:'text/html; charset=utf-8'});
      }
      return r.abort();
    });
    await sandbox.addInitScript(observeGL,{origin,key:profileKey,night:phase==='night'});
    const tap=selector=>touch?p.locator(selector).tap():p.locator(selector).click();
    const awaitApt=()=>p.waitForFunction(()=>window.__MATERIAL_CAPTURE.vp?.length===16);
    const state=()=>p.evaluate(()=>{
      const c=__JUN_CORE,s=c.getSave();return {mode:c.mode,day:s.day,slot:s.rpg.timeSlot,clock:s.clockMin,
        wallet:s.walletYen,hp:s.rpg.hp,weather:__JUN_PORT.calendar(s.day).weatherKey,
        property:document.querySelector('.apt-host').dataset.property};
    });
    const snapshot=()=>p.evaluate(()=>{
      const q=window.__MATERIAL_CAPTURE,c=document.querySelector('.apt-canvas'),r=c.getBoundingClientRect();
      return {vp:q.vp,lab:q.lab,beam:q.beam,sash:q.sash,canvas:[r.width,r.height],resolution:[c.width,c.height]};
    });
    const capture=async name=>{
      const file=prefix+'-'+name+'.png';
      await p.locator('.apt-stage').screenshot({path:path.join(out,file),animations:'disabled',caret:'hide',scale:'css'});
      result.files.push(file);
    };
    await p.goto(origin,{waitUntil:'domcontentloaded'});
    await p.evaluate(()=>document.fonts.ready.then(()=>true));
    if(phase==='night'){
      await tap('#titleContinueBtn');await tap('#navWarpBtn');await tap('#locHome');
    }else{
      await tap('#titleNewGameBtn');await tap('#wakeUpStartBtn');
    }
    await p.locator('.apt-host[data-mode="webgl"][data-property="original"] .apt-canvas').waitFor();
    await p.locator('.apt-stage').scrollIntoViewIfNeeded();
    await awaitApt();
    result.state=await state();result.overview=await snapshot();
    assert.deepEqual([result.state.mode,result.state.day,result.state.slot,result.state.weather,result.state.property],
      ['free',1,phase==='night'?3:0,'clear','original']);
    const beam=phase==='night'?0:build.tag==='E'?(reduced?.49:.62):1;
    assert.equal(result.overview.lab,build.tag==='C'?(reduced?0:1):null,'Only C has the extra trial uniform');
    assert.equal(result.overview.beam,beam,'Confirm the native lighting gate');
    assert.equal(result.overview.sash,0,'Fresh room sash is closed');

    if(phase==='perf'){
      await p.waitForTimeout(1000);
      await p.evaluate(()=>{
        if(document.hidden)throw Error('Page must be visible for measurement');
        window.__MATERIAL_CAPTURE.sample={start:performance.now(),frames:[],hidden:false};
      });
      await p.waitForTimeout(seconds*1000);
      const sample=await p.evaluate(()=>{
        const o=window.__MATERIAL_CAPTURE,data=o.sample;
        o.sample=null;return {...data,end:performance.now(),finalHidden:document.hidden};
      });
      assert.ok(!sample.hidden&&!sample.finalHidden&&sample.frames.length>10);
      const pct=(a,n)=>[...a].sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*n)-1)];
      const gaps=sample.frames.slice(1).map((r,i)=>r[0]-sample.frames[i][0]);
      const ms=i=>Math.round(i*1000)/1000;
      result.submissions={elapsedMs:ms(sample.end-sample.start),frames:sample.frames.length,
        medianIntervalMs:ms(pct(gaps,.50)),p95IntervalMs:ms(pct(gaps,.95)),maxIntervalMs:ms(Math.max(...gaps)),
        over50ms:gaps.filter(i=>i>50).length,over100ms:gaps.filter(i=>i>100).length,
        medianDrawCalls:pct(sample.frames.map(r=>r[1]),.50),medianVertices:pct(sample.frames.map(r=>r[2]),.50)};
      fs.writeFileSync(path.join(out,prefix+'-raw.json'),JSON.stringify(sample));
    }else{
      await capture('overview');
      const saved=await p.evaluate(()=>window.__MATERIAL_CAPTURE.serial);
      await tap('.apt-controls [data-apt="closer"]');
      await p.waitForFunction(n=>window.__MATERIAL_CAPTURE.serial>n,saved);
      result.close=await snapshot();
      assert.notDeepEqual(result.close.vp,result.overview.vp);
      await capture('close');
      await tap('.apt-controls [data-apt="reset"]');
    }
    // Keep captures clean; then exercise real room operations without spending.
    const sash='.apt-tools [data-apt="window"]';
    await tap(sash);assert.equal(await p.locator(sash).getAttribute('aria-pressed'),'true');
    if(phase!=='night'){
      const open=build.tag==='E'?[beam,1]:[2,1];
      await p.waitForFunction(([b,s])=>__MATERIAL_CAPTURE.beam===b&&__MATERIAL_CAPTURE.sash===s,open);
    }
    await tap(sash);assert.equal(await p.locator(sash).getAttribute('aria-pressed'),'false');
    await p.waitForFunction(b=>__MATERIAL_CAPTURE.beam===b&&__MATERIAL_CAPTURE.sash===0,beam);
    const lamp=p.locator('.apt-tools [data-apt="lamp"]');
    const prior=await lamp.getAttribute('aria-pressed');
    await tap('.apt-tools [data-apt="lamp"]');assert.notEqual(await lamp.getAttribute('aria-pressed'),prior);
    await tap('.apt-tools [data-apt="lamp"]');assert.equal(await lamp.getAttribute('aria-pressed'),prior);
    await tap('.apt-tools [data-apt="places"]');await tap('.apt-place[data-destination="table"]');
    await p.locator('.apt-place[data-destination="table"][aria-pressed="true"]').waitFor();
    await p.locator('.apt-actions [data-apt-action="phone"]:enabled').waitFor();
    assert.deepEqual(await state(),result.state);
    await tap('#homeCookingQuickBtn');await p.locator('#port-kitchen[aria-current="page"]').waitFor();
    assert.deepEqual(errors,[]);
    result.status='captured';
  }catch(e){result.error=String(e.stack||e);process.exitCode=1;}
  finally{await sandbox.close();}
  return result;
}

function comparison(data){
  const groups=[];
  for(const s of sizes)for(const phase of phases){
    const rows=data.filter(r=>r.width===s.width&&r.phase===phase);
    const first=rows.find(r=>r.variant==='A'&&r.status==='captured');
    const sameCam=(x,y)=>!!x&&!!y&&JSON.stringify(x.canvas)===JSON.stringify(y.canvas)&&
      x.vp.length===16&&x.vp.every((n,i)=>Math.abs(n-y.vp[i])<.0001);
    const match=!!first&&rows.length===variants.length&&rows.every(r=>r.status==='captured'&&
      JSON.stringify(r.state)===JSON.stringify(first.state)&&sameCam(r.overview,first.overview)&&
      (phase==='perf'||sameCam(r.close,first.close)));
    groups.push({width:s.width,phase,match,rows});
    if(!match)process.exitCode=1;
  }
  const gallery='<meta charset="utf-8"><title>Apartment window-light comparison</title><style>body{background:#13212a;color:white;font:15px sans-serif}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}figure{margin:0}img{width:100%;height:auto}figcaption{padding:7px}</style><h1>Apartment material comparison</h1>'+
  groups.filter(g=>g.phase!=='perf').map(g=>'<h2>'+g.width+' / '+g.phase+(g.match?' — same view':' — NOT comparable')+'</h2>'+
    (!g.match?'': '<main>'+[...g.rows].sort((a,b)=>a.variant.localeCompare(b.variant)).map(r=>
      '<figure><figcaption>'+r.variant+'</figcaption><img src="'+r.files[1]+'"><img src="'+r.files[0]+'"></figure>').join('')+'</main>')).join('');
  fs.writeFileSync(path.join(out,'gallery.html'),gallery);
  return groups.map(g=>({width:g.width,phase:g.phase,sameViewAndState:g.match}));
}

(async()=>{
  const record={source:variants.map(({tag,blob})=>({tag,blob})),sizes,order,phases,seconds,results:[],
    limits:'Submitted commands; not display FPS or GPU timing. Use paired forward/reverse runs; this does not isolate GPU, display, or driver speed. Normal motion water may differ outside the materials.'};
  if(flags.get('verify-inputs')){console.log(JSON.stringify({...record,browser:'not started'}));return;}
  fs.mkdirSync(out,{recursive:true});assert.equal(fs.readdirSync(out).length,0,'Use empty output');
  const {chromium}=require('playwright');
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
  const save=()=>fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(record,null,2)+'\n');
  try{
    record.chromium=browser.version();save();
    for(const s of sizes)for(const p of phases)for(const build of variants){
      const r=await shotCase(browser,build,s,p);record.results.push(r);save();
      console.log(r.status,r.variant,r.width,r.phase,r.submissions||r.error||r.files.join(' '));
    }
    record.groups=comparison(record.results);save();
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
