'use strict';
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url='http://localhost:4196/?mode=free';
const candidate=fs.readFileSync(path.resolve(process.env.SHIO_CANDIDATE||'index.html'));
const baseline=fs.readFileSync(path.resolve(process.env.SHIO_BASELINE));
const output=process.env.SHIO_SHOTS;
async function run(browser,body,width,fresh){
 const touch=width<600;
 const ctx=await browser.newContext({offline:true,hasTouch:touch,locale:'ja-JP',reducedMotion:'reduce',
   serviceWorkers:'block',viewport:{width,height:touch?844:900}});
 await ctx.route('**/*',r=>r.request().isNavigationRequest()&&r.request().url()===url?
   r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
 await ctx.addInitScript(()=>{
   const original=CanvasRenderingContext2D.prototype.fillText;
   window.__SHIO_NAME_READS=[];
   CanvasRenderingContext2D.prototype.fillText=function(value,...rest){
     if(this.canvas.id==='centerCanvas' && /潮\s*鋼|順\s*風\s*丸/.test(String(value)) &&
       window.__SHIO_NAME_READS.length<20) window.__SHIO_NAME_READS.push(String(value));
     return original.call(this,value,...rest);
   };
 });
 const p=await ctx.newPage(), errors=[];
 p.setDefaultTimeout(20000);p.on('pageerror', e=>errors.push(e.message));
 const id=n=>p.locator('#'+n);
 const hit=n=>(typeof n==='string'?id(n):n)[touch?'tap':'click']();
 const watch=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();
  return {day:s.day,clock:s.clockMin,cash:s.walletYen,medals:s.rpg.medals,hp:s.rpg.hp};});
 try {
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
   await hit('leaveRoomToTownBtn');
   await hit('navWarpBtn');await hit('locCenter');
   const name=fresh?'潮鋼':'順風丸';
   await id('centerCanvas').waitFor({state:'visible'});
   assert.equal(await id('centerCanvas').getAttribute('aria-label'),name+' メダルプッシャー');
   const summary=p.locator('#rpgSubView summary').filter({hasText:name});
   await summary.waitFor({state:'visible'});assert.ok((await summary.innerText()).startsWith(name));
   await p.waitForFunction(expected=>window.__SHIO_NAME_READS.some(s=>s.replace(/\s/g,'')===expected),name);
   const info=await watch();
   assert.equal(info.medals,100);assert.equal(info.cash,30000);assert.equal(info.clock,540);
   if(output){
     fs.mkdirSync(output,{recursive:true});await id('centerCanvas').screenshot({path:path.join(output,width+'-'+(fresh?'new':'old')+'.png'),animations:'disabled'});
   }
   await hit('subViewBackBtn');
   await p.locator('#rpgSubView.open').waitFor({state:'detached'});
   assert.deepEqual(await watch(),info,'visit without charged actions remains identical');
   assert.deepEqual(errors,[]);
   return info;
 }finally{await ctx.close();}
}
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
try{for(const w of [390,1365]){assert.deepEqual(await run(b,candidate,w,true),await run(b,baseline,w,false));console.log('SHIOGANE_NAME_OK',w);}}
finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
