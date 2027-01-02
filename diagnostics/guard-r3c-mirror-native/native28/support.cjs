'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto');
const G=require('./qa/v5.cjs');
const K=G.fk,B=K+'::backup',S='junsei_manual_save_slots_v1::free_life',O='http://localhost';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const raw=x=>JSON.stringify(x);
const canonical=G.norm;
const elapsed=()=>new Date().toISOString();
const write=(dir,name,obj)=>fs.writeFileSync(P.join(dir,name+'.json'),JSON.stringify(obj,null,2));
const cleanBody=s=>{const c=JSON.parse(JSON.stringify(s));delete c.lastSavedAt;return c};
const digest=x=>{if(typeof x!=='string')return null;const s=JSON.parse(x);return {wallet:s.walletYen,bottle:!!s.rpg?.islandLemonSoda,ledger:(s.cashLedger||[]).filter(v=>v.delta===-180).length,stamp:s.lastSavedAt,marker:s.freeSaveHeadVersion??null,sha:sha(x)}};
const account=(s,w,b,l)=>{A.equal(s?.walletYen,w);A.equal(!!s?.rpg?.islandLemonSoda,b);A.equal((s?.cashLedger||[]).filter(x=>x.delta===-180).length,l)};
const marks=(p)=>p.locator('#junFreeSaveBlocked');
const live=p=>p.evaluate(()=>window.__JUN_CORE?.getSave()?JSON.parse(JSON.stringify(window.__JUN_CORE.getSave())):null);
function install({channel,key,back,slot}){
 if(location.origin!=='http://localhost')return;
 const P=Storage.prototype,get=P.getItem,set=P.setItem,remove=P.removeItem,local=window.localStorage,session=window.sessionStorage;
 const factory=window.indexedDB,ip=IDBFactory.prototype,open=ip.open,dp=IDBDatabase.prototype,tx0=dp.transaction,sp=IDBObjectStore.prototype,put=sp.put,del=sp.delete,g0=sp.get;
 const events=[],txIDs=new WeakMap(),t=()=>performance.timeOrigin+performance.now();let serial=0,requestSerial=0,overflow=false,armed=null,listener=false,ack=null,restoreName=null;
 const emit=(kind,data={})=>{if(events.length<2500)events.push({kind,at:t(),...data});else overflow=true};
 const val=v=>{try{const x=JSON.parse(v);return {wallet:x.walletYen,stamp:x.lastSavedAt,marked:x.freeSaveHeadVersion??null,bottle:!!x.rpg?.islandLemonSoda,ledger:(x.cashLedger||[]).filter(z=>z.delta===-180).length}}catch{return null}};
 // Only the three approved positive leased-IDB lanes collect full actual
 // application request results. Observer reads use g0/tx0 directly below.
 const leasedProof=()=>['idbObserve','privateThrow'].includes(armed?.kind),rawFields=v=>({present:v!==undefined&&v!==null,raw:typeof v==='string'?v:null,rawBytes:typeof v==='string'?new TextEncoder().encode(v).byteLength:null,rawType:v===undefined?'undefined':v===null?'null':typeof v});
 const trackedKey=(db,k)=>leasedProof()&&db==='JunchanAutoSaveDB'&&[key,back].includes(k);
 const privateReadback=(store,k)=>{try{return {readback:get.call(store,k)}}catch(e){return {readback:null,readbackError:String(e)}}};
 const privateFields=(where,k,v)=>leasedProof()&&where==='session'&&[key,back].includes(k)?rawFields(v):{};
 const nameFields=v=>{try{const p='__JUN_PROFILES_V1__:';const x=typeof v==='string'&&v.startsWith(p)?JSON.parse(v.slice(p.length)).free:null;return {...rawFields(x?.latest),backupRaw:x?.backup??null}}catch{return {...rawFields(undefined),backupRaw:null}}};
 const which=s=>s===local?'local':s===session?'session':'other';const watched=k=>[key,back,slot,slot+'::backup','junsei_local_diagnostics_v1','jun_guide_seen','om.harborPin.best.v1'].includes(k);
 const paid=v=>{const x=val(v);return x&&armed&&x.wallet===armed.expected&&x.bottle&&x.ledger===1};
 const bc=new BroadcastChannel(channel);
 bc.onmessage=e=>{
  const x=e.data;
  if(listener&&x?.kind==='request'){
   try{const before=get.call(local,x.target);set.call(local,x.target,x.raw);const after=get.call(local,x.target);ack={ok:after===x.raw,target:x.target,before,after,when:t(),request:x.id};emit('B-native-write',{target:x.target,ok:ack.ok});bc.postMessage({kind:'ack',...ack})}catch(err){ack={ok:false,error:String(err),when:t()};bc.postMessage({kind:'ack',...ack})}
  }else if(x?.kind==='ack'){ack=x;emit('A-native-B-ack',{ok:x.ok,target:x.target,when:x.when})}else if(x?.kind==='lifecycle'){emit('peer-native-pagehide',{trusted:x.trusted,persisted:x.persisted,when:x.when})}
 };
 P.setItem=function(k,v){
  const where=which(this),trigger=where==='local'&&k===key&&paid(v)&&!armed?.fired;
  if(watched(k))emit('storage-attempt',{where,key:k,value:val(v),...privateFields(where,k,v)});
  if(trigger&&['headThrow','headNoop'].includes(armed.kind)){armed.fired++;emit('fault-head-controlled',{type:armed.kind});if(armed.kind==='headThrow')throw new DOMException('controlled before native set','QuotaExceededError');return;}
  if(armed?.kind==='privateThrow'&&where==='session'&&k===key&&paid(v)){armed.fired++;emit('fault-private-controlled',{where,key:k,...rawFields(v)});throw new DOMException('controlled session mirror failure','QuotaExceededError')}
  const r=set.apply(this,arguments);
  if(watched(k))emit('storage-native-set',{where,key:k,value:val(v),...privateFields(where,k,v),...(leasedProof()&&where==='session'&&[key,back].includes(k)?privateReadback(this,k):{})});
  if(trigger&&['B-head','B-backup'].includes(armed.kind)){
   armed.fired++;const target=armed.kind==='B-head'?key:back,prior=armed.prior;emit('A-native-paid-head-before-B',{target,head:val(get.call(local,key))});bc.postMessage({kind:'request',target,raw:prior,id:armed.kind});
  }
  return r;
 };
 P.removeItem=function(k){const r=remove.apply(this,arguments);if(watched(k))emit('storage-remove',{where:which(this),key:k});return r};
 window.addEventListener('storage',e=>{if(e.key===null||watched(e.key))emit('native-storage-event',{key:e.key,trusted:e.isTrusted,old:val(e.oldValue),next:val(e.newValue)})});
 ip.open=function(name,...rest){emit('idb-open',{name});return open.call(this,name,...rest)};
 dp.transaction=function(stores,mode,...rest){const tx=tx0.call(this,stores,mode,...rest),id=++serial;txIDs.set(tx,id);emit('idb-tx',{id,name:this.name,mode:mode||'readonly',stores:Array.isArray(stores)?stores:[stores]});for(const ev of ['complete','abort','error'])tx.addEventListener(ev,e=>emit('idb-'+ev,{id,name:this.name,mode:mode||'readonly',trusted:e.isTrusted}),{once:true});return tx};
 sp.get=function(k,...rest){
  const r=g0.call(this,k,...rest);if(!leasedProof())return r;
  const id=txIDs.get(this.transaction)||null,db=this.transaction.db.name,store=this.name,mode=this.transaction.mode;
  if(trackedKey(db,k)){
   const request=++requestSerial;emit('idb-get-call',{id,db,store,mode,key:k,request});
   r.addEventListener('success',e=>emit('idb-get-success',{id,db,store,mode,key:k,request,trusted:e.isTrusted,...rawFields(r.result)}),{once:true});
   r.addEventListener('error',e=>emit('idb-get-error',{id,db,store,mode,key:k,request,trusted:e.isTrusted}),{once:true});
  }
  return r;
 };
 sp.put=function(v,k){
  const id=txIDs.get(this.transaction)||null,db=this.transaction.db.name;
  if(armed?.kind==='idbAbort'&&db==='JunchanAutoSaveDB'&&k===key&&paid(v)&&!armed.fired){armed.fired++;emit('fault-native-idb-abort',{id});this.transaction.abort();throw new DOMException('controlled native abort','AbortError')}
  const r=put.apply(this,arguments);const exact=trackedKey(db,k),request=exact?++requestSerial:null,store=this.name,mode=this.transaction.mode;emit('idb-put',{id,db,key:k,value:db==='JunchanAutoSaveDB'?val(v):{name:v?.name,bytes:v?.data?.byteLength??null},...(exact?{store,mode,request,...rawFields(v)}:{})});
  if(exact){r.addEventListener('success',e=>emit('idb-put-success',{id,db,store,mode,key:k,request,resultKey:r.result,trusted:e.isTrusted,...rawFields(v)}),{once:true});r.addEventListener('error',e=>emit('idb-put-error',{id,db,store,mode,key:k,request,trusted:e.isTrusted}),{once:true})}return r;
 };
 sp.delete=function(k){const r=del.apply(this,arguments);emit('idb-delete',{id:txIDs.get(this.transaction)||null,db:this.transaction.db.name,key:k});return r};
 const observeReceipt=()=>{const el=document.querySelector('#ferrySodaReceipt');if(el&&!el.__r3Observed){el.__r3Observed=true;new MutationObserver(()=>emit('receipt-dom',{text:el.textContent})).observe(el,{childList:true,characterData:true,subtree:true});}
  const shoot=document.querySelector('#bellShoot');if(shoot&&!shoot.__r3Observed){shoot.__r3Observed=true;new MutationObserver(records=>{for(const r of records)emit('smart-native-aria',{attr:r.attributeName,old:r.oldValue,disabled:shoot.getAttribute('aria-disabled'),pressed:shoot.getAttribute('aria-pressed'),text:shoot.textContent})}).observe(shoot,{attributes:true,attributeOldValue:true,attributeFilter:['aria-disabled','aria-pressed']});}
 };
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{if(e.target?.id==='bellShoot')emit('smart-native-key',{type,key:e.key,code:e.code,trusted:e.isTrusted,repeat:e.repeat,target:e.target.id,disabled:e.target.getAttribute('aria-disabled'),pressed:e.target.getAttribute('aria-pressed'),eventTime:e.timeStamp})},{capture:true});
 new MutationObserver(observeReceipt).observe(document,{childList:true,subtree:true});window.addEventListener('pagehide',e=>{emit('native-pagehide',{persisted:e.persisted,trusted:e.isTrusted});bc.postMessage({kind:'lifecycle',trusted:e.isTrusted,persisted:e.persisted,when:t()})});window.addEventListener('pageshow',e=>emit('native-pageshow',{persisted:e.persisted}));
 // Observer reads intentionally bypass game hooks, without creating another
 // app writer, including after a conflict stops the actual game Core.
 async function readIDB(name,store,keys){
  return new Promise(resolve=>{try{const q=open.call(factory,name,1);q.onupgradeneeded=()=>{try{q.transaction.abort()}catch{}};q.onerror=q.onblocked=()=>resolve({available:false});q.onsuccess=()=>{const db=q.result;if(!db.objectStoreNames.contains(store)){db.close();resolve({available:false});return}try{const tx=tx0.call(db,store,'readonly'),s=tx.objectStore(store),req=keys.map(k=>g0.call(s,k));tx.oncomplete=()=>{const values=Object.fromEntries(keys.map((k,i)=>[k,req[i].result??null]));db.close();resolve({available:true,values})};tx.onabort=tx.onerror=()=>{db.close();resolve({available:false})}}catch{db.close();resolve({available:false})}}}catch{resolve({available:false})}});
 }
 window.__r3diag={
  arm(kind,expected,prior){armed={kind,expected,prior,fired:0};if(leasedProof()){const n=window.name;try{
   if(kind==='privateThrow'){
    Object.defineProperty(window,'name',{configurable:true,get:()=>n,set:v=>{emit('window-name-attempt',nameFields(v));armed.nameFault=(armed.nameFault||0)+1;emit('window-name-fault',nameFields(v));throw new DOMException('controlled window mirror failure','QuotaExceededError')}});
   }else{
    let obj=window,desc;while(obj&&!desc){desc=Object.getOwnPropertyDescriptor(obj,'name');obj=Object.getPrototypeOf(obj)}
    if(!desc||typeof desc.get!=='function'||typeof desc.set!=='function'||desc.get.call(window)!==n)throw Error('native Window.name accessor not available');
    Object.defineProperty(window,'name',{configurable:true,enumerable:desc.enumerable,get:()=>desc.get.call(window),set:v=>{emit('window-name-attempt',nameFields(v));desc.set.call(window,v);let got;try{got=nameFields(desc.get.call(window))}catch(e){got={raw:null,backupRaw:null,readbackError:String(e)}}emit('window-name-native-set',{...nameFields(v),readback:got.raw,backupReadback:got.backupRaw,...(got.readbackError?{readbackError:got.readbackError}:{})})}});
   }
   restoreName=n;armed.nameInstalled=true;emit('leased-IDB-proof-armed',{armKind:kind,expected});
  }catch(e){armed.nameInstalled=false;armed.nameError=String(e)}}},
  listen(){listener=true},status(){return{events,overflow,armed,ack,restoreName}},
  local(k){try{return get.call(local,k)}catch{return null}},
  seedGet(k){return get.call(local,k)},
  nativeIDB:readIDB,
  async nativeIDBWrite(head,backRaw){return new Promise((resolve,reject)=>{const q=open.call(factory,'JunchanAutoSaveDB',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,tx=tx0.call(d,'saves','readwrite'),s=tx.objectStore('saves');put.call(s,head,key);put.call(s,backRaw,back);tx.oncomplete=()=>{d.close();resolve({nativeComplete:true,when:t()})};tx.onabort=tx.onerror=()=>{d.close();reject(tx.error)}}})},
  recovery(){Object.defineProperty(window,'indexedDB',{configurable:true,value:factory});emit('test-restore-idb-api')},
  async snapshot(includeIDB=true){
   const safe=(s,k)=>{try{return get.call(s,k)}catch{return null}},w=typeof window.name==='string'&&window.name.startsWith('__JUN_PROFILES_V1__:')?JSON.parse(window.name.slice('__JUN_PROFILES_V1__:'.length)):null;
   // The original line35 observation is synchronous *before* any IDB or lock
   // await. Native IDB is observed subsequently and labelled separately.
   const observedAt=t();let s=null;try{const x=window.__JUN_CORE?.getSave();if(x)s=JSON.parse(JSON.stringify(x))}catch{}
   const slots={head:safe(local,slot),backup:safe(local,slot+'::backup')};const r={ls:safe(local,key),lb:safe(local,back),ss:safe(session,key),sb:safe(session,back),w:w?.free?.latest??null,wb:w?.free?.backup??null};
   const story={local:safe(local,'junchan_gamble_rpg_v7'),backup:safe(local,'junchan_gamble_rpg_v7::backup'),card:safe(local,'junsei.setouchi-card-lab.v1')};
   const oldProduct=new URL(location.href).searchParams.get('variant')==='old-on';
   const legacy=oldProduct?Array.from(document.body?.children||[]).find(x=>x.style.zIndex==='2147483647'&&x.querySelector('h2')&&Array.from(x.querySelectorAll('button')).some(b=>b.textContent==='再読み込み')):null;
   let legacyBlockedDOM=null;if(legacy){const b=Array.from(legacy.querySelectorAll('button')).find(x=>x.textContent==='再読み込み'),box=legacy.getBoundingClientRect(),bb=b.getBoundingClientRect(),style=getComputedStyle(legacy);legacyBlockedDOM={heading:legacy.querySelector('h2').textContent,button:b.textContent,visible:box.width>0&&box.height>0&&bb.width>0&&bb.height>0&&style.display!=='none'&&style.visibility!=='hidden',buttonHeight:bb.height,zIndex:style.zIndex,inertSiblings:Array.from(document.body.children).filter(x=>x!==legacy).every(x=>x.inert===true)};}
   const receipt=document.querySelector('#ferrySodaReceipt')?.textContent??null,blocked=document.querySelector('#junFreeSaveBlocked')?.textContent??legacy?.textContent??null,hasCore=!!window.__JUN_CORE,coreMode=window.__JUN_CORE?.mode??null,offline=document.querySelector('#junFreeOfflineSave')?.textContent??null,hasAdmission=!!document.querySelector('#junFreeSaveAdmission'),readyState=document.readyState;
   const db=includeIDB?await readIDB('JunchanAutoSaveDB','saves',[key,back]):null;const idbObservedAt=t();let locks=null;try{if(navigator.locks)locks=await navigator.locks.query()}catch{}
   return {observedAt,idbObservedAt,live:s,raw:{...r,idb:db?.values?.[key]??null,idbBackup:db?.values?.[back]??null},slots,story,receipt,blocked,hasCore,coreMode,legacyBlockedDOM,offline,hasAdmission,readyState,locks,trace:{events,overflow,armed,ack}};
  }
 };
 // Privately scoped fixture controls only for the requested test game URL.
 const mode=new URL(location.href).searchParams.get('storage');
 if(mode==='idb'||mode==='private'||mode==='transient')Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('isolated LS inaccessible','SecurityError')}});
 if(mode==='private'||mode==='partial'||mode==='transient'){
   Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});
   if(mode!=='transient')Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
   if(mode==='partial')P.getItem=function(k){if(this===local&&(k===key||k===back))throw new DOMException('isolated partial LS denial','SecurityError');return get.call(this,k)};
 }
 const draw=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return /webgl/i.test(k)?null:draw.call(this,k,...args)};
}
async function context(browser,products,width,height,label,records){
 const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<=667,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(install,{channel:'r3c-'+label,key:K,back:B,slot:S});
 await c.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==O){records.external.push(u.href);return route.abort()}if(u.pathname==='/__qa-seed/'||u.pathname==='/__observer/')return route.fulfill({body:'<!doctype html><title>isolated diagnostic fixture</title>',contentType:'text/html'});
  const name=u.searchParams.get('variant')||'new-on',body=products[name];A.ok(body,'unexpected product '+name);return route.fulfill({body,contentType:'text/html; charset=utf-8'});
 });
 c.on('page',p=>{p.on('pageerror',e=>records.errors.push({page:p.url(),error:e.message}));p.on('requestfailed',r=>records.failed.push({url:r.url(),error:r.failure()?.errorText}))});
 return c;
}
const app=(variant='new-on',storage='')=>O+'/?mode=free&variant='+variant+(storage?'&storage='+storage:'');
async function click(p,id,width){const q=p.locator('#'+id);await q.scrollIntoViewIfNeeded();return width<=667?q.tap():q.click()}
async function ownerReady(p){await p.waitForFunction(()=>window.__JUN_CORE?.mode==='free'&&!document.getElementById('junFreeSaveAdmission'),null,{timeout:16000})}
async function boot(p,width,created=false,variant='new-on',storage='',navigate=true,smartResume=false){
 p.setDefaultTimeout(16000);if(navigate)await p.goto(app(variant,storage));await ownerReady(p);await click(p,created?'titleNewGameBtn':'titleContinueBtn',width);
 if(!smartResume){for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await p.locator('#'+id).isVisible())await click(p,id,width);if(await p.locator('#rpgSubView.open').isVisible()&&await p.locator('#subViewBackBtn').isVisible())await click(p,'subViewBackBtn',width)}
}
async function spectacle(p,width,variant='new-on',storage='',navigate=true){if(navigate)await p.goto(app(variant,storage));await marks(p).waitFor();await p.locator('#junFreeReadOnlySnapshot').waitFor();A.equal(await p.evaluate(()=>typeof window.__JUN_CORE),'undefined');A.match(await marks(p).textContent(),/閲覧のみ/);const box=await marks(p).getByRole('button',{name:/操作を引き継ぐ/}).boundingBox();A.ok(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1,JSON.stringify(box));return box}
async function takeover(p,width,smartResume=false){await marks(p).getByRole('button',{name:/操作を引き継ぐ/}).click();await boot(p,width,false,'new-on','',false,smartResume)}
async function toQuote(p,width){for(const id of ['navWarpBtn','locQuay','quayFerry'])await click(p,id,width);for(let i=0;i<4;i++)await click(p,'ferryPrimary',width);await click(p,'ferrySecondary',width);await click(p,'ferrySecondary',width);await p.locator('.ferry-local[data-phase="shop"]').waitFor();await click(p,'ferryPrimary',width);await click(p,'ferrySodaQuote',width)}
async function pay(p,width){await click(p,'ferrySodaCarry',width);await p.locator('#ferrySodaReceipt').getByText(/持ち物に1本入れました/).waitFor()}
const snap=async(p,idb=true)=>{const s=await p.evaluate(flag=>window.__r3diag.snapshot(flag),idb);
 // SHA/length are derived only from full strings actually observed in this
 // page. Native success/complete timestamps stay the original browser times.
 for(const e of s.trace.events)for(const k of ['raw','readback','backupRaw','backupReadback'])if(typeof e[k]==='string'){const bytes=Buffer.byteLength(e[k],'utf8');if(k==='raw'&&e.rawBytes!==undefined)A.equal(e.rawBytes,bytes);e[k+'SHA256']=sha(e[k]);e[k+'Bytes']=bytes}
 return s;};
async function capture(p,out,label,idb=true){if(!p||p.isClosed())return null;try{const s=await snap(p,idb);write(out,label,s);return s}catch(e){write(out,label+'-capture-error',{error:String(e.stack||e)});return null}}
async function eight(p,out,label,expected){
 const deadline=Date.now()+8000;let s;
 while(Date.now()<deadline){s=await snap(p);const r=s.raw,heads=[r.ls,r.ss,r.w,r.idb],backs=[r.lb,r.sb,r.wb,r.idbBackup];
  if(heads.every(v=>typeof v==='string'&&v===heads[0])&&backs.every(v=>typeof v==='string'&&v===backs[0])&&s.live&&canonical(cleanBody(JSON.parse(heads[0])))===canonical(cleanBody(s.live))){
   A.equal(JSON.parse(heads[0]).freeSaveHeadVersion,expected);const envelope=JSON.parse(backs[0]);A.equal(envelope.version,6);A.equal(envelope.format,'junsei:linked-free:previous-v5:1');A.ok(typeof envelope.previousFreeV5==='string');A.ok(JSON.parse(envelope.previousFreeV5).lastSavedAt<JSON.parse(heads[0]).lastSavedAt);write(out,label,s);return s}
  await p.waitForTimeout(100);
 }
 write(out,label+'-NG',s);throw Error('8 exact head/previous mirrors did not converge '+label)
}
function fixture(w=30000,stamp=100,marker=null,version=5){return {version,gameMode:'free',day:1,clockMin:540,lastSavedAt:stamp,walletYen:w,lifeSavings:0,balls:0,sandCreditYen:0,cashLedger:[],startCareer:'student',rpg:{career:'student',hp:90,prologueSeen:true,credits:8,timeSlot:0,diary:[],medals:100},settings:{sound:true,bgm:false,ambience:false,flashLevel:'mild'},...(marker?{freeSaveHeadVersion:marker}:{})}}
async function seed(p,{local=null,session=null,idb=null,backup=null,story=null,card=null}){
 await p.goto(O+'/__qa-seed/');await p.evaluate(async ({local,session,idb,backup,story,card,K,B})=>{
  if(local!==null)localStorage.setItem(K,local);if(backup!==null&&local!==null)localStorage.setItem(B,backup);
  if(session!==null){sessionStorage.setItem(K,session);if(backup!==null)sessionStorage.setItem(B,backup);window.name='__JUN_PROFILES_V1__:'+JSON.stringify({story:{},free:{latest:session,...(backup!==null?{backup}:{})}})}
  if(story!==null){localStorage.setItem('junchan_gamble_rpg_v7',story);localStorage.setItem('junchan_gamble_rpg_v7::backup',story)}
  if(card!==null)localStorage.setItem('junsei.setouchi-card-lab.v1',card);
  if(idb!==null||story!==null)await new Promise((resolve,reject)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('saves'))q.result.createObjectStore('saves')};q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,tx=d.transaction('saves','readwrite'),s=tx.objectStore('saves');if(idb!==null){s.put(idb,K);if(backup!==null)s.put(backup,B)}if(story!==null){s.put(story,'junchan_gamble_rpg_v7');s.put(story,'junchan_gamble_rpg_v7::backup')}tx.oncomplete=()=>{d.close();resolve()};tx.onabort=tx.onerror=()=>{d.close();reject(tx.error)}}});
 },{local,session,idb,backup,story,card,K,B});
}
module.exports={A,fs,P,G,K,B,S,O,sha,raw,canonical,elapsed,write,cleanBody,digest,account,marks,live,install,context,app,click,ownerReady,boot,spectacle,takeover,toQuote,pay,snap,capture,eight,fixture,seed};
