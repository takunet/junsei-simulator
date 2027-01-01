'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto');
// page.evaluate(installCollector) only on separately authorized browser copy.
function installCollector(){
 const q={schema:'raiko-r7-observer-v1',events:[],eventBytes:2,pngs:[],pngBytes:0,total:0,overflow:false,faults:0},E=16000,B=4*1024*1024,N=24,P=8*1024*1024,first=new Map(),seals=new Map(),seen=new Map();
 const key=e=>[e.turn,e.scene,e.family,e.id,e.grade].join('|');
 function emit(e){q.total++;try{if(!Number.isFinite(e.at))throw Error('invalid observer time');const n=new TextEncoder().encode(JSON.stringify(e)).length+(q.events.length?1:0);if(q.events.length>=E||q.eventBytes+n>B-4096){q.overflow=true;return;}q.events.push(e);q.eventBytes+=n;if(e.kind==='seal')seals.set(key(e),e);}catch(_){q.faults++;}}
 function shot(row,cv,reason){
  if(q.overflow||q.faults||!row.actualVisible||!seals.has(key(row)))return;
  const k=key(row),pair=seen.get(k)||{};if(pair[reason])return;
  try{const at=performance.now(),data=cv.toDataURL('image/png');if(!data.startsWith('data:image/png;base64,'))throw Error('invalid PNG');const base64=data.slice(22),n=base64.length/4*3-(base64.endsWith('==')?2:base64.endsWith('=')?1:0);if(!Number.isSafeInteger(n)||n<=0)throw Error('invalid PNG length');if(q.pngs.length>=N||q.pngBytes+n>P){q.overflow=true;return;}
   const rawRef='frame-'+q.pngs.length;q.pngs.push({rawRef,base64,bytes:n,reason,width:cv.width,height:cv.height});q.pngBytes+=n;pair[reason]=true;seen.set(k,pair);emit({kind:'png',at,turn:row.turn,scene:row.scene,family:row.family,id:row.id,grade:row.grade,rawRef,bytes:n,reason,verifiedRaw:false});
  }catch(_){q.faults++;}
 }
 window.__qaR7Collect=emit;window.__qaR7ObserverFault=()=>{q.faults++;};
 window.__qaR7CanvasFrame=(row,cv)=>{
  if(!row.actualVisible||!seals.has(key(row)))return;const k=key(row);
  if(!first.has(k)){first.set(k,row.at);shot(row,cv,'onset');}
  if(row.at-first.get(k)>=595)shot(row,cv,'held');
 };
 window.__qaR7HeldBeforeClear=(row,cv)=>{const k=key(row),start=first.get(k);if(start!==undefined&&row.at-start>=595)shot(row,cv,'held');};
 window.__qaR7Status=()=>{const starts=q.events.filter(e=>e.kind==='story-source-start'),fin=new Set(q.events.filter(e=>e.kind==='story-source-ended'||e.kind==='story-source-stop').map(e=>e.nodeId));
   const potential=[...seals.values()].some(e=>e.grade==='gold'&&e.promotion&&seen.get(key(e))?.onset&&seen.get(key(e))?.held&&fin.has(e.nodeId));
   return {events:q.events.length,eventBytes:q.eventBytes,pngs:q.pngs.length,pngBytes:q.pngBytes,total:q.total,overflow:q.overflow,faults:q.faults,activeVoice:starts.filter(e=>!fin.has(e.nodeId)).length,potentialPair:potential,clockSteps:q.events.filter(e=>e.kind==='clock-step').length,physicalEntries:q.events.filter(e=>e.kind==='physical-heso').length};};
 window.__qaR7Raw=()=>({...q,events:q.events.slice(),pngs:q.pngs.slice()});
 return true;
}
function crc32(b){let v=0xffffffff;for(const x of b){v^=x;for(let j=0;j<8;j++)v=(v>>>1)^((v&1)?0xedb88320:0);}return (v^0xffffffff)>>>0;}
function verifyPNG(bytes){
 A.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'PNG signature');let off=8,ihdr=null,idat=0,end=false,parts=0;
 while(off+12<=bytes.length){const n=bytes.readUInt32BE(off);A.ok(n<=bytes.length-off-12);const tag=bytes.toString('ascii',off+4,off+8),data=bytes.subarray(off+8,off+8+n);A.equal(bytes.readUInt32BE(off+8+n),crc32(bytes.subarray(off+4,off+8+n)),tag+' CRC');parts++;
  if(tag==='IHDR'){A.equal(parts,1);A.equal(n,13);ihdr={width:data.readUInt32BE(0),height:data.readUInt32BE(4)};A.ok(ihdr.width>0&&ihdr.height>0);}
  if(tag==='IDAT')idat+=n;
  off+=12+n;if(tag==='IEND'){A.equal(n,0);end=true;break;}
 }
 A.ok(ihdr&&idat>0&&end&&off===bytes.length,'complete PNG chunks');return {...ihdr,parts};
}
function bindRawPNGs(raw){
 A.equal(raw.schema,'raiko-r7-observer-v1');A.equal(raw.overflow,false);A.equal(raw.faults,0);A.equal(raw.total,raw.events.length);A.ok(raw.eventBytes<=4*1024*1024&&raw.pngBytes<=8*1024*1024&&raw.pngs.length<=24);
 const m=new Map();let total=0;
 for(const p of raw.pngs){A.ok(!m.has(p.rawRef));A.ok(/^[A-Za-z0-9+/]+={0,2}$/.test(p.base64));const bytes=Buffer.from(p.base64,'base64');A.equal(bytes.toString('base64'),p.base64);A.equal(bytes.length,p.bytes);const v=verifyPNG(bytes);A.equal(v.width,p.width);A.equal(v.height,p.height);m.set(p.rawRef,{bytes:p.bytes,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),reason:p.reason,...v});total+=bytes.length;}
 A.equal(total,raw.pngBytes);const used=new Set();const events=raw.events.map(e=>{if(e.kind!=='png')return e;A.ok(m.has(e.rawRef)&&!used.has(e.rawRef));used.add(e.rawRef);const p=m.get(e.rawRef);A.equal(e.bytes,p.bytes);A.equal(e.reason,p.reason);A.equal(e.verifiedRaw,false);return {...e,sha256:p.sha256,verifiedRaw:true};});A.equal(used.size,m.size);return {events,receipts:Object.fromEntries(m),pngBytes:total};
}
module.exports={installCollector,bindRawPNGs,verifyPNG,crc32};
