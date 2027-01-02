'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),A=require('node:assert/strict'),P=require('node:path');
const KEY='junchan_gamble_rpg_v7::free_life_v1',BACK=KEY+'::backup';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function summary(raw){
 if(raw===null||raw===undefined)return{present:false};
 if(typeof raw!=='string')return{present:true,kind:typeof raw};
 try{const o=JSON.parse(raw),stamp=o.lastSavedAt,body=JSON.parse(raw);delete body.lastSavedAt;if(Array.isArray(body.cashLedger)&&!body.cashLedger.length)delete body.cashLedger;const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),coast=body.rpg?.onomichi;if(plain(coast)&&Object.keys(coast).every(k=>['basket','album','visits'].includes(k))&&Array.isArray(coast.basket)&&!coast.basket.length&&Array.isArray(coast.album)&&!coast.album.length&&coast.visits===0)delete body.rpg.onomichi;const ordered=(_k,x)=>plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x;
 return{present:true,bytes:Buffer.byteLength(raw),rawSHA:hash(raw),bodySHA:hash(JSON.stringify(body,ordered)),stamp,cash:o.walletYen,bottle:!!o.rpg?.islandLemonSoda,ledger:(o.cashLedger||[]).filter(x=>x.delta===-180).length,version:o.version,freeSaveHeadVersion:o.freeSaveHeadVersion??null};}
 catch(e){return{present:true,rawSHA:hash(raw),bytes:Buffer.byteLength(raw),invalid:true};}
}
function transform(e){const x={...e};for(const k of ['before','after','value','oldValue','newValue','raw'])if(Object.hasOwn(x,k))x[k]=summary(x[k]);return x;}
function install(){
 const key='junchan_gamble_rpg_v7::free_life_v1',back=key+'::backup',valid=k=>typeof k==='string'&&(k===key||k===back),o=Storage.prototype,GET=o.getItem,SET=o.setItem;
 const events=[],id=crypto.randomUUID(),now=()=>performance.timeOrigin+performance.now();let seq=0,overflow=false;
 const tag=s=>{try{if(s===window.localStorage)return'local';if(s===window.sessionStorage)return'session';}catch{}return'other'};
 function put(e){if(events.length>=2500){overflow=true;return;}events.push({seq:++seq,t:now(),doc:id,v:document.visibilityState,...e});}
 function read(s,k){try{return GET.call(s,k)}catch(e){return null}}
 o.getItem=function(k){if(!valid(k))return GET.apply(this,arguments);try{const raw=GET.apply(this,arguments);put({op:'get',store:tag(this),key:k,raw});return raw;}catch(e){put({op:'get-error',store:tag(this),key:k,name:e.name,message:e.message});throw e;}};
 o.setItem=function(k,v){if(!valid(k))return SET.apply(this,arguments);const before=read(this,k),t0=now();let result;try{result=SET.apply(this,arguments);}
 catch(e){put({op:'set-error',store:tag(this),key:k,before,value:v,after:read(this,k),t0,name:e.name,message:e.message});throw e;}
 put({op:'set',store:tag(this),key:k,before,value:v,after:read(this,k),t0});return result;};
 window.addEventListener('storage',e=>{if(valid(e.key))put({op:'storage-event',store:tag(e.storageArea),key:e.key,oldValue:e.oldValue,newValue:e.newValue,trusted:e.isTrusted,observed:undefined,readAtEvent:read(localStorage,e.key)});});
 // A read-only separate observation after the original immediate assert, never before it.
 window.__crossSaveObserver={capture:async()=>{
   const safe=fn=>{try{return fn()}catch{return null}},mir={ls:safe(()=>GET.call(localStorage,key)),lsBackup:safe(()=>GET.call(localStorage,back)),ss:safe(()=>GET.call(sessionStorage,key)),ssBackup:safe(()=>GET.call(sessionStorage,back))};
   try{const w=window.name,pre='__JUN_PROFILES_V1__:';if(w.startsWith(pre)){const f=JSON.parse(w.slice(pre.length)).free;mir.window=f?.latest??null;mir.windowBackup=f?.backup??null}}catch{}
   const live=safe(()=>JSON.stringify(window.__JUN_CORE.getSave()));const time=now(),warning=document.querySelector('#saveToast')?.textContent,receipt=document.querySelector('#ferrySodaReceipt')?.textContent;
   const idb=await new Promise(resolve=>{let done=false;const finish=(x)=>{if(!done){done=true;clearTimeout(timer);resolve(x)}};const timer=setTimeout(()=>finish({error:'idb observation timeout'}),1200);try{const req=indexedDB.open('JunchanAutoSaveDB');req.onupgradeneeded=()=>{try{req.transaction.abort()}catch{}finish({error:'idb missing'})};req.onerror=()=>finish({error:'idb open error'});req.onsuccess=()=>{const db=req.result;try{if(!db.objectStoreNames.contains('saves')){db.close();return finish({error:'idb store missing'})}const tx=db.transaction('saves','readonly'),s=tx.objectStore('saves'),h=s.get(key),b=s.get(back);tx.oncomplete=()=>{db.close();finish({idb:h.result??null,idbBackup:b.result??null})};tx.onerror=tx.onabort=()=>{db.close();finish({error:'idb read error'})}}catch(e){db.close();finish({error:e.name})}}}catch(e){finish({error:e.name})}});
   const records=events.splice(0);return{time,doc:id,overflow,warning,receipt,live,mir:{...mir,...idb},records};},peek:()=>({id,seq,overflow})};
}
function collector(dir,log){
 let context,serial=0,ids=new WeakMap(),records=[],mark=[];
 function id(p){if(!ids.has(p))ids.set(p,'page-'+(++serial));return ids.get(p);}
 async function captureOne(p,label){if(p.isClosed())return;const tag=id(p);try{const a=await p.evaluate(()=>window.__crossSaveObserver?.capture());if(!a)return;const {records:raw,live,mir,...rest}=a;let record={label,page:tag,...rest,live:summary(live),mir:Object.fromEntries(Object.entries(mir).map(([k,v])=>[k,k==='error'?v:summary(v)])),events:raw.map(e=>{const r=transform(e);if(Object.hasOwn(r,'readAtEvent'))r.readAtEvent=summary(r.readAtEvent);return r;})};records.push(record);}
 catch(e){records.push({label,page:tag,captureError:String(e.message)});}}
 const captureAll=async label=>{if(!context)return;for(const p of context.pages())await captureOne(p,label);};
 const save=()=>fs.writeFileSync(P.join(dir,'observations.json'),JSON.stringify({marks:mark,observations:records},null,2));
 return {attach:async c=>{context=c;c.on('page',id);await c.addInitScript(install);},
  mark:(label,data)=>{mark.push({label,t:Date.now(),data});},
  captureAll,
  failure:async(c,error)=>{
   mark.push({label:'ORIGINAL_ASSERTION_FAILURE',t:Date.now(),error:String(error.stack||error)});
   await captureAll('after-original-assertion');save();
   await new Promise(r=>setTimeout(r,2700));await captureAll('after-natural-autosave-2700ms');save();
   const pages=c.pages();if(pages.length>=2){try{await pages[0].close();await pages[1].reload();await captureAll('after-close-A-reload-B-separate');}catch(e){mark.push({label:'post-failure-observation-error',error:String(e.message)})}}
   save();},
  finish:async()=>{await captureAll('before-context-close');save();}
 };
}
module.exports={install,summary,transform,collector};
