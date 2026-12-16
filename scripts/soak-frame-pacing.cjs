'use strict';
const fs=require('node:fs');
const {performance}=require('node:perf_hooks');
const {gzipSync}=require('node:zlib');

const PROBE='__JUNSEI_HOSTED_FRAME_PACING_V1__';
const capacity=262144;
const clock=()=>performance.timeOrigin+performance.now();

// Serialized by Playwright. Do not close over Node variables or patch browser APIs.
function installFrameProbe({key,capacity}){
  if(window!==window.top||Object.hasOwn(window,key))return;
  let end,delta,flags,costs;
  const events=[], lost=new Set();
  let armed=false,done=false,hidden=false,hiddenSince=null,raf=0,last=null,lastFlags=0,edge=0;
  let length=0, callbacks=0,dropped=0, costN=0, droppedEvents=0, invalidStamps=0, started=null,stopped=null;
  const maxEvents=2048, stamp=()=>performance.now();
  function event(kind,info={}){
    if(events.length<maxEvents)events.push({kind,at:stamp(),...info});
    else droppedEvents++;
  }
  const canvasLabel=c=>({id:c?.id||null,renderer:c?.dataset?.renderer||c?.dataset?.townWebgl||null,connected:!!c?.isConnected});
  function visibility(){
    const hiddenNow=document.hidden;
    if(hiddenNow===hidden)return;
    const now=stamp();
    event(hiddenNow?'hidden':'visible',hiddenNow?{}:{since:hiddenSince});
    hidden=hiddenNow;hiddenSince=hiddenNow?now:null;
    last=null;lastFlags=0; // never construct a giant frame interval across a hidden window
  }
  function contextLost(e){
    if(e.target?.tagName!=='CANVAS')return;
    event('contextlost',canvasLabel(e.target));
    if(e.target.isConnected)lost.add(e.target);
    edge|=1;
  }
  function contextRestored(e){
    if(e.target?.tagName!=='CANVAS')return;
    event('contextrestored',canvasLabel(e.target));
    lost.delete(e.target);edge|=1;
  }
  function frame(ts){
    if(!armed||done)return;
    const checkCost=((++callbacks&255)===0);
    const entered=checkCost?stamp():0;
    if(lost.size)for(const c of lost){
      if(!c.isConnected){lost.delete(c);edge|=1;event('lost-canvas-detached',canvasLabel(c));}
    }
    const tags=(lost.size?1:0)|(checkCost?2:0);
    if(hidden){last=null;lastFlags=0;}
    else{
      if(last!==null){
        const ms=ts-last;
        if(ms>0){
          if(length<capacity){end[length]=ts;delta[length]=ms;flags[length]=tags|lastFlags|edge;length++;}
          else dropped++;
        }else invalidStamps++;
      }
      last=ts;lastFlags=tags;edge=0;
    }
    raf=requestAnimationFrame(frame);
    if(checkCost&&costN<costs.length)costs[costN++]=stamp()-entered;
  }
  const calibration=()=>({timeOrigin:performance.timeOrigin,stamp:stamp(),visibility:document.visibilityState});
  function start(){
    if(armed||done)return;
    end=new Float64Array(capacity);delta=new Float32Array(capacity);flags=new Uint8Array(capacity);
    costs=new Float32Array(2048);started=stamp();armed=true;
    hidden=document.hidden;hiddenSince=hidden?started:null;
    event('started',{hidden});
    document.addEventListener('visibilitychange',visibility,{passive:true});
    document.addEventListener('webglcontextlost',contextLost,{capture:true,passive:true});
    document.addEventListener('webglcontextrestored',contextRestored,{capture:true,passive:true});
    raf=requestAnimationFrame(frame);
  }
  function stop(){
    if(!armed||done)return;
    stopped=stamp();done=true;cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange',visibility);
    document.removeEventListener('webglcontextlost',contextLost,true);
    document.removeEventListener('webglcontextrestored',contextRestored,true);
    event('stopped',{hidden});
  }
  function snapshot(){
    if(!armed)return null;
    stop();
    return {timeOrigin:performance.timeOrigin,started,stopped,length,callbacks,dropped,droppedEvents,invalidStamps,
      bytes:end.byteLength+delta.byteLength+flags.byteLength+costs.byteLength,
      end:Array.from(end.subarray(0,length)),delta:Array.from(delta.subarray(0,length)),
      flags:Array.from(flags.subarray(0,length)),costs:Array.from(costs.subarray(0,costN)),events};
  }
  Object.defineProperty(window,key,{value:{start,stop,calibration,snapshot},configurable:true});
}

const sum=x=>x.reduce((a,b)=>a+b,0);
const round=x=>Number.isFinite(x)?Number(x.toFixed(3)):null;
function quantiles(samples){
  if(!samples.length)return {count:0,medianMs:null,p95Ms:null,p99Ms:null,maxMs:null};
  const s=samples.slice().sort((a,b)=>a-b), n=s.length, mid=n>>1;
  const median=n%2?s[mid]:(s[mid-1]+s[mid])*.5;
  const rank=p=>s[Math.ceil(p*n)-1];
  return {count:n,medianMs:round(median),p95Ms:round(rank(.95)),p99Ms:round(rank(.99)),maxMs:round(s.at(-1))};
}

function align(raw,observations){
  const points=observations.filter(x=>x.client?.timeOrigin===raw.timeOrigin&&x.after>=x.before).map(x=>{
    const shift=(x.before+x.after)/2-(x.client.timeOrigin+x.client.stamp);
    return {shift,half:(x.after-x.before)/2};
  }).sort((a,b)=>a.half-b.half);
  if(!points.length)return null;
  const best=points[0];
  // With no assumptions about asymmetric IPC, conservatively bracket from
  // the smallest observed round trip and expand for cross-check disagreement.
  const extra=Math.max(0,...points.map(p=>Math.abs(p.shift-best.shift)-p.half));
  const pad=1+best.half+extra;
  return {shift:best.shift,pad,samples:points.length,usable:pad<=75};
}

function diagnosticsByName(rows,pad){
  const groups=new Map();
  for(const r of rows){
    if(!Number.isFinite(r.start)||!Number.isFinite(r.end)||r.end<r.start)continue;
    if(!groups.has(r.kind))groups.set(r.kind,[]);
    groups.get(r.kind).push({a:r.start-pad,b:r.end+pad});
  }
  for(const g of groups.values())g.sort((x,y)=>x.a-y.a);
  return groups;
}
function overlaps(range,a,b){
  // Sorted diagnostics are sparse (<100 in a 30-minute run).
  for(const x of range){if(x.a>b)return false;if(x.b>=a)return true;}
  return false;
}
function hiddenTotal(events,rawStart,rawEnd){
  let hidden=false, prev=rawStart, total=0, spans=0;
  function add(a,b){const duration=Math.max(0,Math.min(rawEnd,b)-Math.max(rawStart,a));if(duration){total+=duration;spans++;}}
  for(const e of events){
    if(e.kind==='started'){hidden=e.hidden;prev=e.at;}
    if(e.kind==='hidden'){hidden=true;prev=e.at;}
    if(e.kind==='visible'&&hidden){add(prev,e.at);hidden=false;}
    if(e.kind==='stopped'&&hidden){add(prev,e.at);hidden=false;}
  }
  if(hidden)add(prev,rawEnd);
  return {count:spans,observedMs:round(total)};
}

function summarize(raw,{windowStart,windowEnd,observations=[],diagnostics=[],phaseMarks=[]}){
  if(!raw||raw.started===null)return {status:'unavailable',reason:'No probe in the sampled document'};
  const timing=align(raw,observations);
  const comparable=timing?.usable===true;
  const toHost=t=>raw.timeOrigin+t+(timing?.shift||0);
  const fromHost=t=>t-(raw.timeOrigin+(timing?.shift||0));
  // If the clocks cannot be aligned, export only the visible document
  // distribution; never claim the host window or diagnostic attribution.
  const lower=comparable?windowStart+timing.pad:-Infinity;
  const upper=comparable?windowEnd-timing.pad:Infinity;
  const groups=comparable?diagnosticsByName(diagnostics,timing.pad):new Map();
  const visible=[], clean=[], contextLost=[], own=[], overlapped={};
  const byPhase={};let phaseIndex=-1, trimmed=0, previous=0, invalid=0;
  for(let i=0;i<raw.length;i++){
    const t=raw.end[i],ms=raw.delta[i];
    if(!(Number.isFinite(t)&&Number.isFinite(ms)&&ms>0)){invalid++;continue;}
    const b=toHost(t),a=b-ms;
    if(a<lower||b>upper){trimmed++;continue;}
    visible.push(ms);
    const tag=raw.flags[i];
    const context=!!(tag&1), ownCost=!!(tag&2);
    let knownOverlap=false;
    if(context)contextLost.push(ms);
    if(ownCost)own.push(ms);
    for(const [kind,range] of groups){
      if(!overlaps(range,a,b))continue;
      (overlapped[kind]??=[]).push(ms);knownOverlap=true;
    }
    if(!comparable||context||ownCost||knownOverlap)continue;
    clean.push(ms);
    while(phaseIndex+1<phaseMarks.length&&phaseMarks[phaseIndex+1].at<=b)phaseIndex++;
    if(phaseIndex>=0&&a<phaseMarks[phaseIndex].at){previous++;continue;}
    const phase=phaseIndex>=0?phaseMarks[phaseIndex].label:'baseline';
    (byPhase[phase]??=[]).push(ms);
  }
  const sliceStart=comparable?fromHost(lower):raw.started;
  const sliceEnd=comparable?fromHost(upper):(raw.stopped??raw.end.at(-1)??sliceStart);
  const sources=Object.fromEntries([...groups.keys()].map(k=>[k,quantiles(overlapped[k]||[])]));
  const contextEvents=raw.events.filter(e=>['contextlost','contextrestored','lost-canvas-detached'].includes(e.kind)
    &&e.at>=sliceStart&&e.at<=sliceEnd);
  return {
    status:!comparable?'clock-uncertain':raw.dropped||raw.droppedEvents||trimmed===raw.length?'incomplete':'measured',
    metric:'document.requestAnimationFrame callback timestamps, adjacent visible intervals; not presented GPU frames',
    statistic:'median (middle pair averaged), p95/p99 nearest rank, milliseconds; raw Float32 interval precision',
    desiredHostWindowSec:round((windowEnd-windowStart)/1000),
    timing:timing?{calibrations:timing.samples,offsetMs:round(timing.shift),boundaryGuardMs:round(timing.pad),aligned:comparable}:null,
    trackedWindow:comparable?{fromMs:round(toHost(raw.started)-windowStart),
      toMs:round(toHost(raw.stopped??raw.end.at(-1)??raw.started)-windowStart), visibleIntervalMs:round(sum(visible))}:null,
    intervals:{visible:quantiles(visible), outsideKnownDiagnosticAndContext:comparable?quantiles(clean):null,
      overlappingContext:quantiles(contextLost), overlappingObserverCostChecks:quantiles(own), overlappingDiagnostic:sources,
      byPhaseWithoutKnownOverlap:comparable?Object.fromEntries(Object.entries(byPhase).map(([k,v])=>[k,quantiles(v)])):null},
    coverage:{callbacks:raw.callbacks,captured:raw.length,dropped:raw.dropped,trimmed,invalid:invalid+raw.invalidStamps,
      noUniquePhase:previous, droppedEvents:raw.droppedEvents, hidden:hiddenTotal(raw.events,sliceStart,sliceEnd),
      contextEvents:contextEvents.map(e=>({...e,at:comparable?round(toHost(e.at)-windowStart):round(e.at-raw.started)}))},
    observer:{bufferBytes:raw.bytes, measuredEveryCallbacks:256,costObserved:quantiles(raw.costs),
      method:'two performance.now calls bracket the observer JS + RAF registration on sparse flagged callbacks; no layout, canvas readback or forced synchronization',
      limitations:'Excludes browser wakeups, rendering cost from an extra RAF, protocol serialization and total perturbation. A control run with the same uninstrumented route is needed to bound those.'},
    notes:['Diagnostic categories may overlap; they are not causal or mutually exclusive.',
      'Context events are document capture events, not evidence of a crash; renderer disposal may lose contexts and already detached canvases may be unobservable.',
      'Whole-document callbacks in this hosted runner, not display latency/FPS of a specific game, GPU rendering/present time, long tasks, real-phone behavior or input latency.']
  };
}

function createFramePacing(out){
  const diagnostics=[],observations=[],phaseMarks=[],errors=[];
  function recordError(e){if(errors.length<20)errors.push(String(e));}
  return {
    mark(label,monotonicNow){phaseMarks.push({label,at:performance.timeOrigin+monotonicNow});},
    async install(page){try{await page.addInitScript(installFrameProbe,{key:PROBE,capacity});}catch(e){recordError(e);}},
    observation(client,before,after){if(client)observations.push({client,before,after});},
    clock,issue:recordError,
    async observe(kind,fn){
      const start=clock();
      try{return await fn();}
      finally{diagnostics.push({kind,start,end:clock()});}
    },
    async export(page,start,elapsed,goal,blob,hostTrialStatus){
      let timer;
      try{
        const raw=await Promise.race([page?.isClosed()||!page?null:page.evaluate(key=>window[key]?.snapshot()??null,PROBE),
          new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('No probe result after finalization deadline')),8500);})]);
        const windowStart=performance.timeOrigin+start;
        const windowEnd=windowStart+Math.min(elapsed,goal);
        const context={windowStart,windowEnd,observations,diagnostics,phaseMarks};
        const result={blob,hostTrialStatus,errors,...summarize(raw,context)};
        fs.writeFileSync(out+'/frame-pacing.json',JSON.stringify(result,null,2)+'\n');
        if(raw&&process.env.SOAK_FRAME_PACING_RAW==='1')
          fs.writeFileSync(out+'/frame-pacing.raw.json.gz',gzipSync(JSON.stringify({blob,raw,context})));
      }catch(e){
        recordError(e);
        fs.writeFileSync(out+'/frame-pacing.json',JSON.stringify({blob,hostTrialStatus,status:'unavailable',errors})+'\n');
      }finally{clearTimeout(timer);}
    }
  };
}
module.exports={createFramePacing,installFrameProbe,quantiles,summarize,PROBE};
