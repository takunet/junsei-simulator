'use strict';
const A=require('node:assert/strict'),F=require('./fixed.cjs'),N=require('./natural.cjs'),M=require('./fixed-cases.json');
const H=require('./r6-lib.cjs');
async function group(browser,host,builds,W,index){
 A.ok(Number.isInteger(index)&&index>=0&&index<M.groups.length);
 const g=M.groups[index],tag='fixed-'+index+'-'+g.width+'-'+g.form+'-'+g.speed,contexts={},geom={},rows=[];
 const row=M.families[index];A.ok(row);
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
  const conditions=['promotion','red-only','direct-gold','missing-prior','quiet'];
  for(const kind of conditions){
   if(kind==='quiet')for(const r of Object.values(contexts))await N.flash(r,'mild');
   const starts={};
   for(const side of ['old','next'])starts[side]=await F.start(contexts[side].page,row,kind);
   A.deepEqual(starts.old,starts.next);
   const ages=kind==='promotion'?F.ages:[0,220,400];
   for(const age of ages){
    const sample=kind==='promotion'&&[0,220,400].includes(age);
    const o=await F.frame(contexts.old.page,age,sample),n=await F.frame(contexts.next.page,age,sample);
    const compare=F.compare(o,n,{target:kind==='promotion'&&age<360,row,age,kind,speed:g.speed,geometry:geom.next});
    let images=null;if(sample)images={old:W.save(tag+'-'+row.family+'-'+age+'-old.png',o.png,{image:true}),next:W.save(tag+'-'+row.family+'-'+age+'-next.png',n.png,{image:true})};
    rows.push({kind,family:row.family,age,compare,images});
   }
  }
  for(const r of Object.values(contexts))r.assertClean();
  return {tag,status:'PASS',scope:'isolated original 20-story fixture representative only; not natural, freight-only or full prior 240 pairs',group:g,row,framePairs:rows.length,raw:W.raw(tag,{g,row,rows,geometry:geom})};
 }catch(e){W.raw(tag+'-NG',{error:String(e),rows,geom,contexts:Object.fromEntries(Object.entries(contexts).map(([k,r])=>[k,{geometry:r.geometry,pageErrors:r.errors,foreign:r.foreign,blocked:r.blocked}]))});throw e;}finally{await Promise.all(Object.values(contexts).map(r=>r.context.close().catch(()=>{})));}
}
module.exports={group};
