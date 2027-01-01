'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('./v5.cjs'),P=require('./collector-r7.cjs'),rowCatalog=require('./r8-images.json');
async function run(r,E,W,speed,{side='next',tag='fixed-next',perf=false}={}){
 A.ok(side==='old'||side==='next');A.match(tag,/^[a-zA-Z0-9_.-]+$/);
 const rows=rowCatalog.map(x=>({...x,baseSHA:side==='old'?x.oldBaseSHA:x.baseSHA,baseDimensions:side==='old'?[260,297]:x.baseDimensions}));
 const p=r.page;A.ok(speed===1||speed===3);
 if((await p.locator('#speedBtn').innerText()).trim()!==speed+'x')await r.click('#speedBtn');
 A.equal((await p.locator('#speedBtn').innerText()).trim(),speed+'x');
 const before=await G.snap(p);
 await p.waitForFunction(()=>!!window.__qaR8LastGeometry&&window.__qaR8Fixture?.state().seated,null,{timeout:30000});
 const result=await p.evaluate(async({rows,speed,side})=>{
  const f=window.__qaR8Fixture,must=(q,m)=>{if(!q)throw Error(m);},geo=window.__qaR8LastGeometry;
  must(f.state().seated&&f.state().phase==='idle'&&f.state().speed===speed,'real seated fixed geometry/rate');
  const d=async im=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(atob(im.src.split(',')[1]),x=>x.charCodeAt(0)))),x=>x.toString(16).padStart(2,'0')).join('');
  const out=window.__qaR8FixedRows=[],movie=geo.movie,m=geo.matrix,[a,b,c,d1,e,j]=m;
  must(a>0&&d1>0&&Math.abs(b)<1e-6&&Math.abs(c)<1e-6&&!geo.tuck,'normal real movie transform');
  const cv=document.createElement('canvas');[cv.width,cv.height]=geo.canvas;
  const ctx=cv.getContext('2d',{willReadFrequently:true}),x=Math.max(0,Math.floor(movie.x*a+e)),y=Math.max(0,Math.floor(movie.y*d1+j)),w=Math.min(cv.width,Math.ceil((movie.x+movie.w)*a+e))-x,h=Math.min(cv.height,Math.ceil((movie.y+movie.h)*d1+j))-y;
  must(w>20&&h>20,'actual movie dimensions');
  const savePng=()=>{const o=document.createElement('canvas'),q=Math.min(1,400/Math.max(w,h));o.width=Math.round(w*q);o.height=Math.round(h*q);o.getContext('2d').drawImage(cv,x,y,w,h,0,0,o.width,o.height);return o.toDataURL('image/png').slice(22);};
  const pix=()=>ctx.getImageData(x,y,w,h).data,delta=(x,y)=>{let n=0;for(let i=0;i<x.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2]||x[i+3]!==y[i+3])n++;return n;};
  for(const row of rows){
   const beforeImage=f.base.get(row.id),afterImage=f.follow.get(row.id);must(beforeImage&&afterImage,'actual asset missing '+row.id);
   const decodeAt=performance.now();await Promise.all([beforeImage.decode(),afterImage.decode()]);const decodeReadyMs=performance.now()-decodeAt;
   must(f.decoded.has(row.id),'candidate native decode not marked '+row.id);
   const assets={baseSHA:await d(beforeImage),followSHA:await d(afterImage),baseDimensions:[beforeImage.naturalWidth,beforeImage.naturalHeight],followDimensions:[afterImage.naturalWidth,afterImage.naturalHeight]};
   must(JSON.stringify(assets.baseDimensions)===JSON.stringify(row.baseDimensions)&&JSON.stringify(assets.followDimensions)===JSON.stringify(row.followDimensions)&&assets.baseSHA===row.baseSHA&&(side==='old'?assets.baseSHA===row.oldBaseSHA:assets.baseSHA!==row.oldBaseSHA)&&assets.followSHA===row.followSHA,'actual source image bytes '+row.id);
   const state=f.state(),card=f.cards[row.id],readingMs=card.readingMs||575,record={...row,assets,decodeReadyMs,readingMs,line:card.line,frames:[],fallbacks:[]};out.push(record);
   // Isolated actual router/paint function on a detached Canvas. Presentation
   // age is explicit here, not natural and never assigned to the game clock.
   f.withFixed(row.id,row.color,(offer,paint)=>{
    const round={card,offer},texts=[],draws=[];
    const render=(followup,fail=false)=>{
      const workStart=performance.now(),of=ctx.fillText,od=ctx.drawImage;draws.length=texts.length=0;
      ctx.fillText=function(...v){const ret=of.apply(this,v);texts.push(v);return ret;};
      ctx.drawImage=function(...v){if(fail&&v[0]===afterImage)throw Error('explicit fixed draw failure');const ret=od.apply(this,v);draws.push({id:v[0]===afterImage?'follow':v[0]===beforeImage?'base':'other',alpha:this.globalAlpha,args:v.slice(1)});return ret;};
      try{ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#101826';ctx.fillRect(0,0,cv.width,cv.height);ctx.setTransform(...m);ctx.save();ctx.beginPath();ctx.rect(movie.x,movie.y,movie.w,movie.h);ctx.clip();
       try{paint(ctx,{card,offer,color:row.color,img:beforeImage,q:1,caption:true,followup,round},movie);}finally{ctx.restore();}
      }finally{ctx.fillText=of;ctx.drawImage=od;}
      const expectedFull=!!(followup?.alpha===1&&followup.image===afterImage&&f.follow.get(row.id)===afterImage&&f.decoded.has(row.id)&&!fail);
      must(texts.length===1&&texts[0][0]===card.line&&(expectedFull?draws.length===1&&draws[0].id==='follow'&&draws[0].alpha===1:draws[0]?.id==='base'),'one actual subtitle and exact full-second/base render');
      const pixels=pix(),paintReadbackMs=performance.now()-workStart;return {pixels,png:savePng(),texts:texts.slice(),draws:draws.slice(),paintReadbackMs};
    };
    const first=render(null),start=round.captionAt;record.frames.push({age:0,png:first.png,caption:first.texts,draws:first.draws,paintReadbackMs:first.paintReadbackMs});must(Number.isFinite(start),'actual caption timestamp absent');
    const room=age=>readingMs-age+75;
    must(f.followup(round,start+159,room(159),readingMs)===null,'early second');
    const onset=f.followup(round,start+160,room(160),readingMs);must(onset?.alpha===0,'first permitted transition');
    const mix=f.followup(round,start+205,room(205),readingMs);must(mix?.alpha>.2&&mix.alpha<.8,'middle blend');
    const middle=render(mix);record.frames.push({age:205,png:middle.png,caption:middle.texts,draws:middle.draws,paintReadbackMs:middle.paintReadbackMs});const held=f.followup(round,start+260,room(260),readingMs);must(held?.alpha===1,'full second at 90ms');
    const second=render(held);record.frames.push({age:260,png:second.png,caption:second.texts,draws:second.draws,paintReadbackMs:second.paintReadbackMs});const ab=delta(first.pixels,middle.pixels),bc=delta(middle.pixels,second.pixels),ac=delta(first.pixels,second.pixels);
    must(ab>Math.max(100,w*h*.01)&&bc>Math.max(100,w*h*.01)&&ac>Math.max(100,w*h*.01),'actual rendered art did not change '+row.id);
    must(JSON.stringify(first.texts)===JSON.stringify(middle.texts)&&JSON.stringify(first.texts)===JSON.stringify(second.texts),'caption draw changed');
    must(middle.draws.length===2&&middle.draws[1].id==='follow'&&Math.abs(middle.draws[1].alpha-mix.alpha)<1e-6&&second.draws.length===1&&second.draws[0].id==='follow'&&second.draws[0].alpha===1,'actual second draw');
    record.diffPixels={firstBlend:ab,blendSecond:bc,firstSecond:ac,total:w*h};
    must(f.followup(round,start+readingMs,55,readingMs)===null,'reading contract ended');
    const missing={card,captionAt:start},notDecoded={card,captionAt:start},insufficient={card,captionAt:start};
    f.follow.delete(row.id);try{must(f.followup(missing,start+160,room(160),readingMs)===null&&missing.followBlocked,'missing asset fallback');}finally{f.follow.set(row.id,afterImage);}
    f.decoded.delete(row.id);try{must(f.followup(notDecoded,start+160,room(160),readingMs)===null&&notDecoded.followBlocked,'not decoded fallback');}finally{f.decoded.add(row.id);}
    must(f.followup(insufficient,start+160,10,readingMs)===null&&insufficient.followBlocked,'stock-window fallback');
    const fallback=render(null);must(delta(first.pixels,fallback.pixels)===0,'missing/default fallback pixels not exact');
    const failed=render(held,true);must(round.followBlocked&&delta(first.pixels,failed.pixels)===0&&failed.draws.length===1,'actual draw exception did not retain base');
    record.fallbacks=['missing','not-decoded','insufficient stock window','native Canvas draw exception'];record.fallbackPixelsExact=true;
    f.follow.delete(row.id);try{const x=render(held);must(delta(first.pixels,x.pixels)===0&&x.draws.length===1&&x.draws[0].id==='base','full second missing fallback intact');}finally{f.follow.set(row.id,afterImage);}
    f.decoded.delete(row.id);try{const x=render(held);must(delta(first.pixels,x.pixels)===0&&x.draws.length===1&&x.draws[0].id==='base','full second undecoded fallback intact');}finally{f.decoded.add(row.id);}
    record.fullSecondFallbacks=['missing-on-full','not-decoded-on-full'];record.fullSecondFallbackPixelsExact=true;
    must(JSON.stringify(f.state())===JSON.stringify(state),'fixed fixture changed live game/save/rate');
   });
  }
  return {rows:out,geometry:geo,moviePixels:[w,h],speed,fixedDetached:true};
 },{rows,speed,side});
 A.equal(result.rows.length,9);A.equal(result.speed,speed);A.equal(result.fixedDetached,true);
 for(const row of result.rows){
  A.deepEqual(row.assets,{baseSHA:row.baseSHA,followSHA:row.followSHA,baseDimensions:row.baseDimensions,followDimensions:row.followDimensions});
  A.equal(row.frames.length,3);A.equal(row.fallbacks.length,4);A.equal(row.fallbackPixelsExact,true);A.equal(row.fullSecondFallbacks.length,2);A.equal(row.fullSecondFallbackPixelsExact,true);
  for(const f of row.frames){const png=Buffer.from(f.png,'base64');A.equal(png.toString('base64'),f.png);P.verifyPNG(png);f.image=W.save(tag+'-'+row.id+'-'+f.age+'.png',png,{image:true});delete f.png;}
 }
 const performance=perf?await require('./pair-r9.cjs').raf(p):null;
 const after=await G.snap(p);A.deepEqual(E.validate(after),E.validate(before));for(const k of ['walletYen','sandCreditYen','balls','totalSpins','totalNormalSpins','totalBallsShot','totalBallsWon','clockMin','lifeSavings','cashLedger'])A.deepEqual(after[k],before[k],k);
 return {...result,side,performance,status:'FIXED_9_NATIVE_CANVAS_PASS',accountUntouched:true,scope:'explicit detached fixture; real 390/667 geometry and native Canvas pixels; no natural assertion'};
}
module.exports={run};
