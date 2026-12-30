'use strict';
const A=require('node:assert/strict'),{verifyOwnerChain}=require('./owner-raw-proof.cjs'),key='free-head',S=JSON.stringify,base={version:5,gameMode:'free',lastSavedAt:100,day:21,rpg:{credits:48},walletYen:10000,lifeSavings:20,cashLedger:[],junTradeV1:{seed:23,run:'0123456789abcdef01234567',tick:17488,rev:208,seq:3,marketEpoch:{alg:2,since:17280}}};
const first=S(base),next=S({...base,lastSavedAt:101,junTradeV1:{...base.junTradeV1,tick:17489,rev:209,marketEpoch:{alg:2,since:17280,extension:{alg:4,since:17488,seq:3,rev:208}}}}),guard=x=>S({version:6,format:'junsei:linked-free:previous-v5:1',previousFreeV5:x}),backup=guard(first),snap=(h,b,at,document,ordinal)=>({raw:[h,b,h,b],at,document,ordinal});
const before=snap(first,first,1000,100,20),after=snap(next,backup,2000,200,30);
const ls=(slot,raw,ordinal)=>({store:'ls',op:'set',key:slot,raw,at:1400,document:200,ordinal}),idb=(slot,raw,ordinal,phase='complete')=>({store:'idb',op:'put',key:slot,raw,phase,at:1600,document:200,ordinal});
const rows=[ls(key+'::backup',backup,1),ls(key,next,2),idb(key+'::backup',backup,3),idb(key,next,4)];
const check=(after,r)=>verifyOwnerChain({before,after,trace:r,key,validate:x=>{A.equal(x.version,5);A.equal(x.gameMode,'free');A.equal(typeof x.junTradeV1.seed,'number')}});
let r=check(after,rows);A.ok(r.pass);A.equal(r.ownerGenerations.length,1);A.equal(r.writeCounts.idbCommitted,2);A.equal(r.actualFencedTrace.length,4);
const newer=S({...JSON.parse(next),lastSavedAt:102,junTradeV1:{...JSON.parse(next).junTradeV1,tick:17490,rev:210}}),b2=guard(next);
r=check(snap(newer,b2,3000,200,100),[...rows,ls(key+'::backup',b2,5),ls(key,newer,6),idb(key+'::backup',b2,7),idb(key,newer,8)]);A.ok(r.pass);A.equal(r.ownerGenerations.length,2);
const badSeed=S({...JSON.parse(next),junTradeV1:{...JSON.parse(next).junTradeV1,seed:24}}),badRev=S({...JSON.parse(next),junTradeV1:{...JSON.parse(next).junTradeV1,rev:207}});
const failures=[
 ['unattributed LS',after,rows.slice(2)],
 ['IDB issued abort not committed',after,[...rows.slice(0,2),idb(key+'::backup',backup,3,'issued'),idb(key,next,4,'abort')]],
 ['bad guard not predecessor',snap(next,guard(next),2000,200,30),[ls(key+'::backup',guard(next),1),ls(key,next,2),idb(key+'::backup',guard(next),3),idb(key,next,4)]],
 ['mirror mismatch',{...after,raw:[next,backup,first,backup]},rows],
 ['after observation ordinal',after,rows.map(r=>({...r,ordinal:31+r.ordinal}))],
 ['after observation time',after,rows.map(r=>({...r,at:2001}))],
 ['destructive local',after,[...rows,{store:'ls',op:'clear',key:null,document:200,ordinal:5,at:1500}]],
 ['unknown committed foreign head',after,[...rows,idb(key,first+' ',5)]],
 ['seed replacement',snap(badSeed,backup,2000,200,30),[ls(key+'::backup',backup,1),ls(key,badSeed,2),idb(key+'::backup',backup,3),idb(key,badSeed,4)]],
 ['rev regression',snap(badRev,backup,2000,200,30),[ls(key+'::backup',backup,1),ls(key,badRev,2),idb(key+'::backup',backup,3),idb(key,badRev,4)]]
];for(const [name,x,t] of failures)A.equal(check(x,t).pass,false,name);
console.log(JSON.stringify({positiveActualOwnerModel:2,rejectedUnattributedOrCorrupt:failures.length,fullFour:true,actualLSIDBModel:true,scope:'synthetic proof algorithm unit test; no browser or real storage mutation'},null,2));

{const {committedFinalInNewDoc}=require('./storage-browser.cjs'),A=require('node:assert/strict'),key='sample',before={document:1},after={document:2,ordinal:7,at:90,raw:['h','b','h','b']},good=[{store:'idb',op:'put',phase:'complete',key,raw:'h',document:2,ordinal:5,at:80},{store:'idb',op:'put',phase:'complete',key:key+'::backup',raw:'b',document:2,ordinal:6,at:81}];A.equal(committedFinalInNewDoc(after,before,good,key).length,2);
for(const bad of [good.slice(0,1),[{...good[0],phase:'issued'},good[1]],[{...good[0],document:1},good[1]],[{...good[0],ordinal:8},good[1]],[{...good[0],at:91},good[1]],[{...good[0],raw:'other'},good[1]],[{...good[0],op:'delete'},good[1]]])A.equal(committedFinalInNewDoc(after,before,bad,key),null);A.equal(committedFinalInNewDoc({...after,raw:['h','b','different','b']},before,good,key),null);console.log('R4 actual final new-doc complete mirror model: 1 positive, 8 rejected; no browser claim')}

;(async()=>{
 const A=require('node:assert/strict'),{stableFour}=require('./storage-browser.cjs');
 const report={checks:{}},sets=[{raw:['x','b','x','b'],at:100,document:2,ordinal:8,begin:7},{raw:['x','b','x','b'],at:200,document:2,ordinal:8,begin:8},{raw:['y','b','y','b'],at:300,document:2,ordinal:9,begin:9},{raw:['y','b','y','b'],at:400,document:2,ordinal:9,begin:9},{raw:['y','b','y','b'],at:500,document:2,ordinal:9,begin:9}];
 let i=0;const p={evaluate:async()=>sets[Math.min(i++,sets.length-1)]};const final=await stableFour(p,'mock',report,'pure ordinal quiet',{quiet:200});
 A.equal(final.quietStart.at,300);A.equal(final.quietObservedMs,200);A.equal(final.quietReadCount,3);A.equal(final.ordinal,9);A.equal(i,5);console.log(JSON.stringify({quietStartResetsAtChange:true,wholeReadOrdinalRequired:true,actualBrowser:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
