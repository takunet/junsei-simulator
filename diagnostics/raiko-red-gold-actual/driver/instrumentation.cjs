'use strict';
// QA-only exact source probes. Before serving either build, verify its public
// manifest and original byte SHA. No tested artifact is altered in the repo.
const A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const sri=b=>'sha256-'+crypto.createHash('sha256').update(b).digest('base64');
function instrument(input,{fixed=false}={}){
 const original=input.toString('utf8');A.ok(!original.includes('__qaRaikoR1Seal'));let s=original,patches=[];
 const swap=(a,b)=>{A.equal(s.split(a).length,2,a.slice(0,120));s=s.replace(a,b);patches.push({a,b})};
 const pre='  function renderBoard() {';
 const read="  window.__qaRaikoR1Read=()=>({reelState:game.reelState,speed:game.speedMult,reelTimer:game.reelTimer,reelDuration:game.reelDuration,reels:game.reels.slice(),spinning:game.reelSpinning.slice(),reserve:game.horyu.length,seated:!!sfx.seated,quiet:pachiShowInQuiet(),time:game.time,storyId:raikoStorySignal?.id,storyGrade:raikoStorySignal?.grade});\n";
 const fixture=fixed?"  window.__qaRaikoR1Fixture={game,sfx,save:()=>saveData,makeRouter:makeRaikoDisplayRouter,pools:raikoDisplayPools,plates:raikoStoryPlates,images:raikoStoryImages,lowImages:raikoLowImages,lowCards:raikoLowById,paintLow:raikoLowPaint,panoramaLCD,paintImage:paintRaikoStoryImage,paintWords:paintPanoramaStoryWords,roundRect:drawRoundedRectPath,clearLane:raikoCaptionInClearLane,renderBoard,withContext(c,fn){const saved=ctx;ctx=c;try{return fn();}finally{ctx=saved;}}};\n":"";
 swap(pre,read+fixture+pre);
 const send=(expression,voice)=>"window.__qaRaikoR1Seal?.({id:"+expression+".id,family:"+expression+".offer.family,grade:"+expression+".grade,promotion:"+expression+".offer.promotion,turn:"+expression+".turn,key:"+expression+".key,at:"+expression+".at,clock:game.time,voice:"+voice+",quiet:pachiShowInQuiet(),speed:game.speedMult,reelState:game.reelState,hold:"+expression+".holdSeconds})";
 // Success-only: the actual original router painted() result is called once.
 const a='    raikoDisplayRouter.painted(plate.offer);';
 swap(a,'    const qaRaikoR1Committed=raikoDisplayRouter.painted(plate.offer);\n    if(qaRaikoR1Committed) '+send('plate','false')+';');
 // In the voiced branch record only after the original successful play and
 // seal have set the original voice/lease state. No earlier speculative pixels.
 const v='              pachiJudgeGuideOwnsVoice=false;\n              voiceCaptionDrawn=true;';
 swap(v,v+'\n              '+send('next','true')+';');
 const g='    const movie={x:x+9,y:y+54,w:w-18,h:h-214+(tuck?66:0)};';
 swap(g,g+"\n    if(window.__qaRaikoR1Geometry){const q=ctx.getTransform();window.__qaRaikoR1Geometry({movie:{...movie},matrix:[q.a,q.b,q.c,q.d,q.e,q.f],canvas:[ctx.canvas.width,ctx.canvas.height],tuck,blend,quiet});}");
 let inverse=s;for(const {a,b} of patches.slice().reverse()){A.equal(inverse.split(b).length,2);inverse=inverse.replace(b,a)}
 A.equal(inverse,original);return {originalSHA:sha(input),bytes:Buffer.from(s,'utf8'),restoreExact:true,patches:patches.length};
}
function qaWebIndex(originalIndex,rawRuntime,probeRuntime,expectedSRI){
 const a=sri(rawRuntime);A.equal(a,expectedSRI);const b=sri(probeRuntime),text=originalIndex.toString('utf8');
 A.equal(text.split(a).length,2);const next=text.replace(a,b);A.equal(next.replace(b,a),text);
 return {bytes:Buffer.from(next,'utf8'),probeSRI:b,originalSRI:a,restoreExact:true};
}
module.exports={instrument,qaWebIndex};
