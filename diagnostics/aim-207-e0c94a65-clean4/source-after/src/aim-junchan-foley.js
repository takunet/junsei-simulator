/* Short original nonmusical mechanical foley. Use existing game audio
 * context/mixer, no new context, recordings, melodies or network. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JunseiNormalSlotFoley=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const specs=Object.freeze({
   lever:{ms:74,decay:68,thud:.36,ring:.09,level:.25},
   'physical-stop':{ms:42,decay:115,thud:.44,ring:.13,level:.24},
   lamp:{ms:86,decay:54,thud:.23,ring:.29,level:.20},
   bet:{ms:51,decay:84,thud:.25,ring:.21,level:.18}
 });
 function makeFoley(ctx,destination,suppliedBuffers={}){
   const alive=new Set(),buffers=new Map(),seen=new Set();
   // A caller may hand in only already-decoded, owner-provided mono/stereo
   // event clips. No URL loading or reconstruction; original fallback remains
   // for absent clips. The launch host owns decoding/provenance.
   const approved=new Map();
   for(const k of ['bet','lever','physical-stop','big-confirm','lamp','reach7','wait-start']){
     const b=suppliedBuffers[k];if(b&&Number.isFinite(b.duration)&&b.duration>0&&b.duration<=(k==='big-confirm'?15:4)&&
       [1,2].includes(b.numberOfChannels)&&Number.isFinite(b.sampleRate)&&typeof b.getChannelData==='function')approved.set(k,b);
   }
   const build=key=>{
     if(buffers.has(key))return buffers.get(key);
     const p=specs[key],rate=ctx.sampleRate,n=Math.ceil(p.ms*rate/1000);
     const b=ctx.createBuffer(1,n,rate),a=b.getChannelData(0);
     let seed=0x6d2b79f5,low=0,prev=0;
     for(let i=0;i<n;i++){
       seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
       const t=i/rate,u=((seed>>>0)/4294967296)*2-1;
       low+=.073*(u-low);const high=u-prev;prev=u;
       const attack=Math.min(1,t*1800),envelope=attack*Math.exp(-t*p.decay)*Math.min(1,(n-i)/60);
       // Brief irregular broadband snap with low-contact impulse.
       a[i]=envelope*(p.thud*low+p.ring*high+.22*u);
     }
     buffers.set(key,b);return b;
   };
   function play(event,{muted=false}={}){
     if(!event)return false;
     if(event.type==='wait-end'){
       for(const e of alive)if(e.role==='wait-start'&&e.round===event.round){
         try{e.src.stop();e.src.disconnect();e.gain.disconnect();}catch(_){}alive.delete(e);
       }return false;
     }
     const role=event.type==='bonus-enter'&&event.kind==='BIG'?'big-confirm':event.type;
     if(['big-confirm','reach7','wait-start'].includes(role)&&!approved.has(role))return false;
     if(role==='wait-start'&&(!Number.isFinite(event.remainingMs)||event.remainingMs<=0||event.remainingMs>4100))return false;
     if(role==='reach7'&&(!Array.isArray(event.lines)||!event.lines.length||event.when!=='registered'||event.registered!==true))return false;
     if(role==='big-confirm'&&(event.when!=='registered'||event.registered!==true))return false;
     if((!specs[role]&&!['big-confirm','reach7','wait-start'].includes(role))||(role==='lamp'&&!event.sound))return false;
     const key=Number.isSafeInteger(event.round)?event.round+'/'+role+'/'+(role==='physical-stop'?event.reel:'-'):null;
     if(key&&seen.has(key))return false;
     if(key){seen.add(key);if(seen.size>256)seen.delete(seen.values().next().value);}
     if(muted||ctx.state!=='running')return false;
     const src=ctx.createBufferSource(),gain=ctx.createGain();
     src.buffer=approved.get(role)||build(role);gain.gain.value=approved.has(role)?1:specs[role].level;
     src.connect(gain);gain.connect(destination);
     const entry={src,gain,role,round:event.round};alive.add(entry);
     src.onended=()=>{alive.delete(entry);try{src.disconnect();gain.disconnect();}catch(_){}};
     const delay=event.type==='lamp'&&event.delayMs===220?.22:0;
     const now=ctx.currentTime||0;src.start(now+delay);
     if(role==='wait-start')src.stop(now+Math.min(event.remainingMs/1000,src.buffer.duration));
     return true;
   }
   function stopAll(){for(const e of alive){try{e.src.stop();e.src.disconnect();e.gain.disconnect();}catch(_){}}alive.clear();}
   return Object.freeze({play,stopAll,activeCount:()=>alive.size});
 }
 return Object.freeze({makeFoley});
});
