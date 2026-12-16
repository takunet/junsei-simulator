'use strict';
// Optional observers for a pinned, offline Playwright soak only.
// Install before goto. No browser launch, GC, fetch, per-frame hook or saved-state writes.
function installMemoryProbe() {
  if (Object.hasOwn(window,'__JUN_MEMORY_OBSERVE')) return;
  const cap=384, audioCap=96, recentCap=32;
  const tracks=typeof WeakRef==='function';
  const ids=new WeakMap(), canvases=[], decoded=[],recent=[];
  let contextsSeen=0, pending=0, pendingPeak=0, pendingInput=0, pendingInputPeak=0,
    decodedSeen=0, decodeFailures=0, decodeUnobserved=0;
  function push(bucket,row,limit){if(bucket.length>=limit)bucket.shift();bucket.push(row);}
  const contextDesc=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'getContext');
  if(contextDesc&&typeof contextDesc.value==='function'){
    const get=contextDesc.value;
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{...contextDesc,value:function(...args){
      const result=Reflect.apply(get,this,args);
      if(result&&!ids.has(this)){
        ids.set(this,++contextsSeen);
        if(tracks)push(canvases,{ref:new WeakRef(this),id:contextsSeen,kind:String(args[0])},cap);
      }
      return result;
    }});
  }
  const proto=window.BaseAudioContext?.prototype;
  const decodeDesc=proto&&Object.getOwnPropertyDescriptor(proto,'decodeAudioData');
  if(decodeDesc&&typeof decodeDesc.value==='function'){
    const decode=decodeDesc.value;
    Object.defineProperty(proto,'decodeAudioData',{...decodeDesc,value:function(...args){
      const input=args[0]?.byteLength||0, began=performance.now();
      let job;
      try { job=Reflect.apply(decode,this,args); }
      catch(error){decodeFailures++;throw error;}
      if(!job||typeof job.then!=='function'){decodeUnobserved++;return job;}
      pending++;pendingPeak=Math.max(pendingPeak,pending);
      pendingInput+=input;pendingInputPeak=Math.max(pendingInputPeak,pendingInput);
      // Watch without replacing the native return value or any success/failure callback.
      job.then(buffer=>{
        pending--;pendingInput-=input;decodedSeen++;
        const bytes=4*buffer.length*buffer.numberOfChannels;
        if(tracks)push(decoded,{ref:new WeakRef(buffer),bytes},audioCap);
        push(recent,{input,bytes,ms:Math.round(performance.now()-began),hz:buffer.sampleRate,channels:buffer.numberOfChannels},recentCap);
      },()=>{pending--;pendingInput-=input;decodeFailures++;});
      return job;
    }});
  }
  const byDOM=c=>({
    id:c.id||null,className:c.className||null,width:c.width,height:c.height,
    visible:c.isConnected&&c.getClientRects().length>0&&getComputedStyle(c).visibility!=='hidden',
    connected:c.isConnected,inSubview:!!c.closest('#subViewBody'),nominalOneColorBytes:4*c.width*c.height
  });
  function snapshot(){
    const core=window.__JUN_CORE,sfx=core?.sfx, scene=window.__JUN_3D?.getTownState?.();
    const s=sfx?.activeCustomBgm?.buffer, pcm=b=>b?4*b.length*b.numberOfChannels:0;
    const pool=[s,...Object.values(sfx?.samples||{}),...Object.values(sfx?.customBuffers||{}),sfx?.reverb?.buffer,sfx?.ambienceNode?.buffer];
    const accountedPcm=[...new Set(pool)].reduce((n,b)=>n+pcm(b),0);
    const activeNodes=[...document.querySelectorAll('canvas')].map(c=>({...byDOM(c),probeId:ids.get(c)||null}));
    const seen=[];
    for(const entry of canvases){
      const canvas=entry.ref.deref();
      if(canvas)seen.push({...byDOM(canvas),probeId:entry.id,kind:entry.kind});
    }
    const observedBuffers=decoded.filter(r=>r.ref.deref());
    return {
      phase:document.querySelector('#rpgSubView.open #subViewTitle')?.textContent||null,
      viewport:[innerWidth,innerHeight,devicePixelRatio],position:scene?[scene.junX,scene.junZ]:null,
      domCanvas:activeNodes,knownCanvas:seen,canvasContextCountSinceLaunch:contextsSeen,trackedCanvasLimit:cap,
      audio:{state:sfx?.ctx?.state||null,hz:sfx?.ctx?.sampleRate||null,track:sfx?.trackId||null,
        activeCabinetPcm:pcm(s),accountedPublicPcm:accountedPcm,
        pending,pendingPeak,pendingInput,pendingInputPeak,decodedSeen,decodeFailures,decodeUnobserved,
        recent:recent.slice(),weakLiveDecodeCount:observedBuffers.length,
        weakLiveDecodeEstBytes:observedBuffers.reduce((n,r)=>n+r.bytes,0),trackedDecodeLimit:audioCap},
      weakReferences:tracks
    };
  }
  Object.defineProperty(window,'__JUN_MEMORY_OBSERVE',{value:Object.freeze({snapshot}),configurable:true});
}
async function memorySample({page,cdp,label,withProbe=false}) {
  const run=async(method)=>{try{return await cdp.send(method);}catch(error){return{unsupported:String(error.message||error)};}};
  const performance=await run('Performance.getMetrics');
  const map=Object.fromEntries((performance.metrics||[]).map(({name,value})=>[name,value]));
  const dom=await run('Memory.getDOMCounters');
  const engineStorage=await run('Runtime.getHeapUsage');
  const app=await page.evaluate(withProbe=>{
    if(withProbe&&window.__JUN_MEMORY_OBSERVE)return window.__JUN_MEMORY_OBSERVE.snapshot();
    const places=[...document.querySelectorAll('canvas')].map(c=>({id:c.id||null,width:c.width,height:c.height,
      inSubview:!!c.closest('#subViewBody'),visible:c.getClientRects().length>0&&getComputedStyle(c).visibility!=='hidden'}));
    return {viewport:[innerWidth,innerHeight,devicePixelRatio],domCanvas:places,track:window.__JUN_CORE?.sfx?.trackId||null};
  },withProbe);
  return {at:new Date().toISOString(),label,withProbe,jsHeapUsed:map.JSHeapUsedSize,
    jsHeapTotal:map.JSHeapTotalSize,dom,engineStorage,app};
}
module.exports={installMemoryProbe,memorySample};
