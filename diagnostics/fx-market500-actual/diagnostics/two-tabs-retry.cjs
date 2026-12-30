'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),pause=ms=>new Promise(r=>setTimeout(r,ms)),Storage=require('./storage-browser.cjs'),{norm,proveReload}=require('./reload-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs');
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===4&&b.length===4&&a.every((v,i)=>v===b[i]);
const paired=a=>Array.isArray(a)&&a.length===4&&a.every(x=>typeof x==='string')&&a[0]===a[2]&&a[1]===a[3];
const digest=v=>crypto.createHash('sha256').update(v).digest('hex');
function traceWriter({F,role}){
 if(window!==window.top)return;
 const keys=new Set([F,F+'::backup']),trace=[],log=(kind,op,key,raw,phase)=>trace.push({role,kind,op,key:key??null,raw:typeof raw==='string'?raw:null,clock:Date.now(),...(phase?{phase}:{})});
 window.__marketWriteTrace=()=>trace.slice();
 for(const op of ['setItem','removeItem','clear']){const old=Storage.prototype[op];Storage.prototype[op]=function(key,...args){const watched=this===localStorage&&(op==='clear'||keys.has(key)),ret=old.apply(this,[key,...args]);if(watched)log('ls',op,key,args[0],'complete');return ret}}
 for(const op of ['put','add','delete','clear']){const old=IDBObjectStore.prototype[op];IDBObjectStore.prototype[op]=function(...args){const key=op==='delete'?args[0]:args[1];const watched=this.name==='saves'&&(op==='clear'||keys.has(key)),ret=old.apply(this,args);if(watched){const raw=op==='put'||op==='add'?args[0]:null;log('idb',op,key,raw,'issued');this.transaction.addEventListener('complete',()=>log('idb',op,key,raw,'complete'),{once:true});this.transaction.addEventListener('abort',()=>log('idb',op,key,raw,'abort'),{once:true})}return ret}}
}
const traces=p=>p.evaluate(()=>window.__marketWriteTrace());
function assertOwnerChanges(before,after,rows,F){
 A.ok(paired(before)&&paired(after),'strict all-four raw mirrors');let count=0;const matches=[];
 for(let i=0;i<4;i++)if(before[i]!==after[i]){
  const kind=i<2?'ls':'idb',key=F+(i%2?'::backup':''),op=kind==='ls'?'setItem':'put';
  const hit=rows.find(x=>x.role==='owner'&&x.kind===kind&&(x.op===op||kind==='idb'&&x.op==='add')&&x.phase==='complete'&&x.key===key&&x.raw===after[i]);A.ok(hit,`raw generation changed without actual owner ${kind} ${key} write`);count++;matches.push({kind,key,sha256:digest(after[i]),clock:hit.clock})
 }
 return {count,matches};
}
function recordRaw(label,rows){A.ok(paired(rows),'V5 LS/IDB head and backup byte equality');return {label,at:new Date().toISOString(),sha256:rows.map(digest),raw:rows}}
async function stableHead(headRaw,p,quietMs=1300){
 let prev=null,start=0;for(let i=0;i<160;i++){const x=await headRaw(p),now=Date.now();if(paired(x)){if(!same(x,prev)){prev=x;start=now}else if(now-start>=quietMs)return x}else{prev=null;start=0}await pause(80)}throw Error('owner four head/backup strict mirrors did not hold across natural quiet interval')
}
async function jointHeads(headRaw,owner,peer){
 for(let i=0;i<100;i++){const left=await headRaw(owner),middle=await headRaw(peer),right=await headRaw(owner);if(paired(left)&&same(left,middle)&&same(middle,right))return right;await pause(75)}throw Error('owner and guarded peer all-four LS/IDB bytes did not align at one generation')
}
async function twoTabs({p,ctx,url,funs,report,state,E,H,expectedBoundary,ownerObserver,initialFour}){
 const {save,tap,frame,enter,headRaw,fullFinance,F,foreign,sameAssets}=funs,stages=[],ownerWriteStages=[],peerWriteStages=[],ownerAttributions=[];report.twoTabRaw={stages,ownerWriteStages,peerWriteStages,ownerAttributions};
 let peer;const originalForeign=await foreign(p);await p.addInitScript(traceWriter,{F,role:'owner'});
 function compareHead(rows,baseline){const current=JSON.parse(rows[0]);E.validate(current);A.deepEqual(fullFinance(current),fullFinance(baseline));A.deepEqual(norm(current),norm(baseline));A.equal(current.version,5);sameAssets(baseline,current);const guard=JSON.parse(rows[1]);A.equal(guard.version,6);A.equal(guard.format,'junsei:linked-free:previous-v5:1');const prev=JSON.parse(guard.previousFreeV5);E.validate(prev);A.equal(prev.version,5);A.ok(prev.lastSavedAt<=current.lastSavedAt&&prev.junTradeV1.rev<=current.junTradeV1.rev&&prev.junTradeV1.tick<=current.junTradeV1.tick);A.equal(prev.walletYen,current.walletYen);A.equal(prev.lifeSavings,current.lifeSavings);for(const k of ['seed','run','seq','funding','cash','debt','realized','position','pending','journal','marketEpoch'])A.deepEqual(prev.junTradeV1[k],current.junTradeV1[k],k);A.deepEqual(prev.cashLedger,current.cashLedger);return current}
 async function ownerChange(label,before,after){const captured=await traces(p);ownerWriteStages.push({label,events:captured});const attr=assertOwnerChanges(before,after,captured,F);ownerAttributions.push({label,...attr});return after}
 const heading='別のタブで自由生活をプレイ中';
 async function peerGuard(label){await peer.getByRole('heading',{name:heading}).waitFor({timeout:20000});A.equal(await peer.locator('#openJunTradeBtn').count(),0);const raw=await jointHeads(headRaw,p,peer);stages.push(recordRaw(label,raw));const events=await traces(peer);A.deepEqual(events,[],'guarded peer zero writes to both LS and IDB head/backup');peerWriteStages.push({label,events});return raw}
 try{
  await enter(p,url);await frame(p);await p.waitForFunction(b=>{const z=__JUN_CORE.getSave().junTradeV1;return z.tick>=b+4&&z.marketEpoch.extension?.alg===4&&z.marketEpoch.extension?.since===b},expectedBoundary,{timeout:65000});await tap(p,'subViewBackBtn',390);
  const before=await stableHead(headRaw,p),durable=JSON.parse(before[0]);compareHead(before,durable);A.deepEqual(fullFinance(await save(p)),fullFinance(durable));stages.push(recordRaw('owner four raw stable before guarded peer',before));const ownerInitialDurable=await Storage.stableFour(p,F,report,'owner natural migration before peer');const ownerProof=verifyOwnerChain({before:initialFour,after:ownerInitialDurable,trace:ownerObserver.trace,key:F,validate:s=>H.validateIntegrated(E,s)});A.ok(ownerProof.pass,JSON.stringify(ownerProof.issues));report.market500MigrationOwnerProof=ownerProof;
  peer=await ctx.newPage();await peer.addInitScript(traceWriter,{F,role:'peer'});await peer.goto(url);
  const first=await peerGuard('guarded peer first open: simultaneous owner/peer exact 4');compareHead(first,durable);await ownerChange('only owner may advance delayed backup/head',before,first);
  // Check the guarded tab for another natural interval, then reload it while
  // the original writer still owns the lease. Neither peer generation may write.
  await pause(1000);const beforePeerReload=await peerGuard('guarded peer before reload: simultaneous exact 4');compareHead(beforePeerReload,durable);await ownerChange('owner during peer hold',first,beforePeerReload);
  await peer.reload({waitUntil:'domcontentloaded'});const reloaded=await peerGuard('guarded peer after reload: simultaneous exact 4');compareHead(reloaded,durable);await ownerChange('owner during peer reload',beforePeerReload,reloaded);
  await peer.close();peer=null;const after=await stableHead(headRaw,p);compareHead(after,durable);stages.push(recordRaw('owner stable after peer closed',after));await ownerChange('owner after peer close',reloaded,after);
  // The actual unblocked original owner reload must recover the exact financial
  // state. Only this explicit owner navigation may issue its usual autosave.
  const preReload=await Storage.stableFour(p,F,report,'owner after peer before reload');
  await enter(p,url);A.deepEqual(fullFinance(await save(p)),fullFinance(durable));const final=await stableHead(headRaw,p);compareHead(final,durable);A.deepEqual(await foreign(p),originalForeign);stages.push(recordRaw('owner reload exact saved V5 / both mirrors',final));ownerWriteStages.push({label:'owner reload trace',events:await traces(p)});
  const postReload=await Storage.stableFour(p,F,report,'owner after reload'),reload=proveReload({before:preReload,after:postReload,trace:ownerObserver.trace,live:await save(p),key:F,validate:s=>H.validateIntegrated(E,s)});
  report.market500ReloadProof=reload;A.ok(reload.pass&&!ownerObserver.malformed.length,JSON.stringify(reload.issues));
  report.guard={peerWrites:0,exactQuadMirror:true,ownerAttributedBothStores:true,ownerReloadExactV5:true,allStages:stages.map(x=>({label:x.label,sha256:x.sha256})),rawDifferenceAttributions:ownerAttributions.map(x=>({label:x.label,changedSlots:x.count})),economicAndJournalExact:true,old397NaturalMigration:true,strictOwnerReloadFullNormalizedV5:true};
 }finally{if(peer&&!peer.isClosed())await peer.close()}
}
module.exports=twoTabs;module.exports.assertOwnerChanges=assertOwnerChanges;module.exports.paired=paired;module.exports.same=same;
