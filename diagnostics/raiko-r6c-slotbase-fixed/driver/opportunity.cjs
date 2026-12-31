'use strict';
// QA observation only, no game/source bytes published, RNG/payout untouched.
const A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function instrumentOpportunity(input){
 const original=input.toString('utf8');let s=original,patches=[];
 const swap=(a,b)=>{
   A.equal(s.split(a).length,2,'exact source anchor: '+a.slice(0,110));
   s=s.replace(a,b);patches.push({a,b});
 };
 const intro='  function openPachiStory(stage,cue={},outcome=null,note=\'\') {';
 const logger=`  // QA only: passed, already-issued public signal, never a hidden ticket.
  function qaR5Opportunity(kind,detail){
    if(!hasRaikoDisplay()||typeof window.__qaR5Opportunity!=='function')return;
    try{window.__qaR5Opportunity({kind,at:performance.now(),gameT:game.time,
      spin:saveData.totalSpins,phase:game.reelState,speed:game.speedMult,...detail});}
    catch(_){ /* observer error is retained by its collector; never gate the game */ }
  }
  function qaR5Block(scene,signal,view,frame){
    return {scene:scene?.id??null,signal:signal?.id??null,grade:signal?.grade??null,
      reach:!!signal?.reach,rainbow:!!signal?.rainbow,late:!!signal?.late,
      stage:scene?.stage??null,verdict:scene?.verdict??null,
      shown:raikoShownStrongCue,scope:hasRaikoDisplay(),seated:!!sfx.seated,
      ejected:cabinetEjected,hidden:document.hidden,sound:saveData.settings.sound!==false,
      rush:game.inRush,push:game.pushActive,blackout:game.blackoutActive,turbo:game.turboRemainingBalls,
      fastStop:pachiFastResultVisible(),quiet:pachiShowInQuiet(),
      shutterClose:game.shutterClose,shutterTarget:game.shutterTarget,countdown:game.countdownTimer,
      freight:!!(game.gsRival&&scene?.story==='freight'),
      stopped:view?.stopped??null,battle:view?.battle??null,blend:view?.blend??null,
      elapsed:frame?.elapsed??null,duration:frame?.duration??null,reelTimer:game.reelTimer,reelDuration:game.reelDuration};
  }
`;
 swap(intro,logger+intro);
 const cueIn="    const show=window.__JUN_CABINET_SHOW;\n    if (!show || document.visibilityState==='hidden') return false;";
 swap(cueIn,`    const show=window.__JUN_CABINET_SHOW;
    if(stage==='signal'&&(cue.color==='red'||cue.color==='gold'))qaR5Opportunity('cue-attempt',
      {color:cue.color,reachType:cue.reachType??null,late:cue.goldCutin===true,showAvailable:!!show,visible:document.visibilityState!=='hidden'});
    if (!show || document.visibilityState==='hidden') return false;`);
 const a="      if (!scene) return false;\n      if (!pachiShowPlayer)";
 swap(a,`      if(stage==='signal'&&(cue.color==='red'||cue.color==='gold')){
        qaR5Opportunity('plan',{cue:{color:cue.color,reachType:cue.reachType??null,late:cue.goldCutin===true},
          id:scene?.id??null,turn:scene?.turn??null,tier:scene?.tier??null,story:scene?.story??null,
          duration:scene?.duration??null,voiced:scene?.events?.filter(x=>x.voice).map(x=>({at:x.at,voice:x.voice}))??[]});
      }
      if (!scene) return false;
      if (!pachiShowPlayer)`);
 const play="      if (!pachiShowPlayer.play(endAt>scene.duration ? {...scene,duration:endAt} : scene)) return false;";
 swap(play,`      const qaR5Accepted=pachiShowPlayer.play(endAt>scene.duration ? {...scene,duration:endAt} : scene);
      if(stage==='signal'&&(cue.color==='red'||cue.color==='gold'))qaR5Opportunity('accepted',
        {id:scene.id,turn:scene.turn,tier:scene.tier,story:scene.story,accepted:!!qaR5Accepted,endAt});
      if(!qaR5Accepted)return false;`);
 const capture="      reach:cue.reachType==='battle'||cue.reachType==='normal_long'||cue.reachType==='mash'};";
 swap(capture,capture+"\n    if(grade)qaR5Opportunity('captured',{...raikoStorySignal});");
 const queue="        (game.gsRival&&scene.story==='freight'))return false;\n    // To the very next draw only.";
 swap(queue,`        (game.gsRival&&scene.story==='freight')){
      if(signal?.grade)qaR5Opportunity('beat-blocked',qaR5Block(scene,signal));
      return false;
    }
    qaR5Opportunity('beat-pending',{id:scene.id,turn:scene.turn,grade:signal.grade,eventAt:event.at,voice:event.voice});
    // To the very next draw only.`);
 const voice="  function raikoVoiceOfferForPaint(frame,view) {\n    if(!raikoStrongFrameReady(frame,view))return null;";
 swap(voice,`  function raikoVoiceOfferForPaint(frame,view) {
    const qaR5FrameReady=raikoStrongFrameReady(frame,view);
    qaR5Opportunity('frame-ready',{...qaR5Block(frame,raikoStorySignal,view,frame),ready:qaR5FrameReady});
    if(!qaR5FrameReady)return null;`);
 const ready="    const ready=id=>raikoNewPictureReady(raikoStoryImages,id)&&pachiStoryVoice?.storyLength?.(id)>0&&bank?.line(id,'raiko-story')===raikoStoryPlates[id]?.line;\n    const offer=raikoNewStrongPick(signal,ready,id=>available>=seconds(id)*1000+35);";
 swap(ready,`    qaR5Opportunity('budget',{id:signal.id,turn:signal.turn,grade:signal.grade,safeReach,toPromotion,available,
      sceneRemaining:frame.duration-frame.elapsed,minimum:585});
    const ready=id=>{
      // Preserve the original short-circuit and call count.
      const picture=raikoNewPictureReady(raikoStoryImages,id);
      const length=picture?pachiStoryVoice?.storyLength?.(id):null;
      const lineMatch=picture&&length>0?bank?.line(id,'raiko-story')===raikoStoryPlates[id]?.line:null;
      const qaR5Ready=picture&&length>0&&lineMatch;
      qaR5Opportunity('asset-ready',{id,grade:signal.grade,picture,length:length??null,lineMatch,ready:!!qaR5Ready});
      return qaR5Ready;
    };
    const offer=raikoNewStrongPick(signal,ready,id=>{
      const required=seconds(id)*1000+35,fit=available>=required;
      qaR5Opportunity('voice-fit',{id,grade:signal.grade,available,required,fit});
      return fit;
    });`);
 const prepared="    if(!offer||!raikoPreparedPicture(offer.plate))return null;\n    if(signal.grade==='red'&&!raikoPreparedPicture(raikoDisplayPools.red.find(row=>row.family===offer.family)?.gold))return null;";
 swap(prepared,`    const qaR5Picture=!!offer&&raikoPreparedPicture(offer.plate);
    qaR5Opportunity('offer',{grade:signal.grade,offer:offer?{family:offer.family,plate:offer.plate,promotion:offer.promotion}:null,picture:qaR5Picture});
    if(!qaR5Picture)return null;
    if(signal.grade==='red'){
      const qaR5Pair=raikoPreparedPicture(raikoDisplayPools.red.find(row=>row.family===offer.family)?.gold);
      qaR5Opportunity('pair-picture',{family:offer.family,ready:qaR5Pair});
      if(!qaR5Pair)return null;
    }`);
 const seal="        const seal=next&&raikoDisplayRouter.preparePaint(next.offer);\n        if(seal) {";
 swap(seal,"        const seal=next&&raikoDisplayRouter.preparePaint(next.offer);\n        qaR5Opportunity('prepare-seal',{id:next?.id??null,grade:next?.grade??null,promotion:next?.offer?.promotion??null,prepared:!!seal});\n        if(seal) {");
 const voiceReady="            if(pachiStoryVoice?.playStoryReady(next.id)){";
 swap(voiceReady,`            const qaR5VoiceReady=pachiStoryVoice?.playStoryReady(next.id);
            qaR5Opportunity('voice-play',{id:next.id,grade:next.grade,promotion:next.offer.promotion,played:!!qaR5VoiceReady});
            if(qaR5VoiceReady){`);
 const shown="       !(battle&&frame.story==='freight'))raikoShownStrongCue=frame.id;";
 swap(shown,`       !(battle&&frame.story==='freight')){
      if(raikoShownStrongCue!==frame.id)qaR5Opportunity('shown',{id:frame.id,turn:raikoStorySignal.turn,grade:raikoStorySignal.grade,story:frame.story,elapsed:frame.elapsed});
      raikoShownStrongCue=frame.id;
    }`);
 const clockAnchor='    saveData.clockMin += game.inRush ? 0.5 : 2.1;';
 swap(clockAnchor,clockAnchor+"\n    qaR5Opportunity('clock-step',{rush:!!game.inRush,clockAfter:saveData.clockMin});");
 const passiveAnchor='  function pachiCabinetCueAudible() {';
 swap(passiveAnchor,`  // QA: outstanding mechanics, independently of the latched ST/LT play mode.
  window.__qaR6Passive=()=>({balls:balls.length,held:game.horyu.length,phase:game.reelState,
    push:!!game.pushActive,blackout:!!game.blackoutActive,fastStop:!!pachiFastResultVisible(),
    fastRepeat:pachiFastRepeat!==null,rush:!!game.inRush,lt:!!game.inLT});
`+passiveAnchor);
 // Freight captions are independently observable; never count these as story art or voice seals.
 if(original.includes('    raikoFreightInk=ink;')){
  const rail='    raikoFreightInk=ink;';
  swap(rail,`    if(raikoFreightInk?.round!==ink.round||raikoFreightInk.grade!==ink.grade||
         (at-ink.since>=585&&raikoFreightInk.last-raikoFreightInk.since<585)){
      qaR5Opportunity('freight-rail-painted',{tier:ink.grade,turn:raikoStorySignal.turn,
        scene:raikoStorySignal.id,readable:at-ink.since>=585,promoted:ink.joined!==null,
        joinAge:ink.joined===null?null:at-ink.joined,rail:{x:layout.x,w:layout.w,cx:layout.cx,y:layout.subtitleY}});
    }
`+rail);
 }
 const entered="    queueHoryu(game.inRush);\n    if (panoramaStart) {";
 swap(entered,"    queueHoryu(game.inRush);\n    if(panoramaStart)qaR5Opportunity('physical-heso',{before:stockBefore,after:game.horyu.length,idle:wasIdle});\n    if (panoramaStart) {");
 let inverse=s;
 for(const {a,b}of patches.slice().reverse()){
   A.equal(inverse.split(b).length,2,'inverse QA anchor');inverse=inverse.replace(b,a);
 }
 A.equal(inverse,original);
 return {bytes:Buffer.from(s,'utf8'),originalSHA:sha(input),instrumentedSHA:sha(Buffer.from(s)),restoreExact:true,patchCount:patches.length};
}
// Browser-side collector; no mutation to simulation, no RNG substitution.
// Use a bounded collection, deduplicate no results, fail closed on overflow.
function installCollector(){
 const maxEvents=16000,maxBytes=4*1024*1024,tailReserve=4096,envelopeReserve=4096;
 const q={events:[],bytes:2,tailBytes:0,tail:null,total:0,overflow:false,collectorErrors:0};
 window.__qaR5Opportunity=e=>{
  q.total++;
  try{
   const raw=JSON.stringify(e),n=new TextEncoder().encode(raw).length;
   // Retain a bounded last raw value even on overflow. Reserve its bytes
   // inside the same 4 MiB budget; any omission remains a strict NG.
   q.tail=n<=tailReserve?e:{kind:e?.kind??null,oversizeBytes:n};
   q.tailBytes=new TextEncoder().encode(JSON.stringify(q.tail)).length;
   const itemBytes=n+(q.events.length?1:0);
   if(q.events.length>=maxEvents||q.bytes+itemBytes>maxBytes-tailReserve-envelopeReserve){q.overflow=true;return;}
   q.events.push(e);q.bytes+=itemBytes;
  }catch(_){q.collectorErrors++;}
 };
 window.__qaR5OpportunityStatus=()=>({bytes:q.bytes,tailBytes:q.tailBytes,total:q.total,kept:q.events.length,overflow:q.overflow,collectorErrors:q.collectorErrors,tail:q.tail});
 window.__qaR5OpportunityRead=()=>({events:q.events.slice(),...window.__qaR5OpportunityStatus()});
}
module.exports={instrumentOpportunity,installCollector};
