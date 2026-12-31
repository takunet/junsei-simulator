'use strict';
// Diagnostic-only, exact reversible edits. Never included in the product.
// Product rendering/audio cannot depend on observer availability or success.
const A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function instrument(input){
 const original=input.toString('utf8');let s=original,patches=[];
 const swap=(a,b)=>{A.equal(s.split(a).length,2,'exact anchor: '+a.slice(0,100));s=s.replace(a,b);patches.push({a,b});};
 const passive='  function pachiCabinetCueAudible() {';
 swap(passive,`  window.__qaR7Passive=()=>({balls:balls.length,held:game.horyu.length,phase:game.reelState,speed:game.speedMult,push:!!game.pushActive,blackout:!!game.blackoutActive,fastStop:pachiFastResultVisible(),fastRepeat:pachiFastRepeat!==null,rush:!!game.inRush,lt:!!game.inLT,storyFrame:!!pachiShowFrame,visualTail:!!pachiVisualTail});\n`+passive);
 const clock='    saveData.clockMin += game.inRush ? 0.5 : 2.1;';
 swap(clock,clock+`\n    qaR7Emit('clock-step',{rush:!!game.inRush,clockAfter:saveData.clockMin});`);
 const entered="    queueHoryu(game.inRush);\n    if (panoramaStart) {";
 swap(entered,"    queueHoryu(game.inRush);\n    if(panoramaStart)qaR7Emit('physical-heso',{before:stockBefore,after:game.horyu.length,idle:wasIdle});\n    if (panoramaStart) {");
 const anchor='  function captureRaikoStorySignal(scene,cue) {';
 swap(anchor,`  // QA R7 only: observation callbacks never own drawing, sound or the game.
  let qaR7Board=null,qaR7PreviousBoard=null;
  function qaR7Fault(){try{window.__qaR7ObserverFault?.();}catch(_){}}
  function qaR7Emit(kind,detail={}) {
    if(typeof window.__qaR7Collect!=='function')return;
    try{window.__qaR7Collect({kind,at:performance.now(),...detail});}catch(_){qaR7Fault();}
  }
  function qaR7Identity(plate){return {turn:plate.turn,scene:plate.key,family:plate.offer.family,id:plate.id,grade:plate.grade};}
  function qaR7GameFlags(){return {quiet:pachiShowInQuiet(),muted:saveData.settings.sound===false,hidden:document.hidden,seated:!!sfx.seated&&!cabinetEjected};}
  function qaR7Visible(rect,matrix){
    const flags=qaR7GameFlags(),b=canvas.getBoundingClientRect();
    if(!rect||!flags.seated||flags.hidden||flags.quiet||b.width<=0||b.height<=0)return {actualVisible:false,occluded:true,why:'seat/hidden/quiet/geometry'};
    // Strict conservative major obstruction flags; raw page/canvas PNG
    // review is an additional required proof, not replaced by this flag.
    const corners=matrix?[[rect.x,rect.y],[rect.x+rect.w,rect.y],[rect.x,rect.y+rect.h],[rect.x+rect.w,rect.y+rect.h]].map(([x,y])=>[b.left+(matrix[0]*x+matrix[2]*y+matrix[4])*b.width/canvas.width,b.top+(matrix[1]*x+matrix[3]*y+matrix[5])*b.height/canvas.height]):null;
    const roi=corners?{left:Math.min(...corners.map(x=>x[0])),right:Math.max(...corners.map(x=>x[0])),top:Math.min(...corners.map(x=>x[1])),bottom:Math.max(...corners.map(x=>x[1]))}:b;
    const overlaps=r=>r.left<roi.right&&r.right>roi.left&&r.top<roi.bottom&&r.bottom>roi.top;
    const flash=document.getElementById('flashOverlay'),opacity=flash&&overlaps(flash.getBoundingClientRect())?Number(getComputedStyle(flash).opacity):0;
    const cutins=[...document.querySelectorAll('#cutinOverlay .cutin-banner')].some(e=>{
      const cs=getComputedStyle(e),r=e.getBoundingClientRect();return cs.display!=='none'&&cs.visibility!=='hidden'&&Number(cs.opacity)>.12&&r.width>0&&r.height>0&&overlaps(r);
    });
    const wing=game.vwingDropY>175;
    const occluded=game.shutterClose>.01||game.shutterTarget>.01||game.blackoutActive||game.pushActive||wing||opacity>.12||cutins;
    return {actualVisible:!occluded,occluded,why:occluded?'major-overlay':'clear',flashOpacity:opacity,wingY:game.vwingDropY,wingOpen:game.vwingOpen,cutin:cutins,board:[canvas.width,canvas.height,b.left,b.top,b.width,b.height],roi};
  }
  function qaR7BeforeBoardClear(){
    if(typeof window.__qaR7Collect!=='function'){qaR7Board=qaR7PreviousBoard=null;return;}
    try{
      if(qaR7PreviousBoard?.actualVisible){const visibility=qaR7Visible(qaR7PreviousBoard.movie,qaR7PreviousBoard.matrix);if(visibility.actualVisible&&visibility.board?.every((v,i)=>v===qaR7PreviousBoard.board?.[i])){
        window.__qaR7HeldBeforeClear?.({...qaR7PreviousBoard,at:performance.now()},canvas);
      }}
      qaR7Board={art:null,words:null,badge:null,digits:[]};
    }catch(_){qaR7Board=null;qaR7Fault();}
  }
  function qaR7ArtPaint(plate,movie,age,c){
    if(!qaR7Board||c.canvas!==canvas)return;
    try{const m=c.getTransform();qaR7Board.art={...qaR7Identity(plate),movie:{...movie},matrix:[m.a,m.b,m.c,m.d,m.e,m.f],promotion:plate.offer.promotion,age,actualImagePaint:plate.image===raikoStoryImages.get(plate.id)};}
    catch(_){qaR7Fault();}
  }
  function qaR7WordsPaint(plate,words,layout){
    if(!qaR7Board||!plate||ctx.canvas!==canvas)return;
    try{qaR7Board.words={...qaR7Identity(plate),captionLine:words,actualCaptionPaint:words===plate.line,caption:{x:layout.x,w:layout.w,y:layout.subtitleY}};}
    catch(_){qaR7Fault();}
  }
  function qaR7BadgePaint(frame,movie,grade,c){
    if(!qaR7Board||!frame||c.canvas!==canvas||!raikoStorySignal||frame.id!==raikoStorySignal.id)return;
    try{const m=c.getTransform();qaR7Board.badge={turn:raikoStorySignal.turn,scene:frame.id,grade,movie:{...movie},matrix:[m.a,m.b,m.c,m.d,m.e,m.f]};}catch(_){qaR7Fault();}
  }
  function qaR7CompleteBoard(){
    if(!qaR7Board||typeof window.__qaR7Collect!=='function')return;
    try{
      const {art,words,badge,digits}=qaR7Board,flags=qaR7GameFlags();
      if(badge&&raikoShownStrongCue===badge.scene){const v=qaR7Visible(badge.movie,badge.matrix);if(v.actualVisible)qaR7Emit('badge-painted',{...badge,...flags,...v,visible:true});}
      const same=art&&words&&['turn','scene','family','id','grade'].every(k=>art[k]===words[k]);
      if(art||qaR7PreviousBoard){
        const v=qaR7Visible(art?.movie??qaR7PreviousBoard?.movie,art?.matrix??qaR7PreviousBoard?.matrix),row={at:performance.now(),kind:'complete-lcd-frame',...flags,...v,digits,...(art??{}),...(same?words:{actualCaptionPaint:false}),actualVisible:!!(same&&art.actualImagePaint&&words.actualCaptionPaint&&v.actualVisible)};
        // A clear frame is still a valid visible board state, not an art frame.
        window.__qaR7Collect(row);window.__qaR7CanvasFrame?.(row,canvas);
        qaR7PreviousBoard=art?row:null;
      }
      qaR7Board=null;
    }catch(_){qaR7Board=null;qaR7PreviousBoard=null;qaR7Fault();}
  }
`+anchor);
 const capture="      reach:cue.reachType==='battle'||cue.reachType==='normal_long'||cue.reachType==='mash'};";
 swap(capture,capture+`\n    if(raikoStorySignal.grade)qaR7Emit('cue-accepted',{scene:scene.id,turn:scene.turn,grade:raikoStorySignal.grade,color:cue.color,rainbow:raikoStorySignal.rainbow,verdict:scene.verdict,stage:scene.stage,phase:game.reelState,late:raikoStorySignal.late,lead:raikoStorySignal.lead,story:scene.story});`);
 const play='      if (!pachiShowPlayer.play(endAt>scene.duration ? {...scene,duration:endAt} : scene)) return false;';
 swap(play,`      const qaR7Accepted=pachiShowPlayer.play(endAt>scene.duration ? {...scene,duration:endAt} : scene);
      if(stage==='signal'&&(cue.color==='red'||cue.color==='gold')&&!qaR7Accepted)qaR7Emit('cue-rejected',{scene:scene.id,turn:scene.turn,color:cue.color,phase:game.reelState,story:scene.story,late:cue.goldCutin===true});
      if(!qaR7Accepted)return false;`);
 const queue="        (game.gsRival&&scene.story==='freight'))return false;\n    // To the very next draw only.";
 swap(queue,`        (game.gsRival&&scene.story==='freight')){if(signal?.grade)qaR7Emit('beat-blocked',{scene:scene?.id,signal:signal.id,grade:signal.grade,phase:game.reelState,shown:raikoShownStrongCue,shutter:game.shutterClose,shutterTarget:game.shutterTarget,countdown:game.countdownTimer,freight:scene?.story==='freight'&&game.gsRival,...qaR7GameFlags()});return false;}
    qaR7Emit('beat-pending',{scene:scene.id,turn:scene.turn,grade:signal.grade,phase:game.reelState,voice:event.voice,eventAt:event.at});
    // To the very next draw only.`);
 const gate='    if(!raikoStrongFrameReady(frame,view))return null;\n    const signal=raikoStorySignal, bank=window.__JUN_CABINET_VOICE;';
 swap(gate,`    const qaR7Ready=raikoStrongFrameReady(frame,view);qaR7Emit('frame-ready',{scene:frame?.id,phase:game.reelState,grade:raikoStorySignal?.grade,ready:qaR7Ready,blend:view.blend,stopped:view.stopped,battle:view.battle,...qaR7GameFlags()});
    if(!qaR7Ready)return null;
    const signal=raikoStorySignal, bank=window.__JUN_CABINET_VOICE;`);
 const budget="    const seconds=id=>Math.max(.55,pachiStoryVoice?.storyLength?.(id)||0);";
 swap(budget,`    qaR7Emit('budget',{scene:signal.id,turn:signal.turn,grade:signal.grade,available,lead:lead?{...lead}:null,safeReach,toPromotion,elapsed:frame.elapsed,duration:frame.duration});\n`+budget);
 const ready="    const ready=id=>raikoPreparedPicture(id)&&pachiStoryVoice?.storyLength?.(id)>0&&bank?.line(id,'raiko-story')===raikoStoryPlates[id]?.line;";
 swap(ready,`    const ready=id=>{const ok=raikoPreparedPicture(id)&&pachiStoryVoice?.storyLength?.(id)>0&&bank?.line(id,'raiko-story')===raikoStoryPlates[id]?.line;qaR7Emit('asset-ready',{id,scene:signal.id,grade:signal.grade,ready:!!ok});return ok;};`);
 const fits='      return available>=required&&(!lead||lead.beforeSide>=required||lead.legacyVoice>=required);';
 swap(fits,`      const fit=available>=required&&(!lead||lead.beforeSide>=required||lead.legacyVoice>=required);qaR7Emit('voice-fit',{id,scene:signal.id,grade:signal.grade,required,available,fit});return fit;`);
 const choose='    if(!offer||!raikoPreparedPicture(offer.plate))return null;\n    if(signal.grade';
 swap(choose,`    qaR7Emit('offer',{scene:signal.id,grade:signal.grade,id:offer?.plate??null,family:offer?.family??null,promotion:offer?.promotion??null});
    if(!offer||!raikoPreparedPicture(offer.plate))return null;
    if(signal.grade`);
 const promotion='    if(age>=0&&paintRaikoPromotion(c,plate,movie,age))return;';
 swap(promotion,`    if(age>=0&&paintRaikoPromotion(c,plate,movie,age)){qaR7ArtPaint(plate,movie,age,c);return;}`);
 const pic='      img.naturalWidth*scale,img.naturalHeight*scale);\n  }\n  function paintRaikoStoryPlate';
 swap(pic,`      img.naturalWidth*scale,img.naturalHeight*scale);qaR7ArtPaint(plate,movie,age,c);
  }
  function paintRaikoStoryPlate`);
 const words='      for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],cx,subtitleY+(lines.length===1?21:11+i*22),cap);';
 swap(words,words+`\n      qaR7WordsPaint(storyPlate,words,{x,w,subtitleY});`);
 for(const a of ['        raikoBadge(c,x+25,y+25,tone,grade,8);','        raikoBadge(c,x+22,y+23,tone,grade,8);'])swap(a,a+'qaR7BadgePaint(frame,movie,grade,c);');
 const seal='              pachiJudgeGuideOwnsVoice=false;\n              voiceCaptionDrawn=true;';
 swap(seal,seal+`\n              qaR7Emit('seal',{...qaR7Identity(next),...qaR7GameFlags(),promotion:next.offer.promotion,voice:true,line:next.line,nodeId:window.__qaR7CurrentStorySource??null});`);
 const digit='        paintRaikoProjectedFigure(n,1-(moving&&!quiet?Math.min(.38,off*.49):0),compact);';
 swap(digit,digit+`if(qaR7Board&&ctx.canvas===canvas)qaR7Board.digits.push({i,n,moving});`);
 const stopDigit='    if (audible) cabinetCue(event);\n  }\n\n  // Five event cues';
 swap(stopDigit,`    if (audible) cabinetCue(event);\n    qaR7Emit('reel-stop',{idx,event,audible,phase:game.reelState,scene:raikoStorySignal?.id??null,turn:raikoStorySignal?.turn??null});\n  }\n\n  // Five event cues`);
 const startDraw='    ctx.clearRect(0, 0, rect.width, rect.height);\n\n    ctx.save();';
 swap(startDraw,`    qaR7BeforeBoardClear();\n`+startDraw);
 const endDraw="    if (style === 2) paintPanorama(t,style,mild,stage);\n    else drawBoardContent(t,style,mild,stage,false);\n    ctx.restore();\n  }";
 swap(endDraw,endDraw.replace('    ctx.restore();','    ctx.restore();qaR7CompleteBoard();'));
 // Voice implementation: observe native source.start returned, native ended,
 // and explicit early source.stop. A WeakMap avoids mutating the voice object.
 const anchorVoice='    function canPlay(ctx) {';
 swap(anchorVoice,`    const qaR7AudioNodes=new WeakMap();let qaR7AudioSerial=0;
    function qaR7Audio(kind,detail){if(typeof window.__qaR7Collect==='function')try{window.__qaR7Collect({kind,at:performance.now(),...detail});}catch(_){try{window.__qaR7ObserverFault?.();}catch(__){}}}
`+anchorVoice);
 const stopVoice='      if (early) try { voice.src.stop(); } catch (_) {}';
 swap(stopVoice,`      if(early&&qaR7AudioNodes.has(voice.src))qaR7Audio('story-source-stop',{nodeId:qaR7AudioNodes.get(voice.src)});
`+stopVoice);
 const startVoice='        src.start(voice.began);\n        mixVoice(voice,true);';
 swap(startVoice,`        src.start(voice.began);
        try{if(typeof window.__qaR7Collect==='function'){
          const nodeId='story-'+(++qaR7AudioSerial);qaR7AudioNodes.set(src,nodeId);window.__qaR7CurrentStorySource=nodeId;
          qaR7Audio('story-source-start',{nodeId,actor,beat,decodedMs:buffer.duration*1000,nativeStartReturned:true,seated:!!sound?.seated,muted:core?.getSave?.()?.settings?.sound===false,quiet:core?.getSave?.()?.settings?.flashLevel==='mild'||matchMedia('(prefers-reduced-motion: reduce)').matches});
          src.addEventListener('ended',()=>qaR7Audio('story-source-ended',{nodeId,nativeEnded:true,audioElapsedMs:(ctx.currentTime-voice.began)*1000}),{once:true});
        }}catch(_){try{window.__qaR7ObserverFault?.();}catch(__){}}
        mixVoice(voice,true);`);
 let inverse=s;for(const {a,b}of patches.slice().reverse()){A.equal(inverse.split(b).length,2);inverse=inverse.replace(b,a);}A.equal(inverse,original);
 return {bytes:Buffer.from(s,'utf8'),originalSHA:sha(input),instrumentedSHA:sha(Buffer.from(s)),restoreExact:true,patchCount:patches.length};
}
module.exports={instrument};
