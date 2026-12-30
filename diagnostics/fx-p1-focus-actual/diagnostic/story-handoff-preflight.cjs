'use strict';
const A=require('node:assert/strict'),{proveStoryHandoff}=require('./story-handoff-proof.cjs'),key='fixture',bk=key+'::backup',raw=x=>JSON.stringify(x),base={version:5,gameMode:'free',lastSavedAt:100,walletYen:3,lifeSavings:4,junTradeV1:{seq:3,cash:1}};
const head=raw(base),prior=raw({...base,lastSavedAt:90}),guard=h=>raw({version:6,format:'junsei:linked-free:previous-v5:1',previousFreeV5:h}),back=guard(prior),n=raw({...base,lastSavedAt:101}),nb=guard(head),before={raw:[head,back,head,back],document:10,ordinal:5,begin:5,at:1000},
story=(v=[])=>({raw:v.length?v:[n,nb,head,back],document:20,ordinal:0,begin:0,at:2000});
const l=(key,raw,ordinal)=>({store:'ls',op:'set',key,raw,document:10,ordinal,at:1200+ordinal}),
i=(key,raw,ordinal,phase='complete')=>({store:'idb',op:'put',key,raw,phase,document:10,ordinal,at:1200+ordinal});
const rows=[l(bk,nb,6),l(key,n,7)],validate=x=>A.equal(x.gameMode,'free'),run=(st,r)=>proveStoryHandoff({before,story:st,trace:r,key,validate});
let p=run(story(),rows);A.ok(p.pass&&!p.storyMirror.head&&!p.storyMirror.backup&&p.storyWriteCount===0&&p.ownerGenerations.length===1);
p=run(story([head,back,head,back]),[]);A.ok(p.pass&&p.storyMirror.head&&p.storyMirror.backup);
p=run(story([n,nb,n,nb]),[...rows,i(bk,nb,8,'issued'),i(key,n,9,'issued'),i(bk,nb,10),i(key,n,11)]);A.ok(p.pass&&p.storyMirror.head&&p.storyMirror.backup);
p=run(story(),[...rows,i(bk,nb,8,'issued'),i(key,n,9,'issued'),i(bk,nb,10,'abort'),i(key,n,11,'abort')]);A.ok(p.pass&&!p.storyMirror.head);
const m=raw({...base,lastSavedAt:101,walletYen:999}),bad=[
 [story([m,nb,head,back]),[l(bk,nb,6),l(key,m,7)]],
 [story(),[l(key,n,7)]],
 [story([n,nb,n,nb]),rows],
 [{...story(),ordinal:1,begin:1},[...rows,{...l(key,n,1),document:20,at:1500}]],
 [story(),[...rows,i(bk,nb,8),i(key,n,9)]],
 [story(),[...rows,{...l(key,n,7)}]],
 [story(),[l(bk,guard(prior),6),l(key,n,7)]],
 [story(),[...rows,{...i(key,n,8),op:'delete'}]]
];
for(const [s,r] of bad)A.equal(run(s,r).pass,false);
console.log(JSON.stringify({positive:4,negative:bad.length,strictFullRaw:true,storyWriterZero:true,actualBrowser:false},null,2));
