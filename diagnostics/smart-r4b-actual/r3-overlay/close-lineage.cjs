'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
function body(raw){const a=JSON.parse(raw);A.equal(a.version,5);A.ok(Number.isSafeInteger(a.lastSavedAt)&&a.lastSavedAt>0);const stamp=a.lastSavedAt;delete a.lastSavedAt;return {stamp,body:a};}
function prior(raw){const p=JSON.parse(raw);A.deepEqual(Object.keys(p).sort(),['format','previousFreeV5','version']);A.equal(p.format,'junsei:linked-free:previous-v5:1');A.equal(p.version,6);A.equal(typeof p.previousFreeV5,'string');return p.previousFreeV5;}
function validate(owner,close,writes){
 A.equal(writes.length,0,'blank baseline must not write');
 A.equal(owner.ls,owner.ss);A.equal(owner.ls,owner.window);A.equal(owner.ls,owner.idb);A.equal(owner.lsBackup,owner.ssBackup);A.equal(owner.lsBackup,owner.windowBackup);A.equal(owner.lsBackup,owner.idbBackup);
 const a=body(owner.ls),b=body(close.local);A.deepEqual(b.body,a.body,'close may only advance generation, no state/receipt change');
 A.ok(b.stamp>=a.stamp);
 let phase;
 if(close.local===owner.ls){
  A.equal(close.idb.head,owner.idb);A.equal(close.backup,owner.lsBackup);A.equal(close.idb.backup,owner.idbBackup);phase='coherent-unchanged';
 }else{
  A.ok(b.stamp>a.stamp,'same-generation alternate current body refused');
  A.equal(prior(close.backup),owner.ls,'only exact previous canonical owner generation admitted');
  if(close.idb.head===close.local){A.equal(close.idb.backup,close.backup);phase='coherent-next-generation';}
  else{
   A.equal(close.idb.head,owner.idb,'IDB may only retain exact previously verified owner head, never arbitrary/advanced');
   A.equal(close.idb.backup,owner.idbBackup,'IDB backup must retain exact previously verified mirror');
   phase='observed-async-mirror-one-generation';
  }
 }
 return {phase,previousGeneration:a.stamp,closeGeneration:b.stamp,idbGeneration:body(close.idb.head).stamp,unchangedCanonicalBody:true,zeroBlankWrites:true,rawSHA4:{local:sha(close.local),idb:sha(close.idb.head),localBackup:sha(close.backup),idbBackup:sha(close.idb.backup)}};
}
module.exports={validate};
