'use strict';
// R11 native fixed observation. No live game ticket, RNG, voice or game clock
// changes. Natural tests never expose this detached player/Canvas fixture.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto');
const G=require('./v5.cjs'),PNG=require('./collector-r7.cjs'),{expectedPose}=require('./probe-r10.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),canon=x=>JSON.parse(JSON.stringify(x));
const targets=[{story:'beacon',n:100,type:'normal_long'},{story:'signal',n:100,type:'kyuin_instant'},{story:'echo',n:101,type:'heartbeat'},{story:'bridge',n:101,type:'normal_long'},{story:'rival',n:100,type:'battle'},{story:'freight',n:101,type:'battle'}];
const ages=[0,70,140,265,330,480,520],negativeLabels=['quiet','stopped','rush','tail','no-real-reach','not-seated','digits-not-stopped','blocked','wrong-turn'];
async function run(r,E,W,side,tag){
 A.ok(['old','next'].includes(side));const p=r.page;
 if((await p.locator('#speedBtn').innerText()).trim()!=='3x')await r.click('#speedBtn');A.equal((await p.locator('#speedBtn').innerText()).trim(),'3x');
 const before=await G.snap(p);await p.waitForFunction(()=>window.__qaR10Fixed&&window.__qaR10LiveGeometry&&window.__qaR10Fixed.state().phase==='idle',null,{timeout:20000});
 const data=await p.evaluate(async ({targets,ages})=>{
  const f=window.__qaR10Fixed,g=window.__qaR10LiveGeometry,must=(a,b)=>{if(!a)throw Error(b)};
  must(await f.ready()===true,'real embedded cast atlas failed');must(f.state().seated&&!f.state().quiet&&f.state().phase==='idle'&&f.state().speed===3,'real seat 3x idle geometry');
  must(!!crypto.subtle,'native SHA unavailable');const geom=g,m=geom.matrix;must(m[0]>0&&m[3]>0&&Math.abs(m[1])<1e-6&&Math.abs(m[2])<1e-6&&!geom.tuck,'exact idle geometry');
  const w=geom.movie.w,h=geom.movie.h+66,W=Math.round(w*m[0]),H=Math.round(h*m[3]);must(W>100&&H>50,'native reach film geometry');
  const setup=()=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;return cv;};const pre=f.state(),rows=[],pending=[];
  const render=(z,view,cv=setup(),png=true)=>{
   const frame=z.frame,c=cv.getContext('2d',{willReadFrequently:true});c.setTransform(W/w,0,0,H/h,0,0);const x=f.paint(c,frame,view,w,h);must(x.painted,'no native cast paint');
   const e=z.plan.events.filter(a=>a.at<=frame.elapsed).at(-1);must(e&&e.actor===frame.actor&&e.opponent===frame.opponent&&e.voice===frame.voice&&e.text===frame.text&&e.kind===frame.beat,'detached role/voice/text diverged from real director event');
   const row={base:x.base,pose:x.pose,frame:{id:frame.id,story:frame.story,stage:frame.stage,tier:frame.tier,beat:frame.beat,verdict:frame.verdict,motion:frame.motion,duration:frame.duration,elapsed:frame.elapsed,beatElapsed:frame.beatElapsed,text:frame.text,actor:frame.actor,opponent:frame.opponent,screenRight:frame.screenRight,voice:frame.voice,gimmick:frame.gimmick,quiet:frame.quiet},view,planEvents:z.plan.events,roleSync:true};
   if(png)row.png=cv.toDataURL('image/png').slice(22);const pix=c.getImageData(0,0,cv.width,cv.height).data;
   pending.push(crypto.subtle.digest('SHA-256',pix).then(b=>{row.rgbaSHA=Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');}));return row;
  };
  for(const t of targets){const view={live:true,quiet:false,tail:false,stopped:false,rush:false,blocked:false,phase:'reach',turn:t.n,sides:true,visualDuration:560};const frames=[];
   for(const age of ages){const z=f.makeFrame(t.n,t.type,age,'blue');must(z.plan.duration===560&&z.frame.story===t.story&&z.frame.tier==='normal'&&z.frame.beat==='intro','actual normal director schema');const x=render(z,view);x.age=age;frames.push(x);}
   const negatives=[];for(const color of ['red','gold']){const z=f.makeFrame(t.n,t.type,330,color);must(z.frame.tier!=='normal','non-target must be non-normal');const x=render(z,view);x.color=color;negatives.push(x);}
   const q=f.makeFrame(t.n,t.type,140,'blue',true);must(q.frame.quiet===true,'quiet detached director');const quiet=render(q,{...view,quiet:true});quiet.color='quiet';negatives.push(quiet);
   const z=f.makeFrame(t.n,t.type,140,'blue'),blocked=[];for(const [label,v]of [['quiet',{quiet:true}],['stopped',{stopped:true}],['rush',{rush:true}],['tail',{tail:true}],['no-real-reach',{phase:'spinning'}],['not-seated',{live:false}],['digits-not-stopped',{sides:false}],['blocked',{blocked:true}],['wrong-turn',{turn:t.n+1}]]){const x=render(z,{...view,...v},setup(),false);must(JSON.stringify(x.base)===JSON.stringify(x.pose),'non-target camera changed '+label);x.label=label;blocked.push(x);}
   const cache=[];for(const step of [16,33]){const cv=setup();let samples=[];for(let age=0;age<560;age+=step){const z=f.makeFrame(t.n,t.type,age,'blue');if(age>=520){const x=render(z,view,cv,false);x.age=age;samples.push(x);} // same row receives its native asynchronous SHA
     else{const c=cv.getContext('2d',{willReadFrequently:true});c.setTransform(W/w,0,0,H/h,0,0);must(f.paint(c,z.frame,view,w,h).painted,'persistent native cache paint');}}
    must(samples.length>0,'persistent return frames missing');cache.push({step,samples});}
   rows.push({target:t,frames,negatives,blocked,cache});
  }
  const sharedSlot=[];for(const story of ['bridge','beacon'])for(const tier of ['normal','red','gold']){
   const cv=setup(),c=cv.getContext('2d',{willReadFrequently:true});c.setTransform(W/w,0,0,H/h,0,0);
   // The shared cast's real native painter, detached from slot wagering.
   // Deliberately supply the otherwise valid R11 bias across its variant gate.
   const opt={x:0,y:0,w,h,actor:'akari',opponent:'shino',screenRight:'shino',tier,beat:'intro',progress:.25,story,reduced:false,variant:'slot',motion:'iris',beatElapsed:140,elapsed:140,normalFraming:.075,mouth:.25};
   must(window.__JUN_SHOW_CAST.draw(c,opt)===true,'shared native slot cast missing');const row={story,tier,variant:'slot'};sharedSlot.push(row);pending.push(crypto.subtle.digest('SHA-256',c.getImageData(0,0,W,H).data).then(b=>{row.rgbaSHA=Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');}));}
  must(JSON.stringify(f.state())===JSON.stringify(pre),'detached fixed draw changed live game, save, or speed');await Promise.all(pending);
  return {rows,sharedSlot,geometry:geom,moviePixels:[W,H],logical:[w,h],speed:3,detached:true,frameRoleEventExact:true};
 },{targets,ages});A.equal(data.rows.length,6);A.equal(data.detached,true);A.equal(data.frameRoleEventExact,true);A.equal(data.sharedSlot.length,6);for(const q of data.sharedSlot)A.match(q.rgbaSHA,/^[a-f0-9]{64}$/);
 for(const row of data.rows){A.deepEqual(row.target,targets.find(t=>t.story===row.target.story));A.equal(row.frames.length,ages.length);A.equal(row.negatives.length,3);A.equal(row.blocked.length,9);A.deepEqual(row.blocked.map(x=>x.label),negativeLabels);A.equal(row.cache.length,2);
  for(const f of [...row.frames,...row.negatives,...row.blocked,...row.cache.flatMap(x=>x.samples)]){A.equal(f.roleSync,true);A.match(f.rgbaSHA,/^[a-f0-9]{64}$/);const exp=expectedPose(f.frame,f.base,f.view,side);A.deepEqual(canon(f.pose),canon(exp),'actual live native pose vs independent R10/R11 law');
   if(side==='next'&&f.age>=480)A.equal(Math.abs(f.pose.normalFraming||0),0);
   if(f.png){const b=Buffer.from(f.png,'base64');A.equal(b.toString('base64'),f.png);const dims=PNG.verifyPNG(b);A.deepEqual([dims.width,dims.height],data.moviePixels);f.image=W.save(tag+'-'+row.target.story+'-'+(f.age??f.color)+'.png',b,{image:true});delete f.png;}
  }
 }
 const after=await G.snap(p);A.deepEqual(E.validate(after),E.validate(before));for(const k of ['walletYen','sandCreditYen','balls','totalSpins','totalNormalSpins','totalBallsShot','totalBallsWon','clockMin','lifeSavings','cashLedger','junTradeLinkV1','settings'])A.deepEqual(after[k],before[k],k);
 return {...data,side,status:'FIXED_ACTUAL_NATIVE_6_STORIES',economyUntouched:true};
}
async function compare(page,root,old,next){
 A.equal(old.side,'old');A.equal(next.side,'next');A.deepEqual(old.moviePixels,next.moviePixels);A.deepEqual(old.logical,next.logical);A.deepEqual(old.sharedSlot,next.sharedSlot,'shared native slot cast changed');
 const rows=[];for(let i=0;i<6;i++){
  const a=old.rows[i],b=next.rows[i];A.deepEqual(a.target,b.target);const paired=[...a.frames.map((x,j)=>[x,b.frames[j]]),...a.negatives.map((x,j)=>[x,b.negatives[j]])];
  const exactPairs=[...a.blocked.map((x,j)=>[x,b.blocked[j]]),...a.cache.flatMap((x,j)=>x.samples.map((s,k)=>[s,b.cache[j].samples[k]]))];
  for(const [x,y]of [...paired,...exactPairs]){A.deepEqual(x.frame,y.frame);A.deepEqual(x.base,y.base);A.deepEqual(x.planEvents,y.planEvents);A.ok(x.roleSync&&y.roleSync);}
  for(const [x,y]of exactPairs)A.equal(x.rgbaSHA,y.rgbaSHA,'blocked or persistent return whole native pixel hash changed');
  const inputs=paired.map(([x,y])=>{const read=z=>{const q=fs.readFileSync(P.join(root,z.image.name));A.equal(q.length,z.image.bytes);A.equal(sha(q),z.image.sha256);return q.toString('base64')};return {age:x.age??null,color:x.color??null,a:read(x),b:read(y),aSHA:x.rgbaSHA,bSHA:y.rgbaSHA};});
  const px=await page.evaluate(async xs=>{const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');const decode=async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const cv=document.createElement('canvas');cv.width=i.naturalWidth;cv.height=i.naturalHeight;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(i,0,0);return {w:cv.width,h:cv.height,p:c.getImageData(0,0,cv.width,cv.height).data};};const out=[];for(const x of xs){const a=await decode(x.a),b=await decode(x.b);if(a.w!==b.w||a.h!==b.h)throw Error('native geometry');if(await digest(a.p)!==x.aSHA||await digest(b.p)!==x.bSHA)throw Error('actual PNG vs raw Canvas hash mismatch');let different=0;for(let i=0;i<a.p.length;i+=4)if(a.p[i]!==b.p[i]||a.p[i+1]!==b.p[i+1]||a.p[i+2]!==b.p[i+2]||a.p[i+3]!==b.p[i+3])different++;out.push({age:x.age,color:x.color,different,pixels:a.w*a.h});}return out;},inputs);
  for(const x of px){if(x.color||x.age===0||x.age===520)A.equal(x.different,0,'non-target or returned full frame changed');else if([140,265,330].includes(x.age))A.ok(x.different>Math.max(100,x.pixels*.02),'R11 mid-frame not visibly different');}
  rows.push({target:a.target,frames:px,blockedExact:a.blocked.length,persistentExact:a.cache.flatMap(q=>q.samples).length,roleEventsExact:true});
 }
 return {status:'FIXED_NATIVE_R11_SIX_STORIES_PASS',rows,fullFrameStartAnd520Zero12:true,nonNormalQuietFullFrameZero18:true,blockedFullFrameZero54:true,midChanged18:true,nativeCacheReturns:true,rolesVoiceEventsExact:true,sharedNativeSlot6Exact:true,notNatural:true};
}
module.exports={run,compare,targets,ages};
