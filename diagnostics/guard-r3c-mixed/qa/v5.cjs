'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const norm=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const fk='junchan_gamble_rpg_v7::free_life_v1',sk='junchan_gamble_rpg_v7';
async function inactive(p){return p.evaluate(k=>({story:localStorage.getItem(k),storyBackup:localStorage.getItem(k+'::backup'),card:localStorage.getItem('junsei.setouchi-card-lab.v1')}),sk);}
async function persisted(p) {
 return p.evaluate(async()=>{
  const k='junchan_gamble_rpg_v7::free_life_v1',a=k+'::backup';
  const local=localStorage.getItem(k),backup=localStorage.getItem(a),session=sessionStorage.getItem(k),sessionBackup=sessionStorage.getItem(a);
  const idb=await new Promise((resolve,reject)=>{const req=indexedDB.open('JunchanAutoSaveDB',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readonly'),st=tx.objectStore('saves'),x=st.get(k),y=st.get(a);tx.oncomplete=()=>{const v={head:x.result??null,backup:y.result??null};db.close();resolve(v);};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('IDB read failed'));};};});
  let profile=null;if(window.name.startsWith('__JUN_PROFILES_V1__:'))profile=JSON.parse(window.name.slice('__JUN_PROFILES_V1__:'.length)).free||null;
  return {local,backup,session,sessionBackup,profile,idb};
 });
}
// Only the canonical V5 root's lastSavedAt is excluded. Every other field,
// including nested timestamps, is preserved in the canonical digest.
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
function bodyWithoutStamp(raw){if(!raw)return null;const x=JSON.parse(raw);assert.equal(x.version,5);delete x.lastSavedAt;return x;}
function normalizedDigest(raw){return sha(Buffer.from(canonical(bodyWithoutStamp(raw))));}
function backupGeneration(raw){
 if(raw===null||raw===undefined)return null;
 assert.equal(typeof raw,'string');
 const outer=JSON.parse(raw);
 let priorRaw=raw;
 if(outer.version===6&&outer.format==='junsei:linked-free:previous-v5:1'){
  assert.deepEqual(Object.keys(outer).sort(),['format','previousFreeV5','version']);
  priorRaw=outer.previousFreeV5;
 }
 if(priorRaw===null)return {generation:null,rawSHA:sha(Buffer.from(raw)),priorSHA:null,normalizedPriorSHA:null};
 assert.equal(typeof priorRaw,'string');const prior=JSON.parse(priorRaw);
 assert.equal(prior.version,5);assert(Number.isSafeInteger(prior.lastSavedAt)&&prior.lastSavedAt>0);
 return {generation:prior.lastSavedAt,rawSHA:sha(Buffer.from(raw)),priorSHA:sha(Buffer.from(priorRaw)),normalizedPriorSHA:normalizedDigest(priorRaw)};
}
function checkBackupMirrors(s){
 const raw={local:s.backup,session:s.sessionBackup,profile:s.profile?.backup??null,idb:s.idb.backup};
 const records=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,backupGeneration(v)]));
 const copies=Object.entries(records).filter(([_k,v])=>v!==null),seen=new Map();
 const head=JSON.parse(s.local);
 for(const [name,v] of copies){
  if(v.generation!==null)assert(v.generation<head.lastSavedAt,'backup is not a prior generation '+name);
  if(seen.has(v.generation))assert.deepEqual(v,seen.get(v.generation),'same-generation backup copies differ '+name);
  else seen.set(v.generation,v);
 }
 const local=records.local;
 // A fresh isolated game has a previous save after purchase. Existing mirrors
 // may catch up asynchronously; do not silently pass a different generation.
 assert(local?.generation!==null&&local!==null,'missing previous V5 local backup');
 const ready=copies.every(([_k,v])=>v.generation===local.generation);
 return {ready,localGeneration:local.generation,existingCopies:copies.length,records};
}
async function awaitHead(p){
 for(let i=0;i<30;i++){
  const s=await persisted(p);
  if(s.local&&s.idb.head===s.local&&(!s.session||s.session===s.local)&&(!s.profile?.latest||s.profile.latest===s.local)){
   assert.equal(JSON.parse(s.local).version,5);
   const backups=checkBackupMirrors(s);if(backups.ready)return {...s,backups};
  }
  await p.waitForTimeout(200);
 }
 throw Error('V5 canonical head/backup mirrors did not settle');
}
function cardSeedGenerationReady(){
 const k='junchan_gamble_rpg_v7::free_life_v1',b=k+'::backup',local=localStorage.getItem(k),backup=localStorage.getItem(b);
 if(!local||!backup)return false;
 const generation=raw=>{const x=JSON.parse(raw);return x.version===6&&x.format==='junsei:linked-free:previous-v5:1'?(x.previousFreeV5?JSON.parse(x.previousFreeV5).lastSavedAt:null):x.lastSavedAt;};
 const h=generation(local),p=generation(backup);
 if(!Number.isSafeInteger(h)||h<=1||!Number.isSafeInteger(p)||p<=0||p>=h)return false;
 let profile=null;if(window.name.startsWith('__JUN_PROFILES_V1__:'))profile=JSON.parse(window.name.slice('__JUN_PROFILES_V1__:'.length)).free||null;
 return sessionStorage.getItem(k)===local&&sessionStorage.getItem(b)===backup&&profile?.latest===local&&profile?.backup===backup;
}
async function strictSave(p,label,expected,inert){
   // Phase guard: wait for real autosave/mirrors; never force a save or alter seed once the user route begins.
   await p.waitForFunction(cardSeedGenerationReady,null,{timeout:10000,polling:100});
   const deadline=Date.now()+10000;let head,body;
   while(Date.now()<=deadline){
    head=await awaitHead(p);body=bodyWithoutStamp(head.local);
    if(norm(body)===norm(expected))break;await p.waitForTimeout(150);
   }
   assert.equal(norm(body),norm(expected),label+' entire persisted body vs live V5');assert.equal(head.local,head.idb.head);assert(head.backups.ready);
   const raw={ls:head.local,ss:head.session,window:head.profile?.latest,idb:head.idb.head,lsBackup:head.backup,ssBackup:head.sessionBackup,windowBackup:head.profile?.backup,idbBackup:head.idb.backup};
   for(const [k,v]of Object.entries(raw))assert.equal(typeof v,'string',label+' '+k+' absent');
   assert.equal(raw.ls,raw.ss);assert.equal(raw.ls,raw.window);assert.equal(raw.lsBackup,raw.ssBackup);assert.equal(raw.lsBackup,raw.windowBackup);assert.equal(raw.lsBackup,raw.idbBackup);
   const other=await p.evaluate(async k=>{return new Promise((res,rej)=>{const db=indexedDB.open('JunchanAutoSaveDB',1);db.onerror=()=>rej(db.error);db.onsuccess=()=>{const d=db.result,t=d.transaction('saves'),s=t.objectStore('saves'),x=s.get(k),y=s.get(k+'::backup');t.oncomplete=()=>{d.close();res([x.result,y.result]);};t.onerror=()=>rej(t.error);};});},sk);
   assert.deepEqual(await inactive(p),inert);assert.equal(other[0],inert.story);assert.equal(other[1],inert.storyBackup);
   return {label,canonicalV5:normalizedDigest(raw.ls),fullMirrorSHA:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,sha(Buffer.from(v))])),backupGenerations:head.backups,fullMirrorOriginal:raw,inactiveOriginal:inert,storyIDBOriginal:other,otherStoryAndCardsUnchanged:true};
  }

async function snap(p){return p.evaluate(()=>{const s=JSON.parse(JSON.stringify(window.__JUN_CORE.getSave()));delete s.lastSavedAt;return s;});}
module.exports={strictSave,persisted,awaitHead,bodyWithoutStamp,normalizedDigest,cardSeedGenerationReady,canonical,norm,snap,inactive,fk,sk};
