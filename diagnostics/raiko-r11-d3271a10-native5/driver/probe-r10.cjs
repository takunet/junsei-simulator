'use strict';
// Future diagnostic-only reversible observer. It does not choose/change an
// outcome, timer, game state, save, voice, or actual draw order.
const A=require('node:assert/strict'),crypto=require('node:crypto'),anchors=require('../anchors.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const cameraKeys=['scale','x','y','roll','normalFraming'];
function instrument(input,{side,fixed=false}={}){
 A.ok(['old','next'].includes(side));const original=input.toString('utf8');let s=original,patches=[];
 const swap=(a,b)=>{A.equal(s.split(a).length,2,'R10 anchor '+a.slice(0,110));s=s.replace(a,b);patches.push({a,b})};
 const snippet=anchors[1].next; // Both R10 baseline and R11 call their own installed lens.
 const view="({live:hasRaikoDisplay()&&sfx.seated&&!cabinetEjected&&!document.hidden&&source===frame,quiet,tail:!!tail,stopped,rush:game.inRush,blocked:!!(crane||bridge||lowFilm||game.pushActive||game.blackoutActive||game.turboRemainingBalls||game.shutterClose>.01||game.shutterTarget>.01||game.countdownTimer!==0),phase:game.reelState,turn:saveData.totalSpins,visualDuration:pachiVisualDuration,sides:!game.reelSpinning[0]&&game.reelSpinning[1]&&!game.reelSpinning[2]&&game.reels[0]===game.reels[2]})";
 let x=snippet.replace('      let castPainted=false;','      let castPainted=false,qaR10Ordinary=null,qaR10Chosen=null;')
   .replace('        const ordinaryShot=pachiStoryShot(source);','        const ordinaryShot=(qaR10Ordinary=pachiStoryShot(source));')
   .replace('        castPainted=paintPachiFilm(ctx,source,shot,','        castPainted=paintPachiFilm(ctx,source,(qaR10Chosen=shot),');
 A.notEqual(x,snippet);
 swap(snippet,x+'\n      qaR10Cast(source,qaR10Ordinary,qaR10Chosen,castPainted,freightBrakePainted,'+view+');');
 const pre='  function renderBoard() {';
 const defs=`  // Diagnostic read-only observation, enabled only by the local QA collector.
  let qaR10Board=null;
  function qaR10Before(){qaR10Board=window.__qaR10Collect?{cast:null,words:[],digits:[],geom:null}:null;}
  function qaR10Cast(source,ordinary,pose,painted,brake,view){
    if(!qaR10Board)return;
    try{
      qaR10Board.cast={f:{id:source.id,story:source.story,stage:source.stage,tier:source.tier,beat:source.beat,verdict:source.verdict,motion:source.motion,duration:source.duration,elapsed:source.elapsed,beatElapsed:source.beatElapsed,text:source.text,actor:source.actor,opponent:source.opponent,screenRight:source.screenRight,voice:source.voice,gimmick:source.gimmick,quiet:source.quiet},ordinary:ordinary?{...ordinary}:null,pose:pose?{...pose}:null,painted:painted===true,brake:!!brake,view:{...view}};
    }catch(_){window.__qaR10Fault?.();}
  }
  function qaR10Word(text,y){if(qaR10Board)qaR10Board.words.push({text,y});}
  function qaR10After(){
    if(!qaR10Board)return;
    try{
      const x=qaR10Board; if(!x.cast||!x.geom)return;
      const b=canvas.getBoundingClientRect(),{movie:r,matrix:m}=x.geom;
      const xy=(a,b)=>[m[0]*a+m[2]*b+m[4],m[1]*a+m[3]*b+m[5]],p=[xy(r.x,r.y),xy(r.x+r.w,r.y),xy(r.x,r.y+r.h),xy(r.x+r.w,r.y+r.h)];
      const roi={x:Math.max(0,Math.floor(Math.min(...p.map(x=>x[0])))),y:Math.max(0,Math.floor(Math.min(...p.map(x=>x[1])))),w:0,h:0};
      roi.w=Math.min(canvas.width,Math.ceil(Math.max(...p.map(x=>x[0]))))-roi.x;roi.h=Math.min(canvas.height,Math.ceil(Math.max(...p.map(x=>x[1]))))-roi.y;
      const flash=document.getElementById('flashOverlay'),flashOpacity=flash?Number(getComputedStyle(flash).opacity):0;
      const cutin=[...document.querySelectorAll('#cutinOverlay .cutin-banner')].some(e=>{const a=getComputedStyle(e),q=e.getBoundingClientRect();return a.display!=='none'&&a.visibility!=='hidden'&&Number(a.opacity)>.12&&q.width>0&&q.height>0;});
      const view=x.cast.view;
      const visible=!!(x.cast.painted&&view.live&&!view.quiet&&!document.hidden&&b.width>0&&b.height>0&&roi.w>5&&roi.h>5&&!view.blocked&&game.vwingDropY<=175&&flashOpacity<=.12&&!cutin);
      const caption={actor:pachiStoryCaption.dataset.actor||'',story:pachiStoryCaption.dataset.story||'',tier:pachiStoryCaption.dataset.tier||'',beat:pachiStoryCaption.dataset.beat||'',voice:pachiStoryCaption.dataset.voice||''};
      const captionInside=x.words.length>0&&x.words.every(o=>{const lo=xy(r.x,o.y-24),hi=xy(r.x+r.w,o.y+24);return lo[0]>=roi.x-.01&&hi[0]<=roi.x+roi.w+.01&&lo[1]>=roi.y-.01&&hi[1]<=roi.y+roi.h+.01;});
      const data={...x.cast,caption,captionInside,stockActive:game.gsLineTimer>0,spokenLine:pachiSpokenLine,at:performance.now(),kind:'native-reach-film',visible,roi,geometry:x.geom,speed:game.speedMult,held:game.horyu.length,normal:saveData.totalNormalSpins,spin:saveData.totalSpins,seated:!!sfx.seated&&!cabinetEjected,quiet:pachiShowInQuiet(),words:x.words,digits:x.digits};
      window.__qaR10Collect?.(data,canvas);
    }catch(_){try{window.__qaR10Fault?.();}catch(__){}}
    finally{qaR10Board=null;}
  }
`;
 const fixedCode=fixed?`  // Fixed native Canvas fixture uses a detached director/player and detached
  // Canvas, not the live RNG/ticket/player. Natural route never exposes this.
  window.__qaR10Fixed=Object.freeze({
    state:()=>({phase:game.reelState,seated:!!sfx.seated&&!cabinetEjected,speed:game.speedMult,quiet:pachiShowInQuiet(),game:JSON.stringify(game),save:JSON.stringify(saveData)}),
    ready:()=>window.__JUN_SHOW_CAST.ready(),
    makeFrame(sequence,reachType,age,color,quiet=false){
      const factory=window.__JUN_CABINET_SHOW;
      const plan=factory.plan({machine:'pachinko',stage:'signal',sequence,voiceProfile:'raiko103',quiet,cue:{color,reachType}});
      const player=factory.createPlayer(()=>{});if(!player.play(plan))throw Error('detached director failed');
      if(age)player.tick(age);
      return {plan,frame:player.snapshot()};
    },
    paint(c,f,view,w,h){
      const base=pachiStoryShot(f);
      const pose=raikoReachLensPose(f,base,view);
      return {base,pose,painted:paintPachiFilm(c,f,pose,w,h)===true};
    }
  });
`:'';
 swap(pre,defs+fixedCode+pre);
 const geometry='    const movie={x:x+9,y:y+54,w:w-18,h:h-214+(tuck?66:0)};';
 swap(geometry,geometry+"\n    if(qaR10Board||window.__qaR10Geometry){const g=ctx.getTransform(),v={movie:{...movie},matrix:[g.a,g.b,g.c,g.d,g.e,g.f],canvas:[ctx.canvas.width,ctx.canvas.height],tuck,blend,quiet};if(qaR10Board)qaR10Board.geom=v;if(window.__qaR10Geometry)window.__qaR10Geometry(v);}");
 const caption='      for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],cx,subtitleY+(lines.length===1?21:11+i*22),cap);';
 swap(caption,"      for(let i=0;i<lines.length;i++){const yy=subtitleY+(lines.length===1?21:11+i*22);ctx.fillText(lines[i],cx,yy,cap);qaR10Word(lines[i],yy);}");
 const digit='        paintRaikoProjectedFigure(n,1-(moving&&!quiet?Math.min(.38,off*.49):0),compact);';
 swap(digit,digit+"if(qaR10Board&&ctx.canvas===canvas)qaR10Board.digits.push({i,n,moving});");
 swap('    ctx.clearRect(0, 0, rect.width, rect.height);\n\n    ctx.save();','    qaR10Before();ctx.clearRect(0, 0, rect.width, rect.height);\n\n    ctx.save();');
 const end="    if (style === 2) paintPanorama(t,style,mild,stage);\n    else drawBoardContent(t,style,mild,stage,false);\n    ctx.restore();\n  }";
 swap(end,end.replace('ctx.restore();','ctx.restore();qaR10After();'));
 let inverse=s;for(const {a,b}of patches.slice().reverse()){A.equal(inverse.split(b).length,2);inverse=inverse.replace(b,a);}A.equal(inverse,original);return {bytes:Buffer.from(s),originalSHA:sha(input),instrumentedSHA:sha(Buffer.from(s)),restoreExact:true,patchCount:patches.length,fixed};
}
function cameraEligible(f,v,m){return !!(m&&!m.reduced&&v.live&&!v.quiet&&!v.tail&&!v.stopped&&!v.rush&&!v.blocked&&v.phase==='reach'&&v.sides&&Number.isSafeInteger(v.turn)&&v.turn>=0&&f?.stage==='signal'&&f.tier==='normal'&&f.beat==='intro'&&f.verdict===null&&f.motion==='iris'&&v.visualDuration===560&&Number.isFinite(f.duration)&&f.duration>=560&&f.duration<=3400&&f.id==='pachinko:'+v.turn+':signal:normal:'+f.story&&Number.isFinite(f.elapsed)&&f.elapsed===f.beatElapsed&&f.elapsed>=0&&f.elapsed<520);}
// Independent mathematical laws, not the candidate production function.
function expectedPose(f,m,v,side='next',nativeSlip){
 if(!cameraEligible(f,v,m))return m;
 const ms=f.elapsed,story=f.story,ease=(a,b,n)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t)};
 const slip=nativeSlip===undefined?Math.sin(ms*.0062)*.7:nativeSlip;
 if(nativeSlip!==undefined)A.ok(Number.isFinite(nativeSlip)&&Math.abs(nativeSlip)<=.7,'finite native transcendental scalar');
 const r10=()=>{const focus=ease(0,140,ms)*(1-ease(330,520,ms)),sg=story==='rival'||story==='freight'?-1:1;return {...m,scale:1+.080*focus,x:sg*(-5.2*focus)+slip,y:2.1*focus,roll:focus===0?0:sg*.008*focus};};
 if(side==='old')return r10();
 if(ms===0)return {...m,scale:1,x:0,y:0,roll:0};
 if(['beacon','signal','echo'].includes(story)){const focus=ease(0,190,ms)*(1-ease(300,520,ms)),track=ease(20,250,ms)*(1-ease(330,520,ms));return {...m,scale:1+.055*focus,x:slip-7.4*track,y:1.2*focus,roll:0,normalFraming:-.125*ease(0,190,ms)*(1-ease(300,480,ms))};}
 if(['bridge','rival'].includes(story)){const focus=ease(0,115,ms)*(1-ease(330,520,ms)),glance=ease(30,155,ms)*(1-ease(285,520,ms));return {...m,scale:1+.105*focus,x:slip+8*glance,y:2.4*focus,roll:(story==='rival'?.007:-.004)*glance,normalFraming:.075*ease(0,115,ms)*(1-ease(330,480,ms))};}
 if(story==='freight'){const focus=ease(0,155,ms)*(1-ease(340,520,ms)),haul=ease(65,265,ms)*(1-ease(335,520,ms));return {...m,scale:1+.095*focus,x:slip-2.5*haul,y:-9.5*haul,roll:-.006*haul,normalFraming:-.070*ease(0,155,ms)*(1-ease(340,480,ms))};}
 return r10();
}
function sideDigits(row){const a=row.digits.filter(d=>d.i===0&&!d.moving),b=row.digits.filter(d=>d.i===2&&!d.moving);return a.length===1&&b.length===1&&a[0].n===b[0].n&&row.digits.some(d=>d.i===1&&d.moving);}
function roleSynced(row){const f=row.f,c=row.caption;return !!(c&&c.actor===f.actor&&c.story===f.story&&c.tier===f.tier&&c.beat===f.beat&&c.voice===(f.voice||''));}
function naturalReadable(row){return !!(row.captionInside&&sideDigits(row)&&roleSynced(row)&&row.words.map(w=>w.text).join('')===(row.f.text||'')&&row.words.length&&row.f.voice===null);}
function installCollector(){
 const q={events:[],pngs:[],faults:0,overflow:false,bytes:0,pngBytes:0,total:0},shots=new Set(),MAX=12*1024*1024,PM=8*1024*1024,E=18000;
 window.__qaR10Fault=()=>q.faults++;
 window.__qaR10Collect=(row,cv)=>{
  try{q.total++;const n=new TextEncoder().encode(JSON.stringify(row)).length+1;if(q.events.length>=E||q.bytes+n>MAX){q.overflow=true;return;}q.events.push(row);q.bytes+=n;
   // Native Canvas crop only after actual film and subtitle paint. Per-frame
   // entry/focus/return, up to 24 native captures, same 8 MiB aggregate bound.
   const left=row.digits.filter(d=>d.i===0&&!d.moving),right=row.digits.filter(d=>d.i===2&&!d.moving),f=row.f,c=row.caption;
   const matched=left.length===1&&right.length===1&&left[0].n===right[0].n&&row.digits.some(d=>d.i===1&&d.moving)&&c?.actor===f.actor&&c?.story===f.story&&c?.beat===f.beat&&c?.tier===f.tier&&c?.voice===(f.voice||'')&&f.voice===null&&row.words.map(w=>w.text).join('')===f.text;
   if(!row.visible||!row.pose||!row.words.length||!row.captionInside||!matched||row.f.tier!=='normal'||row.f.stage!=='signal'||row.view.phase!=='reach'||!row.view.sides||row.f.beat!=='intro'||row.f.verdict!==null||row.f.motion!=='iris'||row.f.elapsed>=520||row.view.visualDuration!==560)return;
   const reason=row.f.elapsed<=120?'entry':row.f.elapsed>=140&&row.f.elapsed<=330?'focus':row.f.elapsed>=350&&row.f.elapsed<520?'return':null;if(!reason)return;
   const k=row.speed+':'+row.f.id+':'+reason;if(shots.has(k)||q.pngs.length>=24)return;
   const r=row.roi,scale=Math.min(1,400/Math.max(r.w,r.h)),out=document.createElement('canvas');out.width=Math.max(1,Math.round(r.w*scale));out.height=Math.max(1,Math.round(r.h*scale));out.getContext('2d').drawImage(cv,r.x,r.y,r.w,r.h,0,0,out.width,out.height);
   const b=out.toDataURL('image/png').slice(22),bytes=b.length/4*3-(b.endsWith('==')?2:b.endsWith('=')?1:0);if(q.pngBytes+bytes>PM){q.overflow=true;return;}shots.add(k);const id='reach-'+q.pngs.length;q.pngs.push({id,reason,width:out.width,height:out.height,base64:b,bytes,frameId:row.f.id,frameAt:row.at,elapsed:row.f.elapsed,speed:row.speed,roi:r});q.pngBytes+=bytes;
  }catch(_){q.faults++}
 };
 window.__qaR10Raw=()=>({...q,events:q.events.slice(),pngs:q.pngs.slice()});return true;
}
module.exports={instrument,installCollector,cameraEligible,expectedPose,cameraKeys,naturalReadable,sideDigits,roleSynced};
