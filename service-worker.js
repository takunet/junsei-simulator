'use strict';
const FILES=["index.html","junsei-simulator.html","manifest.webmanifest","icon-192.png","icon-512.png","assets/jun-web/data-init-1bf08e027547549feabd.js","assets/jun-web/audio-clink2-ee2b533bf9b101d84482.js","assets/jun-web/audio-smart-pocket-bell-73061f2a2fbf570bfb1b.js","assets/jun-web/audio-M01-5b9212097501e74dc9f4.js","assets/jun-web/audio-M03-4f1774d21701eaf01f4d.js","assets/jun-web/audio-M04-eda86947ad71f257e731.js","assets/jun-web/audio-M07-360bde681e416ae187a9.js","assets/jun-web/audio-M08-61d2e23582dea4804285.js","assets/jun-web/audio-M09-70352ec131860fdf9383.js","assets/jun-web/audio-M10-840cb351140962bf9183.js","assets/jun-web/audio-M19-945fea931c548b33b6da.js","assets/jun-web/audio-M20-ae6daa6c4d4410f79736.js","assets/jun-web/audio-M21-f2b01142f326b0b9fdc0.js","assets/jun-web/audio-M25-1a3990458c09e88c3a34.js","assets/jun-web/audio-M29-0c43bba925f8dfa28397.js","assets/jun-web/audio-M30-5205cc41764d0abe2bcf.js","assets/jun-web/audio-M31-3e2c2ffb3eb0a214302c.js","assets/jun-web/audio-M32-6996da404273c9d708d7.js","assets/jun-web/audio-M33-d2cb2455c45550396d60.js","assets/jun-web/audio-M40-a1cb314b0d7b40aef9eb.js","assets/jun-web/audio-M41-75739e8044394d502f5b.js","assets/jun-web/audio-M42-384cc42aab64d0b33c41.js","assets/jun-web/audio-M43-71228ba65afe31d4cd19.js","assets/jun-web/audio-M44-0dcef73cae08d5cbc247.js","assets/jun-web/audio-M45-ef70587c54a6fc43da66.js","assets/jun-web/audio-M46-66bbfbfb80334feb83df.js","assets/jun-web/audio-S100-c198e744a73453738d4e.js","assets/jun-web/audio-S57-662e8c2482ec54d88cfd.js","assets/jun-web/audio-S61-8c4a364118a50c1991a9.js","assets/jun-web/audio-S76-392f7b40e0ed13610c6f.js","assets/jun-web/raiko-strong-d1f40b946ea19041da61.js","assets/jun-web/raiko-low-b17418e82ad2d7493a07.js","assets/jun-web/raiko-voice-9a219f0bd38219bdaa3c.js","assets/jun-web/runtime-339ce2d27bfaa08e8a06.js","assets/jun-web/offline-register-eed7a4b95be9dcf86adc.js","assets/jun-web/cardpack-000-dd98e34e4283d009808b.bin","assets/jun-web/cardpack-001-8818b8c0b9844350275b.bin"];
const CARD_FILES={"assets/jun-web/cardpack-000-dd98e34e4283d009808b.bin":{"path":"assets/jun-web/cardpack-000-dd98e34e4283d009808b.bin","bytes":1048576,"sha256":"dd98e34e4283d009808baedde23391a037d3237019bb3cedbc3c92a91ebd76e5","sri":"sha256-3ZjjTkKD0AmAi67d4jORoDfTI3AZuzztvDySqR69duU="},"assets/jun-web/cardpack-001-8818b8c0b9844350275b.bin":{"path":"assets/jun-web/cardpack-001-8818b8c0b9844350275b.bin","bytes":565157,"sha256":"8818b8c0b9844350275b755b297d6a0442053ad8bd363201a2372a6fb8903992","sri":"sha256-iBi4wLmEQ1AnW3VbKX1qBEIFOti9NjIBojcqb7iQOZI="}};
const base=new URL('./',self.registration.scope);
const PREFIX='junsei-web:'+base.pathname+':';
const CACHE=PREFIX+'edbc4ac1b6f7e22ca8607b55';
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
