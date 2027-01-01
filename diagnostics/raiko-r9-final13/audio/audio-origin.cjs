'use strict';
// Observation-only. All native calls retain original argument, receiver,
// synchronous return/throw; no synthetic sound, game writes or timer changes.
function installAudioOrigin(){
 if(window.__qaExitOrigin)return;
 const Q={v:1,events:[],overflow:false,serial:0,bufferSerial:0,wrapped:[],errs:[],max:10000},nodes=new WeakMap(),buffers=new WeakMap(),decoded=new WeakMap(),chain=[];
 const now=()=>performance.now(),stk=()=>String(new Error().stack||'').split('\n').slice(2,26).join('\n');
 const compact=(a)=>Array.from(a??[]).map(v=>typeof v==='number'||typeof v==='string'||typeof v==='boolean'||v===null?v:typeof v);
 function route(){
  const core=window.__JUN_CORE,s=core?.sfx,sub=document.getElementById('rpgSubView'),app=document.getElementById('app'),floor=document.getElementById('pachiFloorBtn');
  return {seated:typeof s?.seated==='boolean'?s.seated:null,machine:window.__JUN_PACHI_MACHINE?.no??null,subOpen:!!sub?.classList.contains('open'),subTitle:String(document.getElementById('subViewTitle')?.textContent||'').slice(0,100),
   appClass:typeof app?.className==='string'?app.className.slice(0,90):null,appAria:app?.getAttribute('aria-hidden')??null,floorHidden:floor?.hidden??null,hidden:document.hidden,vis:document.visibilityState,url:location.pathname};
 }
 function emit(kind,fields={}){
  if(Q.events.length>=Q.max){Q.overflow=true;return}
  try{Q.events.push({kind,at:now(),route:route(),chain:chain.slice(-10),...fields})}catch(e){Q.errs.push(String(e).slice(0,200))}
 }
 function bid(b){
  if(!b||typeof b!=='object')return null;
  if(!buffers.has(b))buffers.set(b,++Q.bufferSerial);
  return buffers.get(b)
 }
 function nid(node,tag){
  if(!nodes.has(node)){const id=++Q.serial;nodes.set(node,{id,tag});return id}
  return nodes.get(node).id
 }
 function bufMeta(node){
  const b=node.buffer,s=window.__JUN_CORE?.sfx;let sample=null;
  if(b){
   for(const bank of ['samples','customBuffers']){try{const item=Object.entries(s?.[bank]||{}).find(([,v])=>v===b);if(item){sample=bank+'/'+item[0];break}}catch(_){} }
  }
  return {bufferId:bid(b),decodeId:b?decoded.get(b)??null:null,sample,bufferDuration:Number.isFinite(b?.duration)?b.duration:null,channels:b?.numberOfChannels??null,loop:!!node.loop,playbackRate:node.playbackRate?.value??null}
 }
 function tagMeta(node,tag){
  let x={id:nid(node,tag),tag,contextTime:node.context?.currentTime??null,contextState:node.context?.state??null};
  if(tag==='buffer')x={...x,...bufMeta(node)};
  return x
 }
 const safe=(kind,f)=>{try{f()}catch(e){Q.errs.push(kind+': '+String(e).slice(0,200))}};
 function nativeWrap(proto,k,f){
  const original=proto?.[k];if(typeof original!=='function')return;
  Object.defineProperty(proto,k,{configurable:true,writable:true,value:function(...args){return f.call(this,original,args)}});
  Q.wrapped.push(k)
 }
 for(const [type,ctor]of [['buffer',window.AudioBufferSourceNode],['oscillator',window.OscillatorNode]]){
  const p=ctor?.prototype;if(!p)continue;
  nativeWrap(p,'start',function(original,args){
   const callStack=stk(),ret=Reflect.apply(original,this,args);
   safe('start',()=>{const n=this,meta=tagMeta(n,type);emit('start',{...meta,args:compact(args),stack:callStack});
    n.addEventListener('ended',()=>safe('ended',()=>emit('ended',tagMeta(n,type))),{once:true});
   });return ret
  });
  nativeWrap(p,'stop',function(original,args){
   const callStack=stk(),ret=Reflect.apply(original,this,args);
   safe('stop',()=>emit('stop',{...tagMeta(this,type),args:compact(args),stack:callStack}));return ret
  });
  nativeWrap(p,'disconnect',function(original,args){
   const callStack=stk(),ret=Reflect.apply(original,this,args);
   if(nodes.has(this))safe('disconnect',()=>emit('disconnect',{...tagMeta(this,type),args:compact(args),stack:callStack}));return ret
  })
 }
 const C=(window.AudioContext||window.webkitAudioContext)?.prototype;let decodeSerial=0;
 if(C){
  for(const [name,tag]of [['createBufferSource','buffer'],['createOscillator','oscillator']]){
   nativeWrap(C,name,function(original,args){const ret=Reflect.apply(original,this,args);safe('create',()=>emit('create',{...tagMeta(ret,tag),stack:stk()}));return ret})
  }
  nativeWrap(C,'decodeAudioData',function(original,args){
   const id=++decodeSerial,callStack=stk(),ret=Reflect.apply(original,this,args);
   emit('decode-call',{decodeId:id,stack:callStack});
   // Observer side handler attached to the *same* native promise; never
   // used as the product's returned promise or as a replacement callback.
   if(ret&&typeof ret.then==='function')ret.then(b=>safe('decode-ok',()=>{decoded.set(b,id);emit('decode-ok',{decodeId:id,bufferId:bid(b),duration:b.duration})}),e=>safe('decode-reject',()=>emit('decode-reject',{decodeId:id,error:String(e)})));
   return ret
  })
 }
 function installSfx(){
  const s=window.__JUN_CORE?.sfx;if(!s)return false;
  for(const method of ['shoot','nailClink','raikoStartFoley','stopPachinkoFoley','stopCabinetSamples','playSample','playBuffer','playCustomSlot','tone','chucker','setCabinetDialogueMix','stopCustomBgm','setBgm','playSceneBgm','stopSceneBgm','init']){
   const f=s[method];if(typeof f!=='function')continue;
   s[method]=function(...args){
    const info={method,first:compact(args).slice(0,3),object1Buffer:typeof args[0]==='object'?bid(args[0]):null,stack:stk()};chain.push(info);
    if(method.startsWith('stop')||method==='playSample'||method==='setCabinetDialogueMix'||method==='playSceneBgm')emit('sfx-call',info);
    try{return Reflect.apply(f,this,args)}finally{chain.pop()}
   };Q.wrapped.push('sfx.'+method)
  }return true
 }
 document.addEventListener('click',e=>{const t=e.target?.closest?.('#pachiFloorBtn,#subViewBackBtn,#shootBtn,#loanBallsBtn,#sitMachineBtn');if(t)emit('trusted-click',{target:t.id,trusted:e.isTrusted})},true);
 window.__qaExitOrigin={mark:(label)=>emit('mark',{label}),installSfx,snapshot:()=>({v:Q.v,events:Q.events.slice(),overflow:Q.overflow,wrapped:Q.wrapped.slice(),errors:Q.errs.slice(),route:route()})};
}
function classify(e){
 const s=(e.stack||'')+' '+(e.createStack||'')+' '+(e.decodeStack||'')+' '+(e.chain||[]).map(x=>x.method+' '+x.stack).join(' ');
 const explicitCabinet=/\b(playPachiLegacyStoryBeat|stopPachiStoryVoice|startPachiShow|pachiShowPlayer|queueRaikoStoryBeat|pachiCabinetCueAudible|raikoStartFoley|nailClink|stopPachinkoFoley|cabinetCue|shootBall|pachiStoryVoice)\b/.test(s);
 const possibleVoice=/\bstartBuffer\b|\bplayStoryReady\b/.test(s);
 const possibleUi=/\b(returnFromPachinkoHall|openTown|openRpg|showTown|showRpg|openSubView|closeSubView|playTown|playUi|uiClick)\b/.test(s);
 // A generic voice start (the old detector) is not proof of cabinet origin;
 // preserve ambiguity, including both types of evidence.
 const label=explicitCabinet&&possibleUi?'CONFLICTING_STACKS':explicitCabinet?'CABINET_STACK':possibleUi?'UI_ROUTE_STACK':possibleVoice?'VOICE_UNRESOLVED':'UNRESOLVED';
 return {label,explicitCabinet,possibleVoice,possibleUi}
}
function analyze(q,old){
 const marks=q.events.filter(e=>e.kind==='trusted-click'&&e.trusted),a=marks.find(e=>e.target==='pachiFloorBtn'),b=marks.find(e=>e.target==='subViewBackBtn'&&(!a||e.at>=a.at)),d=new Map(),creates=new Map(),out=[];
 for(const e of q.events){
  if(e.kind==='decode-call')d.set(e.decodeId,e.stack);
  if(e.kind==='create')creates.set(e.id,e.stack);
 }
 for(const e of q.events.filter(e=>e.kind==='start')){
  const region=!a||e.at<a.at?'seat-before-exit':!b||e.at<b.at?'seat-exit-before-town':'town-navigation-or-after';
  const begin={...e,createStack:creates.get(e.id)||null,decodeStack:d.get(e.decodeId)||null},end=q.events.filter(y=>y.id===e.id&&y.at>=e.at&&['stop','ended','disconnect'].includes(y.kind));
  out.push({id:e.id,region,at:e.at,tag:e.tag,source:begin,classification:classify(begin),end,legacyCorrespondences:(old?.events||[]).filter(y=>y.kind==='start'&&Math.abs(y.at-e.at)<8)});
 }
 return {clickExit:a??null,clickTown:b??null,sources:out,postExit:out.filter(x=>x.region!=='seat-before-exit'),postExitCount:out.filter(x=>x.region!=='seat-before-exit').length,traceOverflow:q.overflow};
}
module.exports={installAudioOrigin,classify,analyze};
