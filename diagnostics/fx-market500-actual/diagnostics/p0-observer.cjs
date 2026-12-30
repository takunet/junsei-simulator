'use strict';module.exports=async function(ctx,F){
  await ctx.addInitScript(F=>{
   const proto=CanvasRenderingContext2D.prototype,states=new WeakMap(),records=[];
   const active=x=>x.canvas?.id==='chart';
   const st=x=>{let s=states.get(x);if(!s){s={candles:0,labels:[]};states.set(x,s)}return s};
   const wrap=(name,fn)=>{const original=proto[name];proto[name]=function(...args){if(active(this))fn(this,args);return original.apply(this,args)}};
   wrap('clearRect',(c,[x,y])=>{if(x===0&&y===0)states.set(c,{candles:0,labels:[]})});
   for(const n of ['strokeRect','fillRect'])wrap(n,(c,[x,y,w])=>{const right=c.canvas.clientWidth-(c.canvas.clientWidth<340?82:90);if(x>=5&&x+w<=right+1&&w>0)st(c).candles++});
   wrap('fillText',(c,[text,x,y])=>st(c).labels.push({text:String(text),x,y}));
   for(const name of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click'])document.addEventListener(name,e=>{
    const t=e.target?.closest?.('#pairSwipe,#chart,#heldDockClose,#close,#approve,#cancelOrder,#reserveExit,#reserveCancel,#marketStripOpen,#marketPairs button,#nextPair,#priorPair,#latest');
    if(!t)return;records.push({name,id:t.id||t.textContent,pointerType:e.pointerType??null,trusted:e.isTrusted,touches:e.touches?.length??null,x:e.clientX??e.changedTouches?.[0]?.clientX??null,y:e.clientY??e.changedTouches?.[0]?.clientY??null});if(records.length>350)records.shift();
   },{capture:true,passive:true});
   window.__p0Native=()=>records.slice();window.__p0Clear=()=>{records.length=0};
   window.__p0Canvas=()=>{const c=document.getElementById('chart')?.getContext('2d');return c?structuredClone(st(c)):null};
   if(top===self){
    const keys=new Set([F,F+'::backup']);let ordinal=0;window.__p0SaveOrdinal=()=>ordinal;
    const trace=(r)=>console.debug('P0-SAVE-TRACE:'+JSON.stringify({at:Date.now(),document:performance.timeOrigin,ordinal:++ordinal,...r}));
    const storage=Storage.prototype;
    for(const name of ['setItem','removeItem','clear']){
     const orig=storage[name];storage[name]=function(...args){
      const watched=this===localStorage&&(name==='clear'||keys.has(String(args[0]))),r=orig.apply(this,args);
      if(watched)trace({store:'ls',op:name==='setItem'?'set':name==='removeItem'?'delete':'clear',key:name==='clear'?null:String(args[0]),...(name==='setItem'?{raw:String(args[1])}:{})});
      return r
     }
    }
    const store=IDBObjectStore.prototype;
    for(const name of ['put','delete','clear','add']){
     const orig=store[name];store[name]=function(...args){
      const key=name==='put'||name==='add'?args[1]:args[0],watch=this.name==='saves'&&(name==='clear'||keys.has(key)),r=orig.apply(this,args);
      if(watch){const row={store:'idb',op:name,key:name==='clear'?null:key,...((name==='put'||name==='add')?{raw:typeof args[0]==='string'?args[0]:null}:{})};
       trace({...row,phase:'issued'});this.transaction.addEventListener('complete',()=>trace({...row,phase:'complete'}),{once:true});this.transaction.addEventListener('abort',()=>trace({...row,phase:'abort'}),{once:true})}
      return r
     }
    }
    addEventListener('pagehide',()=>trace({op:'pagehide',store:'observer'}));
   }
  },F);
};
