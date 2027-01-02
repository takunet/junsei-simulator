'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),G=require('./qa/v5.cjs'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function exactRaw(heads,backups,cash,expectedBought,marked=false){
 A.ok(heads.length===backups.length&&heads.length>=3);A.ok(heads.every(x=>typeof x==='string'&&x===heads[0]));A.ok(backups.every(x=>typeof x==='string'&&x===backups[0]));
 const h=JSON.parse(heads[0]),outer=JSON.parse(backups[0]),b=outer.version===6&&outer.format==='junsei:linked-free:previous-v5:1'?JSON.parse(outer.previousFreeV5):outer;
 A.equal(h.version,5);A.equal(b.version,5);A.ok(b.lastSavedAt<h.lastSavedAt);
 A.equal(h.walletYen,cash);A.equal(!!h.rpg?.islandLemonSoda,expectedBought);A.equal((h.cashLedger||[]).filter(x=>x.delta===-180).length,expectedBought?1:0);
 if(marked)A.equal(h.freeSaveHeadVersion,1);else A.equal(h.freeSaveHeadVersion,undefined);
 return{copies:heads.length*2,headSHA:sha(heads[0]),backupSHA:sha(backups[0]),headStamp:h.lastSavedAt,priorStamp:b.lastSavedAt};
}
if(process.argv[2]==='--self-check'){
 const h=JSON.stringify({version:5,lastSavedAt:2,walletYen:29820,rpg:{islandLemonSoda:true},cashLedger:[{delta:-180}]});
 const b=JSON.stringify({version:5,lastSavedAt:1,walletYen:30000,rpg:{},cashLedger:[]});
 A.equal(exactRaw([h,h,h,h],[b,b,b,b],29820,true).copies,8);
 A.throws(()=>exactRaw([h,h,b,h],[b,b,b,b],29820,true));A.throws(()=>exactRaw([h,h,h,h],[b,h,b,b],29820,true));console.log('INDEPENDENT_RELOAD_RAW_SELF_CHECK_PASS');process.exit(0);
}
const base=P.resolve(process.argv[2]),summary=JSON.parse(fs.readFileSync(P.join(base,'summary.json')));A.equal(summary.plan.length,22);A.equal(summary.rows.length,22);
let rows=[],legacy=0,offline=0,strict=0,expectedOldFault=0;
for(const row of summary.rows){try{
 let d=P.join(base,row.label),j=n=>JSON.parse(fs.readFileSync(P.join(d,n+'.json')));A.equal(row.pass,true);
 if(row.kind==='normal'){A.equal(row.result.originalPositive,true);rows.push({label:row.label,pass:true,originalTest:true});continue;}
 if(row.kind.startsWith('oldFault-')){let a=j('original-immediate-result');A.match(a.problem,/save-cross-tab.cjs:35:43/);A.equal(a.paid.live.cash,29820);A.equal(a.paid.shared.cash,30000);A.equal(a.dump.fault.fired,1);A.equal(row.result.originalAssertFailureRetained,true);expectedOldFault++;rows.push({label:row.label,pass:true,originalExpectedNGPreserved:true});continue;}
 let rec;
 if(row.kind==='strict'){
  let checks=[];
  for(const [n,c,bought]of [['strict-before',130000,false],['strict-paid',129820,true],['strict-reload',129820,true]]){const r=j(n),m=r.fullMirrorOriginal;A.ok(r.otherStoryAndCardsUnchanged);A.equal(r.canonicalV5,G.normalizedDigest(m.ls));checks.push(exactRaw([m.ls,m.ss,m.window,m.idb],[m.lsBackup,m.ssBackup,m.windowBackup,m.idbBackup],c,bought,true));}
  strict++;rec={strictMarked8x3:checks};
 }else if(row.kind==='unavailable'){
  const r=j('unavailable-reload-later-three-mirrors');A.equal(r.localUnavailable,true);A.equal(r.snap.localAvailable,false);A.equal(r.exactPrivateHeads,true);A.equal(r.exactPrivateBackups,true);
  rec=exactRaw([r.snap.raw.ss,r.snap.raw.w,r.idb.head],[r.snap.raw.sb,r.snap.raw.wb,r.idb.backup],29820,true);offline++;
 }else{
  const r=j('actual-reload-later-eight-mirrors'),imm=j('actual-reload'),v=row.result.expectedAfterReload;A.equal(row.result.postReloadEightRawExact,true);A.equal(r.sameHeadRaw,true);A.equal(r.sameBackupRaw,true);A.equal(imm.live.cash,v);A.equal(imm.local.cash,v);A.equal(r.snap.live.cash,v);
  rec=exactRaw(Object.values(r.head),Object.values(r.backup),v,v===29820);legacy++;
 }
 rows.push({label:row.label,pass:true,evidence:rec});
 }catch(e){rows.push({label:row.label,pass:false,error:String(e.stack||e)});}}
const pass=rows.every(x=>x.pass)&&legacy===12&&offline===2&&strict===2&&expectedOldFault===2;
console.log(JSON.stringify({status:'INDEPENDENT_RAW_POST_RELOAD_VERIFICATION',pass,rows:rows.length,legacy8CopyPostReload:legacy,offline6CopyPostReload:offline,strict8CopyThreeSnapshots:strict,originalExpectedOldFaultNG:expectedOldFault,results:rows},null,2));if(!pass)process.exitCode=1;
