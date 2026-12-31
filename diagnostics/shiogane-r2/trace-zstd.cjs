'use strict';
// Diagnostic evidence codec only. All original NDJSON bytes are unchanged.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const FRAME=2*1024**2,LEVEL=9,RAW_LIMIT=104*1024**2,PACK_LIMIT=11*1024**2,INDEX_LIMIT=512*1024;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),hex=c=>(c>>>0).toString(16).padStart(8,'0');
function api(){assert.equal(typeof zlib.zstdCompressSync,'function');assert.equal(typeof zlib.zstdDecompressSync,'function');assert.equal(typeof zlib.crc32,'function');assert.equal(typeof zlib.constants.ZSTD_c_compressionLevel,'number');}
function compress(raw){api();const b=zlib.zstdCompressSync(raw,{params:{[zlib.constants.ZSTD_c_compressionLevel]:LEVEL}});assert(zlib.zstdDecompressSync(b,{maxOutputLength:raw.length}).equals(raw),'actual frame roundtrip');return b;}
function makeTrace(out,name,budget,{frameLimit=FRAME,rawLimit=RAW_LIMIT,packedLimit=PACK_LIMIT}={}){
 assert(frameLimit>0&&frameLimit<=FRAME&&rawLimit<=RAW_LIMIT&&packedLimit<=PACK_LIMIT);
 api();const file=path.join(out,name+'.ndjson.zst'),indexFile=path.join(out,name+'.trace-index.json');
 assert(!fs.existsSync(file)&&!fs.existsSync(indexFile));let queue=Buffer.alloc(0),raw=0,packed=0,rows=0,observedRaw=0,observedRows=0,finished=false,records=[];
 const gh=crypto.createHash('sha256'),ph=crypto.createHash('sha256');let gc=0,pc=0;
 const document=(frames,rs,ps,n,rsHash,psHash,rsCrc,psCrc,complete,seenBytes,seenRows)=>({schema:'shiogane-ab12-zstd-frames-v1',codec:'zstd',level:LEVEL,frameLimit,rawLimit,packedLimit,node:process.version,zstd:process.versions.zstd,rawFile:path.basename(file),frames,capturedRawBytes:rs,capturedPackedBytes:ps,completeRows:n,observedRawBytes:seenBytes,observedRows:seenRows,complete,globalRawSHA256:rsHash,globalPackedSHA256:psHash,globalRawCRC32:hex(rsCrc),globalPackedCRC32:hex(psCrc)});
 const rowCount=b=>{let n=0;for(const x of b)if(x===10)n++;return n;};
 const emit=(b)=>{
  assert(b.length>0&&b.length<=frameLimit);
  const enc=compress(b),nextRows=rows+rowCount(b),nextRaw=raw+b.length,nextPacked=packed+enc.length,nGC=zlib.crc32(b,gc),nPC=zlib.crc32(enc,pc);
  const desc={index:records.length+1,rawOffset:raw,packedOffset:packed,rawBytes:b.length,packedBytes:enc.length,rawSHA256:hash(b),packedSHA256:hash(enc),rawCRC32:hex(zlib.crc32(b)),packedCRC32:hex(zlib.crc32(enc)),completeRowsBefore:rows,completeRowsAfter:nextRows};
  const next=[...records,desc],index=document(next,nextRaw,nextPacked,nextRows,gh.copy().update(b).digest('hex'),ph.copy().update(enc).digest('hex'),nGC,nPC,false,observedRaw,observedRows);
  const idx=Buffer.from(JSON.stringify(index));
  budget.strictly(nextRaw<=rawLimit&&nextPacked<=packedLimit&&next.length<=1024,'step raw cap',enc.length,{name,priorCompressed:packed,priorRaw:raw,newRaw:b.length,omittedRawSHA:desc.rawSHA256});
  budget.checkBatch([{f:file,b:enc,cap:packedLimit,append:true},{f:indexFile,b:idx,cap:INDEX_LIMIT}]);
  budget.write(file,enc,{cap:packedLimit,append:true});budget.write(indexFile,idx,{cap:INDEX_LIMIT});
  gh.update(b);ph.update(enc);gc=nGC;pc=nPC;records=next;raw=nextRaw;packed=nextPacked;rows=nextRows;
 };
 const append=(b)=>{
  assert(!finished&&Buffer.isBuffer(b));const n=rowCount(b);
  // No change in captured data. Reject whole newly received chunk if the original
  // raw limit would be crossed. Emergency records the exact rejected bytes SHA.
  budget.strictly(observedRaw+b.length<=rawLimit,'step raw cap',b.length,{name,priorRaw:observedRaw,omittedRawSHA:hash(b)});
  observedRaw+=b.length;observedRows+=n;
  let off=0;
  while(off<b.length){
   const needed=frameLimit-queue.length,take=Math.min(needed,b.length-off);
   queue=Buffer.concat([queue,b.subarray(off,off+take)]);
   off+=take;if(queue.length===frameLimit){emit(queue);queue=Buffer.alloc(0);}
  }
 };
 function finish(complete=true){
  assert(!finished);
  // On any already-failed capacity gate the existing index and frames remain
  // untouched and explicitly incomplete; do not append after emergency.
  if(budget.failed)throw Error('trace capacity already failed; prior raw frames retained');
  if(queue.length){emit(queue);queue=Buffer.alloc(0);}
  if(complete)assert(raw===observedRaw&&rows===observedRows,'every observed raw byte/step retained');
  const doc=document(records,raw,packed,rows,gh.copy().digest('hex'),ph.copy().digest('hex'),gc,pc,complete,observedRaw,observedRows);
  const idx=Buffer.from(JSON.stringify(doc));budget.write(indexFile,idx,{cap:INDEX_LIMIT});finished=true;
  return{rawFile:path.basename(file),indexFile:path.basename(indexFile),steps:rows,compressedBytes:packed,rawBytes:raw,sha256:doc.globalRawSHA256,crc32:doc.globalRawCRC32,packedSHA256:doc.globalPackedSHA256,packedCRC32:doc.globalPackedCRC32,indexSHA:hash(idx),lastStep:rows,complete};
 }
 return{file,indexFile,append,finish};
}
// Independent decoder: does not trust the encoder or writer's mutable counters.
// Read each compressed frame by declared offset; verify per-frame & entire raw/encoded SHA/CRC.
// Deliver unrounded original NDJSON lines. An incomplete prefix can finish with partial line bytes;
// it never passes an acceptance call requiring all observed steps.
function decodeTrace(file,indexFile,{requireComplete=true,onLine=()=>{}}={}){
 api();const indexBytes=fs.readFileSync(indexFile);assert(indexBytes.length<=INDEX_LIMIT);
 const q=JSON.parse(indexBytes);assert(q.schema==='shiogane-ab12-zstd-frames-v1'&&q.codec==='zstd'&&q.level===LEVEL);
 assert(typeof q.complete==='boolean'&&(!requireComplete||q.complete===true));
 assert(q.frameLimit>0&&q.frameLimit<=FRAME&&q.rawLimit<=RAW_LIMIT&&q.packedLimit<=PACK_LIMIT);
 assert(q.rawFile===path.basename(file)&&Array.isArray(q.frames)&&q.frames.length<=1024&&q.capturedRawBytes<=q.rawLimit&&q.capturedPackedBytes<=q.packedLimit);
 assert.equal(fs.statSync(file).size,q.capturedPackedBytes);
 const fh=fs.openSync(file,'r'),gh=crypto.createHash('sha256'),ph=crypto.createHash('sha256');let raw=0,packed=0,rows=0,crc=0,pcrc=0,tail=Buffer.alloc(0);
 try{
  for(const [i,f]of q.frames.entries()){
   assert.equal(f.index,i+1);assert.equal(f.rawOffset,raw);assert.equal(f.packedOffset,packed);assert.equal(f.completeRowsBefore,rows);
   assert(f.rawBytes>0&&f.rawBytes<=q.frameLimit&&f.packedBytes>0&&packed+f.packedBytes<=q.capturedPackedBytes);
   if(i+1<q.frames.length)assert.equal(f.rawBytes,q.frameLimit);
   const enc=Buffer.alloc(f.packedBytes);let got=0;while(got<enc.length){const n=fs.readSync(fh,enc,got,enc.length-got,packed+got);assert(n>0);got+=n;}
   assert.equal(hash(enc),f.packedSHA256);assert.equal(hex(zlib.crc32(enc)),f.packedCRC32);
   const b=zlib.zstdDecompressSync(enc,{maxOutputLength:f.rawBytes});assert.equal(b.length,f.rawBytes);assert.equal(hash(b),f.rawSHA256);assert.equal(hex(zlib.crc32(b)),f.rawCRC32);
   gh.update(b);ph.update(enc);crc=zlib.crc32(b,crc);pcrc=zlib.crc32(enc,pcrc);raw+=b.length;packed+=enc.length;
   const bytes=Buffer.concat([tail,b]);let lo=0,k;while((k=bytes.indexOf(10,lo))!==-1){const line=bytes.subarray(lo,k);assert(line.length>0);rows++;onLine(line,rows);lo=k+1;}tail=bytes.subarray(lo);assert(tail.length<=RAW_LIMIT);
   assert.equal(rows,f.completeRowsAfter);
  }
 }finally{fs.closeSync(fh);}
 assert.equal(raw,q.capturedRawBytes);assert.equal(packed,q.capturedPackedBytes);assert.equal(rows,q.completeRows);assert.equal(gh.digest('hex'),q.globalRawSHA256);assert.equal(ph.digest('hex'),q.globalPackedSHA256);assert.equal(hex(crc),q.globalRawCRC32);assert.equal(hex(pcrc),q.globalPackedCRC32);
 if(q.complete){assert.equal(tail.length,0,'complete trace ends on exact row boundary');assert.equal(raw,q.observedRawBytes);assert.equal(rows,q.observedRows);}
 else{assert(raw<=q.observedRawBytes&&rows<=q.observedRows);}
 return{complete:q.complete,steps:rows,rawBytes:raw,compressedBytes:packed,sha256:q.globalRawSHA256,crc32:q.globalRawCRC32,packedSHA256:q.globalPackedSHA256,packedCRC32:q.globalPackedCRC32,indexSHA:hash(indexBytes),incompleteTailBytes:tail.length};
}
module.exports={FRAME,LEVEL,RAW_LIMIT,PACK_LIMIT,INDEX_LIMIT,api,compress,makeTrace,decodeTrace};
