'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),old=fs.readFileSync(0),plan=JSON.parse(fs.readFileSync(process.argv[2]));
A.equal(sha(old),'c0b8b443515cc7507f0c518f5345083afb127ceeb2b3dccee1ceaf7cc8baf4cd');
const ops=Object.values(plan).flat(),one=(s,a,b)=>{A.equal(s.split(a).length,2);return s.replace(a,b);};
let s=old.toString('utf8');for(const [a,b] of ops)s=one(s,a,b);const next=Buffer.from(s);A.equal(sha(next),'59222eca76ba50e6d62fc1e031a79a36ce5a8989c3a118424da9a68d572995cf');
for(const [a,b] of ops.slice().reverse())s=one(s,b,a);A.equal(s,old.toString());
let rows=[];
const I=require('./instrumentation.cjs'),O=require('./opportunity.cjs'),H=require('./r6-lib.cjs');H.checkMatrix();
for(const [side,b] of [['old',old],['next',next]]){
 const fixed=I.instrument(b,{fixed:true}),observe=I.instrument(b,{fixed:false}),q=O.instrumentOpportunity(observe.bytes);
 A.ok(fixed.restoreExact&&observe.restoreExact&&q.restoreExact);A.equal(fixed.patches,4);A.equal(observe.patches,4);A.equal(q.patchCount,side==='old'?15:16);
 new vm.Script(fixed.bytes.toString());new vm.Script(observe.bytes.toString());new vm.Script(q.bytes.toString());
 rows.push({side,sourceSHA:sha(b),fixedQA:sha(fixed.bytes),observeQA:sha(observe.bytes),matchedQA:sha(q.bytes),patches:[fixed.patches,observe.patches,q.patchCount],restoreExact:true});
}
console.log(JSON.stringify({status:'LATEST_RUNTIME_PROBE_STATIC_OK',rows,scope:'raw runtime static only; full standalone & actual browser pending'}))
