'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),G=require('./qa/v5.cjs');
const K=G.fk,B=K+'::backup',S='junsei_manual_save_slots_v1::free_life',SK=G.sk,O='http://localhost',LOCK='junsei.free.save.v1:'+K;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),elapsed=()=>new Date().toISOString(),raw=x=>JSON.stringify(x),clean=s=>{const x=JSON.parse(JSON.stringify(s));delete x.lastSavedAt;return x},write=(dir,n,x)=>fs.writeFileSync(P.join(dir,n+'.json'),JSON.stringify(x,null,2));
const account=(s,w,m,b,l)=>{A.equal(s?.walletYen,w);A.equal(s?.rpg?.medals,m);A.equal(!!s?.rpg?.islandLemonSoda,b);A.equal((s?.cashLedger||[]).filter(x=>x.delta===-180).length,l)};
function install({channel,key,back,slot,storyKey}){
 if(location.origin!=='http://localhost')return;
 const query=new URL(location.href).searchParams,variant=query.get('variant'),oldFallback=variant==='old-on'&&query.get('legacyNoLock')==='1',doc=crypto.randomUUID(),time=()=>performance.timeOrigin+performance.now();
 const events=[],peer=[],terminal=new WeakMap(),seq=()=>events.length+1;let overflow=false,peerOverflow=false,txID=0,reqID=0;
 const bc=new BroadcastChannel(channel),emit=(kind,data={})=>{if(events.length>=4000){overflow=true;return}const v={kind,doc,variant,oldFallback,seq:seq(),at:time(),...data};events.push(v);if(oldFallback)bc.postMessage({kind:'old-event',row:v})};
 bc.onmessage=e=>{if(e.data?.kind!=='old-event'||e.data.row?.doc===doc)return;if(peer.length>=4000){peerOverflow=true;return}peer.push(e.data.row)};
 const SP=Storage.prototype,sg=SP.getItem,ss=SP.setItem,sr=SP.removeItem,sc=SP.clear,local=window.localStorage,session=window.sessionStorage;
 const factory=window.indexedDB,ip=IDBFactory.prototype,open=ip.open,dp=IDBDatabase.prototype,tx0=dp.transaction,sp=IDBObjectStore.prototype,g0=sp.get,put=sp.put,del=sp.delete,clear=sp.clear;
 const read=(store,k)=>{try{return sg.call(store,k)}catch{return null}},watched=k=>[key,back,slot,slot+'::backup',key+'::legacy-recovery-v1',storyKey,storyKey+'::backup','junsei.setouchi-card-lab.v1','junsei_local_diagnostics_v1','jun_guide_seen','om.harborPin.best.v1'].includes(k),rawFields=v=>({raw:typeof v==='string'?v:null,rawBytes:typeof v==='string'?new TextEncoder().encode(v).byteLength:null});
 SP.setItem=function(k,v){const watch=this===local&&watched(k),before=watch?read(local,k):null;if(watch)emit('local-set-attempt',{key:k,before,...rawFields(v)});const r=ss.apply(this,arguments);if(watch)emit('local-set-native',{key:k,before,...rawFields(v),readback:read(local,k)});return r};
 SP.removeItem=function(k){const watch=this===local&&watched(k),before=watch?read(local,k):null;const r=sr.apply(this,arguments);if(watch)emit('local-remove-native',{key:k,before,readback:read(local,k)});return r};
 SP.clear=function(){const watch=this===local;const r=sc.apply(this,arguments);if(watch)emit('local-clear-native');return r};
 dp.transaction=function(stores,mode,...rest){const tx=tx0.call(this,stores,mode,...rest),id=++txID,db=this.name,m=mode||'readonly';terminal.set(tx,id);emit('idb-tx',{id,db,mode:m,stores:Array.isArray(stores)?stores:[stores]});for(const event of ['complete','abort','error'])tx.addEventListener(event,e=>emit('idb-'+event,{id,db,mode:m,trusted:e.isTrusted}),{once:true});return tx};
 sp.put=function(v,k){const r=put.apply(this,arguments),db=this.transaction.db.name,store=this.name,id=terminal.get(this.transaction)||null;if(db==='JunchanAutoSaveDB'&&watched(k)){const request=++reqID,e={id,db,store,key:k,request,...rawFields(v)};emit('idb-put',e);r.addEventListener('success',x=>emit('idb-put-success',{...e,resultKey:r.result,trusted:x.isTrusted}),{once:true});r.addEventListener('error',x=>emit('idb-put-error',{id,db,store,key:k,request,trusted:x.isTrusted}),{once:true})}return r};
 sp.delete=function(k){const r=del.apply(this,arguments);if(this.transaction.db.name==='JunchanAutoSaveDB'&&watched(k))emit('idb-delete',{id:terminal.get(this.transaction)||null,key:k});return r};
 sp.clear=function(){const r=clear.apply(this,arguments);if(this.transaction.db.name==='JunchanAutoSaveDB')emit('idb-clear',{id:terminal.get(this.transaction)||null,store:this.name});return r};
 window.addEventListener('storage',e=>{if(e.key===null||watched(e.key))emit('native-storage-event',{trusted:e.isTrusted,key:e.key,old:e.oldValue,...rawFields(e.newValue)})});
 const receipt=()=>{const x=document.getElementById('ferrySodaReceipt');if(x&&!x.__mix){x.__mix=true;new MutationObserver(()=>emit('receipt-dom',{text:x.textContent})).observe(x,{childList:true,subtree:true,characterData:true})}};new MutationObserver(receipt).observe(document,{childList:true,subtree:true});
 window.addEventListener('pagehide',e=>emit('native-pagehide',{trusted:e.isTrusted,persisted:e.persisted}));window.addEventListener('pageshow',e=>emit('native-pageshow',{trusted:e.isTrusted,persisted:e.persisted}));
 const nativeLocks=!!navigator.locks?.request;
 if(oldFallback){
  Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});
  const src=fn=>typeof fn==='function'?Function.prototype.toString.call(fn).replace(/\s+/g,''):'';
  const interval=window.setInterval;
  window.setInterval=function(fn,delay,...args){
   if(delay===2500&&src(fn)==='()=>persistSave(false)'){
    const wrapped=function(...a){emit('old-autosave-native-start');try{const result=fn.apply(this,a);emit('old-autosave-native-end',{result});return result}catch(e){emit('old-autosave-native-error',{error:String(e)});throw e}};
    const id=interval.call(this,wrapped,delay,...args);emit('old-autosave-registered',{delay,id,source:src(fn)});return id;
   }
   return interval.call(this,fn,delay,...args)
  };
  const wadd=window.addEventListener,dadd=document.addEventListener;
  window.addEventListener=function(type,fn,...rest){
   const t=src(fn),selected=type==='beforeunload'&&t==='()=>persistSave(false)'?'beforeunload':type==='pagehide'&&t.includes('cancelPachiStory()')&&t.includes('persistSave(false)')?'app-pagehide':null;
   if(selected){emit('old-'+selected+'-registered',{source:t});const wrap=function(...a){emit('old-'+selected+'-native-start',{trusted:a[0]?.isTrusted});try{const result=fn.apply(this,a);emit('old-'+selected+'-native-end',{trusted:a[0]?.isTrusted,result});return result}catch(e){emit('old-'+selected+'-native-error',{error:String(e)});throw e}};return wadd.call(this,type,wrap,...rest)}
   return wadd.call(this,type,fn,...rest)
  };
  document.addEventListener=function(type,fn,...rest){
   const t=src(fn);if(type==='visibilitychange'&&t.includes('visibilityState')&&t.includes('persistSave(false)')){emit('old-visibility-registered',{source:t});const wrap=function(...a){emit('old-visibility-native-start',{trusted:a[0]?.isTrusted,visibility:document.visibilityState});try{const result=fn.apply(this,a);emit('old-visibility-native-end',{trusted:a[0]?.isTrusted,visibility:document.visibilityState,result});return result}catch(e){emit('old-visibility-native-error',{error:String(e)});throw e}};return dadd.call(this,type,wrap,...rest)}
   return dadd.call(this,type,fn,...rest)
  };
 }
 emit('environment',{nativeLocksBefore:nativeLocks,locksNow:!!navigator.locks?.request});
 async function observeIDB(keys){
  // Read-only observer native methods, outside app transaction trace by design.
  return new Promise(resolve=>{try{const q=open.call(factory,'JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{try{q.transaction.abort()}catch{}};q.onerror=q.onblocked=()=>resolve(null);q.onsuccess=()=>{const db=q.result;if(!db.objectStoreNames.contains('saves')){db.close();resolve(null);return}const tx=tx0.call(db,'saves','readonly'),store=tx.objectStore('saves'),req=keys.map(k=>g0.call(store,k));tx.oncomplete=()=>{const out=Object.fromEntries(keys.map((k,i)=>[k,req[i].result??null]));db.close();resolve(out)};tx.onerror=tx.onabort=()=>{db.close();resolve(null)}}}catch{resolve(null)}});
 }
 const oldOverlay=()=>Array.from(document.body?.children||[]).find(x=>x.style.zIndex==='2147483647'&&Array.from(x.querySelectorAll('button')).some(b=>b.textContent==='再読み込み'))||null;
 window.__mix={
  status:()=>({doc,variant,oldFallback,events,peer,overflow,peerOverflow,locksNow:!!navigator.locks?.request}),
  async snap(){
   const observedAt=time();let live=null;try{if(window.__JUN_CORE)live=JSON.parse(JSON.stringify(window.__JUN_CORE.getSave()))}catch{}
   let profile=null;try{if(window.name.startsWith('__JUN_PROFILES_V1__:'))profile=JSON.parse(window.name.slice('__JUN_PROFILES_V1__:'.length)).free}catch{}
   const raw={ls:read(local,key),lb:read(local,back),ss:read(session,key),sb:read(session,back),w:profile?.latest??null,wb:profile?.backup??null};
   const inert={story:read(local,storyKey),storyBackup:read(local,storyKey+'::backup'),card:read(local,'junsei.setouchi-card-lab.v1')},receipt=document.getElementById('ferrySodaReceipt')?.textContent??null,blocked=oldOverlay()?.textContent??document.getElementById('junFreeSaveBlocked')?.textContent??null,hasCore=!!window.__JUN_CORE,toast=document.getElementById('saveToast')?.textContent??null;
   const db=await observeIDB([key,back,storyKey,storyKey+'::backup']),idbAt=time();let locks=null;try{if(navigator.locks)locks=await navigator.locks.query()}catch{}
   return {doc,variant,oldFallback,observedAt,idbAt,live,raw:{...raw,idb:db?.[key]??null,idbBackup:db?.[back]??null},inert:{...inert,storyIDB:db?.[storyKey]??null,storyIDBBackup:db?.[storyKey+'::backup']??null},receipt,blocked,hasCore,toast,locks,trace:{events,peer,overflow,peerOverflow,locksNow:!!navigator.locks?.request}};
  }
 };
 const draw=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/i.test(k)?null:draw.call(this,k,...a)}
}
async function context(browser,products,label,w,h,result){
 const c=await browser.newContext({offline:true,viewport:{width:w,height:h},hasTouch:w<768,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(install,{channel:'r3c-mixed-'+label,key:K,back:B,slot:S,storyKey:SK});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==O){result.external.push(u.href);return r.abort()}if(['/__qa-seed/','/__observer/'].includes(u.pathname))return r.fulfill({body:'<!doctype html><title>isolated fixture observer</title>',contentType:'text/html'});const v=u.searchParams.get('variant')||'new-on';A.ok(products[v]);return r.fulfill({body:products[v],contentType:'text/html; charset=utf-8'})});
 c.on('page',p=>{p.on('pageerror',e=>result.errors.push({page:p.url(),error:e.message}));p.on('requestfailed',r=>result.failed.push({url:r.url(),error:r.failure()?.errorText}))});return c
}
const app=(v='new-on',noLock=false)=>O+'/?mode=free&variant='+v+(noLock?'&legacyNoLock=1':'');
const click=async(p,id,w)=>{const x=p.locator('#'+id);await x.scrollIntoViewIfNeeded();return w<768?x.tap():x.click()};
async function boot(p,w,created=false,variant='new-on',noLock=false,navigate=true){
 p.setDefaultTimeout(16000);if(navigate)await p.goto(app(variant,noLock));await p.waitForFunction(()=>window.__JUN_CORE?.mode==='free'&&window.__JUN_CORE.canReplaceSave(),null,{timeout:16000});
 await click(p,created?'titleNewGameBtn':'titleContinueBtn',w);for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await p.locator('#'+id).isVisible())await click(p,id,w);if(await p.locator('#rpgSubView.open').isVisible()&&await p.locator('#subViewBackBtn').isVisible())await click(p,'subViewBackBtn',w)
}
async function toQuote(p,w){for(const id of ['navWarpBtn','locQuay','quayFerry'])await click(p,id,w);for(let i=0;i<4;i++)await click(p,'ferryPrimary',w);await click(p,'ferrySecondary',w);await click(p,'ferrySecondary',w);await p.locator('.ferry-local[data-phase="shop"]').waitFor();await click(p,'ferryPrimary',w);await click(p,'ferrySodaQuote',w)}
async function snap(p){const s=await p.evaluate(()=>window.__mix.snap());for(const e of [...s.trace.events,...s.trace.peer])for(const k of ['raw','before','readback','old'])if(typeof e[k]==='string'){const b=Buffer.byteLength(e[k]);if(k==='raw'&&e.rawBytes!==undefined)A.equal(e.rawBytes,b);e[k+'Bytes']=b;e[k+'SHA256']=sha(e[k])}return s}
async function capture(p,dir,name){if(!p||p.isClosed())return null;try{const s=await snap(p);write(dir,name,s);return s}catch(e){write(dir,name+'-capture-error',{error:String(e.stack||e)});return null}}
async function eight(p,dir,name){let s;const until=Date.now()+10000;while(Date.now()<until){s=await snap(p);const r=s.raw,h=[r.ls,r.ss,r.w,r.idb],b=[r.lb,r.sb,r.wb,r.idbBackup];if(h.every(x=>typeof x==='string'&&x===h[0])&&b.every(x=>typeof x==='string'&&x===b[0])&&s.live&&G.norm(clean(JSON.parse(h[0])))===G.norm(clean(s.live))){const q=JSON.parse(h[0]),prior=JSON.parse(b[0]);A.equal(q.freeSaveHeadVersion,1);A.equal(prior.version,6);A.equal(prior.format,'junsei:linked-free:previous-v5:1');A.ok(typeof prior.previousFreeV5==='string'&&JSON.parse(prior.previousFreeV5).lastSavedAt<q.lastSavedAt);write(dir,name,s);return s}await p.waitForTimeout(100)}write(dir,name+'-NG',s);throw Error('8 real mirrors failed '+name)}
module.exports={A,fs,P,G,K,B,S,SK,O,LOCK,sha,elapsed,raw,clean,write,account,context,app,click,boot,toQuote,snap,capture,eight};
