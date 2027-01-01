'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto');
const G=require('./v5.cjs'),PNG=require('./collector-r7.cjs'),{expectedPose}=require('./probe-r10.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function run(r,E,W,side,tag){
 A.ok(['old','next'].includes(side));const p=r.page;
 if((await p.locator('#speedBtn').innerText()).trim()!=='3x')await r.click('#speedBtn');
 A.equal((await p.locator('#speedBtn').innerText()).trim(),'3x');
 const before=await G.snap(p);
 await p.waitForFunction(()=>window.__qaR10Fixed&&window.__qaR10LiveGeometry&&window.__qaR10Fixed.state().phase==='idle',null,{timeout:20000});
 const data=await p.evaluate(async()=>{
  const f=window.__qaR10Fixed,g=window.__qaR10LiveGeometry,must=(a,b)=>{if(!a)throw Error(b)};
  must(await f.ready()===true,'real embedded cast atlas failed');must(f.state().seated&&!f.state().quiet&&f.state().phase==='idle'&&f.state().speed===3,'real seat 3x idle geometry');
  const geom=g,m=geom.matrix;must(m[0]>0&&m[3]>0&&Math.abs(m[1])<1e-6&&Math.abs(m[2])<1e-6&&!geom.tuck,'exact idle geometry');
  const w=geom.movie.w,h=geom.movie.h+66,W=Math.round(w*m[0]),H=Math.round(h*m[3]);must(W>100&&H>50,'reach film geometry');
  const targets=[];for(const type of ['normal_long','battle','mash'])for(let n=100;n<104;n++){const z=f.makeFrame(n,type,0,'blue');must(z.frame,'actual detached director missing');if(!targets.some(q=>q.story===z.frame.story))targets.push({n,type,story:z.frame.story});}
  must(targets.length===4,'four distinct real director stories');const pre=f.state(),rows=[];
  const render=(frame,view)=>{
   const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d',{willReadFrequently:true});c.setTransform(W/w,0,0,H/h,0,0);
   const x=f.paint(c,frame,view,w,h);must(x.painted,'no native cast paint');return {base:x.base,pose:x.pose,png:cv.toDataURL('image/png').slice(22),frame:{id:frame.id,story:frame.story,stage:frame.stage,tier:frame.tier,beat:frame.beat,verdict:frame.verdict,motion:frame.motion,duration:frame.duration,elapsed:frame.elapsed,beatElapsed:frame.beatElapsed,text:frame.text},view};
  };
  for(const t of targets){
   const view={live:true,quiet:false,tail:false,stopped:false,rush:false,blocked:false,phase:'reach',turn:t.n,sides:true,visualDuration:560};
   const frames=[];for(const age of [0,70,140,330,520]){const z=f.makeFrame(t.n,t.type,age,'blue');must(z.plan.duration===560&&z.frame.story===t.story&&z.frame.tier==='normal'&&z.frame.beat==='intro','actual normal director schema');frames.push({age,...render(z.frame,view)});}
   const negatives=[];for(const color of ['red','gold']){const z=f.makeFrame(t.n,t.type,140,color);must(z.frame.tier!=='normal','non-target must be non-normal');negatives.push({color,...render(z.frame,view)});}
   const f0=f.makeFrame(t.n,t.type,140,'blue').frame;
   const blocked=[];for(const [label,v]of [['quiet',{quiet:true}],['stopped',{stopped:true}],['rush',{rush:true}],['tail',{tail:true}],['no-real-reach',{phase:'spinning'}],['not-seated',{live:false}],['digits-not-stopped',{sides:false}],['blocked',{blocked:true}],['wrong-turn',{turn:t.n+1}]]){
    const x=render(f0,{...view,...v});must(JSON.stringify(x.base)===JSON.stringify(x.pose),'non-target camera changed '+label);delete x.png;blocked.push({label,base:x.base,pose:x.pose});
   }
   rows.push({target:t,frames,negatives,blocked});
  }
  must(JSON.stringify(f.state())===JSON.stringify(pre),'detached fixed draw changed active game, save, or speed');
  return {rows,geometry:geom,moviePixels:[W,H],logical:[w,h],speed:3,detached:true};
 });
 A.equal(data.rows.length,4);A.equal(data.detached,true);
 for(const row of data.rows){
  A.equal(row.frames.length,5);A.equal(row.negatives.length,2);A.equal(row.blocked.length,9);
  for(const f of [...row.frames,...row.negatives]){
   const exp=side==='old'?f.base:expectedPose(f.frame,f.base,f.view);
   A.deepEqual(f.pose,exp,'actual native pose vs independently calculated law');const b=Buffer.from(f.png,'base64');A.equal(b.toString('base64'),f.png);
   const dims=PNG.verifyPNG(b);A.deepEqual([dims.width,dims.height],data.moviePixels);f.image=W.save(tag+'-'+row.target.story+'-'+(f.age??f.color)+'.png',b,{image:true});delete f.png;
  }
 }
 const after=await G.snap(p);A.deepEqual(E.validate(after),E.validate(before));
 for(const k of ['walletYen','sandCreditYen','balls','totalSpins','totalNormalSpins','totalBallsShot','totalBallsWon','clockMin','lifeSavings','cashLedger','junTradeLinkV1','settings'])A.deepEqual(after[k],before[k],k);
 return {...data,side,status:'FIXED_ACTUAL_NATIVE_4_STORIES',economyUntouched:true};
}
async function compare(page,root,old,next){
 A.equal(old.side,'old');A.equal(next.side,'next');A.deepEqual(old.moviePixels,next.moviePixels);A.deepEqual(old.logical,next.logical);
 const rows=[];
 for(let i=0;i<4;i++){
  const a=old.rows[i],b=next.rows[i];A.deepEqual(a.target,b.target);
  const paired=[...a.frames.map((x,j)=>[x,b.frames[j]]),...a.negatives.map((x,j)=>[x,b.negatives[j]])];
  const inputs=paired.map(([x,y])=>{A.deepEqual(x.frame,y.frame);A.deepEqual(x.base,y.base);const read=z=>{const q=fs.readFileSync(P.join(root,z.image.name));A.equal(q.length,z.image.bytes);A.equal(sha(q),z.image.sha256);return q.toString('base64')};return {age:x.age??null,color:x.color??null,a:read(x),b:read(y)};});
  const px=await page.evaluate(async xs=>{
   const decode=async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const cv=document.createElement('canvas');cv.width=i.naturalWidth;cv.height=i.naturalHeight;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(i,0,0);return {w:cv.width,h:cv.height,p:c.getImageData(0,0,cv.width,cv.height).data};};
   const out=[];for(const x of xs){const a=await decode(x.a),b=await decode(x.b);if(a.w!==b.w||a.h!==b.h)throw Error('native geometry');let different=0;for(let i=0;i<a.p.length;i+=4)if(a.p[i]!==b.p[i]||a.p[i+1]!==b.p[i+1]||a.p[i+2]!==b.p[i+2]||a.p[i+3]!==b.p[i+3])different++;out.push({age:x.age,color:x.color,different,pixels:a.w*a.h});}return out;
  },inputs);
  for(const x of px){if(x.color||x.age===520)A.equal(x.different,0,'non-target or returned full frame changed');else A.ok(x.different>Math.max(100,x.pixels*.02),'candidate early image not visibly different');}
  rows.push({target:a.target,frames:px});
 }
 return {status:'FIXED_NATIVE_R10_FOUR_STORIES_PASS',rows,fullFrame520Zero4:true,nonNormalFullFrameZero8:true,earlyChanged16:true,notNatural:true};
}
module.exports={run,compare};
