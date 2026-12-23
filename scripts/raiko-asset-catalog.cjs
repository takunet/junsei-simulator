'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{parseAssetCatalog}=require('../src/raiko_asset_catalog');
const root=path.resolve(__dirname,'..','src'),groups=[['art/raiko103-ordinary','webp'],['art/raiko103-story','webp'],['audio/raiko103-story','mp3']];let count=0;
for(const [location,kind] of groups){
 const raw=fs.readFileSync(path.join(root,location,'asset-catalog.json'),'utf8'),obj=JSON.parse(raw),canonical=x=>JSON.stringify(x)+'\n';
 const values=parseAssetCatalog(raw,kind);assert.equal(values.size,60);count+=values.size;
 const id=Object.keys(obj.entries)[0],item=obj.entries[id];
 const change=fn=>{const x=JSON.parse(raw);fn(x);return canonical(x);};
 assert.throws(()=>parseAssetCatalog(change(x=>delete x.entries[id]),kind),/missing or extra/);
 assert.throws(()=>parseAssetCatalog(change(x=>{x.entries['../escape']=x.entries[id];delete x.entries[id];}),kind),/invalid asset id/);
 assert.throws(()=>parseAssetCatalog(change(x=>{x.entries[id].bytes=999999;}),kind),/size/);
 assert.throws(()=>parseAssetCatalog(change(x=>{x.entries[id].sha256='0'.repeat(64);}),kind),/asset sha256/);
 assert.throws(()=>parseAssetCatalog(raw.replace('"'+id+'":','"'+id+'":'+JSON.stringify(item)+',"'+id+'":'),kind),/non-canonical or duplicate/);
 assert.throws(()=>parseAssetCatalog(change(x=>{x.entries[id].base64='!'+x.entries[id].base64.slice(1);}),kind),/decoded length|canonical base64/);
 assert.equal(crypto.createHash('sha256').update(Buffer.from(values.get(id),'base64')).digest('hex'),item.sha256);
}
assert.equal(count,180);console.log('RAIKO_ASSET_CATALOG_OK',count,'media entries; malformed/duplicate/missing rejected');
