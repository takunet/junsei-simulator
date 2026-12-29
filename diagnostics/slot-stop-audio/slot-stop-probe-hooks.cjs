'use strict';
const assert=require('node:assert/strict');
// For in-memory isolated fixed builds only. Never commit these injections to product.
function injectFixed(html,variant) {
 assert(['old','next'].includes(variant));
 const once=(old,next)=>{assert.equal(html.split(old).length,2,'unique fixed probe anchor: '+old);html=html.replace(old,next);};
 once('drums.stop(i,reelPos[i]);','drums.stop(i,reelPos[i]); window.__slotAudioQA?.drum(i,reelPos[i]);');
 once('const finishSpin = () => {',`window.__slotFixtureRead=()=>({
  medals,betInserted,sessionSpins,sessionDeltaYen,sessionInvestYen,lastPayout,
  atLeft,czLeft,highLeft,gSinceHit,spinning:spinning.slice(),stoppedCount,
  reelPos:reelPos.slice(),targets:reelTarget.slice(),confiscatedFlag,
  pending:pendingOutcome&&{type:pendingOutcome.type,syms:pendingOutcome.syms,pay:pendingOutcome.pay,atAdd:pendingOutcome.atAdd,startCz:pendingOutcome.startCz,czWin:pendingOutcome.czWin,blackout:pendingOutcome.blackout}
 });const finishSpin = () => {window.__slotAudioQA?.settled();`);
 if(variant==='next')once('    const slotStopVoices=new Set();','    const slotStopVoices=new Set(); window.__slotVoiceCount=()=>slotStopVoices.size;');
 return html;
}
// Evaluate in the actual isolated page after normal audio unlock.
// Natural rows use exact product HTML/Web assets; no fixed injection.
function installAudioObserver(){
 const sfx=window.__JUN_CORE.sfx;
 if(!sfx?.ctx || !window.AudioBufferSourceNode || !window.OscillatorNode)throw Error('Real WebAudio context unavailable');
 const B=AudioBufferSourceNode.prototype,O=OscillatorNode.prototype;
 const bStart=B.start,bStop=B.stop,oStart=O.start;
 const events=[],known=new WeakMap(),active=new Set();let scope=null,seq=0,highWater=0;
 const emit=(kind,o={})=>events.push({kind,ctxTime:sfx.ctx.currentTime,wall:performance.now(),...o});
 const wrap=(name,fn)=>{const old=sfx[name];if(typeof old==='function')sfx[name]=function(...args){return fn.call(this,old,args);};};
 wrap('slotStopFoley',function(old,args){
  const prior=scope;scope={type:'new',i:args[0]};emit('stopEnter',{type:scope.type,i:scope.i});
  try{return old.apply(this,args)}finally{emit('stopReturn',{type:scope.type,i:scope.i,voicesActive:active.size});scope=prior;}
 });
 wrap('reelStop',function(old,args){
  const prior=scope;if(!scope)scope={type:'old',i:args[0]};
  emit('legacyReelStop',{type:scope.type,i:args[0],audible:args[1]!==false});
  try{return old.apply(this,args)}finally{scope=prior;}
 });
 wrap('stopSlotStopFoley',function(old,args){
  emit('stopFoleyBegin',{voicesActive:active.size});
  try{return old.apply(this,args)}finally{emit('stopFoleyReturn',{voicesActive:active.size});}
 });
 B.start=function(...args){
  const now=this.context.currentTime,result=bStart.apply(this,args);
  if(scope){
   const id=++seq,buffer=this.buffer,pcm=buffer?.length?buffer.getChannelData(0):null;
   let peak=0,onset=-1;if(pcm)for(let i=0;i<pcm.length;i++){const a=Math.abs(pcm[i]);peak=Math.max(peak,a);if(onset<0&&a>.012)onset=i;}
   known.set(this,{id,type:scope.type});
   if(scope.type==='new'){active.add(id);highWater=Math.max(highWater,active.size);}
   emit('bufferStart',{id,type:scope.type,i:scope.i,context:this.context.state,startArg:args.length?Number(args[0]):null,ctxBeforeStart:now,rate:buffer?.sampleRate||0,duration:buffer?.duration||0,peak,onsetMs:onset<0?null:onset/(buffer?.sampleRate||1)*1000,voicesActive:active.size});
   this.addEventListener('ended',()=>{active.delete(id);emit('bufferEnded',{id});},{once:true});
  }
  return result;
 };
 B.stop=function(...args){
  const result=bStop.apply(this,args),k=known.get(this);
  if(k){const immediate=!args.length||Number(args[0])<=this.context.currentTime;if(immediate)active.delete(k.id);emit('bufferStop',{id:k.id,type:k.type,immediate,stopArg:args.length?Number(args[0]):null,voicesActive:active.size});}
  return result;
 };
 O.start=function(...args){const result=oStart.apply(this,args);if(scope)emit('oscillatorStart',{type:scope.type,i:scope.i});return result;};
 window.__slotAudioQA={
  drum:(i,pos)=>emit('drumStop',{i,pos}),settled:()=>emit('settlement'),mark:name=>emit('boundary',{name}),
  read:()=>({events:events.slice(),highWater,activeCount:active.size,actualSetCount:typeof window.__slotVoiceCount==='function'?window.__slotVoiceCount():null,context:sfx.ctx.state,sampleRate:sfx.ctx.sampleRate})
 };
 return true;
}
module.exports={injectFixed,installAudioObserver};
