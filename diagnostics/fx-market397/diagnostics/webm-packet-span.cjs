'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),A=require('node:assert/strict');
// Original R6 actual block timestamp parser, copied exactly; no product dependency.
function webmPacketSpan(buf){
 const vint=(at,max,keep=false)=>{if(at>=buf.length)throw Error('EBML truncated');const b=buf[at];let n=1,mask=128;while(n<=max&&!(b&mask)){n++;mask>>=1;}if(n>max||at+n>buf.length)throw Error('EBML vint');let v=BigInt(keep?b:b&(mask-1));for(let i=1;i<n;i++)v=(v<<8n)|BigInt(buf[at+i]);const unknown=!keep&&v===(1n<<BigInt(7*n))-1n;if(!unknown&&v>BigInt(Number.MAX_SAFE_INTEGER))throw Error('EBML unsafe number');return{value:unknown?null:Number(v),next:at+n};};
 const element=(at,end)=>{const id=vint(at,4,true),size=vint(id.next,8);if(size.next>end||size.value!==null&&size.next+size.value>end)throw Error('EBML element bounds');return{id:id.value,start:size.next,end:size.value===null?end:size.next+size.value,unknown:size.value===null};};
 const u=e=>{if(e.unknown||e.end-e.start<1||e.end-e.start>8)throw Error('EBML uint length');let n=0n;for(let i=e.start;i<e.end;i++)n=(n<<8n)|BigInt(buf[i]);if(n>BigInt(Number.MAX_SAFE_INTEGER))throw Error('EBML uint overflow');return Number(n);};
 const each=(start,end,visit)=>{let i=start;while(i<end){const e=element(i,end);if(e.unknown)throw Error('unexpected unknown-size EBML element');visit(e);if(e.end<=i)throw Error('EBML non-progress');i=e.end;}if(i!==end)throw Error('EBML end mismatch');};
 let scale=1e6,videoTrack=null,clusters=0,blockCount=0,first=Infinity,last=-Infinity;
 const trackEntry=e=>{let number=null,type=null;each(e.start,e.end,x=>{if(x.id===0xd7)number=u(x);if(x.id===0x83)type=u(x);});if(type===1){if(!Number.isSafeInteger(number)||number<1||videoTrack!==null)throw Error('ambiguous video track');videoTrack=number;}};
 const readBlock=(e,time)=>{const tr=vint(e.start,8);if(tr.value===null||tr.next+3>=e.end)throw Error('short WebM block');if(tr.value!==videoTrack)return;const flags=buf[tr.next+2];if(flags&0x06)throw Error('video lacing not supported');if(!Number.isSafeInteger(time))throw Error('no cluster timestamp');const t=time+buf.readInt16BE(tr.next);if(t<0||!Number.isSafeInteger(t))throw Error('invalid WebM block timestamp');blockCount++;first=Math.min(first,t);last=Math.max(last,t);};
 const segmentIDs=new Set([0x1f43b675,0x1549a966,0x1654ae6b,0x114d9b74,0x1c53bb6b,0x1254c367,0x1043a770,0x1941a469]);
 const cluster=e=>{if(videoTrack===null)throw Error('video track has not been identified');clusters++;let at=e.start,time=null;const blocks=[];while(at<e.end){const x=element(at,e.end);if(e.unknown&&segmentIDs.has(x.id))break;if(x.unknown)throw Error('unknown-size cluster child');if(x.id===0xe7){if(time!==null)throw Error('duplicate cluster timestamp');time=u(x);}else if(x.id===0xa3)blocks.push(x);else if(x.id===0xa0)each(x.start,x.end,b=>{if(b.id===0xa1)blocks.push(b);});at=x.end;}for(const x of blocks)readBlock(x,time);return at;};
 let at=0,segments=0;while(at<buf.length){const e=element(at,buf.length);if(e.id===0x18538067){segments++;let i=e.start;while(i<e.end){const x=element(i,e.end);if(x.id===0x1f43b675){const next=cluster(x);if(next<=i)throw Error('cluster non-progress');i=next;continue;}if(x.unknown)throw Error('unexpected unknown segment child');if(x.id===0x1549a966)each(x.start,x.end,b=>{if(b.id===0x2ad7b1)scale=u(b);});if(x.id===0x1654ae6b)each(x.start,x.end,t=>{if(t.id===0xae)trackEntry(t);});i=x.end;}}else if(e.unknown)throw Error('unknown top-level size');at=e.end;}
 if(segments!==1||videoTrack===null||clusters<1||blockCount<2||!Number.isSafeInteger(scale)||scale<=0||!Number.isFinite(first)||!Number.isFinite(last)||last<first)throw Error('incomplete actual WebM timestamps');
 const seconds=(last-first)*scale/1e9;return{videoTrack,clusters,videoBlockCount:blockCount,timestampScaleNs:scale,firstPtsSeconds:first*scale/1e9,lastPtsSeconds:last*scale/1e9,lowerBoundSpanSeconds:seconds,verifiedAtLeast30Seconds:seconds>=30,method:'actual unlaced video block PTS first to last; conservative lower bound, no estimated final packet duration'};
}
// Actual video-only PTS lower bound. Optional independent ffprobe packet measurement.
function verifyVideoPacketSpan(file,buffer,spawnSync=cp.spawnSync){
 const packet=webmPacketSpan(buffer);
 let cmp=null,ffprobeAvailable=true;
 const p=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pts_time','-of','json',file],{encoding:'utf8',maxBuffer:16*1024*1024});
 if(p.error?.code==='ENOENT')ffprobeAvailable=false;
 else {
  A.ifError(p.error);A.equal(p.status,0,p.stderr);
  const packets=JSON.parse(p.stdout).packets,pts=packets?.map(x=>Number(x.pts_time));
  A.ok(pts?.length===packet.videoBlockCount&&pts.every(Number.isFinite),'ffprobe video PTS count/details mismatch');
  const one=Math.min(...pts),last=Math.max(...pts),span=last-one;
  A.ok(Math.abs(one-packet.firstPtsSeconds)<=.002&&Math.abs(last-packet.lastPtsSeconds)<=.002&&Math.abs(span-packet.lowerBoundSpanSeconds)<=.002,'WebM block PTS / ffprobe packet disagreement');
  cmp={videoPacketCount:pts.length,firstPtsSeconds:one,lastPtsSeconds:last,lowerBoundSpanSeconds:span};
 }
 const durationSeconds=cmp?Math.min(packet.lowerBoundSpanSeconds,cmp.lowerBoundSpanSeconds):packet.lowerBoundSpanSeconds;
 A.ok(packet.verifiedAtLeast30Seconds&&durationSeconds>=30,'uninterrupted actual video PTS span under 30 seconds');
 return {durationSeconds,method:packet.method,packetPTS:packet,ffprobeAvailable,ffprobePacketPTS:cmp};
}
module.exports={webmPacketSpan,verifyVideoPacketSpan};
if(require.main===module){
if(process.argv[2]==='--self-test-webm'){
 const a=require('node:assert/strict'),b=(...x)=>Buffer.from(x),enc=(id,...rows)=>{const p=Buffer.concat(rows);if(p.length>=127)throw Error('test element too big');return Buffer.concat([Buffer.from(id,'hex'),b(128+p.length),p]);};
 const info=enc('1549a966',enc('2ad7b1',b(0x0f,0x42,0x40))),tracks=enc('1654ae6b',enc('ae',enc('d7',b(1)),enc('83',b(1)))),blk=enc('a3',b(0x81,0,0,0x80,0x12)),cluster=(time,block=blk)=>enc('1f43b675',enc('e7',b(time>>8,time&255)),block),seg=(...rows)=>enc('18538067',...rows);
 a.equal(webmPacketSpan(seg(info,tracks,cluster(0),cluster(31000))).lowerBoundSpanSeconds,31);
 a.equal(webmPacketSpan(seg(info,tracks,cluster(0),cluster(29999))).verifiedAtLeast30Seconds,false);
 const unk=Buffer.concat([Buffer.from('18538067ff','hex'),info,tracks,Buffer.from('1f43b675ff','hex'),enc('e7',b(0)),blk,cluster(31000)]);a.equal(webmPacketSpan(unk).videoBlockCount,2);
 a.throws(()=>webmPacketSpan(seg(info,tracks,cluster(0))));a.throws(()=>webmPacketSpan(seg(info,tracks,cluster(0),cluster(31000,enc('a3',b(0x81,0,0,0x82,0x12))))));
 a.throws(()=>webmPacketSpan(seg(info,tracks,cluster(0),cluster(31000)).subarray(0,-1)));console.log('6 pure WebM packet timestamp conditions; synthetic parser fixtures, no video claim');return;
}
if(process.argv[2]==='--verify-webm'){console.log(JSON.stringify(webmPacketSpan(fs.readFileSync(process.argv[3]))));return;}
throw Error('usage: --self-test-webm | --verify-webm <file>');
}
