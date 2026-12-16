'use strict';
// Hosted browser acceptance. All player inputs are normal UI. The only page
// instrumentation reads metrics and copies painted pixels at visible stages.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const shell=process.env.TOWER_SHELL==='1';
const html=path.resolve(process.env.TOWER_HTML||path.join(__dirname,shell?'with-cabinet.html':'index.html'));
const shots=process.env.TOWER_SHOTS;
const origin='http://localhost';
if(shots)fs.mkdirSync(shots,{recursive:true});

const baseline={orb:'0 / 3',field:0,tray:0,left:0,right:0,uncounted:0,duplicates:0};
const rewarded={...baseline,tray:10,left:4,right:4,duplicates:2};
const stageNames=['empty','lower-course','whole-column','slide-1','slide-2','toppling','scatter','rest'];
async function flow(browser,width,height,touch){
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height},
    deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:'no-preference',locale:'ja-JP'});
  const p=await ctx.newPage(),errors=[],net=[];
  p.setDefaultTimeout(18000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('crash',()=>errors.push('renderer crashed'));
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin===origin&&u.pathname==='/'&&r.request().isNavigationRequest())return r.fulfill({path:html,contentType:'text/html; charset=utf-8'});
    if(/^https?:$/.test(u.protocol))net.push(u.href);
    return r.abort();
  });
  const q=id=>p.locator('#'+id),hit=id=>touch?q(id).tap():q(id).click();
  const goal=phase=>p.locator('#floor:not([hidden])[data-phase="'+phase+'"][data-busy="false"]').waitFor({state:'visible'});
  const cond=(sel,expected)=>p.waitForFunction(([s,val])=>document.querySelector(s)?.textContent===val,[sel,expected]);
  const read=()=>p.evaluate(()=>{
    const get=id=>document.getElementById(id).textContent;
    return {orb:get('orbs'),field:+get('fieldCount'),tray:+get('trayCount'),left:+get('leftCount'),
      right:+get('rightCount'),uncounted:+get('unassigned'),duplicates:+get('duplicates')};
  });
  const physics=()=>q('surface').evaluate(el=>({...el.dataset}));
  const noStorage=async()=>assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).concat(Object.keys(sessionStorage))),[]);
  const shot=async tag=>{
    if(shots)await p.screenshot({path:path.join(shots,width+'-page-'+tag+'.jpg'),type:'jpeg',quality:90,fullPage:true});
  };
  const waitPhysics=phase=>p.locator('#surface[data-physics-phase="'+phase+'"]').waitFor({state:'visible'});
  async function orbs(){
    for(let n=1;n<=3;n++){
      await hit('insert');await cond('#orbs',n+' / 3');
      await goal(n<3?'field':'satellite');
    }
  }
  async function enterCradle(){
    await orbs();await hit('beginSatellite');await goal('cradle');
  }
  let stage='load';
  try{
    await p.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await noStorage();
    assert.match(await p.title(),/潮鋼タワー/);
    await hit('start');await goal('field');await waitPhysics('empty');
    assert.deepEqual(await read(),baseline);
    const scene=q('surface'),draw=p.locator('.physical-deck');
    await draw.waitFor({state:'visible'});
    if(shell)await p.locator('.cabinet-paint-front').waitFor({state:'visible'});
    await scene.scrollIntoViewIfNeeded();
    // Observe dynamic stages during trusted clicks/taps. This writes only a
    // QA-owned record, never a product state, clock, or account field.
    await p.evaluate(encode=>{
      const el=document.getElementById('surface'),peek=document.querySelector('.physical-deck');
      const proof=Object.create(null);
      let startOfScatter=null;
      function capture(){
        const d=el.dataset,p=d.physicsPhase,clock=Number(d.physicsTime);
        if(!p||peek.clientWidth<1)return;
        const stable=d.physicsAction==='ready';
        if(p==='scatter'&&startOfScatter===null)startOfScatter=clock;
        const key=p==='empty'?'empty':
          p==='standing'&&stable&&d.stroke==='0'?(d.buildStage==='1'?'lower-course':'whole-column'):
          p==='sliding'&&['1','2'].includes(d.stroke)&&Number(d.stackZ)>(d.stroke==='1'?1.50:2.22)?'slide-'+d.stroke:
          p==='toppling'&&Number(d.stackAngle)>.375?'toppling':
          p==='scatter'&&clock-startOfScatter>.47?'scatter':
          p==='rest'?'rest':null;
        if(key&&!Object.hasOwn(proof,key)){
          const composite=()=>{
            const outer=el.closest('.physical-mount');
            if(!outer||outer.dataset.cabinet!=='true')return peek.toDataURL('image/png');
            const stage=document.createElement('canvas'),frame=outer.getBoundingClientRect(),board=peek.getBoundingClientRect();
            stage.width=Math.round(frame.width);stage.height=Math.round(frame.height);
            const c=stage.getContext('2d');
            c.fillStyle='#192831';c.fillRect(0,0,stage.width,stage.height);
            c.drawImage(outer.querySelector('.cabinet-paint-back'),0,0,stage.width,stage.height);
            c.drawImage(peek,board.x-frame.x,board.y-frame.y,board.width,board.height);
            c.drawImage(outer.querySelector('.cabinet-paint-front'),0,0,stage.width,stage.height);
            return stage.toDataURL('image/png');
          };
          proof[key]={phase:p,z:+d.stackZ,angle:+d.stackAngle,stroke:+d.stroke,clock,
            pixels:encode?composite():null};
        }
      }
      window.__towerQaSeen=proof;
      const obs=new MutationObserver(capture);obs.observe(el,{attributes:true});capture();
    },!!shots);

    stage='target dimensions and hit regions';
    const dims=await p.evaluate(()=>{
      const s=document.getElementById('surface'),r=s.getBoundingClientRect(),deck=s.querySelector('.physical-deck').getBoundingClientRect();
      const above=[.17,.50,.83].map(f=>document.elementFromPoint(r.left+f*r.width,r.top+r.height*.48)?.closest('#surface')===s);
      const h=[...document.querySelectorAll('#aimChoices button,#insert,#exit')].map(x=>x.getBoundingClientRect().height);
      const front=document.querySelector('.cabinet-paint-front'),c=front?.getContext('2d');
      const f=front?.getBoundingClientRect();
      const protectedAlpha=front?[.17,.50,.83].map(t=>c.getImageData(
        Math.floor((r.x-f.x+r.width*t)*front.width/f.width),Math.floor((r.y-f.y+r.height*.60)*front.height/f.height),1,1).data[3]):null;
      return {width:innerWidth,scroll:document.documentElement.scrollWidth,board:r.width,deck:deck.width,above,h,protectedAlpha};
    });
    assert.equal(dims.width,width);
    assert.ok(dims.scroll<=width+1&&dims.board>=230&&Math.abs(dims.deck-dims.board)<3,JSON.stringify(dims));
    assert.deepEqual(dims.above,[true,true,true]);
    assert.ok(dims.h.every(x=>x>=44));
    if(shell)assert.deepEqual(dims.protectedAlpha,[0,0,0]);

    const g=await scene.boundingBox();
    const tapAt=async(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
    await tapAt(g.x+g.width*.82,g.y+g.height*.48);
    assert.equal(await q('aimRight').getAttribute('aria-checked'),'true');
    await tapAt(g.x+g.width*.16,g.y+g.height*.48);
    assert.equal(await q('aimLeft').getAttribute('aria-checked'),'true');
    if(touch)await hit('aimCenter');
    else{await q('aimLeft').focus();await p.keyboard.press('ArrowRight');}
    assert.equal(await q('aimCenter').getAttribute('aria-checked'),'true');
    assert.deepEqual(await read(),baseline);
    await shot('empty');

    stage='satellite and reroute';
    await orbs();await hit('reroute');await goal('field');
    assert.deepEqual(await read(),baseline);
    await enterCradle();await shot('satellite');

    stage='build event one and two';
    await hit('build');await goal('cradle');await cond('#fieldCount','10');
    assert.equal((await read()).tray,0);
    assert.deepEqual({...await physics()}.buildStage,'1');
    await shot('lower-course');
    await hit('build');await goal('field');await cond('#fieldCount','18');
    assert.equal((await physics()).physicsPhase,'standing');
    assert.deepEqual(await read(),{...baseline,field:18});
    await shot('whole-column');

    stage='first and second input, double click discarded';
    await q('insert').scrollIntoViewIfNeeded();
    const a=await q('insert').boundingBox();
    const pressAt=()=>tapAt(a.x+a.width*.50,a.y+a.height*.50);
    await pressAt();await pressAt();
    await goal('field');
    let here=await physics();
    assert.equal(here.stroke,'1');
    const p1=Number(here.stackZ);
    assert.ok(p1>1.7);
    assert.deepEqual(await read(),{...baseline,field:18});
    await shot('push-one');
    await hit('insert');await goal('field');
    here=await physics();
    assert.equal(here.stroke,'2');
    assert.ok(Number(here.stackZ)>p1+.7);
    assert.deepEqual(await read(),{...baseline,field:18});
    await shot('push-two');

    stage='third input, toppling, scatter, rest and mock group receipt';
    await hit('insert');await waitPhysics('rest');await goal('field');
    assert.equal((await physics()).stroke,'3');
    assert.deepEqual(await read(),rewarded);
    assert.equal(await q('floor').getAttribute('data-last-failure'),'');
    assert.equal(await q('eventTrail').locator('li').filter({hasText:/^sweep$/}).count(),1);
    assert.equal(await q('eventTrail').locator('li').filter({hasText:/^groupCrossed/}).count(),3);
    const proof=await p.evaluate(()=>window.__towerQaSeen);
    assert.deepEqual(Object.keys(proof),stageNames);
    assert.ok(proof.toppling.angle>.375&&proof.scatter.clock>proof.toppling.clock);
    if(shots)for(const [key,value] of Object.entries(proof)){
      assert.match(value.pixels,/^data:image\/png;base64,/);
      const bytes=Buffer.from(value.pixels.replace(/^.*,/,''),'base64');
      assert.ok(bytes.length>3000,'painted frame too small: '+key);
      fs.writeFileSync(path.join(shots,width+'-'+key+'.png'),bytes);
    }
    await shot('rest-receipt');

    stage='reduced-motion replay, exit and interrupted build';
    await hit('motion');
    assert.equal(await p.locator('html').getAttribute('data-reduced'),'true');
    await hit('exit');await q('lobby').waitFor();
    assert.match(await q('exitReceipt').innerText(),/中央 10枚、左 4枚、右 4枚/);
    await hit('start');await goal('field');assert.deepEqual(await read(),baseline);
    await enterCradle();await hit('build');await goal('cradle');
    await hit('build');await goal('field');
    for(let n=1;n<=3;n++){await hit('insert');await goal('field');}
    assert.deepEqual(await read(),rewarded);
    assert.equal((await physics()).physicsPhase,'rest');
    await hit('back');await q('lobby').waitFor();
    await hit('motion');
    await hit('start');await goal('field');await enterCradle();
    await hit('build');
    await p.locator('#floor[data-busy=true]').waitFor();
    await p.keyboard.press('Escape');await q('lobby').waitFor();
    assert.match(await q('exitReceipt').innerText(),/Escで試作を終了しました。中央 0枚/);
    await hit('start');await goal('field');assert.deepEqual(await read(),baseline);

    stage='native history + reload + offline state';
    await p.goBack();await q('lobby').waitFor();
    assert.match(await q('exitReceipt').innerText(),/ブラウザで戻りました/);
    await p.reload();await q('lobby').waitFor();await noStorage();
    assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
    console.log('SHIOGANE_PHYSICS_ENTRY_OK',JSON.stringify({width,touch,shell,dims,rewarded,
      captured:stageNames.map(k=>[k,proof[k].clock]),errors,net}));
  }catch(e){
    if(shots&&!p.isClosed())await p.screenshot({path:path.join(shots,width+'-failure.jpg'),timeout:2500}).catch(()=>{});
    console.error('SHIOGANE_PHYSICS_ENTRY_FAILED',JSON.stringify({width,touch,shell,stage,errors,net,
      ledger:await read().catch(()=>null),physics:await physics().catch(()=>null)}));throw e;
  }finally{await ctx.close();}
}
(async()=>{
 const opts={headless:true,ignoreDefaultArgs:['--disable-dev-shm-usage']};
 if(process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
 const b=await chromium.launch(opts);
 try{
   for(const [w,h,t] of [[390,825,true],[1365,900,false]])
     if(!process.env.TOWER_WIDTH||w===Number(process.env.TOWER_WIDTH))await flow(b,w,h,t);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
