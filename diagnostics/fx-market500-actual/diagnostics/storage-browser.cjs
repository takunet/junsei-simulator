'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),{norm,proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain,mirrored}=require('./owner-raw-proof.cjs');
const PREFIX='M500-SAVE-TRACE:',sleep=x=>new Promise(r=>setTimeout(r,x)),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
async function installOwnerObserver(p,F,report){
 const trace=[],malformed=[];report.market500OwnerStorageTrace=trace;report.market500MalformedStorageTrace=malformed;
 p.on('console',e=>{const s=e.text();if(s.startsWith(PREFIX)){try{trace.push(JSON.parse(s.slice(PREFIX.length)))}catch(err){malformed.push({text:s,error:String(err.message||err)})}}});
 await p.addInitScript(({F,PREFIX})=>{
  if(top!==self)return;const keys=new Set([F,F+'::backup']);let ordinal=0;window.__m500SaveOrdinal=()=>ordinal;
  const emit=r=>console.debug(PREFIX+JSON.stringify({at:Date.now(),document:performance.timeOrigin,ordinal:++ordinal,...r}));
  for(const name of ['setItem','removeItem','clear']){
   const orig=Storage.prototype[name];Storage.prototype[name]=function(...args){const watched=this===localStorage&&(name==='clear'||keys.has(String(args[0]))),r=orig.apply(this,args);
    if(watched)emit({store:'ls',op:name==='setItem'?'set':name==='removeItem'?'delete':'clear',key:name==='clear'?null:String(args[0]),...(name==='setItem'?{raw:String(args[1])}:{})});return r};
  }
  for(const name of ['put','delete','clear','add']){
   const orig=IDBObjectStore.prototype[name];IDBObjectStore.prototype[name]=function(...args){
    const key=name==='put'||name==='add'?args[1]:args[0],watched=this.name==='saves'&&(name==='clear'||keys.has(key)),r=orig.apply(this,args);
    if(watched){const row={store:'idb',op:name,key:name==='clear'?null:key,...((name==='put'||name==='add')?{raw:typeof args[0]==='string'?args[0]:null}:{})};emit({...row,phase:'issued'});this.transaction.addEventListener('complete',()=>emit({...row,phase:'complete'}),{once:true});this.transaction.addEventListener('abort',()=>emit({...row,phase:'abort'}),{once:true})}
    return r};
  }
  addEventListener('pagehide',()=>emit({store:'observer',op:'pagehide'}));
 },{F,PREFIX});return {trace,malformed}
}
async function observeFour(p,F){
 return p.evaluate(async(F)=>{
  const begin=window.__m500SaveOrdinal?.(),document=performance.timeOrigin,local=localStorage.getItem(F),backup=localStorage.getItem(F+'::backup');
  const pair=await new Promise((ok,no)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{q.transaction.abort();no(Error('unexpected IDB creation'))};q.onerror=()=>no(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('saves','readonly'),s=t.objectStore('saves'),h=s.get(F),b=s.get(F+'::backup');t.oncomplete=()=>{db.close();ok([h.result,b.result])};t.onerror=()=>{db.close();no(t.error)}}});
  return {raw:[local,backup,...pair],at:Date.now(),document,ordinal:window.__m500SaveOrdinal?.(),begin};
 },F)
}
async function stableFour(p,F,report,label,{quiet=200}={}){
 let latest,stableFrom=0;
 for(let k=0;k<140;k++){
  const x=await observeFour(p,F),valid=mirrored(x)&&Number.isSafeInteger(x.ordinal)&&x.ordinal===x.begin;
  if(valid&&latest&&x.document===latest.document&&x.ordinal===latest.ordinal&&x.raw.every((v,i)=>v===latest.raw[i])){
   if(Date.now()-stableFrom>=quiet)return x
  }else stableFrom=Date.now();
  latest=valid?x:null;await sleep(100)
 }
 (report.market500MirrorFailures??=[]).push({label,latest});throw Error('all four V5 raw values and write ordinal did not stabilize '+label)
}
async function initialFixture({p,F,report,expected,validate}){
 const initial=await stableFour(p,F,report,'old synthetic fixture');
 A.ok(initial.raw.every(x=>x===initial.raw[0]),'explicit initial fixture written identically to all 4 slots');
 const doc=JSON.parse(initial.raw[0]);validate(doc);A.deepEqual(doc,expected);
 report.market500InitialFixture={...initial,sha:initial.raw.map(sha),fixtureOnly:true};return initial
}
async function proveClosedReload({p,F,url,report,observer,initial,save,enter,foreign,foreign0,sameAssets,initialGame,validate}){
 const before=await stableFour(p,F,report,'closed view before actual reload',{quiet:600}),durable=JSON.parse(before.raw[0]);validate(durable);
 const beforeLive=await save(p);A.deepEqual(norm(durable),norm(beforeLive));A.ok(beforeLive.lastSavedAt>=durable.lastSavedAt);
 A.deepEqual(await foreign(p),foreign0);sameAssets(initialGame,durable);
 report.market500ReloadPre={...before,sha:before.raw.map(sha),liveNormalized:norm(beforeLive)};
 const owner=verifyOwnerChain({before:initial,after:before,trace:observer.trace,key:F,validate});
 report.market500MigrationOwnerProof=owner;A.ok(!observer.malformed.length&&owner.pass,JSON.stringify(owner.issues));
 // Navigation to existing saved game with no open FX frame. Actual natural
 // autosave may update only top-level lastSavedAt and guarded raw generation.
 await enter(p,url);const after=await stableFour(p,F,report,'after actual reload before opening finance',{quiet:600}),live=await save(p);
 const reload=proveReload({before,after,trace:observer.trace,live,key:F,validate});
 report.market500ReloadProof=reload;A.ok(!observer.malformed.length&&reload.pass,JSON.stringify(reload.issues));
 A.deepEqual(await foreign(p),foreign0);sameAssets(initialGame,live);
 report.market500OtherGamesUnchanged=true;
 return {durable,reloaded:live,owner,reload};
}
module.exports={installOwnerObserver,initialFixture,proveClosedReload,stableFour,observeFour};
