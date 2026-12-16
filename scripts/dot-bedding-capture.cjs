'use strict';
// Standalone hosted comparison. Never opens Pages or an existing user profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const profiles = {mobile:{width:390,height:844,touch:true},desktop:{width:1365,height:900,touch:false}};
const origin = 'http://localhost/?mode=free';
const saveKey = 'junchan_gamble_rpg_v7::free_life_v1';
const scope = {offline:true,serviceWorkers:'block',acceptDownloads:false,locale:'ja-JP',timezoneId:'Asia/Tokyo',
  colorScheme:'dark',deviceScaleFactor:1};
const times = {noon:{slot:1,clock:780},dusk:{slot:2,clock:1020},night:{slot:3,clock:1260}};
const parts = ['morning','noon','dusk','night','perf'];
const args = new Map();
const keys = new Set(['base','base-blob','candidate','candidate-blob','output','profile','part','sample-seconds','verify-inputs']);
for(let i=2;i<process.argv.length;i++){
  const option=process.argv[i];
  assert.ok(option.startsWith('--'),'Use named options');
  const key=option.slice(2);
  assert.ok(keys.has(key)&&!args.has(key),'Invalid/duplicate '+option);
  if(key==='verify-inputs')args.set(key,true);
  else {const value=process.argv[++i];assert.ok(value&&!value.startsWith('--'),'Missing '+option);args.set(key,value);}
}
const val=k=>args.get(k);
const profile=val('profile')||'all', part=val('part')||'all';
assert.ok(profile==='all'||Object.hasOwn(profiles,profile),'profile must be mobile, desktop or all');
assert.ok(part==='all'||parts.includes(part),'part must be morning, noon, dusk, night, perf or all');
const pickProfiles=profile==='all'?Object.keys(profiles):[profile];
const pickParts=part==='all'?parts:[part];
const seconds=Number(val('sample-seconds')||20);
assert.ok(Number.isInteger(seconds)&&seconds>=5&&seconds<=60,'sample seconds must be an integer 5–60');
const out=path.resolve(val('output')||'bedding-comparison-output');

const bins=['base','candidate'].map(tag=>{
  const file=val(tag), want=val(tag+'-blob');
  assert.ok(file&&/^[a-f0-9]{40}$/i.test(want||''),'Both named files and their Git blob IDs are mandatory');
  const bytes=fs.readFileSync(path.resolve(file));
  assert.ok(bytes.length<=64*1024*1024&&bytes.includes(Buffer.from('titleNewGameBtn'))&&bytes.includes(Buffer.from('__JUN_APARTMENT')),
    'Use the self-contained Junsei HTML (<64 MiB)');
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,want.toLowerCase(),tag+' Git blob');
  return {tag,bytes,blob,sha256:createHash('sha256').update(bytes).digest('hex')};
});
const source=bins.map(({tag,bytes,blob,sha256})=>({tag,size:bytes.length,blob,sha256}));
const fixture=where=>times[where]?{
  version:5,gameMode:'free',day:1,walletYen:30000,clockMin:times[where].clock,
  settings:{sound:false,bgm:false,ambience:false,flashLevel:'max'},
  rpg:{career:'student',timeSlot:times[where].slot,hp:82,prologueSeen:true,diary:[]}
}:null;
const capturePlan={source,profiles:pickProfiles,parts:pickParts,seconds,
  ordinary:['title → new game → wake → room','room → zoom','room → bed → wait → zoom'],
  fixture:Object.fromEntries(Object.entries(times).map(([k,v])=>[k,{day:1,...v}])),
  observations:'Apartment WebGL color/depth clears and draw submissions (not display FPS or GPU timing).'};

async function capture(browser,built,profileName,place) {
  const {width,height,touch}=profiles[profileName];
  const usePerf=place==='perf', seeded=fixture(place);
  const context=await browser.newContext({...scope,viewport:{width,height},hasTouch:touch,
    reducedMotion:usePerf?'no-preference':'reduce'});
  const record={tag:built.tag,profile:profileName,part:place,entry:seeded?'fixture+normal entrance':'normal fresh game',
    reducedMotion:!usePerf,captures:[],pageErrors:[],blocked:[],status:'failed'};
  const dir=path.join(out,built.tag,profileName,place);
  fs.mkdirSync(dir,{recursive:true});
  try {
    let served=false;
    await context.route('**/*',route=>{
      const req=route.request();
      if(!served&&req.url()===origin&&req.isNavigationRequest()&&req.method()==='GET'){
        served=true;return route.fulfill({body:built.bytes,contentType:'text/html; charset=utf-8'});
      }
      record.blocked.push(req.url());return route.abort();
    });
    await context.addInitScript(({url,key,seed})=>{
      if(window!==window.top||location.href!==url)return;
      if(seed&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
      const q=window.__BED_CAPTURE={serial:0,matrix:null,active:null};
      // One hook on each separately-defined WebGL prototype. Neither it
      // nor the runner changes uniforms, resources, the RAF callback, or draw arguments.
      const methods=['getUniformLocation','uniformMatrix4fv','clear','drawArrays','drawElements'];
      const prototypes=[globalThis.WebGLRenderingContext?.prototype,globalThis.WebGL2RenderingContext?.prototype]
        .filter(Boolean).map(proto=>[proto,Object.fromEntries(methods.map(k=>[k,proto[k]]))]);
      document.addEventListener('visibilitychange',()=>{if(document.hidden&&q.active)q.active.lostVisibility=true;});
      for(const [proto,originals] of prototypes){
        const handles=new WeakSet();
        const patch=(key,handler)=>{
          const native=originals[key];
          if(typeof native==='function')Object.defineProperty(proto,key,{configurable:true,writable:true,
            value:function(...a){return handler.call(this,native,a);}});
        };
        const room=g=>g.canvas?.classList?.contains('apt-canvas');
        patch('getUniformLocation',function(native,a){
          const value=native.apply(this,a);
          if(value&&a[1]==='uVP'&&room(this))handles.add(value);
          return value;
        });
        patch('uniformMatrix4fv',function(native,a){
          if(!q.active&&handles.has(a[0])&&room(this))q.matrix=Array.from(a[2]);
          return native.apply(this,a);
        });
        patch('clear',function(native,a){
          if(room(this)&&(a[0]&0x4100)===0x4100){
            q.serial++;
            if(q.active)q.active.draws.push([performance.now(),0,0]);
          }
          return native.apply(this,a);
        });
        for(const method of ['drawArrays','drawElements'])patch(method,function(native,a){
          if(q.active&&room(this)){
            const row=q.active.draws.at(-1);
            if(row){row[1]++;row[2]+=a[method==='drawArrays'?2:1]||0;}
          }
          return native.apply(this,a);
        });
      }
    },{url:origin,key:saveKey,seed:seeded});
    const p=await context.newPage();p.setDefaultTimeout(20000);
    p.on('pageerror',e=>record.pageErrors.push(e.message));
    p.on('crash',()=>record.pageErrors.push('page crashed'));
    const loc=selector=>p.locator(selector);
    const tap=selector=>touch?loc(selector).tap():loc(selector).click();
    const hit=id=>tap('#'+id);
    const wait=selector=>loc(selector).waitFor({state:'visible'});
    const state=()=>p.evaluate(()=>{
      const s=__JUN_CORE.getSave(),c=__JUN_PORT.calendar(s.day),apt=document.querySelector('.apt-host');
      return {day:s.day,slot:s.rpg.timeSlot,clock:s.clockMin,wallet:s.walletYen,hp:s.rpg.hp,mode:__JUN_CORE.mode,
        weather:c.weatherKey,property:apt?.dataset.property,webgl:apt?.dataset.mode,
        title:document.getElementById('subViewTitle')?.textContent};
    });
    const box=useAvatar=>p.evaluate(useAvatar=>{
      const a=document.querySelector('.apt-canvas'),r=a.getBoundingClientRect();
      const M=window.__BED_CAPTURE.matrix;
      if(!M||M.length!==16)return null;
      const xyz=(x,y,z)=>{
        const w=M[3]*x+M[7]*y+M[11]*z+M[15];
        if(w<=0)return null;
        const u=(M[0]*x+M[4]*y+M[8]*z+M[12])/w, v=(M[1]*x+M[5]*y+M[9]*z+M[13])/w;
        return [(u+1)*r.width/2,(1-v)*r.height/2];
      };
      const beds=[];
      for(const x of [-1.75,-.72])for(const y of [.22,.43])for(const z of [-1.50,.32])beds.push(xyz(x,y,z));
      const avatar=[],posed=[];
      if(useAvatar){
        window.__JUN_WALKER.drawPosed(avatar,__JUN_CORE.getSave().avatar,{x:-1.23,y:.337,z:-.67,yaw:0,scale:.85,time:0,action:'rest'});
        for(let i=0;i<avatar.length;i+=10)posed.push(xyz(avatar[i],avatar[i+1],avatar[i+2]));
      }
      const clipped=p=>!p||p[0]<0||p[1]<0||p[0]>r.width||p[1]>r.height;
      const points=beds.concat(posed).filter(Boolean);
      if(!points.length)return null;
      const bounds=points.reduce(([l,t,rr,b],[x,y])=>[Math.min(l,x),Math.min(t,y),Math.max(rr,x),Math.max(b,y)],
        [Infinity,Infinity,-Infinity,-Infinity]);
      return {matrix:M,canvas:[r.width,r.height], resolution:[a.width,a.height],screen:[r.left,r.top],
        serial:window.__BED_CAPTURE.serial,bodyVertices:posed.length,bodyOutside:posed.filter(clipped).length,
        beddingCornersOutside:beds.filter(clipped).length, bounds};
    },useAvatar);
    const framed=async(action)=>{
      const serial=await p.evaluate(()=>window.__BED_CAPTURE.serial);
      if(action)await action();
      await p.waitForFunction(n=>window.__BED_CAPTURE.serial>n&&window.__BED_CAPTURE.matrix?.length===16,serial);
    };
    const stage='.apt-stage';
    const enter=async()=>{
      await p.goto(origin,{waitUntil:'domcontentloaded'});
      await p.evaluate(()=>document.fonts.ready.then(()=>true));
      if(seeded){
        await hit('titleContinueBtn');await hit('navWarpBtn');await hit('locHome');
      }else{
        await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
      }
      await wait('.apt-host[data-property="original"][data-mode="webgl"] .apt-canvas');
      await loc(stage).scrollIntoViewIfNeeded();
      await p.waitForFunction(()=>window.__BED_CAPTURE.serial>0&&window.__BED_CAPTURE.matrix?.length===16);
      const initial=await state();
      assert.deepEqual([initial.mode,initial.property,initial.day,initial.slot,initial.weather,initial.wallet],
        ['free','original',1,seeded?.rpg.timeSlot??0,'clear',30000]);
      return initial;
    };
    const shot=async(name,rest=false,crop=false)=>{
      await loc(stage).scrollIntoViewIfNeeded();
      const geometry=await box(rest);
      assert.ok(geometry,'Expected game WebGL view, not an injected still');
      const nameFile=name+'.png';
      await loc(stage).screenshot({path:path.join(dir,nameFile),animations:'disabled',caret:'hide',scale:'css'});
      record.captures.push({file:nameFile,geometry,state:await state()});
      if(crop){
        const [cw,ch]=geometry.canvas,[left,top]=geometry.screen;
        const [x0,y0,x1,y1]=geometry.bounds;
        // On-screen close crop taken from the real frame; use the full stage
        // too, so a genuinely clipped model cannot be hidden by this crop.
        const x=Math.max(0,Math.floor(left+Math.max(0,x0-12)));
        const y=Math.max(0,Math.floor(top+Math.max(0,y0-12)));
        const right=Math.min(width,Math.ceil(left+Math.min(cw,x1+12)));
        const bottom=Math.min(height,Math.ceil(top+Math.min(ch,y1+12)));
        assert.ok(right-x>32&&bottom-y>32,'Bed close crop fits inside the viewport');
        const file=name+'-detail.png';
        await p.screenshot({path:path.join(dir,file),clip:{x,y,width:right-x,height:bottom-y},animations:'disabled',caret:'hide',scale:'css'});
        record.captures.push({file,geometry,crop:{x,y,width:right-x,height:bottom-y},state:await state()});
      }
    };
    const initial=await enter();
    if(usePerf){
      await p.waitForTimeout(900); // separate warm-up, not part of reported samples
      await p.evaluate(()=>{
        assertVisibleForMeasurement();
        function assertVisibleForMeasurement(){
          if(document.hidden||!window.__BED_CAPTURE.matrix)throw Error('Room must be visible and drawing');
        }
        window.__BED_CAPTURE.active={started:performance.now(),draws:[]};
      });
      await p.waitForTimeout(seconds*1000);
      const samples=await p.evaluate(()=>{
        const capture=window.__BED_CAPTURE.active;
        window.__BED_CAPTURE.active=null;
        return {...capture,ended:performance.now(),hidden:document.hidden};
      });
      assert.ok(!samples.hidden&&!samples.lostVisibility&&samples.draws.length>10,'Expected real WebGL submissions over the sample');
      const timings=samples.draws.slice(1).map((v,i)=>v[0]-samples.draws[i][0]);
      const quantile=(data,pct)=>{
        const a=[...data].sort((a,b)=>a-b);
        return a[Math.min(a.length-1,Math.max(0,Math.ceil(a.length*pct)-1))];
      };
      const ms=x=>Number(x.toFixed(3));
      record.measurement={elapsedMs:ms(samples.ended-samples.started),frames:samples.draws.length,
        interval:{medianMs:ms(quantile(timings,.5)),p95Ms:ms(quantile(timings,.95)),maxMs:ms(Math.max(...timings)),
          over50ms:timings.filter(x=>x>50).length,over100ms:timings.filter(x=>x>100).length},
        medianDrawCalls:quantile(samples.draws.map(v=>v[1]),.5),medianSubmittedVertices:quantile(samples.draws.map(v=>v[2]),.5),
        source:'gl.clear(COLOR|DEPTH) and subsequent draw submissions; no display FPS, GPU completion, or input latency measured'};
      fs.writeFileSync(path.join(dir,'webgl-submissions.json'),JSON.stringify(samples,null,2)+'\n');
    }else if(place==='morning'){
      await shot('room-09-morning');
      await framed(()=>tap('.apt-controls [data-apt="closer"]'));
      await shot('bedding-close-09',false,true);
      await framed(()=>tap('.apt-controls [data-apt="reset"]'));
      await tap('.apt-marker[data-destination="bed"]');
      await wait('.apt-actions [data-apt-action="next"]:enabled');
      // The official zoom control dirties the frame again after the walk
      // stops, so the rested pose has painted even under motion reduction.
      await framed(()=>tap('.apt-controls [data-apt="closer"]'));
      await shot('bedding-rest-09',true,true);
    }else{
      await shot('room-'+place);
    }
    assert.deepEqual(await state(),initial,'screen capture must not spend money, eat, sleep or advance time');
    assert.deepEqual(record.pageErrors,[]);
    record.status='captured';
  }catch(e){
    record.error=String(e.stack||e);process.exitCode=1;
  }finally{
    await context.close();
  }
  return record;
}

const sameVector=(a,b,eps)=>a?.length===b?.length&&a.every((n,i)=>Math.abs(n-b[i])<=eps);
async function pairedPNGs(browser,records){
  const pairs=[], loc=(r,f)=>path.join(out,r.tag,r.profile,r.part,f.file);
  const comp=path.join(out,'pairs');
  fs.mkdirSync(comp,{recursive:true});
  const context=await browser.newContext({...scope,reducedMotion:'reduce',viewport:{width:1500,height:950}});
  await context.route('**/*',r=>r.abort());
  try{
    const page=await context.newPage();
    for(const a of records.filter(r=>r.status==='captured'&&r.tag==='base'&&r.part!=='perf')){
      const b=records.find(r=>r.status==='captured'&&r.tag==='candidate'&&r.profile===a.profile&&r.part===a.part);
      if(!b)continue;
      for(const left of a.captures){
        const right=b.captures.find(x=>x.file===left.file);
        const same=!!right&&JSON.stringify(left.state)===JSON.stringify(right.state)&&
          sameVector(left.geometry.matrix,right.geometry.matrix,.0001)&&sameVector(left.geometry.canvas,right.geometry.canvas,1)&&
          JSON.stringify(left.crop||null)===JSON.stringify(right.crop||null);
        const pair={profile:a.profile,part:a.part,shot:left.file,sameCameraAndState:same,
          baseRestVerticesOutside:left.geometry.bodyOutside,candidateRestVerticesOutside:right?.geometry.bodyOutside};
        pairs.push(pair);
        if(!same){
          pair.note='Width, view matrix, HUD state, or crop differ; withheld automatic visual comparison.';
          process.exitCode=1;continue;
        }
        const data=[fs.readFileSync(loc(a,left)),fs.readFileSync(loc(b,right))].map(x=>x.toString('base64'));
        await page.setContent('<meta charset="utf-8"><style>body{margin:0;background:#0c1822;color:#f3edde;font:15px sans-serif}.pair{display:inline-flex;gap:12px;padding:12px}figure{margin:0}img{display:block;width:100%;height:auto}figcaption{padding:0 0 8px}</style><main class="pair">'+
          data.map((d,i)=>'<figure><figcaption>'+[ '基準版','候補版' ][i]+'</figcaption><img src="data:image/png;base64,'+d+'"></figure>').join('')+'</main>');
        await page.evaluate(async()=>{
          const imgs=[...document.images];
          await Promise.all(imgs.map(i=>i.decode()));
          for(const image of imgs)image.parentElement.style.width=Math.min(720,image.naturalWidth)+'px';
        });
        pair.file=path.join('pairs',a.profile+'-'+a.part+'-'+left.file);
        await page.locator('.pair').screenshot({path:path.join(out,pair.file),scale:'css'});
      }
    }
  }finally{await context.close();}
  return pairs;
}

(async()=>{
  if(val('verify-inputs')){
    console.log(JSON.stringify({...capturePlan,browser:'not started'},null,2));return;
  }
  fs.mkdirSync(out,{recursive:true});
  assert.equal(fs.readdirSync(out).length,0,'Use an empty output folder');
  const manifest={...capturePlan,scope,records:[],pairs:[],started:new Date().toISOString()};
  const save=()=>fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  let browser;
  try{
    save();
    const {chromium}=require('playwright');
    browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
    manifest.chromium=browser.version();
    for(const profileName of pickProfiles)for(const p of pickParts)for(const built of bins){
      const rec=await capture(browser,built,profileName,p);
      manifest.records.push(rec);save();
      console.log(rec.status,profileName,p,built.tag,rec.measurement||rec.captures.length);
      if(rec.error)console.error(rec.error);
    }
    if(pickParts.some(p=>p!=='perf'))manifest.pairs=await pairedPNGs(browser,manifest.records);
    if(pickParts.includes('perf')){
      manifest.measurementPairs=[];
      for(const profileName of pickProfiles){
        const select=tag=>manifest.records.find(r=>r.tag===tag&&r.profile===profileName&&r.part==='perf'&&r.status==='captured')?.measurement;
        const a=select('base'),b=select('candidate');
        if(a&&b)manifest.measurementPairs.push({profile:profileName,
          medianIntervalDeltaMs:Number((b.interval.medianMs-a.interval.medianMs).toFixed(3)),
          p95IntervalDeltaMs:Number((b.interval.p95Ms-a.interval.p95Ms).toFixed(3)),
          drawCallDelta:b.medianDrawCalls-a.medianDrawCalls,
          submittedVertexDelta:b.medianSubmittedVertices-a.medianSubmittedVertices});
      }
    }
  }catch(error){manifest.runnerError=String(error.stack||error);console.error(error);process.exitCode=1;}
  finally{
    if(browser)await browser.close();
    manifest.ended=new Date().toISOString();save();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
