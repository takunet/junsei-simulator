'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict');
function extract(src){const a=src.indexOf('  function printSlotSymbol('),b=src.indexOf('  // =========================================================\n  // 1. 🍒 REAL-SPEC PACHISLOT');A.ok(a>=0&&b>a);return src.slice(a,b);}
async function compare(browser,old,next,out){
 const ctx=await browser.newContext({offline:true,serviceWorkers:'block'}),p=await ctx.newPage(),result=[];
 try{for(const scale of [2,3])for(let n=0;n<8;n++){
  const r=await p.evaluate(({old,next,scale,n})=>{
   const render=src=>{const can=document.createElement('canvas');can.width=330*scale;can.height=126*scale;can.getContext('2d').scale(scale,scale);const d=new Function(src+'\nreturn createSlotDrums;')()(can,['7️⃣','🔔','🍉','🍒','🍇','👑','🔨'],scale);
    const pos=[n%7,(n+1)%7,(n+2)%7],q=n===7;d.snap(pos);if(q)d.spin();d.draw({reelPos:pos,spinning:[q,q,q],blackoutStep:0,lit:false,rainbow:false,quiet:q,sparks:[],winFlash:0,dt:1/60,cue:null});return {can,raw:can.getContext('2d').getImageData(0,0,can.width,can.height).data,labels:can.getAttribute('aria-label')};};
   const a=render(old),b=render(next);const w=a.can.width,h=a.can.height;let all=0,outer=0,lightA=0,lightB=0,warmA=0,warmB=0,N=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,xf=x/scale,yf=y/scale,inner=yf>=9&&yf<117&&[14,118,222].some(i=>xf>=i&&xf<i+94);
    const diff=[0,1,2,3].some(o=>a.raw[k+o]!==b.raw[k+o]);if(diff){all++;if(!inner)outer++;}
    if(inner&&yf>22&&yf<104&&[14,118,222].some(i=>xf>=i+6&&xf<i+11)){N++;lightA+=(a.raw[k]+a.raw[k+1]+a.raw[k+2])/3;lightB+=(b.raw[k]+b.raw[k+1]+b.raw[k+2])/3;warmA+=a.raw[k]-a.raw[k+2];warmB+=b.raw[k]-b.raw[k+2];}
   }
   return {all,outer,lightA:lightA/N,lightB:lightB/N,warmA:warmA/N,warmB:warmB/N,labels:[a.labels,b.labels],png:[a.can.toDataURL(),b.can.toDataURL()]};
  },{old:extract(old),next:extract(next),scale,n});A.equal(r.labels[0],r.labels[1]);A.equal(r.outer,0);const png=r.png;delete r.png;const pngSHA=png.map(x=>require('node:crypto').createHash('sha256').update(Buffer.from(x.split(',')[1],'base64')).digest('hex'));
  for(let i=0;i<2;i++)fs.writeFileSync(P.join(out,'fixed-'+scale+'-'+n+'-'+i+'.png'),Buffer.from(png[i].split(',')[1],'base64'),{flag:'wx'});
  result.push({scale,n,...r,pngSHA,dimensions:[330*scale,126*scale],pass:n===7?r.all===0:r.all>0});
 }}finally{await ctx.close()}return result;
}
module.exports={compare};