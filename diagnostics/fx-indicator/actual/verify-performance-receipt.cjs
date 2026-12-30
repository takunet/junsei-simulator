'use strict';
// Reconstruct measurements from actual recorded arrays, not verdict booleans.
const A=require('node:assert/strict');
const PHASES=['indicator off baseline 2s','cold warmup + interrupted previous pair + new pair ready','indicator ready 2s + pointer movements + style changes','indicator disabled 1.5s'];
const nonnegative=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
function summarize(values){
 A.ok(Array.isArray(values)&&values.every(nonnegative));if(!values.length)return {count:0};
 const sorted=[...values].sort((a,b)=>a-b),at=q=>sorted[Math.ceil(q*sorted.length)-1];
 return {count:values.length,p50:at(.5),p95:at(.95),p99:at(.99),max:sorted.at(-1)};
}
function durationArray(rows,at){
 A.ok(Array.isArray(rows)&&rows.every(x=>x&&nonnegative(x[at])&&nonnegative(x.duration)));
 return rows.map(x=>x.duration);
}
function verifyPerformanceReceipts(rows){
 A.ok(Array.isArray(rows));A.equal(rows.length,4);A.deepEqual(rows.map(v=>v.name),PHASES);
 const reconstructed=rows.map((p,i)=>{
  const r=p.raw;A.ok(r&&typeof r.longTaskSupported==='boolean');
  const scheduler=durationArray(r.schedulerSlice,'at'),canvas=durationArray(r.canvasTaskUntilMicrotask,'at');durationArray(r.longTasks,'start');
  A.ok(Array.isArray(r.rafGaps)&&r.rafGaps.every(n=>nonnegative(n)&&n>0));
  if(!r.longTaskSupported)A.equal(r.longTasks.length,0);
  if(i!==1)A.ok(r.rafGaps.length>0,'timed phase did not observe any animation-frame gaps');
  const total=r.rafGaps.reduce((a,b)=>a+b,0),metrics={raf:summarize(r.rafGaps),rafFramesPerSecond:r.rafGaps.length?1000*r.rafGaps.length/total:0,longTaskSupported:r.longTaskSupported,longTasks:r.longTasks,schedulerSlice:summarize(scheduler),canvasTaskUntilMicrotask:summarize(canvas)};
  A.deepEqual(p.metrics,metrics,'raw performance summary mismatch: '+p.name);
  return {name:p.name,metrics};
 });
 A.equal(rows[0].raw.schedulerSlice.length,0,'indicator OFF baseline unexpectedly scheduled indicator work');
 A.ok(rows[1].raw.schedulerSlice.length>0,'cold/restart scheduler observation missing');
 A.equal(rows[3].raw.schedulerSlice.length,0,'indicator scheduler ran after disabling');
 return reconstructed;
}
module.exports={PHASES,verifyPerformanceReceipts};
