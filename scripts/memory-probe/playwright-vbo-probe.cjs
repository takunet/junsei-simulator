'use strict';
// A bounded, test-only ledger of WebGL buffer requests, not resident GPU allocations.
function installVboProbe() {
  if(Object.hasOwn(window,'__JUN_VBO_OBSERVE'))return;
  const supported=typeof WeakRef==='function';
  const maxContexts=64, maxBuffers=512;
  const states=new WeakMap(), recent=[], names=[];
  let contextsSeen=0,contextsNotTracked=0;
  function context(gl){
    let s=states.get(gl);
    if(s)return s;
    if(recent.length>=maxContexts){
      let i=recent.findIndex(rec=>!rec.ref.deref());
      if(i<0)i=recent.findIndex(rec=>rec.ref.deref()?.isContextLost());
      if(i<0){contextsNotTracked++;return null;}
      recent.splice(i,1);
    }
    s={id:++contextsSeen,targets:new Map(),resources:new WeakMap(),items:new Map(),next:0,
      omitted:0,dataCalls:0,subDataCalls:0,bytesSubmitted:0,deletes:0};
    states.set(gl,s);recent.push({ref:new WeakRef(gl),state:s});
    return s;
  }
  function byteLength(payload,start=0,count=0){
    if(typeof payload==='number')return Number.isSafeInteger(payload)&&payload>=0?payload:0;
    if(!payload||!Number.isFinite(payload.byteLength))return 0;
    const stride=payload.BYTES_PER_ELEMENT||1;
    const offset=Math.max(0,start*stride||0);
    return count>0?Math.min(count*stride,Math.max(0,payload.byteLength-offset)):Math.max(0,payload.byteLength-offset);
  }
  function getItem(s,b){
    if(!b)return null;
    let id=s.resources.get(b);
    if(id)return s.items.get(id)||null;
    if(s.items.size>=maxBuffers)
      for(const [k,item] of s.items)if(!item.ref.deref())s.items.delete(k);
    if(s.items.size>=maxBuffers){s.omitted++;return null;}
    id=++s.next;
    s.resources.set(b,id);
    const item={id,ref:new WeakRef(b),bytes:0,usage:null};
    s.items.set(id,item);
    return item;
  }
  const enabled=[];
  function wrap(proto,name,after,api){
    const original=Object.getOwnPropertyDescriptor(proto,name);
    if(!original||typeof original.value!=='function')return;
    Object.defineProperty(proto,name,{...original,value:function(...args){
      const result=Reflect.apply(original.value,this,args);
      after(this,args);
      return result;
    }});
    enabled.push(api+'.'+name);
  }
  if(supported)for(const [api,klass] of [['webgl',window.WebGLRenderingContext],['webgl2',window.WebGL2RenderingContext]]){
    const proto=klass?.prototype;
    if(!proto)continue;
    names.push(api);
    wrap(proto,'bindBuffer',(gl,[target,b])=>{
      const s=context(gl);
      if(s)s.targets.set(target,getItem(s,b)?.id||0);
    },api);
    wrap(proto,'bufferData',(gl,[target,value,usage,offset,length])=>{
      const s=context(gl);
      if(!s)return;
      const bytes=byteLength(value,offset,length);
      const item=s.items.get(s.targets.get(target));
      s.dataCalls++;
      if(!item)return;
      item.bytes=bytes;item.usage=usage;s.bytesSubmitted+=bytes;
    },api);
    wrap(proto,'bufferSubData',(gl,[target,_dest,value,offset,length])=>{
      const s=context(gl);
      if(!s)return;
      s.subDataCalls++;
      if(s.items.has(s.targets.get(target)))s.bytesSubmitted+=byteLength(value,offset,length);
    },api);
    wrap(proto,'deleteBuffer',(gl,[buf])=>{
      const s=states.get(gl),id=s&&buf&&s.resources.get(buf);
      if(!id)return;
      s.items.delete(id);s.resources.delete(buf);s.deletes++;
      for(const [k,v] of s.targets)if(v===id)s.targets.delete(k);
    },api);
  }
  function snapshot(){
    if(!enabled.length)return{status:'unavailable',reason:'No observable WebGL API/WeakRef',apis:names};
    const rows=[];
    for(const {ref,state:s} of recent){
      const ctx=ref.deref();
      if(!ctx)continue;
      const canvas=ctx.canvas, shown=!!canvas?.isConnected&&canvas.getClientRects?.().length>0;
      const lost=ctx.isContextLost(), totals={static:0,dynamic:0,stream:0,other:0};
      let observedBufferCount=0;
      for(const item of s.items.values()){
        if(!item.ref.deref())continue;
        observedBufferCount++;
        const bucket=item.usage===ctx.STATIC_DRAW?'static':item.usage===ctx.DYNAMIC_DRAW?'dynamic':item.usage===ctx.STREAM_DRAW?'stream':'other';
        totals[bucket]+=item.bytes;
      }
      rows.push({contextId:s.id,canvasId:canvas?.id||null,connected:!!canvas?.isConnected,shown,lost,
        observedBufferCount,currentRequestedBytes:lost?null:Object.values(totals).reduce((a,b)=>a+b,0),
        byUsage:lost?null:totals,cumulativeSubmitBytes:s.bytesSubmitted,dataCalls:s.dataCalls,
        subDataCalls:s.subDataCalls,explicitDeletes:s.deletes,untrackedBufferEvents:s.omitted});
    }
    return{status:rows.length?'observed':'no-context-sampled',contextsSeen,contextsNotTracked,methods:enabled,
      limits:{contexts:maxContexts,buffersPerContext:maxBuffers},semantics:'WebGL request bytes only; not GPU, process memory or proof of release',rows};
  }
  Object.defineProperty(window,'__JUN_VBO_OBSERVE',{value:Object.freeze({snapshot}),configurable:true});
}
module.exports={installVboProbe};
