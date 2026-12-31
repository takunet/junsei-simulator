'use strict';
const assert=require('node:assert/strict');
const {validateStorage,head,backup,normalized}=require('./storage.cjs');
function validateReloadLineage(records,expectedLive,previous=null){
 try{return validateStorage(records,expectedLive,previous);}catch(original){
  if(!previous||previous.proof.writerLane!=='legacy-unlinked')throw original;
  assert(records.observer&&records.observer.observationError===false,'real reload observer');
  const live=head(records.liveRaw,'legacy-unlinked');assert.equal(live.normalized,normalized(expectedLive));
  const raw=(r,k,w)=>{assert(r[k]?.[w]?.present===true);return r[k][w].raw;};
  const get=(r,k,w)=>w==='head'?head(raw(r,k,w),'legacy-unlinked'):backup(raw(r,k,w),'legacy-unlinked').prior;
  for(const k of ['local','session','idb'])for(const w of ['head','backup'])assert.equal(get(records,k,w).normalized,live.normalized,'full normalized current and recovery generations');
  const lh=get(records,'local','head'),lb=get(records,'local','backup'),ih=get(records,'idb','head'),ib=get(records,'idb','backup');
  assert.equal(raw(records,'local','head'),raw(records,'session','head'));assert.equal(raw(records,'local','backup'),raw(records,'session','backup'));assert.equal(lh.stamp,live.stamp,'actual selected newest sync head');
  assert.equal(records.observer.writeCount,0);assert.equal(records.observer.last,null);
  // Only accept the *specific actual prior lineage*, not a tolerance on timestamps.
  // After uncharged re-entry, a previously verified exact same raw set may persist.
  if(previous.proof.reloadLineageVerified&&['local','session','idb'].every(k=>['head','backup'].every(w=>raw(records,k,w)===raw(previous.records,k,w))))return {records,proof:{...previous.proof,source:'retained-after-uncharged-reentry',verifiedPreviousExactRaw:true}};
  assert(previous.proof.currentAllExact&&previous.proof.backupAllExact&&previous.proof.actualPriorHeadExact,'before-reload raw all-mirrors proof is mandatory');
  const old=get(previous.records,'local','head');assert.equal(ib.raw,old.raw,'actual preceding verified head retained in IDB backup');
  assert.equal(ih.raw,lb.raw,'actual IDB head is byte-identical to new synchronous prior backup');
  assert(old.stamp===ib.stamp&&ib.stamp<ih.stamp&&ih.stamp===lb.stamp&&lb.stamp<lh.stamp);
  return {records,proof:{writerLane:'legacy-unlinked',reloadLineageVerified:true,fullNormalizedLiveMatch:true,allRecoveryBodiesMatch:true,newestSyncSelected:true,idbHeadActualSyncPrior:true,idbBackupActualPreviouslyVerifiedHead:true,source:'legacy-async-reload-retained-actual-generations',writeCount:0,headStamp:lh.stamp,backupStamp:lb.stamp,idbHeadStamp:ih.stamp,idbBackupStamp:ib.stamp,normalizedHead:live.normalized,normalizedBackup:lb.normalized}};
 }
}
module.exports={validateReloadLineage};