'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),P=require('./collector-r7.cjs');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
function stats(x){A.equal(x.length,90);A.ok(x.every(v=>Number.isFinite(v)&&v>0));const a=x.slice().sort((a,b)=>a-b),sum=x.reduce((s,v)=>s+v,0);return {frames:x.length,fps:90000/sum,meanMs:sum/90,p95Ms:a[Math.ceil(a.length*.95)-1],p99Ms:a[Math.ceil(a.length*.99)-1],maxMs:a.at(-1),over33ms:x.filter(v=>v>33.34).length,over50ms:x.filter(v=>v>50).length,intervalsMs:x};}
async function raf(page){
 const raw=await page.evaluate(async()=>{
   if(document.hidden||!window.__JUN_CORE?.sfx.seated||window.__qaR8Fixture?.state().phase!=='idle')throw Error('visible real idle seat required');
   const capture=async()=>{let last=null,seen=[],warm=0;while(seen.length<90){const t=await new Promise(resolve=>requestAnimationFrame(resolve));if(last!==null&&warm>=20)seen.push(t-last);last=t;warm++;}return seen;};
   const a=await capture(),b=await capture();if(window.__qaR8Fixture?.state().phase!=='idle')throw Error('fixed performance scene changed');return {a,b,visibility:document.visibilityState,seat:window.__JUN_PACHI_MACHINE?.no,source:'natural requestAnimationFrame on visible real seated idle game; not detached fixture or simulated clock'};
 });
 A.equal(raw.visibility,'visible');A.ok(raw.seat===103||raw.seat===106);
 return {...raw,a:stats(raw.a),b:stats(raw.b)};
}
async function compare(page,root,old,next){
 A.equal(old.side,'old');A.equal(next.side,'next');A.equal(old.speed,3);A.equal(next.speed,3);
 A.deepEqual(old.moviePixels,next.moviePixels);A.deepEqual(old.geometry.movie,next.geometry.movie);A.deepEqual(old.geometry.matrix,next.geometry.matrix);
 A.equal(old.rows.length,9);A.equal(next.rows.length,9);
 const rows=[];
 for(let i=0;i<9;i++){
   const a=old.rows[i],b=next.rows[i];A.equal(a.id,b.id);A.equal(a.assets.baseSHA,b.oldBaseSHA);A.ok(a.assets.baseSHA!==b.assets.baseSHA);A.deepEqual(a.assets.baseDimensions,[260,297]);A.deepEqual(b.assets.baseDimensions,[520,594]);A.equal(a.assets.followSHA,b.assets.followSHA);A.deepEqual(a.assets.followDimensions,b.assets.followDimensions);
   A.equal(a.readingMs,b.readingMs);A.equal(a.line,b.line);A.deepEqual(a.frames.map(f=>f.caption),b.frames.map(f=>f.caption));
   const inputs=[];
   for(let j=0;j<3;j++){const af=a.frames[j],bf=b.frames[j];A.equal(af.age,bf.age);const images=[af,bf].map(f=>{const file=path.join(root,f.image.name),data=fs.readFileSync(file);A.equal(sha(data),f.image.sha256);A.equal(data.length,f.image.bytes);const v=P.verifyPNG(data);return {base64:data.toString('base64'),w:v.width,h:v.height,sha:f.image.sha256};});inputs.push({age:af.age,old:images[0],next:images[1]});}
   // Decode the *recorded actual* Canvas PNGs in the next browser context.
   // No images, screenshots or pixel hashes from the high-resolution master are substituted.
   const pixels=await page.evaluate(async inputs=>{
      const dec=async s=>{const im=new Image();im.src='data:image/png;base64,'+s.base64;await im.decode();if(im.naturalWidth!==s.w||im.naturalHeight!==s.h)throw Error('raw PNG dimensions');
       const c=document.createElement('canvas');c.width=s.w;c.height=s.h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,s.w,s.h).data;};
      const out=[];for(const q of inputs){if(q.old.w!==q.next.w||q.old.h!==q.next.h)throw Error('ROI dimensions');const a=await dec(q.old),b=await dec(q.next),n=q.old.w*q.old.h;let diff=0,mae=0;for(let i=0;i<a.length;i+=4){let v=0;for(let k=0;k<3;k++){const z=Math.abs(a[i+k]-b[i+k]);mae+=z;v=Math.max(v,z);}if(v||a[i+3]!==b[i+3])diff++;}out.push({age:q.age,pixels:n,different:diff,mae:mae/(n*3),oldPNG:q.old.sha,newPNG:q.next.sha});}return out;
   },inputs);
   A.equal(pixels.length,3);A.ok(pixels[0].different>Math.max(100,pixels[0].pixels*.01),'new first actual pixels did not change '+a.id);
   A.ok(pixels[1].different>Math.max(100,pixels[1].pixels*.01),'actual transition did not change '+a.id);
   A.equal(pixels[2].different,0,'unchanged second real pixels differ '+a.id);
   rows.push({id:a.id,readMs:a.readingMs,line:a.line,assetOld:a.assets,assetNext:b.assets,decodeReadyOldMs:a.decodeReadyMs,decodeReadyNextMs:b.decodeReadyMs,paintOldMs:a.frames.map(f=>f.paintReadbackMs),paintNextMs:b.frames.map(f=>f.paintReadbackMs),pixels});
 }
 const lhs=old.performance,rhs=next.performance;A.ok(lhs&&rhs&&lhs.seat===rhs.seat);
 const oldFPS=(lhs.a.fps+lhs.b.fps)/2,newFPS=(rhs.a.fps+rhs.b.fps)/2;
 const oldP95=Math.max(lhs.a.p95Ms,lhs.b.p95Ms),newP95=Math.max(rhs.a.p95Ms,rhs.b.p95Ms);
 // Explicit target and baseline admissibility: a noisy/underperforming old host
 // cannot certify a product performance regression or a pass. Preserve raw values.
 const baselineQualified=oldFPS>=30&&oldP95<=40;
 const measuredNextTarget=newFPS>=30;
 const relative=newFPS>=oldFPS*.85&&newP95<=Math.max(40,oldP95*1.20+2);
 const performance={oldFPS,newFPS,oldP95,newP95,baselineQualified,measuredNextTarget,relative,scope:'same browser job, two real 90-frame visible idle windows per side; no claim of phone hardware'};
 return {status:'NINE_MATCHED_NATIVE_PIXEL_PASS',rows,performance,performanceResult:baselineQualified?(measuredNextTarget&&relative?'PASS':'NG'):'BASELINE_UNQUALIFIED',unchangedSecond9:true,firstDifferent9:true,subtitlesExact:true};
}
module.exports={raf,stats,compare};
