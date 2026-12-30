'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{settledPending}=require('./pending-proof.cjs');
const E=require(path.resolve(process.argv[2])),dir=path.resolve(process.argv[3]),rows=[];
for(const [tag,expected] of [['natural-shock-pocket-320',3],['landscape-gesture-780',2],['news-and-reservation-390',5]]){
 const raw=JSON.parse(fs.readFileSync(path.join(dir,tag+'.json'))).storageTrace.filter(r=>r.store==='ls'&&r.op==='set'&&r.key?.endsWith('free_life_v1')).at(-1).raw;
 const s=JSON.parse(raw),proof=settledPending(E,s);A.equal(proof.native,expected);
 const bad=structuredClone(s);if(expected===5)delete bad.junTradeV1.pending;else bad.junTradeV1.pending=null;
 A.throws(()=>settledPending(E,bad));
 const bad2=structuredClone(s);bad2.junTradeV1.pending={id:9999};A.throws(()=>settledPending(E,bad2));
 rows.push({tag,...proof,closeReceipt:s.junTradeV1.journal.at(-1).kind,seq:s.junTradeV1.seq,invalidSchemaRejected:2});
}
console.log(JSON.stringify({source:'real 257 raw last owner LS heads after actual approved close',rows,positive:3,negative:6,actualR2Browser:false},null,2));
