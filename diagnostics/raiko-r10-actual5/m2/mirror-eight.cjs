'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),Storage=require('./storage-browser.cjs');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
function validateRow(row){
 const e=row.fullEight;A.ok(e&&e.raw?.length===8&&e.sha?.length===8,'eight mirrors must be present after actual normal load');
 A.deepEqual(e.raw.slice(0,4),row.raw);
 A.deepEqual(e.raw.slice(4),[row.raw[0],row.raw[1],row.raw[0],row.raw[1]]);
 A.equal(e.document,row.document);A.equal(e.begin,e.end);A.equal(e.begin,row.ordinal);
 for(let i=0;i<8;i++){A.equal(typeof e.raw[i],'string');A.equal(e.sha[i],sha(e.raw[i]));}
 const h=JSON.parse(e.raw[0]),p=JSON.parse(e.raw[1]);A.equal(h.version,5);A.equal(h.junTradeLinkV1,2);
 A.equal(p.version,6);A.equal(p.format,'junsei:linked-free:previous-v5:1');const old=JSON.parse(p.previousFreeV5);A.equal(old.version,5);A.equal(old.junTradeLinkV1,2);
 A.ok(h.lastSavedAt>old.lastSavedAt,'guarded prior actual generation');A.equal(h.junTradeV1.run,old.junTradeV1.run);A.equal(h.junTradeV1.seed,old.junTradeV1.seed);
 A.ok(h.junTradeV1.rev>=old.junTradeV1.rev&&h.junTradeV1.seq>=old.junTradeV1.seq&&h.junTradeV1.tick>=old.junTradeV1.tick);
 return true
}
async function stable(p,F,report,label){
 const deadline=Date.now()+20000;let last=null;
 while(Date.now()<=deadline){
  // Original four raw stability, write ordinal and owner proof not replaced.
  const a=await Storage.stableFour(p,F,report,label,{deadline});
  const e=await p.evaluate(async(F)=>{
   const begin=window.__p0SaveOrdinal?.(),doc=performance.timeOrigin,local=localStorage.getItem(F),bk=localStorage.getItem(F+'::backup');
   const head= sessionStorage.getItem(F),prev=sessionStorage.getItem(F+'::backup'),prefix='__JUN_PROFILES_V1__:';
   let profile=null;if(window.name.startsWith(prefix))profile=JSON.parse(window.name.slice(prefix.length)).free||null;
   const idb=await new Promise((ok,no)=>{const r=indexedDB.open('JunchanAutoSaveDB',1);r.onupgradeneeded=()=>{r.transaction.abort();no(Error('unexpected IDB creation'))};r.onerror=()=>no(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('saves','readonly'),s=t.objectStore('saves'),x=s.get(F),y=s.get(F+'::backup');t.oncomplete=()=>{db.close();ok([x.result,y.result])};t.onerror=()=>{db.close();no(t.error)}}});
   return {document:doc,begin,end:window.__p0SaveOrdinal?.(),at:Date.now(),raw:[local,bk,...idb,head,prev,profile?.latest??null,profile?.backup??null]}
  },F);
  last={original:a,observed:e};
  if(e.document===a.document&&e.begin===e.end&&e.begin===a.ordinal&&e.raw.every(v=>typeof v==='string')&&JSON.stringify(e.raw.slice(0,4))===JSON.stringify(a.raw)&&JSON.stringify(e.raw.slice(4))===JSON.stringify([a.raw[0],a.raw[1],a.raw[0],a.raw[1]])){
   const row={...a,fullEight:{...e,sha:e.raw.map(sha)}};validateRow(row);return row
  }
  await sleep(100)
 }
 (report.checks.fullEightMirrorFailure??=[]).push({label,last});throw Error('actual post-load 8 raw mirrors did not stabilize '+label)
}
module.exports={stable,validateRow};
