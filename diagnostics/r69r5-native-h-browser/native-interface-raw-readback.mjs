/* R69R4 future actual raw proof only. Do not recreate Chrome f64 in Node. */
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {rng} from './board/runtime-r32p/geometry.mjs';import {continuedAim120} from './board/r48-static/continued-aim120.mjs';
import {observeRng,paidAttempt,observeCreated} from './browser/paid-source-log.mjs';
import {validateReference,paidBoundary,nativePost,nativeSourceWindow} from './browser/paid-native-source-boundary.mjs';
import {verifyRecordedInterface,interfacePost,interfaceWindow,observeCoreDifference} from './browser/native-interface-contract.mjs';
import {digest,coreStep,nativeSample} from './board/r68-static/r68-prefix-quality.mjs';import {sharedFlow} from './board/r58-static/exact-reference.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),dir=path.resolve(process.argv[2]),r=read(path.join(dir,'result.json')),log=r.paidSourceLog,old=r.paidNativeSourceBoundary,io=r.paidNativeInterfaceContract;
const ref68=read(new URL('./board/r68-static/r62-actual-reference-compiled.json',import.meta.url)),reference=read(new URL('./board/r68-static/r69r3-r68-b2-paid-source-native120.json',import.meta.url)),prior=read(new URL('./board/r51b-static/prior-r48-actual-first30-source.json',import.meta.url)),outref=read(new URL('./board/r68-static/r69r4-observed-output-reference.json',import.meta.url));
const equal=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b)),seed=reference.seed;
assert(validateReference(reference,ref68,prior));
if(!log||!old||!io){console.log(JSON.stringify({actualInterfaceEvidence:false,reason:'no R69R4 actual source record; no native proof',fault:r.fault??null,product:false}));process.exit(0);}
assert(log.seed===seed&&log.old384NGPreserved&&old.old386NGPreserved&&io.old389NGPreserved&&old.all120ReferenceVerified&&log.attempts.length===old.attempts.length&&log.attempts.length===io.attempts.length&&log.attempts.length<=120);
const source=observeRng(rng(seed),seed),independent=observeRng(rng(seed),seed),readTrace=x=>{const b=x.snapshot();for(let i=0;i<5;i++)x();return x.range(b,x.snapshot());};
const dv=new DataView(new ArrayBuffer(8));
function restore(record,fieldMap){
 const o=record===null?null:structuredClone(record);
 for(const [p,no]of Object.entries(fieldMap??{})){
  assert(no!==null&&/^[0-9a-f]{16}$/.test(no.f64)&&/^[0-9a-f]{8}$/.test(no.f32));dv.setBigUint64(0,BigInt('0x'+no.f64),false);const v=dv.getFloat64(0,false);
  assert(Number.isFinite(v)&&JSON.stringify(v)===JSON.stringify(no.value));dv.setFloat32(0,v,false);assert.equal(dv.getUint32(0,false).toString(16).padStart(8,'0'),no.f32);
  const keys=p.slice(1).split('.'),k=keys.pop();let t=o;for(const a of keys)t=t[a];assert.equal(JSON.stringify(t[k]),JSON.stringify(v));if(Object.is(v,-0))t[k]=-0;
 }
 return o;
}
const collect=(kind,key)=>fs.readdirSync(dir).filter(n=>new RegExp('^paid3600-'+kind+'-\\d+\\.json$').test(n)).sort().flatMap(n=>read(path.join(dir,n))[key]);
const steps=collect('steps','steps'),samples=collect('samples','samples'),prevOld=[],prevNew=[],actualInputs=[],offline=[];let rejection=null;
for(let n=0;n<log.attempts.length;n++){
 const a=log.attempts[n],m=a.metadata,ref=reference.rows[n],r3=old.attempts[n],r4=io.attempts[n];
 assert(m.ordinal===n&&m.request===1000000+n&&m.prospectiveId===120+n&&m.phaseTick===30+120*n&&m.globalTick===5400+m.phaseTick&&m.aim===continuedAim120(n));
 assert(steps[m.phaseTick-1]?.phaseTick===m.phaseTick);equal(a.ledgerBefore,steps[m.phaseTick-1].ledger);equal(a.actualRng,readTrace(source));equal(a.referenceRng,readTrace(independent));
 const d=restore(a.candidate,a.fieldNumbers.candidate),expected=restore(a.independentExpected,a.fieldNumbers.independentExpected),base=restore(a.prior,a.fieldNumbers.prior);
 equal(base,prior.inputs[n]??null);const projection={p:d.p,q:d.q,gold:d.gold,vel:d.vel};equal(a.projection,projection);
 const motorFirst=n===0&&Math.abs(d.carriageNative.p.z)<1e-7&&Math.hypot(d.carriageNative.v.x,d.carriageNative.v.y,d.carriageNative.v.z)<1e-7;
 const rebuilt=paidAttempt({n,req:m.request,k:m.phaseTick,tick:m.globalTick,aim:m.aim,base:base??undefined,d,projection,expected,actualRng:a.actualRng,referenceRng:a.referenceRng,ledgerBefore:a.ledgerBefore,oldR51bExactFirst30:n>=30?r.oldR51bExactFirst30:null,oldR62Prefix:n>=60?r.oldR62Prefix:undefined,motorFirst});
 const oldBoundary=paidBoundary({attempt:rebuilt,referenceRow:ref,previous:prevOld,seed});
 // Browser replay already recorded. Recompute integer inputs and angles, compare its raw generated source
 // to actual and independent source; offline Node trig equality is explicitly separately observed.
 const newProof=verifyRecordedInterface({attempt:rebuilt,referenceRow:ref,previous:prevNew,seed},r4.replay),newBoundary=newProof.boundary;
 offline.push({ordinal:n,offlineF64ReplayExact:newProof.offlineF64ReplayExact,offlineF32ReplayExact:newProof.offlineF32ReplayExact,browserRecordedReplayExact:newBoundary.replay.pass});
 if(a.nativeCreationObserved){
  const x=r.paidInputs[n];assert(x&&x.id===m.prospectiveId&&x.req===m.request&&x.tick===m.phaseTick&&x.globalTick===m.globalTick);equal(x.source,d);
  const native=restore(a.nativeAfter,a.nativeReadbackNumbers);equal({p:x.p,q:x.q,v:x.v,damping:x.damping},{p:native.p,q:native.q,v:native.v,damping:native.damping});
  const input={...x,source:d,p:native.p,q:native.q,v:native.v,damping:native.damping};
  observeCreated(rebuilt,input);oldBoundary.post=nativePost({boundary:oldBoundary,attempt:rebuilt,input,referenceRow:ref});newBoundary.post=interfacePost({boundary:newBoundary,attempt:rebuilt,input,referenceRow:ref});actualInputs.push(input);
  if(!newBoundary.post.pass){assert(n===log.attempts.length-1);rejection={ordinal:n,stage:'actual native created, strict postproof NG; preserve debit and owner',post:newBoundary.post};}
 }else{
  assert(n===log.attempts.length-1&&!('nativeAfter'in a)&&!('ledgerAfter'in a)&&!('post'in newBoundary));
  const old60Ok=n<60||r.oldR62Prefix?.input?.exact||io.prefix60?.continuationEligible===true;
  if(!newBoundary.pass||!a.guardIndependent||a.guardFirst===false||!old60Ok){assert(r.paidInputs.length===n&&steps.length===m.phaseTick);equal(r.finalLedger,a.ledgerBefore);rejection={ordinal:n,stage:'pre-spawn strict native-contract rejection; unchanged ledger',oldR3:oldBoundary,newInterface:newBoundary};}
  else rejection={ordinal:n,stage:'other fault before successful recorded native creation; no invented postproof'};
 }
 equal(rebuilt,a);equal(oldBoundary,r3);equal(newBoundary,r4);prevOld.push(oldBoundary);prevNew.push(newBoundary);
}
const observed=actualInputs.length,postStrict=prevNew.filter(x=>x.post?.pass).length,partialWindow=interfaceWindow({inputs:actualInputs,boundaries:prevNew.slice(0,observed),reference,ref68,count:observed});
let strictCore=0,outputMatches=0,coreDifferences=[];const strictPrefix={60:0,120:0};for(let i=0;i<steps.length;i++){
 const s=steps[i],l=s.ledger,all=[...s.ownerIDs,...l.done.map(x=>x[0])].sort((a,b)=>a-b);
 assert(s.completed&&s.phaseTick===i+1&&s.collisionSteps===4&&l.initial===119&&l.maintenance.length===0&&l.balance===200-l.paid+l.front&&s.ownerIDs.length===l.active&&all.length===119+l.paid&&all.every((x,j)=>x===j+1));
 const h=digest(coreStep(s));if(h===ref68.stepCoreHashes[i]){strictCore++;outputMatches++;}
 else{const d=observeCoreDifference(s,outref,i+1,h);coreDifferences.push(d);if(d.observedOtherCoreExact)outputMatches++;}
 if(i===7199)strictPrefix[60]=outputMatches;if(i===14399)strictPrefix[120]=outputMatches;
}
assert(io.core.observed<=steps.length);
const monitoredDiff=coreDifferences.filter(x=>x.tick<=io.core.observed);equal(monitoredDiff,io.core.differences);
assert(io.core.strictMatched===io.core.observed-monitoredDiff.length&&io.core.observedOutputsExact===io.core.strictMatched+monitoredDiff.filter(x=>x.observedOtherCoreExact).length);
const sampleHashes=samples.map(x=>digest(nativeSample(x))),sampleMatched=sampleHashes.filter((x,i)=>x===ref68.sampleHashes[i]).length;
assert(io.samples.observed<=samples.length&&io.samples.strictMatched===sampleHashes.slice(0,io.samples.observed).filter((x,i)=>x===ref68.sampleHashes[i]).length);
const receipts=r.receipts.map(digest),receiptMatched=receipts.filter((x,i)=>x===outref.receiptHashes[i]).length;
for(const x of io.receiptChecks){assert(x.actual===receipts[x.index]&&x.expected===(outref.receiptHashes[x.index]??null)&&x.exact===(x.actual===x.expected)&&x.id===r.receipts[x.index].id&&x.type===r.receipts[x.index].type);}
if(old.prefix60){const a=nativeSourceWindow({inputs:actualInputs.slice(0,60),boundaries:prevOld.slice(0,60),reference,ref68,count:60});a.continuationEligible=a.pass&&r.oldR62Prefix.sample.exact&&r.oldR62Prefix.receipt.exact;equal(a,old.prefix60);}
if(old.full120)equal(nativeSourceWindow({inputs:actualInputs,boundaries:prevOld,reference,ref68,count:120}),old.full120);
if(io.prefix60){const a=interfaceWindow({inputs:actualInputs.slice(0,60),boundaries:prevNew.slice(0,60),reference,ref68,count:60});a.continuationEligible=a.pass&&r.oldR62Prefix.sample.exact&&r.oldR62Prefix.receipt.exact&&strictPrefix[60]===7200&&sampleHashes.slice(0,600).every((x,i)=>x===ref68.sampleHashes[i]);equal(a,io.prefix60);}
if(io.full120)equal(interfaceWindow({inputs:actualInputs,boundaries:prevNew,reference,ref68,count:120}),io.full120);
let fullResearch=null;
if(io.fullResearchOutputProof){
 assert(r.comparisonProof&&io.full120&&old.full120);
 const receiptSHA=digest(r.receipts),flowSHA=digest(r.paidFlow.map(sharedFlow)),frontSHA=digest(r.frontTracking);assert(receiptSHA===r.comparisonProof.receiptSHA&&flowSHA===r.comparisonProof.sharedFlowSHA&&frontSHA===r.comparisonProof.frontTrackingSHA);
 fullResearch={oldStrictCoreExact:strictCore===14400,observedOutputsExact:outputMatches===14400,oldStrictSamplesExact:sampleMatched===1200,receiptExact:io.receiptChecks.length===9&&io.receiptChecks.every(x=>x.exact)&&receiptSHA===outref.oldFullReceiptSHA,sharedFlowExact:flowSHA===outref.oldFullSharedFlowSHA,frontTrackingExact:frontSHA===outref.oldFullFrontTrackingSHA,oldR3SourcePass:old.full120.pass,oldCanonicalSourceExact:io.full120.oldCanonicalStrictExact};
 fullResearch.pass=io.full120.pass&&fullResearch.observedOutputsExact&&fullResearch.oldStrictSamplesExact&&fullResearch.receiptExact&&fullResearch.sharedFlowExact&&fullResearch.frontTrackingExact;equal(fullResearch,io.fullResearchOutputProof);
}
if(!r.fault){assert(observed===120&&postStrict===120&&steps.length===14400&&samples.length===1200&&io.core.observed===14400&&io.samples.observed===1200&&fullResearch?.pass&&io.full120?.pass&&offline.every(x=>x.offlineF32ReplayExact));}
console.log(JSON.stringify({scope:'actual R69R4 separate native-interface and observed outputs; old f64 source/R3/core NG preserved; RVec3 f64 motor input difference is not equivalence',actualInterfaceEvidence:true,attempts:prevNew.length,observedNativeCreated:observed,postNativeStrict:postStrict,sourceRNGDraws:source.snapshot().count,oldCanonicalStrictMatched:partialWindow.oldCanonicalStrictMatched,oldCanonicalStrictExact:partialWindow.oldCanonicalStrictExact,oldR3ActualSequencePassCount:prevOld.filter(x=>x.pass).length,oldR3LocalPassCount:prevNew.filter(x=>x.oldR3LocalAudit.pass).length,oldR3Full120:old.full120?.pass??null,offlineReplay:offline,offlineF64ReplayMismatchCount:offline.filter(x=>!x.offlineF64ReplayExact).length,offlineF32ReplayMatchCount:offline.filter(x=>x.offlineF32ReplayExact).length,browserRecordedReplayExactCount:offline.filter(x=>x.browserRecordedReplayExact).length,observedAuditSourceReconstructionExact:partialWindow.qOnlyReconstructionExact,observedInterfacePass:partialWindow.pass,rejection,paidSteps:steps.length,oldCoreStrictMatched:strictCore,strictCoreDifferenceCount:coreDifferences.length,f64MotorInputDifferenceCount:coreDifferences.filter(x=>x.f64InputDifferent).length,observedOtherCoreExact:outputMatches,observedCoreDifferences:coreDifferences,oldNativeSamplesStrictMatched:sampleMatched,actualSamples:samples.length,receiptMatched,actualReceipts:receipts.length,old389NGPreserved:true,prefix60:io.prefix60,full120:io.full120,fullResearchOutputProof:fullResearch,fault:r.fault??null,product:false},null,2));
