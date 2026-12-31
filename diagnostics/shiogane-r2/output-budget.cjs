'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
// All diagnostic files, normal receipt and reserved emergency minimal NG receipt
// count toward exactly the same total. No output path may escape the fresh directory.
function createBudget(dir,{total=160*1024**2,reserve=64*1024,emergencyLimit=16*1024,summary=()=>({}),caseLimit=null,caseKey=()=>null}={}){
 assert(Number.isSafeInteger(total)&&Number.isSafeInteger(reserve)&&total>reserve&&reserve>=emergencyLimit&&emergencyLimit>=1024);assert(caseLimit===null||(Number.isSafeInteger(caseLimit)&&caseLimit>0&&caseLimit<total));
 assert.deepEqual(fs.readdirSync(dir),[],'fresh output directory only');
 let used=0,failed=false;const files=new Map();
 const leaf=f=>{const n=path.basename(f);assert.equal(path.resolve(f),path.join(path.resolve(dir),n),'output leaf only');return n;};
 const written=(f,b,{append=false}={})=>{const n=leaf(f),old=files.get(n)||0;assert((fs.existsSync(f)?fs.statSync(f).size:0)===old,'output file not externally modified');
  if(append)fs.appendFileSync(f,b);else fs.writeFileSync(f,b);
  const size=append?old+b.length:b.length;assert.equal(fs.statSync(f).size,size);files.set(n,size);used+=size-old;assert(used<=total);
 };
 const emergency=(reason,requested=0,extra={})=>{
  failed=true;const f=path.join(dir,'emergency-ng.json');if(files.has('emergency-ng.json'))return;
  // Keep bounded scalar fields and small structured summary; do not copy huge
  // exception payload or previous raw. Existing receipt and raw prefix remain.
  const previous=path.join(dir,'receipt.json'),prior=files.has('receipt.json')?{bytes:files.get('receipt.json'),sha256:crypto.createHash('sha256').update(fs.readFileSync(previous)).digest('hex')}:null;
  let data={status:'NG-output-cap',reason:String(reason).slice(0,256),requestedBytes:requested,usedBeforeEmergency:used,totalLimit:total,reserve,priorReceipt:prior,detail:extra,progress:summary(),atUTC:new Date().toISOString()};
  let b=Buffer.from(JSON.stringify(data,null,2));
  if(b.length>emergencyLimit){delete data.detail;delete data.progress;b=Buffer.from(JSON.stringify(data,null,2));}
  assert(b.length<=emergencyLimit&&used+b.length<=total,'reserved minimal NG capacity');
  written(f,b);
 };
 const deny=(reason,requested=0,extra={})=>{emergency(reason,requested,extra);throw Error(reason+' (NG; emergency summary and retained raw prefix)');};
 const checkBatch=(writes)=>{
  assert(Array.isArray(writes)&&writes.length>0);
  const simulated=new Map(files);let predicted=used;
  for(const {f,b,cap=8*1024**2,append=false}of writes){
   assert(Buffer.isBuffer(b));const n=leaf(f);assert(n!=='emergency-ng.json');const old=simulated.get(n)||0,size=append?old+b.length:b.length;
   const k=caseKey(n);strictly(size<=cap&&predicted-old+size<=total-reserve,'output cap',b.length,{name:n,append,resultingBytes:size,fileLimit:cap});
   simulated.set(n,size);predicted+=size-old;
   if(k!==null&&caseLimit!==null){const usedCase=[...simulated.entries()].reduce((v,[name,num])=>v+(caseKey(name)===k?num:0),0);strictly(usedCase<=caseLimit,'case aggregate output cap',b.length,{name:n,caseKey:k,caseBytes:usedCase,caseLimit});}
  }
  return predicted;
 };
 const write=(f,b,{cap=8*1024**2,append=false}={})=>{checkBatch([{f,b,cap,append}]);written(f,b,{append});};
 function strictly(ok,reason,requested,extra){if(failed)throw Error('output cap already failed (NG; preserve earlier raw)');if(!ok)deny(reason,requested,extra);}
 return{get used(){return used;},get failed(){return failed;},get inventory(){return Object.fromEntries(files);},write,checkBatch,deny,strictly,emergency};
}
module.exports={createBudget};
