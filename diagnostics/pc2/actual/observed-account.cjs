'use strict';
const A=require('node:assert/strict');
function accountAt(E,report,tick,lo,hi,anchor,direct=[]){
 A.ok(Number.isSafeInteger(tick)&&Number.isSafeInteger(lo)&&Number.isSafeInteger(hi)&&lo<=tick&&tick<=hi);
 const candidates=[...direct,report.checks.independence?.pre,report.checks.independence?.post,report.checks.v5?.head,report.checks.v5?.reHead];
 for(const row of report.storageTrace??[]){if(typeof row.raw==='string'){try{const value=JSON.parse(row.raw);if(value?.junTradeV1)candidates.push(value)}catch{}}}
 const keys=['anchor','run','seed','scenario','nativeMarketVersion','marketEpoch'];
 const valid=candidates.filter(s=>{const x=s?.junTradeV1;return x&&Number.isSafeInteger(x.tick)&&x.tick>=tick&&x.tick<=hi&&keys.every(k=>JSON.stringify(x[k])===JSON.stringify(anchor[k]))}).sort((x,y)=>x.junTradeV1.tick-y.junTradeV1.tick);
 A.ok(valid.length>0,'observed account required within bounded actual quote/cursor interval');const save=valid[0];E.validate(save);const ac=save.junTradeV1;
 return {account:ac,engine:E.forAccount(ac),observedAccountTick:ac.tick};
}
module.exports={accountAt};
