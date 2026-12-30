'use strict';
const A=require('node:assert/strict'),{proveReload}=require('./reload-proof.cjs');
const key='synthetic-free-v5',fmt=x=>JSON.stringify(x),base={version:5,gameMode:'free',lastSavedAt:100,day:21,clockMin:540,walletYen:90000,lifeSavings:700000,rpg:{career:'student',credits:48},cashLedger:[],junTradeV1:{cash:40000,seq:2,tick:17290}},
 prior=fmt({...base,lastSavedAt:90}),p0=fmt(base),backup=p=>fmt({version:6,format:'junsei:linked-free:previous-v5:1',previousFreeV5:p}),
 snap=(h,b,at,doc)=>({raw:[h,b,h,b],at,document:doc,ordinal:doc===100?0:100}),
 b=snap(p0,backup(prior),1000,100),make=(h,bk)=>snap(h,bk,2000,200),
 l=(slot,raw)=>({store:'ls',op:'set',key:slot,raw,at:1500,document:200}),
 i=(slot,raw,phase='complete')=>({store:'idb',op:'put',phase,key:slot,raw,at:1600,document:200}),
 checker=(after,trace,live=JSON.parse(after.raw[0]))=>proveReload({before:b,after,trace:trace.map((r,i)=>({...r,ordinal:r.ordinal??i+1,document:r.document??200})),live,key,validate:o=>{A.equal(o.version,5);A.equal(o.gameMode,'free')}});
const p1=fmt({...base,lastSavedAt:101}),b1=backup(p0),a=make(p1,b1),rows=[l(key+'::backup',b1),l(key,p1),i(key+'::backup',b1),i(key,p1)];
let r=checker(make(p0,b.raw[1]),[]);A.equal(r.pass,true);A.equal(r.rawFourBytesEqualAcrossReload,true);A.equal(r.normalizedCompleteV5Equal,true);
r=checker(a,rows);A.equal(r.pass,true);A.equal(r.rawFourBytesEqualAcrossReload,false);A.equal(r.normalizedCompleteV5Equal,true);A.deepEqual(r.fullBodyDifferenceKeys,['$.lastSavedAt']);A.equal(r.backupGeneration.afterPreviousIsObservedOwnerHead,true);
const b2=backup(p1),p2=fmt({...base,lastSavedAt:102}),m2=make(p2,b2),multi=[...rows,l(key+'::backup',b2),l(key,p2),i(key+'::backup',b2),i(key,p2)];r=checker(m2,multi);A.ok(r.pass);A.equal(r.localWriteReplay.knownHeads,3);
const order=fmt({walletYen:base.walletYen,...base}),sortTrace=[l(key+'::backup',b1),l(key,order),i(key+'::backup',b1),i(key,order)];
r=checker(make(order,b1),sortTrace);A.ok(r.pass);A.ok(r.normalizedCompleteV5Equal);A.ok(!r.rawHeadBytesEqualAcrossReload);A.deepEqual(r.fullBodyDifferenceKeys,[]);
const bad=fmt({...base,lastSavedAt:101,rpg:{...base.rpg,credits:49}}),badHead=make(bad,b1),badTrace=[l(key+'::backup',b1),l(key,bad),i(key+'::backup',b1),i(key,bad)];
const failures=[
 ['body-mutation-with-real-writes',badHead,badTrace],
 ['unattributed-local-write',a,rows.slice(2)],
 ['idb-issued-not-committed',a,[...rows.slice(0,2),i(key+'::backup',b1,'issued'),i(key,p1,'abort')]],
 ['wrong-backup-predecessor',make(p1,backup(prior)),[l(key,p1),i(key,p1)]],
 ['timestamp-regression',make(prior,b1),[l(key+'::backup',b1),l(key,prior),i(key+'::backup',b1),i(key,prior)]],
 ['unexpected-destructive-write',a,[...rows,{store:'ls',op:'clear',key:null,at:1700}]],
 ['mirror-mismatch',{...a,raw:[p1,b1,p0,b1]},rows],
 ['after-observation-claimed-write',a,rows.map(r=>({...r,at:2001}))],
 ['after-ordinal-claimed-write',a,rows.map((r,i)=>({...r,ordinal:101+i}))],
 ['live-nonfinancial-difference',a,rows,{...JSON.parse(p1),rpg:{...base.rpg,credits:100}}]
];for(const [name,after,t,live]of failures){r=checker(after,t,live);A.equal(r.pass,false,name)}
// A transient, unauthorized body mutation followed by restoration still fails.
const temp=fmt({...base,lastSavedAt:101,walletYen:1}),backTemp=backup(temp);
r=checker(make(p2,backTemp),[l(key+'::backup',b1),l(key,temp),l(key+'::backup',backTemp),l(key,p2),i(key+'::backup',backTemp),i(key,p2)]);A.equal(r.pass,false);
console.log(JSON.stringify({pureReloadProof:{exactNoMutation:1,metadataOnlyGeneration:1,multipleKnownGenerations:1,rawOrderOnly:1,negativeCases:failures.length+1},normalization:'only monotonic top-level lastSavedAt; raw byte equality separately reported',actualBrowser:false},null,2));

// R4 strict new-document final complete pair; pure positive/negative evidence.
{const {committedFinalInNewDoc}=require('./storage-browser.cjs'),A=require('node:assert/strict'),key='sample',before={document:1},after={document:2,ordinal:7,at:90,raw:['h','b','h','b']},good=[{store:'idb',op:'put',phase:'complete',key,raw:'h',document:2,ordinal:5,at:80},{store:'idb',op:'put',phase:'complete',key:key+'::backup',raw:'b',document:2,ordinal:6,at:81}];A.equal(committedFinalInNewDoc(after,before,good,key).length,2);
for(const bad of [good.slice(0,1),[{...good[0],phase:'issued'},good[1]],[{...good[0],document:1},good[1]],[{...good[0],ordinal:8},good[1]],[{...good[0],at:91},good[1]],[{...good[0],raw:'other'},good[1]],[{...good[0],op:'delete'},good[1]]])A.equal(committedFinalInNewDoc(after,before,bad,key),null);A.equal(committedFinalInNewDoc({...after,raw:['h','b','different','b']},before,good,key),null);console.log('R4 actual final new-doc complete mirror model: 1 positive, 8 rejected; no browser claim')}
