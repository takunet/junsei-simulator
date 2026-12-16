'use strict';
// Hosted Chromium: apply real normal camera, floor, and furniture inputs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const args=new Map(), options=['html','blob','output','verify-inputs'];
for(let i=2;i<process.argv.length;i++){
  const flag=process.argv[i], name=flag.slice(2);
  assert.ok(flag.startsWith('--')&&options.includes(name)&&!args.has(name),'Invalid flag '+flag);
  const value=name==='verify-inputs'?true:process.argv[++i];
  assert.ok(value&&(value===true||!value.startsWith('--')),'Missing value for '+flag);
  args.set(name,value);
}
const input=args.get('html'), expectation=args.get('blob');
assert.ok(input&&/^[a-f0-9]{40}$/i.test(expectation||''),'Pass standalone --html and its Git --blob');
const bytes=fs.readFileSync(path.resolve(input));
assert.ok(bytes.length<64*1024*1024&&bytes.includes(Buffer.from('data-apt="room-detail"')));
const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
assert.equal(blob,expectation.toLowerCase());
const trials=[
  {width:320,height:720,mode:'free'},
  {width:390,height:844,mode:'free'},
  {width:1365,height:900,mode:'free'},
  {width:390,height:844,mode:'story'}
];
const on=['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas'];
const output=args.get('output')?path.resolve(args.get('output')):null;

// Observe only matrices and the existing avatar contact oval submitted to
// WebGL. No save seeding, synthetic coordinates written into game state,
// control handlers invoked directly, camera writes, or rendering overrides.
function inspectRoom(origin){
  if(window!==window.top||location.href!==origin)return;
  const observation=window.__ROOM_CAM_OBSERVE={serial:0,vp:null,foot:null};
  const wanted=new Set(['getUniformLocation','uniformMatrix4fv','bufferSubData']);
  const sources=[window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype]
    .filter(Boolean).map(proto=>[proto,Object.fromEntries([...wanted].map(k=>[k,proto[k]]))]);
  for(const [proto,originals] of sources){
    const locationIds=new WeakSet();
    const room=gl=>gl.canvas?.classList?.contains('apt-canvas');
    const observe=(name,fn)=>{
      const native=originals[name];if(typeof native!=='function')return;
      Object.defineProperty(proto,name,{configurable:true,writable:true,value:function(...a){return fn.call(this,native,a);}});
    };
    observe('getUniformLocation',function(native,a){
      const found=native.apply(this,a);
      if(found&&a[1]==='uVP'&&room(this))locationIds.add(found);
      return found;
    });
    observe('uniformMatrix4fv',function(native,a){
      if(room(this)&&locationIds.has(a[0])){
        observation.serial++;observation.vp=Array.from(a[2]);
      }
      return native.apply(this,a);
    });
    observe('bufferSubData',function(native,a){
      if(room(this)&&a[1]===0&&a[2] instanceof Float32Array){
        const mesh=a[2], close=(x,y)=>Math.abs(x-y)<.0001;
        let count=0,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
        for(let i=0;i+9<mesh.length;i+=10){
          if(!(mesh[i+1]>.0188&&mesh[i+1]<.0212&&mesh[i+9]===0&&
            close(mesh[i+6],75/255)&&close(mesh[i+7],75/255)&&close(mesh[i+8],58/255)))continue;
          count++;minX=Math.min(minX,mesh[i]);maxX=Math.max(maxX,mesh[i]);
          minZ=Math.min(minZ,mesh[i+2]);maxZ=Math.max(maxZ,mesh[i+2]);
        }
        // The original 18-segment oval has the known 0.48-unit span.
        observation.foot=count>60&&close(maxX-minX,.48)?[(minX+maxX)/2,(minZ+maxZ)/2]:null;
      }
      return native.apply(this,a);
    });
  }
}

const locatorNames={preset:'[data-apt="room-detail"]',view:'.apt-canvas',enclosure:'.apt-stage',note:'.apt-note strong',
  zoom:'[data-apt="closer"]',reset:'[data-apt="reset"]',places:'[data-apt="places"]',
  bed:'.apt-place[data-destination="bed"]',rest:'[data-apt-action="next"]'};
async function trial(browser,{width,height,mode}){
  const touch=width<500,origin='http://localhost/'+(mode==='free'?'?mode=free':'');
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:false,
    viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',locale:'ja-JP',timezoneId:'Asia/Tokyo',hasTouch:touch});
  const page=await ctx.newPage(),errors=[],blocked=[];
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  let served=false;
  await ctx.route('**/*',r=>{
    const req=r.request();
    if(!served&&req.url()===origin&&req.isNavigationRequest()&&req.method()==='GET'){
      served=true;return r.fulfill({body:bytes,contentType:'text/html; charset=utf-8'});
    }
    blocked.push(req.url());return r.abort();
  });
  await ctx.addInitScript(inspectRoom,origin);
  const q=key=>page.locator(locatorNames[key]||'#'+key);
  const hit=key=>touch?q(key).tap():q(key).click();
  const read=()=>page.evaluate(()=>window.__ROOM_CAM_OBSERVE);
  const state=()=>page.evaluate(()=>{
    const c=__JUN_CORE,s=c.getSave();
    return {mode:c.mode,day:s.day,slot:s.rpg.timeSlot,wallet:s.walletYen,hp:s.rpg.hp,
      property:document.querySelector('.apt-host').dataset.property};
  });
  const paint=async key=>{
    const before=await read();
    await hit(key);
    await page.waitForFunction(n=>window.__ROOM_CAM_OBSERVE.serial>n&&window.__ROOM_CAM_OBSERVE.vp?.length===16,before.serial);
    return read();
  };
  const shot=async tag=>{
    if(output)await q('enclosure').screenshot({path:path.join(output,mode+'-'+width+'-'+tag+'.png'),
      animations:'disabled',caret:'hide',scale:'css'});
  };
  try{
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
    await page.locator('.apt-host[data-mode="webgl"][data-property="original"]').waitFor({state:'visible'});
    await page.waitForFunction(()=>window.__ROOM_CAM_OBSERVE.vp?.length===16);
    const start=await state();
    assert.deepEqual([start.mode,start.day,start.slot,start.property],[mode,1,0,'original']);
    if(mode==='story'){
      assert.equal(await q('preset').count(),0,'Story has no new camera toggle');
      assert.notDeepEqual((await paint('zoom')).vp,(await paint('reset')).vp,'legacy camera controls still change the view');
      assert.deepEqual(await state(),start);
      assert.deepEqual(errors,[]);
      console.log('ROOM_CAMERA_STORY_OK',width);
      return;
    }
    await q('preset').waitFor({state:'visible'});
    const button=await q('preset').boundingBox(), stage=await q('enclosure').boundingBox();
    assert.ok(button.width>=44&&button.height>=44&&button.x>=stage.x&&button.x+button.width<=stage.x+stage.width);
    assert.equal(await q('preset').textContent(),'窓・布団');
    const defaultView=(await read()).vp;
    await shot('default');
    const detail=await paint('preset');
    assert.equal(await q('preset').textContent(),'全景');
    assert.notDeepEqual(detail.vp,defaultView,'preset must set a different framing');
    await shot('detail');
    assert.deepEqual((await paint('preset')).vp,defaultView,'restore exact default camera matrix');
    assert.equal(await q('preset').textContent(),'窓・布団');

    const custom=(await paint('zoom')).vp;
    assert.notDeepEqual(custom,defaultView);
    const close=(await paint('preset')).vp;
    assert.notDeepEqual((await paint('zoom')).vp,close,'ordinary zoom operates while focused');
    assert.deepEqual((await paint('preset')).vp,custom,'restore the earlier manual zoom exactly');
    assert.deepEqual((await paint('reset')).vp,defaultView,'existing reset still returns the default');

    await hit('places');await hit('bed');
    await page.waitForFunction(()=>!document.querySelector('.apt-actions [data-apt-action="next"]')?.disabled&&
      !!document.querySelector('.apt-actions [data-apt-action="next"]'));
    assert.equal(await q('bed').getAttribute('aria-pressed'),'true');
    assert.equal(await q('note').textContent(),'布団');
    await paint('preset');
    assert.equal(await q('bed').getAttribute('aria-pressed'),'true','preset must not change the selected furniture');
    assert.ok(await q('rest').isEnabled(),'preset must not restart walking or disable the selected furniture action');
    await shot('detail-furniture-selected');
    await q('view').scrollIntoViewIfNeeded();
    const floor=await page.evaluate(()=>{
      const canvas=document.querySelector('.apt-canvas'), m=window.__ROOM_CAM_OBSERVE.vp, r=canvas.getBoundingClientRect();
      // Fixed unobstructed points in the actual six-mat room. Project them
      // to input coordinates using the matrix that actually painted.
      for(const [x,z] of [[-.47,.80],[-.51,.62],[-.33,1.05],[.12,-.60],[.15,-.44],[-.30,-.25]]){
        const w=m[3]*x+m[11]*z+m[15];
        if(w<=0)continue;
        const nx=(m[0]*x+m[8]*z+m[12])/w,ny=(m[1]*x+m[9]*z+m[13])/w;
        const sx=r.left+(nx+1)*r.width/2,sy=r.top+(1-ny)*r.height/2;
        if(document.elementFromPoint(sx,sy)===canvas)return {sx,sy,x,z};
      }
      return null;
    });
    assert.ok(floor,'Expected an unobstructed floor target in this preset');
    if(touch)await page.touchscreen.tap(floor.sx,floor.sy);else await page.mouse.click(floor.sx,floor.sy);
    await page.waitForFunction(({x,z})=>{
      const foot=window.__ROOM_CAM_OBSERVE.foot;
      return foot&&Math.hypot(foot[0]-x,foot[1]-z)<.095;
    },floor);
    assert.equal(await q('note').textContent(),'部屋を歩く','regular floor tap clears furniture selection');
    assert.equal(await q('bed').getAttribute('aria-pressed'),'false');
    assert.deepEqual((await paint('preset')).vp,defaultView,'walking under the preset did not alter full-room camera');
    assert.deepEqual(await state(),start,'camera/walking did not change clock, money, HP, or property');
    assert.deepEqual(errors,[]);
    console.log('ROOM_CAMERA_UX_OK',JSON.stringify({width,mode,floor:[floor.x,floor.z],foot:(await read()).foot,blocked:blocked.length}));
  }finally{await ctx.close();}
}
(async()=>{
  if(args.get('verify-inputs')){
    console.log(JSON.stringify({blob,trials,browser:'not started',inputs:'normal title, camera, furniture and floor controls only'}));return;
  }
  if(output)fs.mkdirSync(output,{recursive:true});
  const {chromium}=require('playwright');
  const browser=await chromium.launch({args:on});
  try{for(const row of trials)await trial(browser,row);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
