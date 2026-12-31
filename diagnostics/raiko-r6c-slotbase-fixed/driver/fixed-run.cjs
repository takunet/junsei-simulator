'use strict';
const A=require('node:assert/strict'),F=require('./fixed.cjs'),N=require('./natural.cjs'),M=require('./fixed-cases.json'),P=require('./prior-representatives.json');
const H=require('./r6-lib.cjs');
A.equal(P.sourceProofSHA,'8e180f3562588e484303e4e86f1bbc43eda213f1f72d828bfca8d2f0a4e9ac09');A.equal(P.counts.fixedPairs,240);A.equal(P.counts.fixedFramePairs,1680);
A.equal(P.fixedRepresentative.length,12);A.equal(P.negativeRepresentative.length,7);
async function group(browser,host,builds,W,index){
 A.ok(Number.isInteger(index)&&index>=0&&index<M.groups.length);
 const g=M.groups[index],tag='fixed-'+index+'-'+g.width+'-'+g.form+'-'+g.speed,contexts={},geom={},rows=[];
 const oldTag=[g.width,g.form,g.speed+'x'].join('-');
 const prior=P.fixedRepresentative.find(x=>x.tag===oldTag);A.ok(prior&&prior.row==='RK037');
 const row=M.families.find(x=>x.family===prior.row);A.ok(row);
 const negativeFull=oldTag==='390-web-1x';
 const priorNegative=Object.fromEntries(P.negativeRepresentative.map(x=>[x.kind,x]));
 function exactPrior(comp,record,age){
   const f=record.frames.find(x=>x.age===age);A.ok(f);
   A.equal(comp.oldSHA256,f.oldSHA256,'old actual representative frame differs');
   A.equal(comp.nextSHA256,f.nextSHA256,'new actual representative frame differs from retained R4');
   A.equal(comp.diffPixels,f.diffPixels);A.equal(comp.quiet,f.quiet);
   return true;
 }
 try{
  for(const side of ['old','next']){
   const r=await H.open(browser,host,builds,side,'fixed',g.form,g.width,g.machine,{seed:true,geometry:true});contexts[side]=r;
   if((await r.page.locator('#speedBtn').innerText()).trim()!==g.speed+'x')await r.click('#speedBtn');
   A.equal((await r.page.locator('#speedBtn').innerText()).trim(),g.speed+'x');
   await r.page.waitForFunction(()=>!!window.__qaLastGeometry,null,{timeout:15000});
   const geometry=await r.page.evaluate(()=>window.__qaLastGeometry);
   geom[side]=await F.initFixed(r.page,geometry);
   const art=Object.fromEntries(geom[side].art.map(x=>[x.id,x.sha]));
   for(const family of M.families){A.equal(art[family.red],family.redArtSHA);A.equal(art[family.gold],family.goldArtSHA);}
  }
  A.deepEqual(geom.old,geom.next,'fixed real canvas geometry and cels must match');
  A.deepEqual(geom.next.roi,prior.geometry,'retained representative ROI differs');
  const kinds=negativeFull?['target','blue','red-only','direct-gold','missing-prior','early','quiet','os-quiet']:['target','red-only','direct-gold','missing-prior','quiet'];
  for(const kind of kinds){
   if(kind==='quiet')for(const r of Object.values(contexts))await N.flash(r,'mild');
   if(kind==='os-quiet')for(const r of Object.values(contexts)){
    await N.flash(r,'max');await r.page.emulateMedia({reducedMotion:'reduce'});
    await r.page.waitForFunction(()=>window.__qaRaikoR1Read().quiet,null,{timeout:5000});
   }
   const starts={};
   for(const side of ['old','next'])starts[side]=await F.start(contexts[side].page,row,kind);
   A.deepEqual(starts.old,starts.next);
   const oldProof=kind==='target'?prior:negativeFull?priorNegative[kind]:null;
   if(oldProof)A.deepEqual(starts.old,oldProof.contract,'representative router id or grade changed');
   const ages=kind==='early'?[-1]:kind==='target'||negativeFull?F.ages:[0,220,400];
   for(const age of ages){
    const sample=kind==='target'&&[0,220,400].includes(age)||negativeFull&&kind!=='target'&&age===0;
    // The image is taken on the very same fixture paint as the raw RGBA.
    // Save representative frames before checking; preserve unsampled NG
    // frames before rethrowing. No extra draw or change to acceptance.
    const o=await F.frame(contexts.old.page,age,true),n=await F.frame(contexts.next.page,age,true);
    const actualRow={kind,family:row.family,age,priorExact:false};rows.push(actualRow);
    const saveImages=()=>{
      actualRow.images=actualRow.images||{};
      for(const [side,frame] of [['old',o],['next',n]])if(!actualRow.images[side])
        actualRow.images[side]=W.save(tag+'-'+row.family+'-'+kind+'-'+age+'-'+side+'.png',frame.png,{image:true});
    };
    try{
      if(sample)saveImages();
      const compare=F.compare(o,n,{target:kind==='target'&&age<360,row,age,kind,speed:g.speed,geometry:geom.next});
      actualRow.compare=compare;
      if(oldProof)actualRow.priorExact=exactPrior(compare,oldProof,age);
    }catch(err){
      actualRow.failure=String(err);
      try{saveImages();}catch(captureErr){actualRow.imageCaptureFailure=String(captureErr);}
      throw err;
    }
   }
  }
  for(const r of Object.values(contexts))r.assertClean();
  const target=rows.filter(r=>r.kind==='target');A.equal(target.length,7);A.ok(target.every(r=>r.priorExact));
  const neg=rows.filter(r=>r.kind!=='target');A.equal(neg.length,negativeFull?43:12);A.ok(neg.every(r=>r.compare.diffPixels===0));
  if(negativeFull)A.ok(neg.every(r=>r.priorExact));
  return {tag,status:'PASS',scope:'latest actual real seated fixture, same RK037 previous representative pair, not natural or all20 live promotion',group:g,row,framePairs:rows.length,targetPairs:target.length,negativePairs:neg.length,priorExactPairs:rows.filter(r=>r.priorExact).length,raw:W.raw(tag,{g,row,rows,geometry:geom,priorSourceSHA:P.sourceProofSHA})};
 }catch(e){W.raw(tag+'-NG',{error:String(e),rows,geom,contexts:Object.fromEntries(Object.entries(contexts).map(([k,r])=>[k,{geometry:r.geometry,pageErrors:r.errors,foreign:r.foreign,blocked:r.blocked}]))});throw e;}finally{await Promise.all(Object.values(contexts).map(r=>r.context.close().catch(()=>{})));}
}
module.exports={group};
