'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),zlib=require('node:zlib');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const ages=[0,70,160,220,310,360,400];
// These functions execute in the genuine seated game's isolated browser.
// They never change gameplay except the synchronous, restored presentation clock.
async function initFixed(page,geometry){
 return page.evaluate(async geometry=>{
  const f=window.__qaRaikoR1Fixture,g=f.game;
  const must=(v,m)=>{if(!v)throw Error(m)};
  must(g.reelState==='idle'&&f.sfx.seated,'fixed fixture not seated idle');
  must(geometry&&geometry.canvas.every(n=>n>16)&&!geometry.tuck,'expected actual normal LCD geometry');
  const {x,y,w,h}=f.panoramaLCD,base=geometry.movie;
  must(base.x===x+9&&base.y===y+54&&base.w===w-18&&base.h===h-214,'real normal geometry mismatch');
  const [a,b,c,d,e,j]=geometry.matrix;
  must(a>0&&d>0&&Math.abs(b)<1e-6&&Math.abs(c)<1e-6,'unexpected actual canvas projection');
  const movie={...base,h:base.h+66},reelY=y+h-114,blend=1;
  const subtitleY=f.clearLane(movie.y+movie.h+6,movie,reelY,blend),caption={x:x+11,y:subtitleY,w:w-22,h:43};
  // Validate dimensions against genuine 103/106 cabinet. This is the source's
  // fixed second LCD rectangle, not a newly invented crop or aspect ratio.
  const canvas=document.createElement('canvas');[canvas.width,canvas.height]=geometry.canvas;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const rx=Math.max(0,Math.floor(Math.min(movie.x,caption.x)*a+e)-2),ry=Math.max(0,Math.floor(Math.min(movie.y,caption.y)*d+j)-2);
  const rw=Math.min(canvas.width,Math.ceil(Math.max(movie.x+movie.w,caption.x+caption.w)*a+e)+2)-rx;
  const rh=Math.min(canvas.height,Math.ceil(Math.max(movie.y+movie.h,caption.y+caption.h)*d+j)+2)-ry;
  must(rw>20&&rh>20,'LCD ROI collapsed');
  const art=[];
  for(const row of f.pools.red)for(const id of [row.plate,row.gold]){
    const im=f.images.get(id);must(im&&im.complete&&im.naturalWidth&&im.naturalHeight,'missing real picture '+id);
    await im.decode();const bytes=Uint8Array.from(atob(im.src.split(',')[1]),s=>s.charCodeAt(0));
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    art.push({id,sha:digest,w:im.naturalWidth,h:im.naturalHeight});
  }
  const imageMask=document.createElement('canvas');imageMask.width=canvas.width;imageMask.height=canvas.height;
  const mc=imageMask.getContext('2d',{willReadFrequently:true});mc.setTransform(...geometry.matrix);mc.fillStyle='white';f.roundRect(mc,movie.x,movie.y,movie.w,movie.h,12);mc.fill();
  f.roundRect(mc,caption.x,caption.y,caption.w,caption.h,7);mc.fill();
  const mask=mc.getImageData(0,0,canvas.width,canvas.height).data;
  const encode=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);};
  function draw(plate,age,opts={}){
    const priorTime=g.time,previousImage=f.images.get(opts.missing),priorSpeed=g.speedMult;
    const before=JSON.stringify(f.save()),state=JSON.stringify(g),texts=[],draws=[],paths=[];
    const originalFill=ctx.fillText,originalDraw=ctx.drawImage,move=ctx.moveTo,line=ctx.lineTo;
    ctx.moveTo=function(x,y){paths.push(['M',x,y]);return move.apply(this,arguments)};ctx.lineTo=function(x,y){paths.push(['L',x,y]);return line.apply(this,arguments)};
    ctx.fillText=function(...xs){const t=this.getTransform();texts.push({args:xs,font:this.font,align:this.textAlign,baseline:this.textBaseline,style:this.fillStyle,matrix:[t.a,t.b,t.c,t.d,t.e,t.f]});return originalFill.apply(this,xs)};
    ctx.drawImage=function(...xs){draws.push({id:[...f.images,...f.lowImages].find(([,im])=>im===xs[0])?.[0]??null,args:xs.slice(1)});return originalDraw.apply(this,xs)};
    try{
      g.time=age/1000;
      if(opts.missing)f.images.delete(opts.missing);
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#101826';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.setTransform(...geometry.matrix);
      ctx.save();try{f.roundRect(ctx,movie.x,movie.y,movie.w,movie.h,12);ctx.clip();if(plate.low)f.paintLow(ctx,plate.low,movie);else f.paintImage(ctx,plate,movie);}finally{ctx.restore();}
      if(!plate.low)f.withContext(ctx,()=>{ctx.save();try{f.paintWords(plate.line,{x,w,cx:x+w/2,subtitleY,wharf:false,storyPlate:plate});}finally{ctx.restore();}});
    }finally{
      g.time=priorTime;ctx.fillText=originalFill;ctx.drawImage=originalDraw;ctx.moveTo=move;ctx.lineTo=line;
      if(opts.missing)f.images.set(opts.missing,previousImage);
      must(g.speedMult===priorSpeed&&JSON.stringify(f.save())===before&&JSON.stringify(g)===state,'fixed display changed cabinet/game/save');
    }
    const full=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let outside=0;for(let i=0;i<full.length;i+=4)if(!mask[i+3]&&(full[i]!==16||full[i+1]!==24||full[i+2]!==38||full[i+3]!==255))outside++;
    must(outside===0,'paint escaped genuine movie/caption clip: '+outside);
    const data=ctx.getImageData(rx,ry,rw,rh).data;
    let png=null;if(opts.sample){
      const image=document.createElement('canvas'),scale=Math.min(1,260/rw,260/rh);image.width=Math.round(rw*scale);image.height=Math.round(rh*scale);
      image.getContext('2d').drawImage(canvas,rx,ry,rw,rh,0,0,image.width,image.height);png=image.toDataURL('image/png').split(',')[1];
    }
    return {pixels:data,w:rw,h:rh,texts,draws,paths,outside,age,speed:g.speedMult,quiet:window.__qaRaikoR1Read().quiet,png};
  }
  const ready=id=>{const im=f.images.get(id);return !!im?.complete&&im.naturalWidth>0};
  let active=null;
  window.__qaRaikoFixed={
    start(target,kind){
      const row=f.pools.red.find(x=>x.family===target.family);must(row?.plate===target.red&&row.gold===target.gold,'actual 20-family router mismatch');
      const router=f.makeRouter(f.pools),round=router.begin(),pick=(band,ids)=>router.pick({round,band,source:'signal',ready:id=>ids.includes(id)&&ready(id)});
      if(kind==='blue'){
        const blue=router.pick({round,band:'blue',source:'dot',ready:id=>!!f.lowImages.get(id)?.complete&&f.lowImages.get(id).naturalWidth>0});
        must(blue&&!blue.promotion&&f.lowCards[blue.plate],'real blue ordinary router');
        active={plate:{low:{card:f.lowCards[blue.plate],offer:blue,color:'blue',img:f.lowImages.get(blue.plate),elapsed:1000,q:1,caption:true,round:{}}},kind,red:null};
        const proof=draw(active.plate,0);must(proof.draws[0]?.id===blue.plate&&router.painted(blue),'actual blue ordinary paint');
        return {id:blue.plate,promotion:false,red:null};
      }
      const plate=offer=>({id:offer.plate,key:offer.family,turn:1,at:0,...f.plates[offer.plate],image:f.images.get(offer.plate),grade:offer.band,offer});
      if(kind==='direct-gold'){
        const direct=pick('gold',f.pools.gold.map(x=>x.plate));must(direct&&!direct.promotion&&router.painted(direct),'direct gold router');
        active={plate:plate(direct),kind,red:null};return {id:direct.plate,promotion:false,red:null};
      }
      const red=pick('red',[row.plate,row.gold]);must(red&&red.family===row.family&&!red.promotion,'pair red offer not real');
      const redPlate=plate(red),redImage=draw(redPlate,0);must(redImage.draws[0]?.id===row.plate,'real red not actually painted');must(router.painted(red),'red router seal not committed');
      if(kind==='red-only'){active={plate:redPlate,kind,red:red.plate};return {id:red.plate,promotion:false,red:red.plate};}
      const gold=pick('gold',[row.gold]);must(gold?.promotion&&gold.family===red.family&&gold.plate===row.gold,'same-family actual gold failed');
      must(router.painted(gold)&&pick('gold',[row.gold])===null,'duplicate promotion');active={plate:plate(gold),kind,red:red.plate};
      return {id:gold.plate,promotion:true,red:red.plate};
    },
    async frame(age,sample){must(active,'fixed family not started');
      const raw=draw(active.plate,age,{sample,missing:active.kind==='missing-prior'?active.red:null});
      // Lossless transport only; the QA compares decompressed byte originals.
      const compressed=new Uint8Array(await new Response(new Blob([raw.pixels]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
      raw.rgba=encode(compressed);raw.codec='deflate';delete raw.pixels;return raw;
    }
  };
  return {art,geometry,movie,caption,roi:{x:rx,y:ry,w:rw,h:rh}};
 },geometry);
}
async function start(page,row,kind){
 return page.evaluate(({row,kind})=>window.__qaRaikoFixed.start(row,kind),{row,kind});
}
async function frame(page,age,sample){
 const v=await page.evaluate(({age,sample})=>window.__qaRaikoFixed.frame(age,sample),{age,sample});
 A.equal(v.codec,'deflate');v.bytes=zlib.inflateSync(Buffer.from(v.rgba,'base64'));delete v.rgba;A.equal(v.bytes.length,v.w*v.h*4);
 if(v.png){v.png=Buffer.from(v.png,'base64');A.ok(v.png.length>0);}
 return v;
}
function compare(a,b,{target,row,age,kind,speed,geometry}){
 A.equal(a.w,b.w);A.equal(a.h,b.h);A.equal(a.age,age);A.equal(b.age,age);A.equal(a.speed,speed);A.equal(b.speed,speed);
 A.equal(a.quiet,b.quiet);A.equal(a.quiet,kind==='quiet'||kind==='os-quiet');
 A.equal(a.outside,0);A.equal(b.outside,0);A.deepEqual(a.texts,b.texts,'same exact caption/font/position');
 A.ok(a.texts.length>0,'caption did not paint');
 let diff=0;for(let i=0;i<a.bytes.length;i+=4)if(a.bytes[i]!==b.bytes[i]||a.bytes[i+1]!==b.bytes[i+1]||a.bytes[i+2]!==b.bytes[i+2]||a.bytes[i+3]!==b.bytes[i+3])diff++;
 if(target){
    A.ok(diff>0,'visual difference absent');
    const expectedIDs=[row.red,row.gold];if(age<180){A.deepEqual(b.draws.map(x=>x.id),expectedIDs);const q=b.draws[1].args;A.ok(q[2]>0&&q[3]>0,'gold cel coverage');}
    else A.deepEqual(b.draws.map(x=>x.id),[row.gold]);
    A.deepEqual(a.draws.map(x=>x.id),[row.gold]);
    const {movie,art}=geometry,[fx,fy,dir]=row.focus,{x,y,w,h}=movie,im=art.find(v=>v.id===row.gold);
    const settle=(1-age/360)**2,zoom=1+.066*settle,k=Math.max(w/im.w,h/im.h),dw=im.w*k,dh=im.h*k;
    const expected=[x+(w-dw)/2-dw*(zoom-1)*fx,y+(h-dh)/2-dh*(zoom-1)*fy,dw*zoom,dh*zoom];
    const almost=(a,b)=>Math.abs(a-b)<=1e-7;
    A.ok(b.draws.at(-1).args.every((v,i)=>almost(v,expected[i])),'real gold pivot/zoom incorrect');
    if(age<180){
      const u=age/180,ease=1-(1-u)**3,near=dir>0?fx:1-fx,start=Math.max(.55,near+.13),edge=start+(1.11-start)*ease,X=n=>x+(dir>0?n:1-n)*w;
      const clip=[['M',X(0),y],['L',X(edge-.065),y],['L',X(edge+.035),y+h*.52],['L',X(edge-.028),y+h],['L',X(0),y+h]];
      A.ok(b.paths.some((_,i)=>clip.every((q,j)=>{const r=b.paths[i+j];return r&&r[0]===q[0]&&almost(r[1],q[1])&&almost(r[2],q[2])})),'real directional wipe path does not match focus/mirror');
    }
 }else {A.equal(diff,0,'outside transition changed');A.deepEqual(a.draws,b.draws);A.deepEqual(a.paths,b.paths);}
 return {age,oldSHA256:sha(a.bytes),nextSHA256:sha(b.bytes),diffPixels:diff,pixels:a.w*a.h,oldDraws:a.draws,newDraws:b.draws,oldPaths:a.paths,newPaths:b.paths,caption:a.texts,clipOutsidePixels:0,speed,quiet:a.quiet};
}
module.exports={ages,initFixed,start,frame,compare};
