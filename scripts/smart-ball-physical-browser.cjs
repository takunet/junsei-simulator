'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');

const target='http://localhost/';
const src=resolve(process.env.SMART_HTML||resolve(__dirname,'../index.html'));
const widths=(process.env.SMART_WIDTHS||'320,360,390,430,768,1365').split(',').map(Number);
async function run(browser,w) {
  const h=w<350?568:w<=430?844:900;
  const context=await browser.newContext({
    viewport:{width:w,height:h},hasTouch:w<=430,reducedMotion:w===320?'reduce':'no-preference',
    offline:true,
    ...(process.env.SMART_VIDEO ? {recordVideo:{dir:process.env.SMART_VIDEO,size:{width:w,height:h}}}:{}),
  });
  const p=await context.newPage();
  try {
    p.setDefaultTimeout(16000);
    const errors=[];
    let external=0;
    p.on('pageerror',e=>errors.push(e.message));
    if(w===320) await p.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        return /webgl/i.test(type)?null:get.call(this,type,...args);
      };
    });
    await p.route('**/*',r=>{
      if(r.request().url()===target) return r.fulfill({path:src,contentType:'text/html'});
      external++;return r.abort();
    });
    await p.goto(target);
    const button=id=>p.locator('#'+id);
    const tap=async id=>w<=430?button(id).tap():button(id).click();
    for(const id of ['titleNewGameBtn','wakeUpStartBtn','leaveRoomToTownBtn','navWarpBtn','locCenter']) await tap(id);
    await p.locator('[data-tab="smart"]').click();
    const save=()=>p.evaluate(()=>{const {lastSavedAt,...payload}=window.__JUN_CORE.getSave();return structuredClone(payload);});
    const before=await save();
    await tap('gcSmartTrial');
    const canvas=await button('bellBoard').boundingBox();
    assert(canvas.x>=0&&canvas.x+canvas.width<=w+1);
    const shot=button('bellShoot');
    await tap('bellFree');
    await p.evaluate(()=>{
      const status=document.querySelector('#bellStatus');
      const held=document.querySelector('#bellLeft');
      const graph=window.__JUN_CORE.sfx;
      const old=graph.smartPocketBell, oldTone=graph.tone;
      window.smartEvidence={bells:0,returns:0,hits:[],levels:[]};
      graph.smartPocketBell=function(...a){window.smartEvidence.bells++;return old?.apply(this,a);};
      graph.tone=function(f,...a){if(f===1030&&a[0]===.054)window.smartEvidence.returns++;return oldTone?.call(this,f,...a);};
      let was;
      new MutationObserver(()=>{
        const text=status.textContent;
        const m=text.match(/入賞！ ([23])球/);
        if(m&&text!==was)window.smartEvidence.hits.push([Number(m[1]),Number(held.textContent)]);
        was=text;
      }).observe(status,{childList:true,characterData:true,subtree:true});
      new MutationObserver(()=>window.smartEvidence.levels.push(Number(held.textContent)))
        .observe(held,{childList:true,characterData:true,subtree:true});
    });
    const ready=()=>p.waitForFunction(()=>document.querySelector('#bellShoot').getAttribute('aria-disabled')==='false');
    const cd=w<=430?await context.newCDPSession(p):null;
    const press=async hold=>{
      await ready(); await shot.scrollIntoViewIfNeeded();
      if (cd) {
        const b=await shot.boundingBox(), point={x:b.x+b.width/2,y:b.y+b.height/2};
        await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
        await p.waitForTimeout(hold);
        await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      } else {
        await shot.focus();await p.keyboard.down('Space');
        await p.waitForTimeout(hold);await p.keyboard.up('Space');
      }
    };
    let n=0, evidence;
    for(const hold of [210,380,490,640,240,790,320,420,500,600,700,760]) {
      await press(hold); n++;
      // An actual hit is observed without replacing the game RNG, clock, or physics.
      await p.waitForTimeout(2650);
      evidence=await p.evaluate(()=>structuredClone(window.smartEvidence));
      if(evidence.bells) break;
    }
    assert(evidence.bells>=1,`no physical hit after ${n} natural attempts at ${w}`);
    await tap('bellFinish');
    await p.waitForFunction(()=>!document.querySelector('#bellCard').hidden && /合計/.test(document.querySelector('#bellHeading').textContent));
    const result=await button('bellSummary').textContent(), summary=result.match(/(\d+)球発射、(\d+)回入賞（＋(\d+)球）\n手元(\d+)球・預け(\d+)球/);
    assert(summary,result);
    const [,fired,hits,won,left,bank]=summary.map(Number);
    evidence=await p.evaluate(()=>structuredClone(window.smartEvidence));
    assert.equal(fired,n);
    assert.equal(evidence.bells,hits);assert.equal(evidence.returns,won);
    assert.equal(left+bank,30-fired+won);
    assert(evidence.levels.every((x,i,a)=> i===0 || Math.abs(x-a[i-1])===1),JSON.stringify(evidence.levels));
    await tap('bellBack');await tap('gcSmartTrial');
    assert.equal(await button('bellLeft').textContent(),'30');
    await tap('bellBack');
    assert.deepEqual(await save(),before);
    assert.equal(external,0);assert.deepEqual(errors,[]);
    if(process.env.SMART_SHOT)await p.screenshot({path:process.env.SMART_SHOT+w+'.png'});
    return {w,fired,hits,won,left,external,levels:evidence.levels};
  } finally { await context.close(); }
}
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try { for(const w of widths) console.log(await run(browser,w)); }
 finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
