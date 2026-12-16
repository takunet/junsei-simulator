'use strict';
// Pure gameplay inputs for both reproductions. GL hooks only copy the buffers
// the running game submits; never replace save/position/camera/time or GL data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const ref='670c78f7927612370e8238a85794f138543e6f13', want='6946b6ebbfe2ad3256f5c9d1abcc796847289805';
const c=new Map();
for(let i=2;i<process.argv.length;i++){
  const arg=process.argv[i];
  assert.ok(['--html','--output','--scope','--verify-inputs'].includes(arg)&&!c.has(arg),'Unknown or duplicate '+arg);
  const val=arg==='--verify-inputs'?true:process.argv[++i];
  assert.ok(val&&(val===true||!val.startsWith('--')),'Missing '+arg);c.set(arg,val);
}
const input=fs.readFileSync(path.resolve(c.get('--html')||'index.html'));
const hash=(name,b)=>createHash(name).update(b).digest('hex');
const blob=hash('sha1',Buffer.concat([Buffer.from('blob '+input.length+'\0'),input]));
assert.equal(blob,want,'Use the exact Git object for 670c78f; not a potentially edited checkout index.html');
const output=path.resolve(c.get('--output')||'quality-670c78f-captures');
const scope=c.get('--scope')||'all';
assert.ok(['town','balcony','all'].includes(scope),'Select town/balcony/all');
const origin='http://localhost/?mode=free';
const report={ref,blob,sha256:hash('sha256',input),scope,mode:'exact offline file; no seeding or game-state mutation',results:{}};

// Installed before app code so the first static room mesh can be captured.
function observeApartment(){
  const capture=window.__QUALITY_APT_VIEW={fixed:null,armed:false,dynamic:null};
  const orig=[window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean)
    .map(o=>[o,o.bufferData,o.bufferSubData]);
  for(const [proto,data,sub] of orig){
    proto.bufferData=function(target,buffer,usage,...args){
      if(this.canvas.classList.contains('apt-canvas')&&usage===this.STATIC_DRAW&&buffer instanceof Float32Array&&!capture.fixed)
        capture.fixed=buffer.slice();
      return data.call(this,target,buffer,usage,...args);
    };
    proto.bufferSubData=function(target,offset,buffer,...args){
      if(this.canvas.classList.contains('apt-canvas')&&buffer instanceof Float32Array&&capture.armed){
        capture.dynamic=buffer.slice();capture.armed=false;
      }
      return sub.call(this,target,offset,buffer,...args);
    };
  }
}

// The fixed room is the first build() mesh upload. In the exact default outfit,
// the standing/walking avatar is the final 7986 vertices of the dynamic buffer.
function measureRoom({expectedX,expectedZ}){
  const {fixed,dynamic}=window.__QUALITY_APT_VIEW, avatarFloats=7986*10;
  if(!fixed?.length||!dynamic||dynamic.length<avatarFloats)throw Error('No complete game-submitted room buffers');
  const a=dynamic.subarray(dynamic.length-avatarFloats);
  let sole=Infinity, head=-Infinity;
  for(let i=0;i<a.length;i+=10){sole=Math.min(sole,a[i+1]);head=Math.max(head,a[i+1]);}
  function topBelow(x,z){
    let high=-Infinity;
    for(let i=0;i<fixed.length;i+=30){
      const ax=fixed[i],ay=fixed[i+1],az=fixed[i+2],bx=fixed[i+10],by=fixed[i+11],bz=fixed[i+12],cx=fixed[i+20],cy=fixed[i+21],cz=fixed[i+22];
      const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
      if(Math.abs(d)<1e-8)continue;
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v,y=u*ay+v*by+w*cy;
      if(Math.min(u,v,w)>=-1e-7&&y<=.09)high=Math.max(y,high);
    }
    return high;
  }
  let gap=Infinity,maxGap=-Infinity,n=0,near=0;
  for(let i=0;i<a.length;i+=10){
    const [x,y,z]=[a[i],a[i+1],a[i+2]];
    if(y>sole+.004)continue;
    const surface=topBelow(x,z);
    if(!Number.isFinite(surface))continue;
    n++;if(Math.hypot(x-expectedX,z-expectedZ)<.37)near++;
    gap=Math.min(gap,y-surface);maxGap=Math.max(maxGap,y-surface);
  }
  if(n<8||n!==near||head-sole<1.2||head-sole>2.0)throw Error('Parsed geometry is not the expected standing figure at the normal destination');
  const round=n=>+n.toFixed(5);
  return {sole:round(sole),standingHeight:round(head-sole),floorAtCenter:round(topBelow(expectedX,expectedZ)),
    minClearance:round(gap),maxClearance:round(maxGap),sampleCount:n,fixedVertices:fixed.length/10,dynamicVertices:dynamic.length/10};
}

async function setup(browser,width,height,touch,observe=false){
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:false,
    viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'no-preference'});
  const p=await ctx.newPage(), failures=[];p.on('pageerror',e=>failures.push(e.message));p.on('crash',()=>failures.push('page crash'));
  p.setDefaultTimeout(24000);
  let delivered=false;
  await ctx.route('**/*',r=>{
    if(!delivered&&r.request().isNavigationRequest()&&r.request().url()===origin){
      delivered=true;return r.fulfill({body:input,contentType:'text/html; charset=utf-8'});
    }
    return r.abort();
  });
  if(observe)await ctx.addInitScript(observeApartment);
  const q=s=>p.locator(s),hit=s=>touch?q(s).tap():q(s).click(), wait=s=>q(s).waitFor({state:'visible'});
  const capture=(element,name)=>q(element).screenshot({path:path.join(output,name+'.png'),animations:'disabled',caret:'hide',scale:'css'});
  const sanity=()=>p.evaluate(()=>{const c=__JUN_CORE,s=c.getSave();return [c.mode,s.day,s.rpg.timeSlot,s.clockMin,s.walletYen,s.rpg.hp]});
  try{
    await p.goto(origin,{waitUntil:'domcontentloaded',timeout:75000});
    await p.evaluate(()=>document.fonts.ready.then(()=>true));
    await hit('#titleNewGameBtn');await hit('#wakeUpStartBtn');
    await wait('.apt-host[data-mode="webgl"][data-property="original"] .apt-canvas');
    assert.deepEqual(await sanity(),['free',1,0,540,30000,82]);
  }catch(e){await ctx.close();throw e;}
  return {ctx,p,q,hit,wait,capture,sanity,failures};
}

async function town(browser){
  const b=await setup(browser,1365,900,false), {p,q,ctx,hit,wait,capture,sanity,failures}=b;
  const map='#town3dCanvas[data-town-webgl="active"]';
  const pos=()=>p.evaluate(()=>{const s=__JUN_3D.getTownState();return {x:s.junX,z:s.junZ,yaw:s.camYaw,nearest:s.nearestBldg?.id}});
  const site=await p.evaluate(()=>{const {x,z,w,d}=__JUN_3D.BUILDINGS.find(b=>b.id==='locHalows');return {x,z,left:x-w/2,right:x+w/2,front:z-d/2,back:z+d/2};});
  async function enterExit(){
    await hit('#navWarpBtn');await hit('#locHalows');await wait('#junMarketBuy');
    await hit('#subViewBackBtn');await q('#rpgSubView.open').waitFor({state:'detached'});
    await wait(map);
    await p.waitForFunction(()=>__JUN_3D.getTownState()?.nearestBldg?.id==='locHalows');
    const v=await pos();
    assert.ok(Math.abs(v.x-site.x)<.01&&Math.abs(v.z-(site.front-.85))<.01&&Math.abs(v.yaw-Math.PI)<.01,
      'Return to normal store entrance with stable camera direction');
    return v;
  }
  async function hold(key,predicate,args){
    await p.keyboard.down(key);
    try{await p.waitForFunction(predicate,args,{timeout:16000});}
    finally{await p.keyboard.up(key);}
    return pos();
  }
  try{
    await hit('#leaveRoomToTownBtn');await q('#rpgSubView.open').waitFor({state:'detached'});
    await wait(map);await q(map).scrollIntoViewIfNeeded();
    const before=await enterExit();await capture(map,'01-halows-normal-exit');
    const control=await hold('KeyD',x=>__JUN_3D.getTownState().junX<x,site.x-1.2);
    assert.ok(control.x<site.x-1.2&&Math.abs(control.z-before.z)<.02,'Normal parallel street walk');
    await capture(map,'02-halows-parallel-road');
    const beforeTraverse=await enterExit();
    const inside=await hold('KeyW',z=>__JUN_3D.getTownState().junZ>z,site.front+.6);
    assert.ok(inside.z>=site.front+.6&&inside.z<site.back-.35&&inside.x>site.left&&inside.x<site.right,'Ordinary movement entered solid building footprint');
    await capture(map,'03-halows-inside-footprint');
    const back=await hold('KeyW',z=>__JUN_3D.getTownState().junZ>z,site.back+.21);
    assert.ok(back.z>site.back+.21&&Math.abs(back.x-site.x)<.03,'Ordinary movement crossed exterior back wall');
    await capture(map,'04-halows-beyond-back-wall');
    assert.deepEqual(await sanity(),['free',1,0,540,30000,82]);assert.deepEqual(failures,[]);
    return {status:'reproduced',site,before,control,beforeTraverse,inside,back,errors:failures,
      note:'Engine pose read-only; all inputs are normal menu clicks and real keyboard presses'};
  }finally{await ctx.close();}
}

async function balcony(browser){
  const b=await setup(browser,390,844,true,true), {p,q,ctx,hit,capture,sanity,failures}=b;
  const measure=async(x,z)=>{
    await p.evaluate(()=>{const a=__QUALITY_APT_VIEW;a.dynamic=null;a.armed=true;});
    await p.waitForFunction(()=>__QUALITY_APT_VIEW.dynamic?.length>0);
    return p.evaluate(measureRoom,{expectedX:x,expectedZ:z});
  };
  try{
    await q('.apt-stage').scrollIntoViewIfNeeded();
    const normal=await measure(-.4,-.11);assert.ok(Math.abs(normal.minClearance)<.012,JSON.stringify(normal));
    await capture('.apt-stage','05-normal-tatami');
    await hit('.apt-tools [data-apt="places"]');await hit('.apt-place[data-destination="window"]');
    const go='.apt-actions [data-apt-action="balcony"]:enabled';
    await q(go).waitFor({state:'visible'});await hit(go);
    await p.waitForFunction(()=>!document.querySelector('.apt-note p').textContent.includes('移動中'));
    await q(go).waitFor({state:'detached'});
    const gap=await measure(.38,-2.28);
    assert.ok(gap.minClearance>.045&&gap.maxClearance<.075,JSON.stringify(gap));
    await capture('.apt-stage','06-balcony-feet');
    assert.deepEqual(await sanity(),['free',1,0,540,30000,82]);assert.deepEqual(failures,[]);
    return {status:'reproduced',normal,gap,units:'world units, approx metres assuming avatar scale',errors:failures,
      note:'Normal touch controls. Calculated from actual GPU-submitted triangles; no fixture or hidden state assignment.'};
  }finally{await ctx.close();}
}

(async()=>{
  if(c.has('--verify-inputs')){console.log(JSON.stringify({...report,browser:'not started'}));return;}
  fs.mkdirSync(output,{recursive:true});assert.equal(fs.readdirSync(output).length,0,'Use empty output');
  const {chromium}=require('playwright');
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
  report.chromium=browser.version();
  try{
    for(const [name,run] of Object.entries({town,balcony})){
      if(scope!=='all'&&scope!==name)continue;
      try{report.results[name]=await run(browser);}
      catch(e){report.results[name]={status:'failed',error:e.stack||String(e)};process.exitCode=1;}
      fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(report,null,2)+'\n');
      console.log(JSON.stringify({case:name,...report.results[name]}));
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
