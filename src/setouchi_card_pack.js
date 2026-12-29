/* Card document asset resolver for the Web distribution only.
   The standalone build never calls this loader: it already has the full document. */
(function(root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.__JUN_CARD_PACK_LOADER=api;
})(typeof globalThis==='object'?globalThis:this,function() {
  'use strict';
  const cap=1024*1024, max=64*cap, hex=/^[a-f0-9]{64}$/;
  function assert(ok,message){if(!ok)throw Error(message)}
  function checkSignal(signal){if(signal?.aborted)throw Error('card pack request cancelled')}
  function validate(spec){
    assert(spec&&Number.isSafeInteger(spec.bytes)&&spec.bytes>1024&&spec.bytes<=max&&hex.test(spec.sha256),'invalid card pack');
    assert(Array.isArray(spec.chunks)&&spec.chunks.length===Math.ceil(spec.bytes/cap),'invalid card pack size');
    let total=0;
    spec.chunks.forEach((part,i)=>{
      assert(part&&Number.isSafeInteger(part.bytes)&&part.bytes===Math.min(cap,spec.bytes-total)&&hex.test(part.sha256),'invalid card pack part');
      assert(part.path==='assets/jun-web/cardpack-'+String(i).padStart(3,'0')+'-'+part.sha256.slice(0,20)+'.bin','invalid card pack path');
      total+=part.bytes;
    });
    assert(total===spec.bytes,'invalid card pack total');
    return spec;
  }
  const toHex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  const digest=async(subtle,bytes)=>toHex(await subtle.digest('SHA-256',bytes));
  async function load(spec,options={}){
    validate(spec);
    const signal=options.signal,subtle=options.subtle??globalThis.crypto?.subtle,fetcher=options.fetcher??globalThis.fetch?.bind(globalThis);
    assert(subtle&&typeof fetcher==='function','card pack integrity unavailable');
    const base=new URL('./',options.baseURL);
    assert(/^https?:$/.test(base.protocol)&&!base.username&&!base.password,'invalid card pack origin');
    checkSignal(signal);
    const complete=new Uint8Array(spec.bytes);let offset=0;
    for(const part of spec.chunks){
      checkSignal(signal);
      const url=new URL(part.path,base);
      assert(url.origin===base.origin&&url.pathname.startsWith(base.pathname),'invalid card pack request');
      const response=await fetcher(url.href,{cache:options.refresh?'reload':'default',credentials:'same-origin',redirect:'error',signal});
      checkSignal(signal);
      assert(response&&response.ok,'card pack unavailable');
      assert(!response.url||new URL(response.url).href===url.href,'card pack unexpected response');
      const data=new Uint8Array(await response.arrayBuffer());
      checkSignal(signal);
      assert(data.byteLength===part.bytes&&await digest(subtle,data)===part.sha256,'card pack part integrity failed');
      checkSignal(signal);
      complete.set(data,offset);offset+=data.byteLength;
      options.onProgress?.(offset,spec.bytes);
    }
    assert(offset===spec.bytes&&await digest(subtle,complete)===spec.sha256,'card pack integrity failed');
    checkSignal(signal);
    return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(complete);
  }
  return Object.freeze({validate,load});
});
