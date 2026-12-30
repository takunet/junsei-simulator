'use strict';
const A=require('assert/strict'),path=require('path'),E=require(path.resolve(process.argv[2]));
const F={version:5,gameMode:'free',day:21,walletYen:1500000,lifeSavings:220000,cashLedger:[]},a=s=>s.junTradeV1,go=(s,c)=>E.applyReviewed(s,E.token(a(s)),c,c.type==='tick'?null:E.review(s,c));
const result=[];
for(const seed of [550,5,23]){
 let s=E.create(structuredClone(F),seed,'123456789012345678901234');s=go(s,{type:'deposit',amount:600000});let onset=null;
 for(let i=0;i<100;i++){s=go(s,{type:'tick'});const n=E.forAccount(a(s)).news(seed,a(s).tick);if(n.bulletin?.event&&n.bulletin.phase==='速報'&&onset===null)onset={event:n.bulletin.event,tick:n.bulletin.onset,indices:n.indices.length}}
 if(seed===550)A.deepEqual(onset,{event:'snb15',tick:E.START+40,indices:8});
 if(seed===5)A.equal(onset,null);
 if(seed===23)A.deepEqual(onset,{event:'wti20',tick:E.START+27,indices:8});
 result.push({seed,onset,algorithm:a(s).marketEpoch.alg});
}
console.log(JSON.stringify({modelOnly:true,actualBrowser:false,result},null,2));
