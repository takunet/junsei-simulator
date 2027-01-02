'use strict';
// Diagnostic only. Read existing actual state after decisions; never invoke
// director/RNG/timer/physics/draw APIs, change result, or decide product input.
const A=require('node:assert/strict'),crypto=require('node:crypto'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function instrument(input){
 const original=input.toString('utf8');let s=original,patches=[];
 const swap=(a,b)=>{A.equal(s.split(a).length,2,'causal anchor '+a.slice(0,100));s=s.replace(a,b);patches.push({a,b});};
 const pre="  function openPachiStory(stage,cue={},outcome=null,note='') {";
 const helper=`  // Read-only diagnostic observer, never active in a normal product.
  function qaR10Cause(kind,data){
    if(!window.__qaR10CauseCollect)return;
    try{
      window.__qaR10CauseCollect(kind,{at:performance.now(),no:window.__JUN_PACHI_MACHINE?.no??null,
        machineName:window.__JUN_PACHI_MACHINE?.name??null,viewportW:innerWidth,viewportH:innerHeight,
        turn:saveData.totalSpins,normal:saveData.totalNormalSpins,phase:game.reelState,speed:game.speedMult,
        seated:!!sfx.seated&&!cabinetEjected,quiet:pachiShowInQuiet(),visibility:document.visibilityState,
        hidden:document.hidden,style:cabinetStyle(),raiko:hasRaikoDisplay(),rush:game.inRush,held:game.horyu.length,
        sides:!game.reelSpinning[0]&&game.reelSpinning[1]&&!game.reelSpinning[2]&&game.reels[0]===game.reels[2],
        stopped:pachiFastResultVisible()||pachiFastRepeat!==null,visualDuration:pachiVisualDuration,
        shutter:game.shutterClose,shutterTarget:game.shutterTarget,countdown:game.countdownTimer,
        push:!!game.pushActive,blackout:!!game.blackoutActive,turbo:!!game.turboRemainingBalls,...data});
    }catch(_){try{window.__qaR10CauseFault?.();}catch(__){}}
  }
`;
 swap(pre,helper+pre);
 swap("    const show=window.__JUN_CABINET_SHOW;\n    if (!show || document.visibilityState==='hidden') return false;",
 "    const show=window.__JUN_CABINET_SHOW;\n    qaR10Cause('open-entry',{stage,color:cue.color??null,reachType:cue.reachType??null,revabull:cue.revabull===true,goldCutin:cue.goldCutin===true,settledWin:stage==='settled'&&typeof outcome?.win==='boolean'?outcome.win:null,showPresent:!!show});\n    if (!show || document.visibilityState==='hidden') {qaR10Cause('open-skipped',{stage,reason:!show?'missing-director':'document-hidden'});return false;}");
 swap("        quiet:pachiShowInQuiet(),fast:rushWasActive || game.turboRemainingBalls>0,cue,outcome});\n      if (!scene) return false;",
 "        quiet:pachiShowInQuiet(),fast:rushWasActive || game.turboRemainingBalls>0,cue,outcome});\n      qaR10Cause('plan-result',{stage,hasScene:!!scene,sceneId:scene?.id??null,tier:scene?.tier??null,story:scene?.story??null,duration:scene?.duration??null,planQuiet:scene?.quiet??null,planFast:scene?.fast??null,firstMotion:scene?.events?.[0]?.motion??null,reachType:cue.reachType??null,color:cue.color??null,rushWasActive,turbo:!!game.turboRemainingBalls});\n      if (!scene) return false;");
 swap("      if (!pachiShowPlayer.play(endAt>scene.duration ? {...scene,duration:endAt} : scene)) return false;",
 "      if (!pachiShowPlayer.play(endAt>scene.duration ? {...scene,duration:endAt} : scene)) {qaR10Cause('player-rejected',{stage,sceneId:scene.id,tier:scene.tier,story:scene.story,requestedDuration:endAt});return false;}");
 swap("      pachiShowFrame=pachiShowPlayer.snapshot();\n      if (stage==='signal') captureRaikoStorySignal(scene,cue);",
 "      pachiShowFrame=pachiShowPlayer.snapshot();\n      qaR10Cause('player-opened',{stage,sceneId:scene.id,tier:scene.tier,story:scene.story,frameId:pachiShowFrame?.id??null,motion:pachiShowFrame?.motion??null,frameDuration:pachiShowFrame?.duration??null,requestedDuration:endAt});\n      if (stage==='signal') captureRaikoStorySignal(scene,cue);");
 swap("    } catch (_) { cancelPachiStory(); return false; }\n  }\n\n  function stepPachiStory(rawDt)",
 "    } catch (_) { qaR10Cause('open-error',{stage,message:String(_).slice(0,240)});cancelPachiStory(); return false; }\n  }\n\n  function stepPachiStory(rawDt)");
 swap("  function cancelPachiStory() {\n    raikoDisplayRouter.end();",
 "  function cancelPachiStory() {\n    if(pachiShowFrame||pachiVisualTail)qaR10Cause('cancel',{frameId:pachiShowFrame?.id??pachiVisualTail?.frame?.id??null,elapsed:pachiShowFrame?.elapsed??null});\n    raikoDisplayRouter.end();");
 swap("    if (document.visibilityState==='hidden' || (!pachiShowFrame?.quiet && pachiShowInQuiet())) {\n      cancelPachiStory();",
 "    if (document.visibilityState==='hidden' || (!pachiShowFrame?.quiet && pachiShowInQuiet())) {\n      qaR10Cause('step-cancel',{reason:document.visibilityState==='hidden'?'hidden':'quiet-transition',frameId:pachiShowFrame?.id??pachiVisualTail?.frame?.id??null,elapsed:pachiShowFrame?.elapsed??null});\n      cancelPachiStory();");
 swap("      // Fade only the display pixels. The voice, caption, story scheduler,\n      // live counters and new input have already left the scene as before.",
 "      qaR10Cause('player-expired',{frameId:old.id,elapsed:old.elapsed,duration:old.duration,tier:old.tier,story:old.story});\n      // Fade only the display pixels. The voice, caption, story scheduler,\n      // live counters and new input have already left the scene as before.");
 swap("    game.currentSpin = spin;\n    saveData.totalSpins += 1;",
 "    game.currentSpin = spin;\n    saveData.totalSpins += 1;\n    qaR10Cause('consumed-start',{reachType:spin.reachType,color:spin.color,isRush:spin.isRush,gijiren:spin.gijiren,shutterEvolve:spin.shutterEvolve,revabull:spin.revabull});");
 swap("          const showingReach = openPachiStory('signal',{color:spin.color,reachType:spin.reachType});",
 "          qaR10Cause('reach-enter',{reachType:spin.reachType,color:spin.color,sideValues:[game.reels[0],game.reels[2]],reelDuration:game.reelDuration,shutterEvolve:spin.shutterEvolve});\n          const showingReach = openPachiStory('signal',{color:spin.color,reachType:spin.reachType});");
 swap("    ctx.save();\n    if (storyPlate) {if(!voiceCaptionDrawn)paintRaikoStoryPlate(ctx,storyPlate,movie);}",
 "    ctx.save();\n    qaR10Cause('lcd-route',{branch:storyPlate?'storyPlate':(frame||pachiVisualTail)?'cast-or-tail':'idle',frameId:frame?.id??pachiVisualTail?.frame?.id??null,frameTier:frame?.tier??null,frameMotion:frame?.motion??null,frameElapsed:frame?.elapsed??null,lowFilm:!!lowFilm,stockActive:game.gsLineTimer>0,stockLine:game.gsLineTimer>0?game.gsLine:'',spokenLine:pachiSpokenLine,guide:!!pachiJudgeGuideOwnsVoice,storyPlateId:storyPlate?.id??null,tail:!!pachiVisualTail,blend,tuck,stopped,movieW:movie.w,movieH:movie.h,canvasW:canvas.width,canvasH:canvas.height});\n    if (storyPlate) {if(!voiceCaptionDrawn)paintRaikoStoryPlate(ctx,storyPlate,movie);}");
 swap("    const stage = STAGES[game.stageIdx];\n    if (style === 2) paintPanorama(t,style,mild,stage);",
 "    const stage = STAGES[game.stageIdx];\n    qaR10Cause('board-route',{branch:style===2?'panorama':'basic',frameId:pachiShowFrame?.id??pachiVisualTail?.frame?.id??null,frameTier:pachiShowFrame?.tier??null,frameMotion:pachiShowFrame?.motion??null,frameElapsed:pachiShowFrame?.elapsed??null,wrapW:rect.width,wrapH:rect.height,canvasW:canvas.width,canvasH:canvas.height,scale:viewScale,offsetX:viewOffsetX,offsetY:viewOffsetY});\n    if (style === 2) paintPanorama(t,style,mild,stage);");
 let inverse=s;for(const {a,b}of patches.slice().reverse()){A.equal(inverse.split(b).length,2);inverse=inverse.replace(b,a);}A.equal(inverse,original);
 return {bytes:Buffer.from(s),beforeSHA:sha(input),afterSHA:sha(Buffer.from(s)),restoreExact:true,patchCount:patches.length};
}
function installCollector(){
 const q={events:[],draws:[],faults:0,overflow:false,eventCount:0,drawCount:0,kindCounts:{}},byKey=new Map(),MAX_EVENTS=2500,MAX_DRAWS=2500;
 window.__qaR10CauseFault=()=>q.faults++;
 window.__qaR10CauseCollect=(kind,v)=>{
  try{
   q.kindCounts[kind]=(q.kindCounts[kind]||0)+1;
   if(kind==='lcd-route'||kind==='board-route'){
    q.drawCount++;const key=[kind,v.no,v.machineName,v.viewportW,v.viewportH,v.turn,v.phase,v.speed,v.seated,v.quiet,v.hidden,v.visibility,v.style,v.raiko,v.rush,v.sides,v.stopped,v.frameId,v.frameTier,v.frameMotion,v.branch,v.lowFilm,v.stockActive,v.stockLine,v.spokenLine,v.guide,v.storyPlateId,v.tail,v.tuck,v.canvasW,v.canvasH,v.wrapW,v.wrapH,v.movieW,v.movieH].join('|');
    let row=byKey.get(key);if(!row){if(q.draws.length>=MAX_DRAWS){q.overflow=true;return;}row={kind,key,first:{...v},last:{...v},count:0,liveCount:0};byKey.set(key,row);q.draws.push(row);}
    row.last={...v};row.count++;if(v.seated&&!v.quiet&&!v.hidden&&v.raiko)row.liveCount++;
   }else{q.eventCount++;if(q.events.length>=MAX_EVENTS){q.overflow=true;return;}q.events.push({kind,...v});}
  }catch(_){q.faults++}
 };
 window.__qaR10CauseRaw=()=>({...q,events:q.events.slice(),draws:q.draws.slice()});return true;
}
module.exports={instrument,installCollector};
