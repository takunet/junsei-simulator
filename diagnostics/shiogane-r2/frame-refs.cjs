'use strict';
// Diagnostic-only lossless references to exact already retained frame/PNG files.
// The A/B comparison continues to consume the original full in-memory result.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const SCHEMA='shiogane-ab12-result-frame-refs-v1',safe=/^(base|candidate)-(320|390|1365)-(normal|quiet)$/;
const meta=b=>({bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex'),crc32:zlib.crc32(b).toString(16).padStart(8,'0')});
const bytes=x=>Buffer.from(JSON.stringify(x));
const slots=[['idle','idle'],['final','played']];
function readRegular(dir,n){assert(typeof n==='string'&&path.basename(n)===n,'result reference filename');const p=path.join(dir,n);assert(fs.lstatSync(p).isFile(),'actual regular referenced file');return fs.readFileSync(p);}
function encodeResult(full,dir,name){
 assert(safe.test(name)&&full&&typeof full==='object'&&!Array.isArray(full));const value={...full};
 for(const [ordinal,[key,label]] of slots.entries()){
  const frame=name+'-'+label+'-frame.json.gz',png=name+'-'+label+'.png';
  assert(Object.hasOwn(full,key)&&full[key]&&Array.isArray(full[key].tiles));
  const rawFrame=readRegular(dir,frame),rawPNG=readRegular(dir,png);
  value[key]={kind:'exact-frame-proof-ref',ordinal,key,frame,png,frameGzip:meta(rawFrame),frameJSON:meta(zlib.gunzipSync(rawFrame)),pngBytes:meta(rawPNG),fullProofJSON:meta(bytes(full[key]))};
 }
 const env={schema:SCHEMA,session:name,fullResultJSON:meta(bytes(full)),value};
 // Re-read existing exact files and prove the whole original serialized result,
 // not just a scalar subset; a failed reference must never be stored as complete.
 assert(bytes(decodeResult(env,dir,name)).equals(bytes(full)),'lossless result reference round-trip');return env;
}
function decodeResult(envelope,dir,name){
 assert(safe.test(name)&&envelope&&envelope.schema===SCHEMA&&envelope.session===name,'exact result reference scope');
 assert.deepEqual(Object.keys(envelope),['schema','session','fullResultJSON','value']);assert(envelope.value&&typeof envelope.value==='object'&&!Array.isArray(envelope.value));
 const restored={...envelope.value};const positions=Object.keys(restored);assert(positions.includes('idle')&&positions.indexOf('idle')<positions.indexOf('final'),'exact result field order');
 for(const [ordinal,[key,label]]of slots.entries()){
  const ref=restored[key],frame=name+'-'+label+'-frame.json.gz',png=name+'-'+label+'.png';
  assert(ref&&ref.kind==='exact-frame-proof-ref'&&ref.ordinal===ordinal&&ref.key===key&&ref.frame===frame&&ref.png===png,'same ordered exact frame reference');
  assert.deepEqual(Object.keys(ref),['kind','ordinal','key','frame','png','frameGzip','frameJSON','pngBytes','fullProofJSON']);
  const frameBytes=readRegular(dir,frame),pngBytes=readRegular(dir,png);assert.deepEqual(meta(frameBytes),ref.frameGzip,'referenced exact frame gzip');assert.deepEqual(meta(pngBytes),ref.pngBytes,'referenced exact actual PNG');
  const frameJSON=zlib.gunzipSync(frameBytes);assert.deepEqual(meta(frameJSON),ref.frameJSON,'referenced frame JSON exact');
  const v=JSON.parse(frameJSON.toString('utf8'));assert(v&&typeof v==='object'&&!Array.isArray(v)&&Array.isArray(v.tiles)&&!Object.hasOwn(v,'png'),'exact separately retained frame body');
  // Reconstruct the original proof serialization from the retained actual tile PNGs.
  const proof={...v};proof.tiles=v.tiles.map(tile=>{
   assert(tile&&typeof tile.png==='string'&&tile.png.startsWith('data:image/png;base64,'));const p=tile.png.slice('data:image/png;base64,'.length),b=Buffer.from(p,'base64');assert(b.length>0&&b.toString('base64')===p,'actual tile data URL exact');
   return{width:tile.width,height:tile.height,pngSHA:crypto.createHash('sha256').update(b).digest('hex')};
  });assert.deepEqual(meta(bytes(proof)),ref.fullProofJSON,'exact reconstructed original proof serialization');restored[key]=proof;
 }
 assert.deepEqual(meta(bytes(restored)),envelope.fullResultJSON,'all restored original result bytes SHA/CRC/length');return restored;
}
module.exports={encodeResult,decodeResult,meta,SCHEMA};
