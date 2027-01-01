'use strict';
// QA-only reversible anchors. Natural is read-only; fixed API only on detached fixture route.
const A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function instrument(input,{fixed=false}={}){
 const original=input.toString('utf8');let s=original,patches=[];
 const swap=(a,b)=>{A.equal(s.split(a).length,2,'R8 exact anchor: '+a.slice(0,95));s=s.replace(a,b);patches.push({a,b});};
 const begin='  const raikoLowPaintedDots=new WeakMap();';
 swap(begin,`  // R8 diagnostic observer: no decision may use its data or return values.
  const qaR8Tickets=new WeakMap(),qaR8Rounds=new WeakMap(),qaR9PaintImages=new WeakMap();
  function qaR9PaintMeta(image,id,follow){let v=qaR9PaintImages.get(image);if(!v){v={sourceBound:image.src==='data:image/webp;base64,'+raikoLowPacked[id+(follow?'-followup':'')],dimensions:[image.naturalWidth,image.naturalHeight]};qaR9PaintImages.set(image,v);}return v;}
  let qaR8Serial=0,qaR8RoundSerial=0,qaR8Board=null;
  function qaR8Emit(kind,x={}){try{window.__qaR8Collect?.({kind,at:performance.now(),...x});}catch(_){try{window.__qaR8Fault?.();}catch(__){}}}
  function qaR8MarkTicket(ticket,color){try{if(!window.__qaR8Collect)return;const prev=qaR8Tickets.get(ticket);if(prev?.color===color)return;const id=prev?.id??++qaR8Serial;qaR8Tickets.set(ticket,{id,color});qaR8Emit('actual-low-dot',{ticket:id,color});}catch(_){window.__qaR8Fault?.();}}
  function qaR8NewRound(ticket,color,round){try{if(!window.__qaR8Collect)return;const id=++qaR8RoundSerial;const row={round:id,ticket:qaR8Tickets.get(ticket)?.id??null,color:color??null,rush:!!game.inRush,seated:!!sfx.seated&&!cabinetEjected,normal:saveData.totalNormalSpins,spin:saveData.totalSpins};if(round)qaR8Rounds.set(round,row);qaR8Emit('normal-round',row);}catch(_){window.__qaR8Fault?.();}}
  function qaR8Choose(round){try{if(qaR8Rounds.has(round))qaR8Emit('actual-offer',{...qaR8Rounds.get(round),id:round.card.id,line:round.card.line,transitionMs:round.transitionMs,candidate:raikoLowFollowImages.has(round.card.id)});}catch(_){window.__qaR8Fault?.();}}
  function qaR8MarkBase(c,film,movie,baseDrawn=true){if(!qaR8Board||c.canvas!==canvas)return;try{const m=c.getTransform(),r=qaR8Rounds.get(film.round);if(!r)return;qaR8Board.low={...r,id:film.card.id,line:film.card.line,candidate:raikoLowFollowImages.has(film.card.id),movie:{...movie},matrix:[m.a,m.b,m.c,m.d,m.e,m.f],q:film.q,base:film.img===raikoLowImages.get(film.card.id),baseDrawn,firstAsset:qaR9PaintMeta(film.img,film.card.id,false),alpha:0,captionPaints:0,captionAt:null};}catch(_){window.__qaR8Fault?.();}}
  function qaR8MarkSecond(c,film){if(!qaR8Board?.low||c.canvas!==canvas)return;try{if(film.followup.image===raikoLowFollowImages.get(film.card.id)){qaR8Board.low.alpha=film.followup.alpha;qaR8Board.low.actualSecond=true;qaR8Board.low.secondAsset=qaR9PaintMeta(film.followup.image,film.card.id,true);}}catch(_){window.__qaR8Fault?.();}}
  function qaR8MarkWord(c,film){if(!qaR8Board?.low||c.canvas!==canvas)return;try{qaR8Board.low.captionPaints++;qaR8Board.low.captionAt=film.round.captionAt;}catch(_){window.__qaR8Fault?.();}}
  function qaR8Before(){qaR8Board=window.__qaR8Collect?{low:null,digits:[]}:null;}
  function qaR8After(){
    if(!qaR8Board)return;
    try{const row=qaR8Board.low;if(!row)return;
      const b=canvas.getBoundingClientRect(),{movie:r,matrix:m}=row,xy=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
      const v=[xy(r.x,r.y),xy(r.x+r.w,r.y),xy(r.x,r.y+r.h),xy(r.x+r.w,r.y+r.h)];
      const roi={x:Math.max(0,Math.floor(Math.min(...v.map(a=>a[0])))),y:Math.max(0,Math.floor(Math.min(...v.map(a=>a[1])))),w:0,h:0};
      roi.w=Math.min(canvas.width,Math.ceil(Math.max(...v.map(a=>a[0]))))-roi.x;roi.h=Math.min(canvas.height,Math.ceil(Math.max(...v.map(a=>a[1]))))-roi.y;
      const quiet=pachiShowInQuiet(),seated=!!sfx.seated&&!cabinetEjected,side=canvas.width&&canvas.height&&b.width>0&&b.height>0;
      const flash=document.getElementById('flashOverlay'),flashOpacity=flash?Number(getComputedStyle(flash).opacity):0;
      const cutin=[...document.querySelectorAll('#cutinOverlay .cutin-banner')].some(e=>{const g=getComputedStyle(e),q=e.getBoundingClientRect();return g.display!=='none'&&g.visibility!=='hidden'&&Number(g.opacity)>.12&&q.width>0&&q.height>0;});
      const visible=!!(row.base&&seated&&!quiet&&!document.hidden&&side&&roi.w>5&&roi.h>5&&!game.blackoutActive&&!game.pushActive&&game.shutterClose<=.01&&game.shutterTarget<=.01&&game.vwingDropY<=175&&flashOpacity<=.12&&!cutin);
      const data={...row,roi,visible,quiet,seated,speed:game.speedMult,phase:game.reelState,stockVoice:!!pachiSpokenLine||pachiJudgeGuideOwnsVoice||game.gsLineTimer>0,held:game.horyu.length,digits:qaR8Board.digits,canvas:[canvas.width,canvas.height],viewport:[b.width,b.height],at:performance.now(),kind:'actual-low-frame'};
      window.__qaR8Frame?.(data,canvas);
    }catch(_){try{window.__qaR8Fault?.();}catch(__){}}
    finally{qaR8Board=null;}
  }
`+begin);
 swap("    if(Object.hasOwn(raikoLowCels,color))raikoLowPaintedDots.set(ticket,color);", "    if(Object.hasOwn(raikoLowCels,color)){raikoLowPaintedDots.set(ticket,color);qaR8MarkTicket(ticket,color);}");
 swap("    raikoLowRound=color ? {color,at:null} : null;","    raikoLowRound=color ? {color,at:null} : null;qaR8NewRound(ticket,color,raikoLowRound);");
 swap("      round.transitionMs=transitionFor(offer.plate);","      round.transitionMs=transitionFor(offer.plate);qaR8Choose(round);");
 swap("          c.drawImage(next,x+(w-next.naturalWidth*s)/2,y+(h-next.naturalHeight*s)/2,next.naturalWidth*s,next.naturalHeight*s);\n          fullSecond=true;","          c.drawImage(next,x+(w-next.naturalWidth*s)/2,y+(h-next.naturalHeight*s)/2,next.naturalWidth*s,next.naturalHeight*s);qaR8MarkBase(c,film,movie,false);qaR8MarkSecond(c,film);\n          fullSecond=true;");
 swap("      c.drawImage(img,x+(w-img.naturalWidth*scale)/2,y+(h-img.naturalHeight*scale)/2,img.naturalWidth*scale,img.naturalHeight*scale);\n      if(follow?.alpha","      c.drawImage(img,x+(w-img.naturalWidth*scale)/2,y+(h-img.naturalHeight*scale)/2,img.naturalWidth*scale,img.naturalHeight*scale);qaR8MarkBase(c,film,movie,true);\n      if(follow?.alpha");
 swap("          c.drawImage(next,x+(w-next.naturalWidth*s)/2,y+(h-next.naturalHeight*s)/2,next.naturalWidth*s,next.naturalHeight*s);\n        }catch","          c.drawImage(next,x+(w-next.naturalWidth*s)/2,y+(h-next.naturalHeight*s)/2,next.naturalWidth*s,next.naturalHeight*s);qaR8MarkSecond(c,film);\n        }catch");
 swap("      if(film.round.captionAt===undefined)film.round.captionAt=performance.now();","      if(film.round.captionAt===undefined)film.round.captionAt=performance.now();qaR8MarkWord(c,film);");
 swap("        paintRaikoProjectedFigure(n,1-(moving&&!quiet?Math.min(.38,off*.49):0),compact);","        paintRaikoProjectedFigure(n,1-(moving&&!quiet?Math.min(.38,off*.49):0),compact);if(qaR8Board&&ctx.canvas===canvas)qaR8Board.digits.push({i,n,moving});");
 swap("    ctx.clearRect(0, 0, rect.width, rect.height);\n\n    ctx.save();","    qaR8Before();ctx.clearRect(0, 0, rect.width, rect.height);\n\n    ctx.save();");
 swap("    if (style === 2) paintPanorama(t,style,mild,stage);\n    else drawBoardContent(t,style,mild,stage,false);\n    ctx.restore();\n  }","    if (style === 2) paintPanorama(t,style,mild,stage);\n    else drawBoardContent(t,style,mild,stage,false);\n    ctx.restore();qaR8After();\n  }");
 if(fixed){
   const a='  function renderBoard() {';
   swap(a,`  // Explicit fixed fixture, never exposed in natural mode.
  window.__qaR8Fixture={cards:raikoLowById,base:raikoLowImages,follow:raikoLowFollowImages,decoded:raikoLowFollowDecoded,pools:raikoDisplayPools,lcd:panoramaLCD,state:()=>({seated:sfx.seated,phase:game.reelState,speed:game.speedMult,save:JSON.stringify(saveData),game:JSON.stringify(game)}),followup:raikoLowFollowup,withFixed(id,color,fn){const saved=raikoDisplayRouter;try{const isolated=makeRaikoDisplayRouter(raikoDisplayPools);raikoDisplayRouter=isolated;const turn=isolated.begin(),offer=isolated.pick({round:turn,band:color,source:'dot',ready:x=>x===id});if(!offer||offer.plate!==id||offer.promotion)throw Error('fixed router did not select '+id);return fn(offer,raikoLowPaint);}finally{raikoDisplayRouter=saved;}}};
`+a);
   const geom='    const movie={x:x+9,y:y+54,w:w-18,h:h-214+(tuck?66:0)};';
   swap(geom,geom+`\n    if(!tuck&&window.__qaR8Geometry){const q=ctx.getTransform();window.__qaR8Geometry({movie:{...movie},matrix:[q.a,q.b,q.c,q.d,q.e,q.f],canvas:[ctx.canvas.width,ctx.canvas.height],tuck,blend,quiet});}`);
 }
 let inverse=s;for(const {a,b}of patches.slice().reverse()){A.equal(inverse.split(b).length,2);inverse=inverse.replace(b,a);}A.equal(inverse,original);
 return {bytes:Buffer.from(s),originalSHA:sha(input),instrumentedSHA:sha(Buffer.from(s)),restoreExact:true,patchCount:patches.length,fixed};
}
function installCollector(){
 const q={events:[],pngs:[],faults:0,overflow:false,bytes:0,pngBytes:0,total:0},shots=new Map(),E=16000,MAX=4*1024*1024,PN=6,PM=4*1024*1024;
 function emit(row){q.total++;try{const n=new TextEncoder().encode(JSON.stringify(row)).length+1;if(q.events.length>=E||q.bytes+n>MAX){q.overflow=true;return;}q.events.push(row);q.bytes+=n;}catch(_){q.faults++;}}
 window.__qaR8Collect=emit;window.__qaR8Fault=()=>q.faults++;
 window.__qaR8Frame=(row,cv)=>{
  emit(row);if(!row.visible||!row.candidate||row.captionPaints!==1||row.q!==1)return;
  try{let o=shots.get(row.round);if(!o){if(shots.size>=2)return;o={};shots.set(row.round,o);}
   const reason=row.alpha===0?'first':row.alpha>=.98&&row.actualSecond?'second':row.alpha>.05&&row.alpha<.95&&row.actualSecond?'blend':null;
   if(!reason||o[reason]||q.pngs.length>=PN)return;
   const r=row.roi,scale=Math.min(1,400/Math.max(r.w,r.h)),out=document.createElement('canvas');out.width=Math.max(1,Math.round(r.w*scale));out.height=Math.max(1,Math.round(r.h*scale));
   out.getContext('2d').drawImage(cv,r.x,r.y,r.w,r.h,0,0,out.width,out.height);
   const b=out.toDataURL('image/png').slice(22),n=b.length/4*3-(b.endsWith('==')?2:b.endsWith('=')?1:0);if(q.pngBytes+n>PM){q.overflow=true;return;}
   o[reason]=true;const id='low-'+q.pngs.length;q.pngs.push({id,reason,width:out.width,height:out.height,base64:b,bytes:n,round:row.round,sourceROI:r});q.pngBytes+=n;
   emit({kind:'low-png',at:performance.now(),round:row.round,id:row.id,image:id,reason,alpha:row.alpha,frameAt:row.at,bytes:n});
  }catch(_){q.faults++;}
 };
 window.__qaR8Raw=()=>({...q,events:q.events.slice(),pngs:q.pngs.slice()});
 return true;
}
module.exports={instrument,installCollector};
