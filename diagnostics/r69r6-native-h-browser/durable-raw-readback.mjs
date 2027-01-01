// R69R5 independent durable-source readback. Derived result is never written to original directory.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {readArchive} from './reconstruct-r69r5.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
export function clientAckProof(journal,receipt,controller,driver){
 const w=receipt?.durableWriter;if(!w)return {clientAckProofPresent:false,clientAckObservedCount:0,resultRootAckObserved:false,requiredPrefixAckObserved:false,controllerFinalACKObserved:false,serverJournalCount:journal.length,serverDurableNotClientACK:true,full:false};
 assert(Array.isArray(w.acks)&&w.acks.length<=journal.length&&w.highwater<=1&&w.queueHighwater<=2&&w.inflight<=1,'client writer bounded');
 let total=0,last=-Infinity;for(const [i,a]of w.acks.entries()){const j=journal[i];assert(a.name===j.name&&a.sequence===j.sequence&&a.bytes===j.bytes&&a.sha256===j.sha256&&a.durable===true&&j.durable===true,'client ACK prefix differs from durable server journal');assert([a.queueMs,a.serializeMs,a.hashMs,a.uploadAckMs,a.ackAtMs].every(Number.isFinite)&&[a.queueMs,a.serializeMs,a.hashMs,a.uploadAckMs].every(x=>x>=0)&&a.ackAtMs>=last,'client ACK timing');last=a.ackAtMs;total+=a.bytes;}
 assert(total===w.used,'client ACK byte total');
 const acked=new Set(w.acks.map(x=>x.name)),required=journal.filter(j=>/^(fill119-|settle119|idle1080|paid3600|result-parts-root)/.test(j.name));
 const resultRootAckObserved=acked.has('result-parts-root.json'),requiredPrefixAckObserved=required.length>0&&required.every(j=>acked.has(j.name));
 // Controller exit=0 follows the original explicit persistenceComplete assertion, not server receipt existence alone.
 const controllerFinalACKObserved=driver?.exitCode===0&&controller?.fault===null&&controller?.retryCount===0&&journal.some(x=>x.name==='browser-render-receipt.json')&&journal.some(x=>x.name==='browser-physics-receipt.json');
 return{clientAckProofPresent:true,clientAckObservedCount:w.acks.length,serverJournalCount:journal.length,resultRootAckObserved,requiredPrefixAckObserved,controllerFinalACKObserved,serverDurableNotClientACK:true,queueHighwater:w.queueHighwater,bodyHighwater:w.highwater,totalAckBytes:total,writerFault:w.fault,full:resultRootAckObserved&&requiredPrefixAckObserved&&controllerFinalACKObserved&&w.fault===null};
}
export function processProof(rows,ctl){
 if(!rows.length)return {processTimelinePresent:false,workerRSSSeparatelyMeasured:false,complete:false};
 let peak=0,prev=-Infinity;const rolePeaks={};for(const [i,x]of rows.entries()){
  assert(x.sequence===i+1&&Number.isFinite(x.elapsedMs)&&x.elapsedMs>=prev&&x.workerRSSSeparatelyMeasured===false&&x.legacyCapBytes===2952790016,'process timeline seq/time/scope');prev=x.elapsedMs;
  assert(Array.isArray(x.processes)&&new Set(x.processes.map(p=>p.pid)).size===x.processes.length,'process rows');
  const totals={};let sum=0,legacy=0;for(const p of x.processes){assert(Number.isInteger(p.pid)&&Number.isInteger(p.ppid)&&Number.isFinite(p.rss)&&p.rss>=0&&(p.pss===null||Number.isFinite(p.pss)&&p.pss>=0),'process actual RSS/PSS');assert(typeof p.role==='string');if(!x.pssMeasured)assert(p.pss===null);sum+=p.rss;totals[p.role]=(totals[p.role]??0)+p.rss;if(p.role!=='controller'&&p.role!=='raw-server')legacy+=p.rss;}
  assert(sum===x.allRSS&&legacy===x.legacyAggregateRSS&&same(totals,x.roleRSS),'process sums');peak=Math.max(peak,legacy);
  for(const [k,v]of Object.entries(totals))rolePeaks[k]=Math.max(rolePeaks[k]??0,v);
 }
 const complete=!!ctl&&ctl.processTimelineCount===rows.length&&ctl.aggregateRSSPeak===peak&&same(ctl.roleRSSPeaks,rolePeaks)&&ctl.workerRSSSeparatelyMeasured===false&&ctl.processTimelineFault===null;
 return{processTimelinePresent:true,count:rows.length,legacyAggregateRSSPeak:peak,roleRSSPeaks:rolePeaks,pssSnapshotCount:rows.filter(x=>x.pssMeasured).length,workerRSSSeparatelyMeasured:false,complete,legacyCapExceeded:peak>=2952790016};
}
if(process.argv[2]==='--self-test'){
 const rec=(name,sequence)=>({name,sequence,bytes:6,sha256:'a'.repeat(64),durable:true}),j=[rec('paid3600-steps-01.json',1),rec('result-parts-root.json',2),rec('browser-physics-receipt.json',3),rec('browser-render-receipt.json',4)],acks=j.slice(0,2).map(x=>({...x,queueMs:0,serializeMs:1,hashMs:1,uploadAckMs:1,ackAtMs:x.sequence*3}));
 const receipt={durableWriter:{acks,used:12,highwater:1,queueHighwater:2,inflight:0,fault:null}},c={fault:null,retryCount:0},driver={exitCode:0};assert(clientAckProof(j,receipt,c,driver).full);assert(!clientAckProof(j,null,c,driver).full);assert(!clientAckProof(j,receipt,c,{exitCode:1}).full);
 const neg=[];for(const [k,v]of Object.entries({name:'fake',sequence:8,bytes:5,sha256:'b'.repeat(64),durable:false,queueMs:-1})){const a=structuredClone(receipt);a.durableWriter.acks[0][k]=v;assert.throws(()=>clientAckProof(j,a,c,driver));neg.push('ACK '+k);}
 const p={sequence:1,elapsedMs:1,workerRSSSeparatelyMeasured:false,legacyCapBytes:2952790016,pssMeasured:true,processes:[{pid:1,ppid:0,role:'controller',rss:10,pss:8},{pid:2,ppid:1,role:'raw-server',rss:20,pss:10},{pid:3,ppid:1,role:'browser-renderer-process (JS/WASM worker threads share this process)',rss:30,pss:20}],allRSS:60,legacyAggregateRSS:30,roleRSS:{controller:10,'raw-server':20,'browser-renderer-process (JS/WASM worker threads share this process)':30}};
 const ctl={processTimelineCount:1,aggregateRSSPeak:30,roleRSSPeaks:p.roleRSS,workerRSSSeparatelyMeasured:false,processTimelineFault:null};assert(processProof([p],ctl).complete);
 for(const [k,v]of Object.entries({legacyAggregateRSS:29,allRSS:59,workerRSSSeparatelyMeasured:true,legacyCapBytes:1,sequence:2})){assert.throws(()=>processProof([{...p,[k]:v}],ctl));neg.push('process '+k);}
 console.log(JSON.stringify({scope:'synthetic durable ACK/kill and process evidence only',negativeCases:neg,serverDurableWithoutClientProofRejectedFull:true,controllerFaultRejectedFull:true,actual:false,product:false}));process.exit(0);
}
const [dir0,derived0,driverPath]=process.argv.slice(2);assert(dir0&&derived0&&driverPath);const dir=path.resolve(dir0),derived=path.resolve(derived0);
const report={scope:'R69R5 actual original durable raw readback; derived result separate; no product',originalDirPresent:fs.existsSync(dir),resultDerived:false,fullDurableTransport:false,product:false};
try{
 assert(fs.existsSync(dir)&&!fs.existsSync(derived)&&!derived.startsWith(dir+path.sep),'separate derived path only');
 const a=readArchive(dir);report.original=a.proof;
 const jp=path.join(dir,'collector-journal.jsonl'),text=fs.existsSync(jp)?fs.readFileSync(jp,'utf8'):'',lines=text.split('\n');lines.pop();const journal=lines.filter(x=>x.length).map(JSON.parse),names=new Set(journal.map(x=>x.name));
 const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')),ctrl=fs.existsSync(path.join(dir,'controller.json'))?read('controller.json'):null,driver=JSON.parse(fs.readFileSync(driverPath)),physics=names.has('browser-physics-receipt.json')?read('browser-physics-receipt.json'):null;
 report.client=clientAckProof(journal,physics,ctrl,driver);
 const proc=path.join(dir,'controller-process-timeline.jsonl'),pl=fs.existsSync(proc)?fs.readFileSync(proc,'utf8'):'',ps=pl.split('\n');ps.pop();report.process=processProof(ps.filter(x=>x.length).map(JSON.parse),ctrl);report.process.journalTailIncomplete=pl.length>0&&!pl.endsWith('\n');
 report.driverExit=driver.exitCode;report.originalPhysicalReceiptPresent=physics!==null;report.originalRenderReceiptPresent=names.has('browser-render-receipt.json');
 if(a.result!==null&&!a.proof.orphans.length&&!a.proof.journalTailIncomplete){
  fs.mkdirSync(derived);for(const n of fs.readdirSync(dir)){const p=path.join(dir,n);assert(fs.lstatSync(p).isFile()&&!fs.lstatSync(p).isSymbolicLink(),'original raw leaf');fs.symlinkSync(p,path.join(derived,n));}
  const b=Buffer.from(JSON.stringify(a.result)+'\n');fs.writeFileSync(path.join(derived,'result.json'),b,{flag:'wx'});report.resultDerived=true;report.derivedResultSHA=sha(b);report.derivedResultBytes=b.length;report.derivedPhysicalComplete=a.proof.complete;report.derivedResultIsOriginal=false;
 }
 report.fullDurableTransport=report.resultDerived&&a.proof.complete&&report.client.full&&report.process.complete&&!report.process.journalTailIncomplete&&report.originalRenderReceiptPresent&&report.originalPhysicalReceiptPresent&&driver.exitCode===0;
}catch(e){report.readbackFault=String(e.stack??e);}
console.log(JSON.stringify(report,null,2));if(!report.fullDurableTransport)process.exitCode=2;
