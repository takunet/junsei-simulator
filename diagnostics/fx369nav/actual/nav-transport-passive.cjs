'use strict';
// Passive child transport timing only: no game state, nonce, token or payload
// is retained. Awaiting reply is a transport observation, not an assertion
// about the application's lexical busy value.
function observeNavTransport(){
 if(top===self)return;
 const orig=MessagePort.prototype.postMessage,known=new WeakMap,rows=[],pending=new Map;let portN=0,ord=0;
 const at=()=>({at:performance.now(),absolute:performance.timeOrigin+performance.now()});
 const row=(event,more={})=>{if(rows.length<1200)rows.push({n:++ord,event,...at(),...more})};
 const snapshot=()=>[...pending.entries()].map(([id,kind])=>({id,kind}));
 // Use an auxiliary capture listener. Never suppress, delay or alter a message.
 Object.defineProperty(MessagePort.prototype,'postMessage',{configurable:true,writable:true,value:function(...args){
  const m=args[0],valid=m?.tag==='jun-finance-port-v1'&&Number.isSafeInteger(m.id)&&typeof m.method==='string';
  let key=null;
  if(valid){
   let n=known.get(this);
   if(n===undefined){
    n=++portN;known.set(this,n);
    this.addEventListener('message',({data:r})=>{
     if(!Number.isSafeInteger(r?.id))return;
     const id=n+':'+r.id;if(!pending.has(id))return;
     const kind=pending.get(id);pending.delete(id);row('reply',{id,kind,ok:r.ok===true});
    },true);
   }
   if(m.method==='commit'&&typeof m.args?.cmd?.type==='string'){
    key=n+':'+m.id;pending.set(key,m.args.cmd.type);row('request',{id:key,kind:m.args.cmd.type});
   }
  }
  try{return Reflect.apply(orig,this,args)}catch(e){if(key!==null){const kind=pending.get(key);pending.delete(key);row('post-error',{id:key,kind})};throw e}
 }});
 for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
  if(!e.isTrusted)return;
  const b=e.target?.closest?.('#calRows .cal-pair,#regularReleasePair,#marketPairs button');
  if(!b)return;
  row('native-related-'+type,{target:b.textContent,disabled:b.disabled===true,calendarOpen:document.getElementById('calendarDialog')?.open===true,outstanding:snapshot()});
  if(type==='click')queueMicrotask(()=>row('native-related-immediate-result',{calendarOpen:document.getElementById('calendarDialog')?.open===true,pair:document.getElementById('pair')?.value??null,outstanding:snapshot()}));
 },true);
 Object.defineProperty(window,'__JUN_NAV_PASSIVE',{value:Object.freeze({read:()=>structuredClone(rows),outstanding:()=>structuredClone(snapshot())})});
}
module.exports={observeNavTransport};

