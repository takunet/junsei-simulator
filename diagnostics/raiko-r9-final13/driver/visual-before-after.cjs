'use strict';
// Additional before/after gate for the intentionally fixed compositor.
// Strict corrected-old versus corrected-R9 whole-frame gate is still pair-r9.compare.
const A=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),P=require('./collector-r7.cjs');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
function framePNG(root,f){const b=fs.readFileSync(p.join(root,f.image.name));A.equal(b.length,f.image.bytes);A.equal(sha(b),f.image.sha256);const v=P.verifyPNG(b);return {base64:b.toString('base64'),w:v.width,h:v.height,sha:f.image.sha256};}
async function compare(page,root,original,correctedOld){
 A.equal(original.side,'old');A.equal(correctedOld.side,'old');A.equal(original.speed,3);A.equal(correctedOld.speed,3);A.deepEqual(original.moviePixels,correctedOld.moviePixels);
 A.deepEqual(original.geometry.movie,correctedOld.geometry.movie);A.deepEqual(original.geometry.matrix,correctedOld.geometry.matrix);
 A.equal(original.rows.length,9);A.equal(correctedOld.rows.length,9);
 const rows=[],failures=[];
 for(let i=0;i<9;i++){
  const a=original.rows[i],b=correctedOld.rows[i];A.equal(a.id,b.id);A.deepEqual(a.assets,b.assets);
  A.deepEqual(a.assets.baseDimensions,[260,297]);A.deepEqual(a.assets.followDimensions,[520,594]);
  A.equal(a.readingMs,b.readingMs);A.equal(a.line,b.line);A.deepEqual(a.frames.map(f=>f.caption),b.frames.map(f=>f.caption));
  const inputs=[];
  for(let j=0;j<3;j++){
   const x=a.frames[j],y=b.frames[j];A.equal(x.age,y.age);
   if(j<2)A.deepEqual(x.draws,y.draws);
   else{A.equal(x.age,260);A.equal(x.draws.length,2);A.equal(y.draws.length,1);A.deepEqual(x.draws[1],y.draws[0]);A.equal(y.draws[0].id,'follow');A.equal(y.draws[0].alpha,1);}
   inputs.push({age:x.age,before:framePNG(root,x),after:framePNG(root,y)});
  }
  const pixels=await page.evaluate(async inputs=>{
   async function rgba(x){const im=new Image();im.src='data:image/png;base64,'+x.base64;await im.decode();if(im.naturalWidth!==x.w||im.naturalHeight!==x.h)throw Error('actual PNG dimensions');const c=document.createElement('canvas');c.width=x.w;c.height=x.h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,x.w,x.h).data;}
   const out=[];
   for(const q of inputs){
    if(q.before.w!==q.after.w||q.before.h!==q.after.h)throw Error('before/after ROI dimensions');
    const a=await rgba(q.before),b=await rgba(q.after),w=q.before.w,h=q.before.h;
    let different=0,interiorDifferent=0,top=0,bottom=0,left=0,right=0,mae=0,maxDelta=0;
    for(let i=0;i<a.length;i+=4){
     let changed=false;for(let k=0;k<4;k++){const v=Math.abs(a[i+k]-b[i+k]);if(k<3)mae+=v;maxDelta=Math.max(maxDelta,v);if(v)changed=true;}
     if(!changed)continue;
     different++;const cell=i/4,x=cell%w,y=Math.floor(cell/w);
     if(y===0)top++;else if(y===h-1)bottom++;else if(x===0)left++;else if(x===w-1)right++;else interiorDifferent++;
    }
    out.push({age:q.age,width:w,height:h,different,interiorDifferent,top,bottom,left,right,mae:mae/(w*h*3),maxDelta,beforePNG:q.before.sha,afterPNG:q.after.sha});
   }
   return out;
  },inputs);
  if(pixels[0].different!==0||pixels[1].different!==0)failures.push({id:a.id,reason:'original first/partial full-frame changed',counts:[pixels[0].different,pixels[1].different]});
  if(pixels[2].interiorDifferent!==0)failures.push({id:a.id,reason:'intended edge-only correction changed the image interior',count:pixels[2].interiorDifferent});
  rows.push({id:a.id,assetsSame:true,captionExact:true,readMs:a.readingMs,exactDrawSemantics:true,pixels});
 }
 const lhs=original.performance,rhs=correctedOld.performance;A.ok(lhs&&rhs&&lhs.seat===rhs.seat);
 const oldFPS=(lhs.a.fps+lhs.b.fps)/2,newFPS=(rhs.a.fps+rhs.b.fps)/2,oldP95=Math.max(lhs.a.p95Ms,lhs.b.p95Ms),newP95=Math.max(rhs.a.p95Ms,rhs.b.p95Ms);
 const baselineQualified=oldFPS>=30&&oldP95<=40,measuredNextTarget=newFPS>=30,relative=newFPS>=oldFPS*.85&&newP95<=Math.max(40,oldP95*1.20+2);
 if(!(baselineQualified&&measuredNextTarget&&relative))failures.push({reason:'original to corrected old performance not qualified',baselineQualified,measuredNextTarget,relative});
 return {status:failures.length?'ORIGINAL_TO_CORRECTED_OLD_NG':'ORIGINAL_TO_CORRECTED_OLD_PASS',scope:'intentional compositor change, original catalog unchanged; full-frame 0 required for first/mid; second interior 0 with intended perimeter changes documented; NOT the corrected old/R9 whole second gate',rows,failures,performance:{oldFPS,newFPS,oldP95,newP95,baselineQualified,measuredNextTarget,relative},firstAndPartialExact:rows.every(v=>v.pixels[0].different===0&&v.pixels[1].different===0),secondInteriorExact:rows.every(v=>v.pixels[2].interiorDifferent===0)};
}
module.exports={compare};
