'use strict';
const { chromium }=require('playwright'), {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const origin='https://takunet.github.io/junsei-simulator/';
const [ref,want]=fs.readFileSync('.dot-shiogane-name-live','utf8').trim().split(/\s+/);
for(const sha of [ref,want])assert.match(sha,/^[a-f0-9]{40}$/);
const output=process.env.SHIO_SHOTS;
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function ready(){
 for(let i=0;i<36;i++){
   const r=await fetch(origin+'?v='+ref+'&gate='+i,{signal:AbortSignal.timeout(18000)}).catch(()=>null);
   if(r?.ok&&blob(Buffer.from(await r.arrayBuffer()))===want)return;
   await new Promise(r=>setTimeout(r,8000));
 }
 throw new Error('GitHub Pages is not serving the approved exact bundle');
}
async function run(browser,width){
 const touch=width<600,url=origin+'?v='+ref+'&mode=free&live=shiogane-'+width;
 const ctx=await browser.newContext({hasTouch:touch,locale:'ja-JP',reducedMotion:'reduce',
   serviceWorkers:'block',viewport:{width,height:touch?844:900}});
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
   const x=await ctx.request.get(url,{timeout:90000});
   assert.equal(x.status(),200);assert.equal(blob(await x.body()),want);
   const etag=x.headers().etag;await x.dispose();
   const y=await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
   assert.equal(y.status(),200);if(etag)assert.equal(y.headers().etag,etag);
   await hit('titleNewGameBtn');await hit('wakeUpStartBtn');
   await hit('leaveRoomToTownBtn');
   await hit('navWarpBtn');await hit('locCenter');
   const name='潮鋼';
   await id('centerCanvas').waitFor({state:'visible'});
   assert.equal(await id('centerCanvas').getAttribute('aria-label'),name+' メダルプッシャー');
   const summary=p.locator('#rpgSubView summary').filter({hasText:name});
   await summary.waitFor({state:'visible'});assert.ok((await summary.innerText()).startsWith(name));
   await p.waitForFunction(expected=>window.__SHIO_NAME_READS.some(s=>s.replace(/\s/g,'')===expected),name);
   const info=await watch();
   assert.equal(info.medals,100);assert.equal(info.cash,30000);assert.equal(info.clock,540);
   if(output){
     fs.mkdirSync(output,{recursive:true});await id('centerCanvas').screenshot({path:path.join(output,width+'-shiogane.png'),animations:'disabled'});
   }
   await hit('subViewBackBtn');
   await p.locator('#rpgSubView.open').waitFor({state:'detached'});
   assert.deepEqual(await watch(),info,'visit without charged actions remains identical');
   assert.deepEqual(errors,[]);
   return info;
 }finally{await ctx.close();}
}
(async()=>{await ready();const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
try{for(const w of [390,1365]){await run(b,w);console.log('ACTUAL_SHIOGANE_NAME_OK',w,want);}}
finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
