'use strict';
const assert=require('node:assert/strict');
const KEY='junchan_gamble_rpg_v7::free_life_v1',BACK=KEY+'::backup',GUARD='junsei:linked-free:previous-v5:1',MAX=2*1024*1024;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function canonical(body){return JSON.stringify(body,(_k,x)=>plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);}
function normalized(body){assert(plain(body),'V5 object needed');const copy=JSON.parse(JSON.stringify(body));delete copy.lastSavedAt;return canonical(copy);}
// The official Free writer distinguishes ordinary unlinked legacy V5 from
// marked shared/financial V5. Never classify a financial or marked body as legacy.
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const MARK='freeSaveHeadVersion',FINANCE=['junTradeV1','junTradeLinkV1','junTradeTickWall'];
function head(raw,requiredLane=null){
 assert(typeof raw==='string'&&raw.length>0&&raw.length<=MAX,'actual V5 primary raw');
 const body=JSON.parse(raw);assert(plain(body)&&body.version===5&&body.gameMode==='free','actual Free V5');
 assert(Number.isSafeInteger(body.lastSavedAt)&&body.lastSavedAt>0,'valid actual stamp');
 const marked=own(body,MARK),linked=FINANCE.some(k=>own(body,k));
 const lane=marked?'marked':'legacy-unlinked';
 if(marked)assert(body[MARK]===1,'strict marked Free V5');
 else{
  // Exact ordinary admission contract: no financial fields, no protection envelope,
  // and the original Free game data rather than an arbitrary JSON object.
  assert(!linked&&!own(body,'previousFreeV5')&&body.format!==GUARD,'unlinked unmarked ordinary Free V5 only');
  assert(own(body,'day')&&['walletYen','balls','totalSpins'].some(k=>own(body,k)),'ordinary Free save body');
 }
 assert(requiredLane===null||lane===requiredLane,'same actual writer lane');
 return{raw,body,stamp:body.lastSavedAt,normalized:normalized(body),lane};
}
function backup(raw,requiredLane='marked'){
 assert(typeof raw==='string'&&raw.length>0&&raw.length<=MAX,'actual backup raw');
 if(requiredLane==='legacy-unlinked'){
  // Ordinary writer stores the actual preceding unmarked V5 as plain text.
  return{raw,format:'plain-unlinked-free-v5',prior:head(raw,'legacy-unlinked')};
 }
 assert(requiredLane==='marked','known backup writer lane');
 const env=JSON.parse(raw);
 // Preserve the previously required strict marked/guarded backup lane byte for byte.
 assert(plain(env)&&env.version===6&&env.format===GUARD&&Object.keys(env).length===3&&Object.hasOwn(env,'previousFreeV5'),'existing previous-v5 guarded backup');
 assert(typeof env.previousFreeV5==='string','actual previous Free V5 exists');
 return{raw,format:env.format,prior:head(env.previousFreeV5,'marked')};
}
// This function is executed in the browser's fresh isolated context as an init script:
// observes actual Storage.setItem, never changes/creates game state or writes additional data.
function installLocalHeadObserver({key,back}){
 const nativeSet=Storage.prototype.setItem,nativeGet=Storage.prototype.getItem;
 let last=null,writeCount=0,observationError=false;
 Storage.prototype.setItem=function(k,v){
  let matched=false,before=null;
  try{matched=k===key&&this===window.localStorage;if(matched)before=nativeGet.call(this,key);}catch(_){observationError=true;}
  const result=Reflect.apply(nativeSet,this,arguments); // exactly one original write, same return/throw
  if(matched)try{const actual=nativeGet.call(this,key),actualBackup=nativeGet.call(this,back);
   writeCount++;last={before,after:actual,backup:actualBackup};if(actual!==v)observationError=true;
  }catch(_){observationError=true;}
  return result;
 };
 Object.defineProperty(window,'__AB_LOCAL_HEAD_OBSERVER__',{value:()=>({writeCount,last,observationError}),writable:false});
}
// Browser actual reader only: existing IDB and readonly cursor; no write no DB creation.
async function browserReadStorage({key,back}){
 const read=(store,k)=>{const raw=store.getItem(k);return{present:raw!==null,raw};};
 const result={liveRaw:JSON.stringify(__JUN_CORE.getSave()),local:{head:read(localStorage,key),backup:read(localStorage,back)},session:{head:read(sessionStorage,key),backup:read(sessionStorage,back)},idb:null,observer:window.__AB_LOCAL_HEAD_OBSERVER__()};
 const name='JunchanAutoSaveDB';
 if(!(await indexedDB.databases()).some(d=>d.name===name))return result;
 result.idb=await new Promise((resolve,reject)=>{
  const open=indexedDB.open(name);
  open.onupgradeneeded=()=>{open.transaction.abort();reject(Error('unexpected DB creation'));};
  open.onerror=()=>reject(open.error);open.onblocked=()=>reject(Error('existing DB blocked'));
  open.onsuccess=()=>{
   const db=open.result;
   try{
    const tx=db.transaction('saves','readonly'),store=tx.objectStore('saves'),rows={};
    for(const [kind,k]of [['head',key],['backup',back]]){const req=store.openCursor(IDBKeyRange.only(k));req.onsuccess=()=>{const ck=req.result;rows[kind]={present:!!ck,raw:ck?ck.value:null};};}
    tx.oncomplete=()=>{db.close();resolve(rows);};
    tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('readonly DB read failed'));};
   }catch(e){db.close();reject(e);}
  };
 });
 return result;
}
// Actual per-carrier byte identity, full normalized body; backup must be the
// exact real previous committed head, not merely a matching older backup.
function validateStorage(records,expectedLive,previous=null){
 assert(records&&plain(records.observer)&&records.observer.observationError===false,'head observer valid');
 const live=head(records.liveRaw),h={},b={};
 assert.equal(live.normalized,normalized(expectedLive),'full expected live body (only top-level lastSavedAt normalized)');
 for(const k of ['local','session','idb']){
  const q=records[k];assert(q&&q.head?.present===true&&q.backup?.present===true,'both actual head and backup present: '+k);
  h[k]=head(q.head.raw,live.lane);b[k]=backup(q.backup.raw,live.lane);
  assert.equal(h[k].normalized,live.normalized,'full actual live-primary match '+k);
  assert.equal(h[k].stamp,live.stamp,'same actual committed live stamp '+k);
  assert(b[k].prior.stamp<h[k].stamp,'backup precedes committed head '+k);
  assert.equal(h[k].raw,h.local.raw,'head carriers exact raw '+k);
  assert.equal(b[k].raw,b.local.raw,'backup carriers exact raw '+k);
 }
 const obs=records.observer;assert(Number.isSafeInteger(obs.writeCount)&&obs.writeCount>=0);
 let source;
 if(obs.writeCount>0){
  assert(plain(obs.last)&&typeof obs.last.before==='string','actual preceding committed head observed');
  assert.equal(obs.last.after,h.local.raw,'real observed commit is current head');
  assert.equal(obs.last.backup,b.local.raw,'backup read at real commit');
  assert.equal(b.local.prior.raw,obs.last.before,'backup contains exact real previous head, not stale prior');
  source='actual-local-head-write';
 }else{
  // No new write following real Continue: require the exact previously verified
  // raw head AND backup, not a guessed earlier body.
  assert(previous&&previous.proof.writerLane===live.lane&&obs.last===null,'prior verified storage required if no new observed write');
  assert.equal(previous.records.local.head.raw,h.local.raw,'previous exact current raw');
  assert.equal(previous.records.local.backup.raw,b.local.raw,'previous exact backup raw');
  source='retained-exact-after-reload';
 }
 return{records,proof:{writerLane:live.lane,currentAllExact:true,fullNormalizedLiveMatch:true,backupAllExact:true,actualPriorHeadExact:true,source,writeCount:obs.writeCount,headStamp:live.stamp,backupStamp:b.local.prior.stamp,normalizedHead:live.normalized,normalizedBackup:b.local.prior.normalized,backupFormat:b.local.format}};
}
function storagePairProof(v){const q=v.proof;return{writerLane:q.writerLane,currentAllExact:q.currentAllExact,fullNormalizedLiveMatch:q.fullNormalizedLiveMatch,backupAllExact:q.backupAllExact,actualPriorHeadExact:q.actualPriorHeadExact,source:q.source,writeCount:q.writeCount,normalizedHead:q.normalizedHead,normalizedBackup:q.normalizedBackup,backupFormat:q.backupFormat};}
module.exports={KEY,BACK,GUARD,head,backup,normalized,installLocalHeadObserver,browserReadStorage,validateStorage,storagePairProof};
