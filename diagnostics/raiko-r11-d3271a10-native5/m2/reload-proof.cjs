'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),guard='junsei:linked-free:previous-v5:1',plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const stamp=x=>x.lastSavedAt;
function norm(x){A.ok(plain(x)&&x.version===5&&Number.isSafeInteger(stamp(x))&&stamp(x)>=1,'invalid complete V5 body/stamp');const n={...x};delete n.lastSavedAt;return n}
function canon(x){return JSON.stringify(x,(_k,v)=>plain(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)}
function differences(a,b,at='$',list=[]){
 if(Object.is(a,b))return list;
 if(a==null||b==null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b)){list.push(at);return list}
 const keys=new Set([...Object.keys(a),...Object.keys(b)]);
 for(const k of [...keys].sort()){const p=at+(Array.isArray(a)?'['+k+']':'.'+k);if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k)){list.push(p);continue}differences(a[k],b[k],p,list)}
 return list
}
function parseV5(raw,validate){A.equal(typeof raw,'string');const data=JSON.parse(raw);norm(data);validate(data);return data}
function previous(raw,validate){const b=JSON.parse(raw);A.ok(plain(b)&&b.version===6&&b.format===guard&&Object.keys(b).sort().join(',')==='format,previousFreeV5,version'&&typeof b.previousFreeV5==='string','invalid guarded V5 backup');parseV5(b.previousFreeV5,validate);return b.previousFreeV5}
function proveReload({before,after,trace,live,key,validate=()=>true}){
 const evidence={pass:false,scope:'complete authoritative outer V5 normalized only at top-level lastSavedAt and exact raw LS/IDB head+guarded backup, before vs after reload; actual write trace attribution',
 before:before.raw,after:after.raw,observedBefore:{at:before.at,document:before.document,ordinal:before.ordinal},observedAfter:{at:after.at,document:after.document,ordinal:after.ordinal},
 trace:trace,allowedNormalizedKey:'$.lastSavedAt',issues:[]};
 const err=(label,e)=>evidence.issues.push({label,error:String(e?.message||e)});
 const attempt=(label,fn)=>{try{return fn()}catch(e){err(label,e);return undefined}};
 const validFour=(o)=>Array.isArray(o.raw)&&o.raw.length===4&&o.raw.every(x=>typeof x==='string')&&o.raw[0]===o.raw[2]&&o.raw[1]===o.raw[3];
 evidence.beforeFourMirrored=validFour(before);evidence.afterFourMirrored=validFour(after);
 if(!evidence.beforeFourMirrored||!evidence.afterFourMirrored)err('four raw mirrors','LS/IDB head or backup differs');
 let old=null,next=null,oldBackup=null,nextBackup=null;
 old=attempt('before head valid',()=>parseV5(before.raw[0],validate));
 next=attempt('after head valid',()=>parseV5(after.raw[0],validate));
 oldBackup=attempt('before backup valid',()=>previous(before.raw[1],validate));
 nextBackup=attempt('after backup valid',()=>previous(after.raw[1],validate));
 if(old&&next){
  evidence.rawHeadBytesEqualAcrossReload=before.raw[0]===after.raw[0];
  evidence.rawBackupBytesEqualAcrossReload=before.raw[1]===after.raw[1];
  evidence.rawFourBytesEqualAcrossReload=before.raw.every((x,i)=>x===after.raw[i]);
  evidence.fullBodyDifferenceKeys=differences(old,next);
  evidence.normalizedBodyDifferenceKeys=differences(norm(old),norm(next));
  evidence.normalizedCompleteV5Equal=evidence.normalizedBodyDifferenceKeys.length===0;
  evidence.lastSavedAt={before:stamp(old),after:stamp(next),monotonic:stamp(next)>=stamp(old)};
  evidence.headSHA256={before:before.raw.map(hash),after:after.raw.map(hash)};
  evidence.normalizedBodySHA256={before:hash(canon(norm(old))),after:hash(canon(norm(next)))};
  if(!evidence.normalizedCompleteV5Equal)err('full normalized V5 changed',evidence.normalizedBodyDifferenceKeys.join(', '));
  if(!evidence.lastSavedAt.monotonic)err('generation time','lastSavedAt regressed');
  attempt('live full normalized body exact',()=>{norm(live);validate(live);A.deepEqual(norm(live),norm(next));A.ok(stamp(live)>=stamp(next));evidence.liveNormalizedCompleteV5Equal=true;evidence.liveDifferenceKeys=differences(next,live)});
 }
 // Only events recorded no later than the actual final read. Events after read
 // remain in the artifact separately; they cannot explain earlier state.
 const within=r=>Number.isFinite(r.at)&&r.at<=after.at&&Number.isSafeInteger(r.ordinal)&&r.ordinal>0&&(r.document>before.document||r.document===before.document&&r.ordinal>before.ordinal)&&(r.document<after.document||r.document===after.document&&r.ordinal<=after.ordinal);
 if(!(Number.isSafeInteger(before.ordinal)&&Number.isSafeInteger(after.ordinal)&&after.document>before.document))err('actual reload observations','new document generation and both observer ordinal fences required');
 const rows=trace.filter(within);evidence.observedWrites=rows.filter(r=>r.op!=='pagehide');evidence.outsideObservation=trace.filter(r=>!within(r));
 evidence.writeCounts={lsSuccess:rows.filter(r=>r.store==='ls'&&r.op==='set').length,idbCommitted:rows.filter(r=>r.store==='idb'&&r.op==='put'&&r.phase==='complete').length,idbAborted:rows.filter(r=>r.store==='idb'&&r.op==='put'&&r.phase==='abort').length};
 const keyBack=key+'::backup';
 let local=before.raw[0],back=before.raw[1];const knownHeads=new Set([local]),knownBacks=new Set([back]);
 const lsRows=rows.filter(r=>r.store==='ls');
 for(const r of lsRows){
  if(!['set'].includes(r.op)){err('unexpected LS mutation',r.op+' '+r.key);continue}
  if(r.key===keyBack){
   attempt('backup predecessor writer',()=>{const prior=previous(r.raw,validate);if(r.raw!==back)A.equal(prior,local,'backup must contain immediately previous LS head')});
   back=r.raw;knownBacks.add(back);
  }else if(r.key===key){
   attempt('own full body write',()=>{const n=parseV5(r.raw,validate),prev=parseV5(local,validate);A.ok(old);A.deepEqual(norm(n),norm(old),'own LS head changed full non-time V5 state');A.ok(stamp(n)>=stamp(prev));if(r.raw!==local)A.equal(previous(back,validate),local,'head write not preceded by exact guarded backup')});
   local=r.raw;knownHeads.add(local);
  }else err('unscoped LS trace',r.key);
 }
 evidence.localWriteReplay={matchesHead:local===after.raw[0],matchesBackup:back===after.raw[1],knownHeads:knownHeads.size,knownBackups:knownBacks.size};
 if(!evidence.localWriteReplay.matchesHead||!evidence.localWriteReplay.matchesBackup)err('unattributed LS raw','end of actual LS write replay differs from final observed raw');
 for(const r of rows.filter(r=>r.store==='idb')){
  if(r.op!=='put'){if(r.phase==='complete')err('unexpected IDB mutation',r.op+' '+r.key);continue}
  if(r.phase!=='complete')continue;
  if(r.key===key){if(!knownHeads.has(r.raw))err('IDB head not from known owner LS generation','unknown head')}
  else if(r.key===keyBack){if(!knownBacks.has(r.raw))err('IDB backup not from known owner LS generation','unknown backup')}
  else err('unscoped IDB trace',r.key);
 }
 const committed=rows.filter(r=>r.store==='idb'&&r.op==='put'&&r.phase==='complete');
 for(const [i,k] of [[2,key],[3,keyBack]])if(after.raw[i]!==before.raw[i]&&!committed.some(r=>r.key===k&&r.raw===after.raw[i]))err('unattributed IDB changed raw',k);
 evidence.backupGeneration={rawChangedAcrossReload:before.raw[1]!==after.raw[1],beforePreviousSHA:oldBackup&&hash(oldBackup),afterPreviousSHA:nextBackup&&hash(nextBackup),afterPreviousIsObservedOwnerHead:knownHeads.has(nextBackup)};
 if(evidence.backupGeneration.rawChangedAcrossReload&&!evidence.backupGeneration.afterPreviousIsObservedOwnerHead)err('backup generation','changed backup does not refer to known preceding owner head');
 evidence.pass=evidence.issues.length===0;return evidence;
}
module.exports={proveReload,norm,differences,previous};
