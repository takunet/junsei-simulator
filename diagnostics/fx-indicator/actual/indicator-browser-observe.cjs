'use strict';
const A=require('node:assert/strict');
// Install only for the correctness run. Not during the performance run.
function installCanvasIndicatorObservation(){
 const proto=CanvasRenderingContext2D.prototype,states=new WeakMap(),active=c=>c.canvas?.id==='chart';
 function get(c){let s=states.get(c);if(!s){s={labels:[],rects:[],lines:[],clips:[],clipEvents:[],path:[],frames:0,order:0};states.set(c,s)}return s}
 function wrap(name,fn){const original=proto[name];proto[name]=function(...args){if(active(this))fn(this,args);return original.apply(this,args)}}
 wrap('clearRect',(c,[x,y])=>{if(x===0&&y===0){const last=get(c);states.set(c,{labels:[],rects:[],lines:[],clips:[],clipEvents:[],path:[],frames:last.frames+1,order:0})}});
 wrap('beginPath',c=>{get(c).path=[]});
 for(const n of ['moveTo','lineTo','rect'])wrap(n,(c,a)=>get(c).path.push({kind:n,args:a}));
 wrap('clip',c=>{const s=get(c);s.clips.push(s.path.slice());s.clipEvents.push({order:++s.order,path:s.path.slice()})});
 wrap('stroke',c=>{const s=get(c);s.lines.push({order:++s.order,style:String(c.strokeStyle),width:c.lineWidth,dash:c.getLineDash(),path:s.path.slice()})});
 for(const n of ['fillRect','strokeRect'])wrap(n,(c,a)=>{const s=get(c);s.rects.push({order:++s.order,kind:n,args:a,style:String(n==='fillRect'?c.fillStyle:c.strokeStyle),alpha:c.globalAlpha})});
 wrap('fillText',(c,[text,x,y,maxWidth])=>{const m=c.measureText(String(text)),w=maxWidth===undefined?m.width:Math.min(m.width,maxWidth),align=c.textAlign,l=align==='right'||align==='end'?x-w:align==='center'?x-w/2:x;
  get(c).labels.push({text:String(text),x,y,left:l,right:l+w,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent,font:c.font,align})});
 Object.defineProperty(window,'__indicatorCanvasEvidence',{value:()=>{const c=document.getElementById('chart')?.getContext('2d');return c?structuredClone(get(c)):null},configurable:true});
}
async function geometry(page,frame,{mode,expectedQuote,focus}){
 const inner=await frame.evaluate(({mode,expectedQuote,focus})=>{
  const d=id=>document.getElementById(id),r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
  const hit=(e,x,y)=>{const t=document.elementFromPoint(x,y);return t===e||e.contains(t)};
  const full=d('chart'),p=r(full),dock=document.querySelector('body>.dock'),ctl=d(focus?'indicatorFocusSettings':'indicatorSettings'),cp=r(ctl),close=d('heldDockClose');
  const oh=d('ohlc'),s=getComputedStyle(oh),ctx=document.createElement('canvas').getContext('2d');ctx.font=s.font;
  const quote=expectedQuote??'',width=ctx.measureText(quote).width;
  return {mode,focus:document.body.classList.contains('chart-focus'),plot:p,inner:{w:innerWidth,h:innerHeight},dock:r(dock),main:r(document.querySelector('body>main')),
   plotHits:[[p.x+2,p.y+2],[p.right-2,p.y+2],[p.x+2,p.bottom-2],[p.right-2,p.bottom-2],[p.x+p.w/2,p.y+p.h/2]].map(([x,y])=>hit(full,x,y)),
   setting:{...cp,hit:hit(ctl,cp.x+cp.w/2,cp.y+cp.h/2),visible:getComputedStyle(ctl).display!=='none',disabled:ctl.disabled,},
   close:{...r(close),hit:hit(close,r(close).x+r(close).w/2,r(close).y+r(close).h/2),hidden:d('heldDock').hidden,disabled:close.disabled},
   quote:{text:oh.textContent,prefixFits:width<=oh.clientWidth+1,expectedWidth:width,client:oh.clientWidth,scroll:oh.scrollWidth},bodyOverflow:document.documentElement.scrollWidth>innerWidth+1,
   labels:window.__indicatorCanvasEvidence?.()?.labels??[]};
 },{mode,expectedQuote,focus});
 A.equal(inner.focus,focus);A.ok(!inner.bodyOverflow&&inner.plot.h>=175&&inner.plotHits.every(Boolean));
 A.ok(inner.setting.w>=44&&inner.setting.h>=44&&inner.setting.hit&&inner.setting.visible&&!inner.setting.disabled);
 if(focus){A.ok(inner.plot.right<=inner.dock.x+1&&inner.plot.bottom<=inner.main.bottom+1);if(!inner.close.hidden)A.ok(inner.close.hit&&!inner.close.disabled&&inner.close.h>=44&&inner.close.w>=44)}
 if(mode!=='price'){A.ok(inner.quote.text.startsWith(expectedQuote)&&inner.quote.prefixFits,'canonical price prefix clipped in oscillator');A.ok(inner.labels.some(v=>v.text.includes(mode.toUpperCase())));}
 const p=await frame.locator('#chart').boundingBox(),target=await page.locator('#junTradeFrame').boundingBox(),vp=page.viewportSize();
 A.ok(p&&target&&vp&&p.x>=target.x-1&&p.y>=target.y-1&&p.x+p.width<=Math.min(vp.width,target.x+target.width)+1&&p.y+p.height<=Math.min(vp.height,target.y+target.height)+1);
 const outer=await page.evaluate(b=>[[b.x+2,b.y+2],[b.x+b.width-2,b.y+2],[b.x+2,b.y+b.height-2],[b.x+b.width-2,b.y+b.height-2],[b.x+b.width/2,b.y+b.height/2]].map(([x,y])=>{const e=document.elementFromPoint(x,y);return {id:e?.id,tag:e?.tagName}}),p);
 A.ok(outer.every(x=>x.id==='junTradeFrame'&&x.tag==='IFRAME'));return {...inner,outer};
}
async function nativeHit(page,frame,id){
 const l=frame.locator('#'+id);await l.scrollIntoViewIfNeeded();const b=await l.boundingBox();
 const local=await l.evaluate(e=>{const r=e.getBoundingClientRect(),v=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {hit:v===e||e.contains(v),width:r.width,height:r.height,disabled:e.disabled??false,type:e.type??null}});
 const outer=b&&await page.evaluate(q=>document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)?.id,b);
 A.ok(local.hit&&!local.disabled&&local.width>=44&&local.height>=44&&outer==='junTradeFrame');return {...local,outer};
}
// Only in a dedicated light performance case, without Canvas trace wrappers.
function installPerformanceObservation(){
 const gaps=[],tasks=[],slices=[],drawTasks=[];let live=false,last=null,observer=null,generation=0;
 function loop(t,g){if(!live||g!==generation)return;if(last!==null)gaps.push(t-last);last=t;requestAnimationFrame(v=>loop(v,g))}
 const supported=typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes.includes('longtask');
 if(supported){observer=new PerformanceObserver(e=>{if(live)for(const x of e.getEntries())tasks.push({start:x.startTime,duration:x.duration})});observer.observe({type:'longtask',buffered:false})}
 // R1 frozen scheduler callback signature. Preserve actual delay, timer id,
 // this/args/return; measure its own synchronous callback, never change time.
 const st=window.setTimeout;
 window.setTimeout=function(fn,delay,...args){
  if(typeof fn==='function'&&delay===0&&Function.prototype.toString.call(fn).includes('if(g!==generation)return;job=null;if(target)work()')){
   const original=fn;fn=function(...v){const at=performance.now(),record=live;try{return original.apply(this,v)}finally{if(record)slices.push({at,duration:performance.now()-at})}}
  }
  return st.call(this,fn,delay,...args)
 };
 // A lightweight bound on canvas work until the next microtask, not exact
 // private renderChart CPU. Do not install correctness/geometry traces here.
 const clear=CanvasRenderingContext2D.prototype.clearRect;
 CanvasRenderingContext2D.prototype.clearRect=function(...args){
  if(live&&this.canvas?.id==='chart'&&args[0]===0&&args[1]===0){const at=performance.now(),g=generation;queueMicrotask(()=>{if(live&&g===generation)drawTasks.push({at,duration:performance.now()-at})})}
  return clear.apply(this,args)
 };
 window.__indicatorPerformance={start(){gaps.length=0;tasks.length=0;slices.length=0;drawTasks.length=0;live=true;last=null;const g=++generation;requestAnimationFrame(v=>loop(v,g))},snapshot(){return {longTaskSupported:supported,rafGaps:gaps.slice(),longTasks:tasks.slice(),schedulerSlice:slices.slice(),canvasTaskUntilMicrotask:drawTasks.slice()}},stop(){const r=this.snapshot();live=false;generation++;return r}}
}
function percentile(rows,q){A.ok(rows.length);return [...rows].sort((a,b)=>a-b)[Math.min(rows.length-1,Math.ceil(q*rows.length)-1)]}
module.exports={installCanvasIndicatorObservation,geometry,nativeHit,installPerformanceObservation,percentile};
