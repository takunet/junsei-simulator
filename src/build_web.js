'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto'), assert=require('node:assert/strict'), vm=require('node:vm');
const root=path.resolve(__dirname,'..'),assets='assets/jun-web';
assert.equal(process.argv.length,4,'Usage: node src/build_web.js --out <empty-directory>');assert.equal(process.argv[2],'--out');
const out=path.resolve(process.argv[3]);assert.notEqual(out,root,'Web output must be separate from the offline build');
if(fs.existsSync(out))assert.equal(fs.readdirSync(out).length,0,'Web output directory must be empty');

const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const hash=(s,algo='sha256')=>crypto.createHash(algo).update(s).digest('hex');
const sha32=s=>crypto.createHash('sha256').update(s).digest('base64');
const original=read('index.html'); assert.equal(original,read('junsei-simulator.html'));
const offlineSha=hash(original);
const scriptMatch=original.match(/<script>([\s\S]*?)<\/script>/); assert(scriptMatch); assert.equal(original.match(/<script>/g).length,1);
const input=scriptMatch[1]; let runtime=input;
assert(!input.includes('__JUN_WEB_ASSETS'));
fs.mkdirSync(path.join(out,assets),{recursive:true});
const generated={},dataScripts=[],ordered=[];
function save(relative,content,asScript=false){
 const bytes=Buffer.byteLength(content); assert(bytes<=8*1024*1024,relative+' too large');
 fs.writeFileSync(path.join(out,relative),content);
 generated[relative]={bytes,sha256:hash(content),sri:'sha256-'+sha32(content)};
 if(asScript)ordered.push(relative);
}
function asset(name,content,isData){
 const n=assets+'/'+name+'-'+hash(content).slice(0,20)+'.js';
 save(n,content,true); if(isData)dataScripts.push(n); return n;
}
const marks=[
 ['bank','this.bundled = '],
 ['strong','const raikoPackedStoryPlates='],
 ['low','const raikoLowPacked='],
 ['voice','const stockStoryClips=']
];
const parsed={};
for(const [key,anchor] of marks){
 const at=runtime.indexOf(anchor); assert(at>=0,anchor); assert.equal(runtime.indexOf(anchor,at+anchor.length),-1);
 const start=at+anchor.length,end=runtime.indexOf(';\n',start); assert(end>start);
 const raw=runtime.slice(start,end); const value=JSON.parse(raw);
 assert.equal(JSON.stringify(value),raw,key+' exact JSON');
 parsed[key]=value; runtime=runtime.slice(0,start)+'window.__JUN_WEB_ASSETS.'+key+runtime.slice(end);
}
// The Web runtime contains only the exact card-document pack index.
// The document, including every existing original and the same ledger, is
// split as raw UTF-8 bytes; the standalone script retains its embedded source.
const declarations=[...runtime.matchAll(/const setouchiCardDocument = '([A-Za-z0-9+/=]+)';/g)];
assert.equal(declarations.length,1,'card document marker');
const originalCardDecl=declarations[0][0],cardBytes=Buffer.from(declarations[0][1],'base64');
assert.equal(cardBytes.toString('base64'),declarations[0][1],'card document exact base64');
assert(cardBytes.equals(Buffer.from(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(cardBytes),'utf8')),'card document canonical UTF-8');
const cardPackMarker='const setouchiCardPack = null; // @SETOUCHI_CARD_PACK';
assert.equal(runtime.split(cardPackMarker).length,2,'card pack marker');
const cardPack={bytes:cardBytes.length,sha256:hash(cardBytes),chunks:[]};
for(let at=0,i=0;at<cardBytes.length;at+=1024*1024,i++){
 const b=cardBytes.subarray(at,at+1024*1024),sha=hash(b);
 const name=assets+'/cardpack-'+String(i).padStart(3,'0')+'-'+sha.slice(0,20)+'.bin';
 save(name,b);cardPack.chunks.push({path:name,bytes:b.length,sha256:sha});
}
require('./setouchi_card_pack').validate(cardPack);
const webCardDecl="const setouchiCardDocument = '';",
 webCardMarker='const setouchiCardPack = '+JSON.stringify(cardPack)+'; // @SETOUCHI_CARD_PACK';
runtime=runtime.replace(originalCardDecl,()=>webCardDecl).replace(cardPackMarker,()=>webCardMarker);
asset('data-init','"use strict";window.__JUN_WEB_ASSETS={bank:{},strong:{},low:{},voice:{}};\n',true);
for(const [track,value] of Object.entries(parsed.bank)){
 assert(/^(?:[MS]\d+|clink2|smart-pocket-bell)$/.test(track),track);
 asset('audio-'+track,'window.__JUN_WEB_ASSETS.bank['+JSON.stringify(track)+']='+JSON.stringify(value)+';\n',true);
}
for(const key of ['strong','low','voice'])asset('raiko-'+key,'window.__JUN_WEB_ASSETS.'+key+'='+JSON.stringify(parsed[key])+';\n',true);
const requirements=Object.fromEntries(Object.entries(parsed).map(([k,v])=>[k,Object.keys(v)]));
const guard='// Validate all static game data before running the original runtime.\n'+
 'if(!window.__JUN_WEB_ASSETS || !Object.entries('+JSON.stringify(requirements)+').every(([key,list])=>{const x=window.__JUN_WEB_ASSETS[key];return x && Object.keys(x).length===list.length && list.every(k=>Object.prototype.hasOwnProperty.call(x,k));})) {window.__JUN_WEB_FAIL?.();throw new Error("ゲームのデータが不足しています。再読み込みしてください。");}\n';
const runtimeName=asset('runtime',guard+runtime,false);
new Function(guard+runtime);
const registerName=asset('offline-register',
 'if ((location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1") && "serviceWorker" in navigator) {navigator.serviceWorker.register("./service-worker.js").catch(e=>console.warn("Offline cache registration failed",e.message));}\n',false);
// The tiny inline loader guard works even when the runtime script itself fails to load.
const loaderGuard=`<script>(function(){
  window.__JUN_WEB_FAIL=function(){
    if(document.getElementById('jun-web-load-error'))return;
    var box=document.createElement('div');box.id='jun-web-load-error';box.setAttribute('role','alert');
    box.style.cssText='position:fixed;z-index:2147483647;left:16px;right:16px;top:24%;padding:20px;background:#17243a;color:#fff;border:2px solid #f3c46b;border-radius:12px;text-align:center;font:16px/1.6 sans-serif';
    var title=document.createElement('strong');title.textContent='ゲームの読み込みが完了しませんでした。';box.appendChild(title);
    var line=document.createElement('p');line.textContent='通信が安定してから、もう一度読み込んでください。セーブデータはそのままです。';box.appendChild(line);
    var button=document.createElement('button');button.type='button';button.textContent='もう一度読み込む';button.style.cssText='min-height:44px;padding:8px 18px;font:inherit;cursor:pointer';button.onclick=function(){location.reload();};box.appendChild(button);
    document.body.appendChild(box);
  };
  window.addEventListener('error',function(e){if(e.target && e.target.tagName==='SCRIPT' && e.target.hasAttribute('data-jun-web-asset'))window.__JUN_WEB_FAIL();},true);
})();</script>`;
const tags=loaderGuard+'\n'+ordered.map(n=>'<script '+(n===registerName?'':'data-jun-web-asset ')+'src="./'+n+'" integrity="'+generated[n].sri+'"></script>').join('\n');
const webHtml=original.replace(scriptMatch[0],()=>tags);
save('index.html',webHtml);save('junsei-simulator.html',webHtml);
const staticFiles=Object.fromEntries(['sound-check.html','manifest.webmanifest','icon-192.png','icon-512.png','og-card.png'].map(n=>{
 const b=fs.readFileSync(path.join(root,n));fs.writeFileSync(path.join(out,n),b);return [n,{bytes:b.length,sha256:hash(b)}];
}));
// Rebuild the approved single-file payload FROM the actual generated web asset files, not in-memory values.
const ctx=vm.createContext({window:{}});
for(const name of dataScripts)vm.runInContext(fs.readFileSync(path.join(out,name),'utf8'),ctx);
let restored=fs.readFileSync(path.join(out,runtimeName),'utf8'); assert(restored.startsWith(guard)); restored=restored.slice(guard.length);
for(const [key] of marks){const reference='window.__JUN_WEB_ASSETS.'+key;assert.equal(restored.split(reference).length,2);const diskJson=JSON.stringify(ctx.window.__JUN_WEB_ASSETS[key]);restored=restored.replace(reference,()=>diskJson);}
const fromDisk=Buffer.concat(cardPack.chunks.map(x=>{
 const b=fs.readFileSync(path.join(out,x.path));assert.equal(b.length,x.bytes);assert.equal(hash(b),x.sha256);return b;
}));
assert.equal(fromDisk.length,cardPack.bytes);assert.equal(hash(fromDisk),cardPack.sha256);
assert.equal(restored.split(webCardDecl).length,2);assert.equal(restored.split(webCardMarker).length,2);
restored=restored.replace(webCardDecl,()=>"const setouchiCardDocument = '"+fromDisk.toString('base64')+"';").replace(webCardMarker,()=>cardPackMarker);
assert.equal(restored,input,'runtime round-trip'); const rebuilt=fs.readFileSync(path.join(out,'index.html'),'utf8').replace(tags,()=>'<script>'+restored+'</script>');assert.equal(rebuilt,original,'whole offline round-trip');
// The web distribution's files have ordinary semantic boundaries (one audio track, band art, runtime).
const cacheEntries=['index.html','junsei-simulator.html','manifest.webmanifest','icon-192.png','icon-512.png',...ordered,...cardPack.chunks.map(x=>x.path)];
const cardFiles=Object.fromEntries(cardPack.chunks.map(x=>[x.path,{...x,sri:generated[x.path].sri}]));
const revision=hash(JSON.stringify(generated));
const sw=`'use strict';
const FILES=${JSON.stringify(cacheEntries)};
const CARD_FILES=${JSON.stringify(cardFiles)};
const base=new URL('./',self.registration.scope);
const PREFIX='junsei-web:'+base.pathname+':';
const CACHE=PREFIX+'${revision.slice(0,24)}';
const urls=new Set(FILES.map(n=>new URL(n,base).href));
async function verifiedCardPart(response,meta){
 if(!response?.ok)throw Error('card pack unavailable');
 const b=await response.clone().arrayBuffer();
 if(b.byteLength!==meta.bytes)throw Error('card pack size mismatch');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
 if(digest!==meta.sha256)throw Error('card pack integrity mismatch');
 return response;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE);try{
  await c.addAll(FILES.map(n=>new Request(new URL(n,base),{cache:'reload',...(CARD_FILES[n]?{integrity:CARD_FILES[n].sri}:{})})));
  for(const n of Object.keys(CARD_FILES))await verifiedCardPart(await c.match(new URL(n,base)),CARD_FILES[n]);
 }catch(error){await caches.delete(CACHE);throw error;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await self.clients.claim();for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);})()));
self.addEventListener('fetch',event=>{
 const q=event.request;if(q.method!=='GET')return;
 const u=new URL(q.url);if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 const relative=u.pathname.slice(base.pathname.length);
 if(q.mode==='navigate' && (relative===''||relative==='index.html'||relative==='junsei-simulator.html')){
   const fallback=()=>caches.match(new URL(relative||'index.html',base),{cacheName:CACHE});
   event.respondWith((async()=>{try{const response=await fetch(q);return response.status>=500?(await fallback())||response:response;}catch(error){return (await fallback())||Response.error();}})());return;
 }
 if(CARD_FILES[relative]&&urls.has(u.href)){
   event.respondWith((async()=>{
    const c=await caches.open(CACHE),meta=CARD_FILES[relative];
    if(q.cache!=='reload'){const held=await c.match(q);if(held)return held;}
    try{
      const response=await verifiedCardPart(await fetch(new Request(q,{cache:'reload',integrity:meta.sri})),meta);
      await c.put(q,response.clone());return response;
    }catch(error){return Response.error();}
   })());return;
 }
 if(urls.has(u.href))event.respondWith((async()=>{return (await caches.match(q,{cacheName:CACHE}))||fetch(q);})());
});
`;
new Function(sw);
save('service-worker.js',sw);
const manifest={schemaVersion:1,offlineSha256:offlineSha,offlineGitBlobSha1:hash(Buffer.concat([Buffer.from('blob '+Buffer.byteLength(original)+'\0'),Buffer.from(original)]),'sha1'),bytes:Buffer.byteLength(original),roundTripSha256:hash(rebuilt),resourceCounts:Object.fromEntries(Object.entries(parsed).map(([k,v])=>[k,Object.keys(v).length])),cardPack,generated,staticFiles};
fs.writeFileSync(path.join(out,'web-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({offlineSha256:offlineSha,roundTripSha256:manifest.roundTripSha256,offlineGitBlobSha1:manifest.offlineGitBlobSha1,resourceCounts:manifest.resourceCounts,webMainBytes:generated['index.html'].bytes,webRuntimeBytes:generated[runtimeName].bytes,maximumGeneratedBytes:Math.max(...Object.values(generated).map(x=>x.bytes)),generatedFiles:Object.keys(generated).length,webTotal: Object.values(generated).reduce((s,x)=>s+x.bytes,0),out},null,2));
