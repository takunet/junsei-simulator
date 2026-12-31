'use strict';
// Canonical source asset catalogs for generated cabinet media. No runtime fetch.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const isId=v=>/^RK\d{3}-[BC]$/.test(v);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');

function parseAssetCatalog(raw,kind,expectedCount=60) {
 assert.equal(typeof raw,'string');assert(raw.length>0&&raw.length<=5*1024*1024,'asset catalog size');
 assert(kind==='webp'||kind==='mp3','asset catalog kind');
 const cat=JSON.parse(raw);
 // Canonical compact JSON rejects duplicate entries, duplicate nested fields and malformed whitespace.
 assert.equal(raw,JSON.stringify(cat)+'\n','non-canonical or duplicate asset catalog JSON');
 assert.deepEqual(Object.keys(cat),['schemaVersion','kind','entries']);
 assert.equal(cat.schemaVersion,1);assert.equal(cat.kind,kind);
 assert(cat.entries&&typeof cat.entries==='object'&&!Array.isArray(cat.entries));
 const keys=Object.keys(cat.entries);assert.equal(keys.length,expectedCount,'missing or extra asset entries');
 const verified=new Map();
 for(const id of keys){
   assert(isId(id),'invalid asset id '+id);
   const item=cat.entries[id];
   assert(item&&typeof item==='object'&&!Array.isArray(item));
   assert.deepEqual(Object.keys(item),['bytes','sha256','base64']);
   assert(Number.isSafeInteger(item.bytes)&&item.bytes>0&&item.bytes<=256*1024,id+' size');
   assert.match(item.sha256,/^[0-9a-f]{64}$/);
   assert.equal(typeof item.base64,'string');
   assert.equal(item.base64.length,Math.ceil(item.bytes/3)*4,id+' encoded length');
   const bytes=Buffer.from(item.base64,'base64');
   assert.equal(bytes.length,item.bytes,id+' decoded length');
   assert.equal(bytes.toString('base64'),item.base64,id+' canonical base64');
   assert.equal(sha(bytes),item.sha256,id+' asset sha256');
   if(kind==='webp')assert(bytes.subarray(0,4).toString('ascii')==='RIFF'&&bytes.subarray(8,12).toString('ascii')==='WEBP',id+' WebP signature');
   else assert(bytes.subarray(0,3).toString('ascii')==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224),id+' MP3 signature');
   verified.set(id,item.base64);
 }
 return verified;
}

function createAssetReader(dir,kind,expectedCount=60) {
 const catalogPath=path.join(dir,'asset-catalog.json');
 const catalog=fs.existsSync(catalogPath)?parseAssetCatalog(fs.readFileSync(catalogPath,'utf8'),kind,expectedCount):null;
 if(catalog)for(const id of catalog.keys())assert(!fs.existsSync(path.join(dir,id+'.'+kind)),'duplicate loose asset '+id);
 return id=>{
   assert(isId(id),'invalid requested asset id');
   if(catalog){assert(catalog.has(id),'missing required story asset '+id);return catalog.get(id);}
   // Legacy snapshots before catalogs remain buildable on their original files.
   const file=path.join(dir,id+'.'+kind);
   return fs.existsSync(file)?fs.readFileSync(file).toString('base64'):null;
 };
}

module.exports={parseAssetCatalog,createAssetReader};
