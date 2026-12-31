'use strict';
// Observer only. Forward original transport exactly and preserve browser input.
// No extra commands, writes, event interception, timer changes or input retries.
function installGestureObservation(){
 if(top===self)return;
 const tag='jun-finance-port-v1',ports=new WeakSet(),pending=new Map(),transport=[],events=[];
 const note=(arr,r)=>{arr.push(r);if(arr.length>700)arr.shift()};
 const now=()=>performance.now(),inflight=()=>[...pending.values()].map(x=>({...x}));
 const post=MessagePort.prototype.postMessage;
 MessagePort.prototype.postMessage=function(...args){
  const m=args[0];
  if(m&&m.tag===tag&&Number.isSafeInteger(m.id)&&typeof m.method==='string'){
   if(!ports.has(this)){
    ports.add(this);
    this.addEventListener('message',ev=>{
     const r=ev.data;if(!r||!Number.isSafeInteger(r.id)||typeof r.ok!=='boolean')return;
     const prior=pending.get(r.id);note(transport,{kind:'response',at:now(),id:r.id,ok:r.ok,method:prior?.method??null,command:prior?.command??null});pending.delete(r.id)
    },{passive:true});
   }
   const req={at:now(),id:m.id,method:m.method,command:m.args?.cmd?.type??null};pending.set(m.id,req);
   note(transport,{kind:'request',...req});
  }
  return post.apply(this,args)
 };
 let armed=false;const desc=e=>e?.id||e?.tagName||null,point=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?desc(document.elementFromPoint(x,y)):null;
 const snapshot=()=>({at:now(),pair:document.querySelector('#pair')?.value??null,strip:document.querySelector('#pairSwipeCurrent')?.textContent??null,priorDisabled:document.querySelector('#priorPair')?.disabled??null,nextDisabled:document.querySelector('#nextPair')?.disabled??null,confirmOpen:document.querySelector('#confirm')?.open??null,status:document.querySelector('#status')?.textContent??null,activeElement:desc(document.activeElement),inFlight:inflight(),scroll:document.querySelector('main')?.scrollTop??null});
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','touchstart','touchmove','touchend','touchcancel','click','change']){
  document.addEventListener(type,e=>{
   if(!armed)return;
   const x=e.clientX??e.changedTouches?.[0]?.clientX??null,y=e.clientY??e.changedTouches?.[0]?.clientY??null,strip=document.getElementById('pairSwipe');
   note(events,{type,at:now(),target:desc(e.target),stripTarget:!!strip&&strip.contains(e.target),trusted:e.isTrusted,pointerType:e.pointerType??null,pointerId:e.pointerId??null,primary:e.isPrimary??null,buttons:e.buttons??null,touches:e.touches?.length??null,x,y,hit:point(x,y),state:snapshot()})
  },{capture:true,passive:true});
 }
 window.__p1GestureObserve={
  arm(){armed=true;events.length=0;return snapshot()},
  snapshot,
  receipt(){return {events:events.slice(),transport:transport.slice(),current:snapshot(),inFlightIsProxyNotPrivateBusy:true}}
 };
}
module.exports={installGestureObservation};
