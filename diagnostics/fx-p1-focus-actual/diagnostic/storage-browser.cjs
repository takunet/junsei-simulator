'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),{mirrored}=require('./owner-raw-proof.cjs');
const sleep=x=>new Promise(r=>setTimeout(r,x)),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
async function observeFour(p,F){
 return p.evaluate(async(F)=>{
  const begin=window.__p0SaveOrdinal?.(),document=performance.timeOrigin,local=localStorage.getItem(F),backup=localStorage.getItem(F+'::backup');
  const pair=await new Promise((ok,no)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{q.transaction.abort();no(Error('unexpected IDB creation'))};q.onerror=()=>no(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('saves','readonly'),s=t.objectStore('saves'),h=s.get(F),b=s.get(F+'::backup');t.oncomplete=()=>{db.close();ok([h.result,b.result])};t.onerror=()=>{db.close();no(t.error)}}});
  return {raw:[local,backup,...pair],at:Date.now(),document,ordinal:window.__p0SaveOrdinal?.(),begin};
 },F)
}
async function stableFour(p,F,report,label,{quiet=200,deadline=Infinity}={}){
 let latest,lastObserved,startFence=null,stableCount=0;
 for(let k=0;k<140&&Date.now()<=deadline;k++){
  const x=await observeFour(p,F),valid=mirrored(x)&&Number.isSafeInteger(x.ordinal)&&x.ordinal===x.begin;lastObserved=x;
  if(valid&&latest&&x.document===latest.document&&x.ordinal===latest.ordinal&&x.raw.every((v,i)=>v===latest.raw[i])){
   stableCount++;if(x.at-startFence.at>=quiet&&x.at<=deadline)return {...x,quietStart:startFence,quietReadCount:stableCount,quietObservedMs:x.at-startFence.at};
  }else{startFence=valid?{at:x.at,document:x.document,ordinal:x.ordinal,rawSHA:x.raw.map(sha)}:null;stableCount=valid?1:0;}
  latest=valid?x:null;await sleep(100)
 }
 (report.checks.rawMirrorFailure??=[]).push({label,latest,lastObserved,startFence,stableCount});throw Error('all four V5 raw values and write ordinal did not stabilize '+label)
}
async function initialFixture({p,F,report,expected,validate}){
 const initial=await stableFour(p,F,report,'old synthetic fixture');
 A.ok(initial.raw.every(x=>x===initial.raw[0]),'explicit initial fixture written identically to all 4 slots');
 const doc=JSON.parse(initial.raw[0]);validate(doc);A.deepEqual(doc,expected);
 report.checks.initialFixture={...initial,sha:initial.raw.map(sha),fixtureOnly:true};return initial
}
function committedFinalInNewDoc(after,before,trace,key){
 if(after.document<=before.document||!mirrored(after)||!Number.isSafeInteger(after.ordinal))return null;
 const commits=[];for(const [i,k] of [[2,key],[3,key+'::backup']]){
  const row=trace.find(r=>r.store==='idb'&&r.op==='put'&&r.phase==='complete'&&r.key===k&&r.raw===after.raw[i]&&r.document===after.document&&Number.isSafeInteger(r.ordinal)&&r.ordinal>0&&r.ordinal<=after.ordinal&&Number.isFinite(r.at)&&r.at<=after.at);
  if(!row)return null;commits.push({key:k,document:row.document,ordinal:row.ordinal,at:row.at,sha256:sha(row.raw)});
 }return commits;
}

module.exports={initialFixture,stableFour,observeFour,committedFinalInNewDoc};
