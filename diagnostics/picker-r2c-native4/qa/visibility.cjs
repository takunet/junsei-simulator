'use strict';
const A=require('node:assert/strict');
const ids=['medal','smart','rhythm','peak','crane','air'];
// Diagnostic only. Delegate every call to the browser's actual IntersectionObserver.
// No synthetic entry, game input, RNG value, save, animation setting or geometry is substituted.
async function install(p){
 await p.addInitScript(()=>{
  const Native=window.IntersectionObserver;if(!Native)return;
  const q=window.__qaR2cIO={seq:0,events:[],overflow:false,last:{},live:{},native:true,visibility:[]};
  // Passive diagnostic-only witness; the browser emits the actual event.
  document.addEventListener('visibilitychange',e=>{
   if(q.visibility.length>=64){q.overflow=true;return;}
   q.visibility.push({hidden:document.hidden,state:document.visibilityState,trusted:e.isTrusted,t:performance.now()});
  });
  const push=e=>{if(q.events.length>=4096){q.overflow=true;return;}q.events.push({t:performance.now(),...e})};
  class Witness extends Native{
   constructor(cb,opts){
    const witness={id:++q.seq,scoped:false,disconnected:false};
    super(function(entries,io){
     const scoped=entries.filter(e=>e.target?.matches?.('#gcMachinePicker .gcCabinetArt'));
     const rows=scoped.map(e=>({tab:e.target.closest('[data-tab]')?.dataset.tab,before:e.target.dataset.demoVisible,ratio:e.intersectionRatio,intersecting:e.isIntersecting,rect:{x:e.intersectionRect.x,y:e.intersectionRect.y,w:e.intersectionRect.width,h:e.intersectionRect.height}}));
     cb.call(this,entries,io);
     if(rows.length){for(const [i,x]of rows.entries()){x.after=scoped[i].target.dataset.demoVisible;if(!witness.disconnected)q.last[witness.id+':'+x.tab]=x;}push({kind:'callback',id:witness.id,disconnected:witness.disconnected,rows})}
    },opts);
    this.__r2cWitness=witness;
   }
   observe(target){
    const w=this.__r2cWitness;
    if(target?.matches?.('#gcMachinePicker .gcCabinetArt')){w.scoped=true;w.disconnected=false;q.live[w.id]=true;push({kind:'observe',id:w.id,tab:target.closest('[data-tab]')?.dataset.tab})}
    return super.observe(target)
   }
   disconnect(){
    const w=this.__r2cWitness;const result=super.disconnect();if(w.scoped){w.disconnected=true;delete q.live[w.id];push({kind:'disconnect',id:w.id})}return result
   }
  }
  window.IntersectionObserver=Witness;
 });
}
async function scrollTo(p,where){
 const info=await p.locator('#gcMachinePicker').evaluate((picker,where)=>{
  const b=picker.closest('.sub-body')||picker.closest('#subViewBody');if(!b)throw Error('no arcade scroll container');
  const before=b.scrollTop,max=b.scrollHeight-b.clientHeight;b.scrollTo({top:where==='top'?0:max,behavior:'instant'});
  return{before,max,after:b.scrollTop,client:b.clientHeight};
 },where);
 await p.waitForTimeout(140);return info;
}
async function measure(p){
 return p.evaluate(()=>{
  const el=document.querySelector('#gcMachinePicker'),q=window.__qaR2cIO;
  if(!el)return{missing:true,live:Object.keys(q?.live||{}),hidden:document.hidden,events:q?.events?.length||0};
  const body=el.closest('.sub-body')||el.closest('#subViewBody'),br=body.getBoundingClientRect();
  const live=Object.keys(q?.live||{}).map(Number),id=live[0];
  const rows=[...el.querySelectorAll('.gcTabBtn')].map(b=>{
   const art=b.querySelector('.gcCabinetArt'),screen=art.querySelector('.gcCabinetScreen'),r=art.getBoundingClientRect(),style=getComputedStyle(screen);
   const w=Math.max(0,Math.min(r.right,br.right,innerWidth)-Math.max(r.left,br.left,0)),h=Math.max(0,Math.min(r.bottom,br.bottom,innerHeight)-Math.max(r.top,br.top,0)),ratio=(w*h)/(r.width*r.height||1);
   const a=screen.getAnimations().find(x=>x.animationName==='gcHallDemo');
   return {tab:b.dataset.tab,visible:art.dataset.demoVisible,observed:q?.last?.[id+':'+b.dataset.tab]||null,ratio,rect:{x:r.x,y:r.y,w:r.width,h:r.height},play:style.animationPlayState,name:style.animationName,currentTime:typeof a?.currentTime==='number'?a.currentTime:null,position:style.backgroundPosition,seat:b.dataset.seat};
  });
  return {rows,live,missing:false,hidden:document.hidden,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,pause:el.dataset.demoPaused,quiet:el.dataset.quiet,pickerHidden:el.hidden,inert:el.inert,scrollTop:body.scrollTop,maxScroll:body.scrollHeight-body.clientHeight,events:q?.events?.length||0,overflow:!!q?.overflow};
 });
}
async function stable(p){
 await p.waitForFunction(()=>{
  const el=document.querySelector('#gcMachinePicker'),q=window.__qaR2cIO;if(!el||el.hidden||el.dataset.demoPaused!=='false'||!q||Object.keys(q.live).length!==1)return false;
  const id=Object.keys(q.live)[0],body=el.closest('.sub-body')||el.closest('#subViewBody'),br=body.getBoundingClientRect();
  return [...el.querySelectorAll('.gcCabinetArt')].every(a=>{
   const tab=a.closest('[data-tab]').dataset.tab,obs=q.last[id+':'+tab],r=a.getBoundingClientRect();if(!obs)return false;
   const w=Math.max(0,Math.min(r.right,br.right,innerWidth)-Math.max(r.left,br.left,0)),h=Math.max(0,Math.min(r.bottom,br.bottom,innerHeight)-Math.max(r.top,br.top,0)),ratio=w*h/(r.width*r.height||1);
   const expected=String(obs.intersecting&&obs.ratio>=.01);if(a.dataset.demoVisible!==expected)return false;
   if(ratio<=.0001&&expected!=='false')return false;
   if(ratio>=.02&&expected!=='true')return false;
   return true;
  });
 },{},{timeout:6000});
}
function compare(a,b){
 A.equal(a.rows.length,6);A.equal(b.rows.length,6);A.deepEqual(a.rows.map(r=>r.tab),ids);A.deepEqual(b.rows.map(r=>r.tab),ids);
 A.equal(a.live.length,1);A.deepEqual(a.live,b.live);A.equal(a.hidden,false);A.equal(a.reducedMotion,false);A.equal(b.reducedMotion,false);A.equal(a.pause,'false');A.equal(a.overflow,false);A.equal(b.overflow,false);
 const running=[],paused=[];
 for(let i=0;i<6;i++){
  const x=a.rows[i],y=b.rows[i];A.equal(x.visible,y.visible);A.ok(x.observed&&y.observed);A.equal(x.visible,String(x.observed.intersecting&&x.observed.ratio>=.01));
  if(x.ratio<=.0001)A.equal(x.visible,'false');if(x.ratio>=.02)A.equal(x.visible,'true');
  if(x.visible==='true'){
   A.equal(x.play,'running');A.equal(y.play,'running');A.ok(Number.isFinite(x.currentTime)&&Number.isFinite(y.currentTime));A.ok(y.currentTime-x.currentTime>=220,'visible time did not move '+x.tab);
   running.push(x.tab);
  }else{
   A.equal(x.play,'paused');A.equal(y.play,'paused');A.ok(Number.isFinite(x.currentTime)&&Number.isFinite(y.currentTime));A.ok(Math.abs(y.currentTime-x.currentTime)<=2,'offscreen advanced '+x.tab);A.equal(x.position,y.position);paused.push(x.tab)
  }
 }return{running,paused};
}
async function phase(p,where){
 const scroll=await scrollTo(p,where);await stable(p);const first=await measure(p);await p.waitForTimeout(500);const last=await measure(p);const states=compare(first,last);return{where,scroll,first,last,...states};
}
async function scrollStudy(p,width,record){
 const top=await phase(p,'top'),bottom=await phase(p,'bottom'),again=await phase(p,'top');
 A.ok(bottom.first.scrollTop>=top.first.scrollTop);A.ok(again.first.scrollTop<=bottom.first.scrollTop);A.ok(top.running.length>0&&again.running.length>0);
 const resumed=top.running.filter(x=>bottom.paused.includes(x)&&again.running.includes(x));
 if(width<=390){A.ok(bottom.first.scrollTop>top.first.scrollTop+30,'no actual body scroll');A.ok(resumed.length>0&&[...top.paused,...bottom.paused].length>0,'no offscreen→resume pair')}
 record('r2c-viewport-scroll',{top,bottom,again,resumed,realNativeObserver:true,actualScrollOffsets:[top.first.scrollTop,bottom.first.scrollTop,again.first.scrollTop]});
 return{resumed,observer:again.first.live[0]};
}
async function pausedGate(p,reason){
 const stopped=()=>{const q=window.__qaR2cIO,p=document.querySelector('#gcMachinePicker');return q&&Object.keys(q.live).length===0&&(!p||p.dataset.demoPaused==='true'||p.hidden)&&(!p||[...p.querySelectorAll('.gcCabinetArt')].every(a=>a.dataset.demoVisible==='false'))};
 // A hidden page can suspend RAF. The diagnostic polls from Node, not the page's RAF/timer.
 if(reason==='document-hidden'){
  const deadline=Date.now()+6000;let done=false;
  do{if(await p.evaluate(stopped)){done=true;break}await new Promise(r=>setTimeout(r,100))}while(Date.now()<deadline);
  A.ok(done,'native hidden observer did not disconnect');
 }else await p.waitForFunction(stopped,{},{timeout:6000});
 const first=await measure(p);await p.waitForTimeout(430);const last=await measure(p);
 for(const [i,x]of (first.rows||[]).entries()){
  const y=last.rows[i];A.equal(x.visible,'false');A.equal(y.visible,'false');A.ok(x.name==='none'||x.play==='paused'||x.currentTime===null);A.ok(y.name==='none'||y.play==='paused'||y.currentTime===null);
  if(Number.isFinite(x.currentTime)&&Number.isFinite(y.currentTime)){A.ok(Math.abs(x.currentTime-y.currentTime)<=2);A.equal(x.position,y.position)}
 }
 const log=await p.evaluate(()=>({events:window.__qaR2cIO.events,live:Object.keys(window.__qaR2cIO.live),overflow:window.__qaR2cIO.overflow}));A.equal(log.live.length,0);A.equal(log.overflow,false);
 return{reason,first,last,events:log.events.slice(-35)};
}
async function resumeGate(p,oldId,reason){
 await scrollTo(p,'top');await stable(p);const x=await measure(p);A.equal(x.live.length,1);if(oldId!==null&&oldId!==undefined)A.notEqual(x.live[0],oldId);
 const before=x;await p.waitForTimeout(460);const after=await measure(p);const states=compare(before,after);A.ok(states.running.length>0);
 const q=await p.evaluate(()=>window.__qaR2cIO.events);const stale=q.filter(e=>e.kind==='callback'&&e.disconnected&&e.id===oldId);for(const e of stale)for(const r of e.rows)A.equal(r.after,r.before,'disconnected callback mutated visible state');
 // A naturally delayed old callback is recorded, never induced in the real lane.
 return{reason,oldId,newId:x.live[0],first:before,last:after,...states,oldDisconnect:oldId===null||oldId===undefined?null:q.some(e=>e.kind==='disconnect'&&e.id===oldId),staleObserved:stale.length,staleCallbacks:stale};
}
async function quietStudy(p,tap,oldId,record){
 await tap('gcCalm');const stop=await pausedGate(p,'quiet');A.equal(stop.first.quiet,'true');
 await tap('gcCalm');const resume=await resumeGate(p,oldId,'quiet-off');A.ok(resume.oldDisconnect);record('r2c-quiet',{stop,resume});
 return resume.newId;
}
async function reducedStudy(p,oldId,record){
 await p.emulateMedia({reducedMotion:'reduce'});const stop=await pausedGate(p,'OS reduced-motion emulation');A.equal(stop.first.reducedMotion,true);
 A.ok((stop.first.rows||[]).every(r=>r.name==='none'));
 await p.emulateMedia({reducedMotion:'no-preference'});const resume=await resumeGate(p,oldId,'OS reduced-motion off');A.ok(resume.oldDisconnect);
 record('r2c-os-reduced',{fixedMediaEmulation:true,stop,resume});return resume.newId;
}
const readVisibility=p=>p.evaluate(()=>({hidden:document.hidden,state:document.visibilityState,events:window.__qaR2cIO.visibility.slice()}));
async function pollVisibility(p,hidden,offset,ms=5000){
 const state=hidden?'hidden':'visible',deadline=Date.now()+ms,samples=[];let last;
 // Native document getters and browser event evidence, sampled by Node wall clock.
 // No CDP visibility emulation, synthetic events, property override or game mutation.
 do{
  last=await readVisibility(p);samples.push({hidden:last.hidden,state:last.state,eventCount:last.events.length});
  if(last.hidden===hidden&&last.state===state&&last.events.slice(offset).some(e=>e.trusted&&e.hidden===hidden&&e.state===state))return{observed:true,last,samples};
  await new Promise(r=>setTimeout(r,100));
 }while(Date.now()<deadline);
 return{observed:false,last,samples};
}
async function hiddenStudy(p,ctx,oldId,record){
 let other=null;const before=await readVisibility(p);A.equal(before.hidden,false);A.equal(before.state,'visible');
 try{other=await ctx.newPage();await other.bringToFront();
  const background=await pollVisibility(p,true,before.events.length);
  const otherVisible=await other.evaluate(()=>({hidden:document.hidden,state:document.visibilityState}));
  if(!background.observed){
   const sawHidden=background.samples.some(x=>x.hidden)||background.last.events.slice(before.events.length).some(e=>e.hidden);
   record('r2c-document-hidden',{status:sawHidden?'OBSERVED_INCOMPLETE_NG':'UNOBSERVED_HEADED',actualDocumentHidden:sawHidden,before,background,otherVisible});
   A.ok(!sawHidden,'native hidden signal appeared without trusted stable event proof');return oldId;
  }
  A.deepEqual(otherVisible,{hidden:false,state:'visible'});
  const stop=await pausedGate(p,'document-hidden');A.equal(stop.first.hidden,true);A.equal(stop.last.hidden,true);
  await p.bringToFront();const visible=await pollVisibility(p,false,background.last.events.length);
  A.ok(visible.observed,'native visible/trusted event not observed after real foreground tab');
  const resume=await resumeGate(p,oldId,'document-visible');A.ok(resume.oldDisconnect);
  record('r2c-document-hidden',{status:'OBSERVED_NATIVE',actualDocumentHidden:true,before,background,otherVisible,stop,visible,resume});return resume.newId;
 }finally{if(other)await other.close();await p.bringToFront()}
}
async function finishLog(p,record){
 const q=await p.evaluate(()=>({events:window.__qaR2cIO.events,live:Object.keys(window.__qaR2cIO.live),overflow:window.__qaR2cIO.overflow,native:window.__qaR2cIO.native}));A.ok(q.native&&!q.overflow);A.equal(q.live.length,0);record('r2c-observer-native-log',q);
}
module.exports={install,scrollTo,measure,stable,compare,scrollStudy,pausedGate,resumeGate,quietStudy,reducedStudy,hiddenStudy,finishLog,readVisibility,pollVisibility};
