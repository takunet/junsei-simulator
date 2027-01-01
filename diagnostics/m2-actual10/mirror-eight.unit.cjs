'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),C=require('node:crypto'),E=require('./mirror-eight.cjs');
const h=x=>C.createHash('sha256').update(x).digest('hex');
test('eight raw same generation and actual guarded older mirror, reject mismatch',()=>{
 const mk=t=>({version:5,lastSavedAt:t,junTradeLinkV1:2,junTradeV1:{run:'x',seed:1,rev:t,seq:t,tick:t}}),now=JSON.stringify(mk(2)),prev=JSON.stringify({version:6,format:'junsei:linked-free:previous-v5:1',previousFreeV5:JSON.stringify(mk(1))});
 const v={raw:[now,prev,now,prev],document:1,ordinal:9,fullEight:{raw:[now,prev,now,prev,now,prev,now,prev],document:1,begin:9,end:9}};v.fullEight.sha=v.fullEight.raw.map(h);
 A.ok(E.validateRow(v));let x=structuredClone(v);x.fullEight.raw[6]=prev;A.throws(()=>E.validateRow(x));x=structuredClone(v);x.fullEight.begin=8;A.throws(()=>E.validateRow(x));x=structuredClone(v);x.fullEight.raw[7]=now;A.throws(()=>E.validateRow(x));
});
