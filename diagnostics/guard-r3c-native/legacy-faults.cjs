'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),Module=require('node:module'),crypto=require('node:crypto');
const N=require('./qa/natural.cjs'),G=require('./qa/v5.cjs');
const key='junchan_gamble_rpg_v7::free_life_v1',bk=key+'::backup',sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const TEST='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065',ORIGIN='http://localhost',APP=ORIGIN+'/?mode=free';
const receipt=p=>p.locator('#ferrySodaReceipt');
const payText=/持ち物に1本入れました/;
const cancelText=/保存できなかったため、操作は取り消されました/;
const uncertainText=/保存結果を確認できません。ほかのタブを閉じて再読み込み/;
const ids=['navWarpBtn','locQuay','quayFerry'];const hit=(p,id)=>p.locator('#'+id).tap();
function writerHook({kind,expected,key,bk}) {
 const proto=Storage.prototype,get=proto.getItem,set=proto.setItem,events=[];let fired=0,afterHead=false,readFault=false;
 const isPaid=v=>{try{const s=JSON.parse(v);return s.walletYen===expected&&s.rpg?.islandLemonSoda===true&&s.cashLedger?.filter(x=>x.delta===-180).length===1}catch{return false}};
 const store=s=>s===window.localStorage?'local':s===window.sessionStorage?'session':'other';
 const digest=raw=>{try{const s=JSON.parse(raw);return{cash:s.walletYen,bottle:!!s.rpg?.islandLemonSoda,ledger:(s.cashLedger||[]).filter(x=>x.delta===-180).length,stamp:s.lastSavedAt,marker:s.freeSaveHeadVersion??null}}catch{return null}};
 const t=()=>performance.timeOrigin+performance.now();
 proto.getItem=function(k) {
   if((kind==='backupUnreadable'&&k===bk||kind==='headUnreadable'&&k===key)&&this===localStorage&&afterHead&&!readFault){readFault=true;events.push({op:'sharedReadFault',key:k,time:t()});throw new DOMException('controlled shared read fault','SecurityError')}
   return get.apply(this,arguments);
 };
 proto.setItem=function(k,v){
   const where=store(this),paid=isPaid(v),watch=k===key||k===bk;
   if(watch&&events.length<300)events.push({op:'before',where,key:k,paid,value:digest(v),previous:digest(get.call(this,k)),time:t(),stack:k===bk&&where==='local'?(new Error().stack||'').split('\n').slice(1,7).join('\n'):undefined});
   const target=where==='local'&&k===key&&paid&&fired===0;
   if(target&&(kind==='throw'||kind==='noop')){fired++;events.push({op:'controlled',kind,time:t()});if(kind==='throw')throw new DOMException('controlled shared write fault','QuotaExceededError');return;}
   if(kind==='privateThrow'&&where==='session'&&k===key&&paid&&fired===0){fired++;events.push({op:'controlled',kind,time:t()});throw new DOMException('controlled private mirror fault','QuotaExceededError');}
   const result=set.apply(this,arguments);
   if(target){afterHead=true;events.push({op:'headCommittedAtHook',time:t(),headRaw:get.call(localStorage,key),backupRaw:get.call(localStorage,bk)});
     if(kind==='commitThrow'){fired++;events.push({op:'controlled',kind,time:t(),readback:digest(get.call(this,key))});throw new DOMException('controlled exception after committed shared write','QuotaExceededError');}
     if(kind==='backupInterleave'||kind==='headInterleave'){
       fired++;let ack=null;try{const x=new XMLHttpRequest();x.open('GET','/guard-r2-controlled-B-'+kind,false);x.send();ack=JSON.parse(x.responseText)}catch(e){ack={ok:false,error:String(e)}}
       events.push({op:'controlled-real-B-storage-write',kind,time:t(),ack,head:digest(get.call(this,key)),backup:digest(get.call(this,bk))});
     }
     if(kind==='backupUnreadable'||kind==='headUnreadable')fired++;
   }
   if(watch&&events.length<300)events.push({op:'after',where,key:k,paid,value:digest(get.call(this,k)),time:t()});return result;
 };
 window.__guardFault={status:()=>({kind,fired,readFault,events,localHead:get.call(localStorage,key),localBackup:get.call(localStorage,bk),sessionHead:get.call(sessionStorage,key),sessionBackup:get.call(sessionStorage,bk)})};
}
async function arm(p,kind,expected){await p.evaluate(writerHook,{kind,expected,key,bk})}
async function snap(p){return p.evaluate(({key,bk})=>{
 const parse=r=>{if(r===null||r===undefined)return null;try{return JSON.parse(r)}catch{return null}},read=(s,k)=>{try{return{available:true,raw:s.getItem(k)}}catch(e){return{available:false,error:e.name,raw:null}}};
 const h=window.__JUN_CORE.getSave(),w=typeof window.name==='string'&&window.name.startsWith('__JUN_PROFILES_V1__:')?parse(window.name.slice('__JUN_PROFILES_V1__:'.length))?.free:null;
 const data=o=>o?{cash:o.walletYen,bottle:!!o.rpg?.islandLemonSoda,ledger:(o.cashLedger||[]).filter(x=>x.delta===-180).length,stamp:o.lastSavedAt,marker:o.freeSaveHeadVersion??null}:null;
 const ls=read(localStorage,key),lb=read(localStorage,bk),ss=read(sessionStorage,key),sb=read(sessionStorage,bk);
 return{live:data(h),local:data(parse(ls.raw)),localBackup:data(parse(lb.raw)),session:data(parse(ss.raw)),sessionBackup:data(parse(sb.raw)),window:data(parse(w?.latest)),windowBackup:data(parse(w?.backup)),raw:{ls:ls.raw,lb:lb.raw,ss:ss.raw,sb:sb.raw,w:w?.latest??null,wb:w?.backup??null},localAvailable:ls.available,warning:document.querySelector('#saveToast')?.textContent,receipt:document.querySelector('#ferrySodaReceipt')?.textContent};
},{key,bk})}
async function idb(p) {return p.evaluate(({key,bk})=>new Promise((resolve,reject)=>{const r=indexedDB.open('JunchanAutoSaveDB',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains('saves')){db.close();return resolve({head:null,backup:null})}const tx=db.transaction('saves','readonly'),s=tx.objectStore('saves'),h=s.get(key),b=s.get(bk);tx.oncomplete=()=>{db.close();resolve({head:h.result??null,backup:b.result??null})};tx.onerror=()=>{db.close();reject(tx.error)}}}),{key,bk})}
const loaded=async p=>{if(await p.locator('#titleContinueBtn').isVisible())await hit(p,'titleContinueBtn');for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await p.locator('#'+id).isVisible())await hit(p,id);if(await p.locator('#rpgSubView.open').isVisible())await hit(p,'subViewBackBtn')};
async function boot(p,created=false){p.setDefaultTimeout(16000);await p.goto(APP);await hit(p,created?'titleNewGameBtn':'titleContinueBtn');for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await p.locator('#'+id).isVisible())await hit(p,id);if(await p.locator('#rpgSubView.open').isVisible())await hit(p,'subViewBackBtn');}
async function toQuote(p){for(const id of ids)await hit(p,id);for(let i=0;i<4;i++)await hit(p,'ferryPrimary');await hit(p,'ferrySecondary');await hit(p,'ferrySecondary');await p.locator('.ferry-local[data-phase="shop"]').waitFor();await hit(p,'ferryPrimary');await hit(p,'ferrySodaQuote')}
const sameAccount=(s,cash,bottle,ledger)=>{A.equal(s?.cash,cash);A.equal(s?.bottle,bottle);A.equal(s?.ledger,ledger)};
const textWrite=(dir,n,v)=>fs.writeFileSync(P.join(dir,n+'.json'),JSON.stringify(v,null,2));
function moduleFrom(dir,source){const n=P.join(dir,'scripts/save-cross-tab.cjs'),m=new Module(n,module);m.filename=n;m.paths=Module._nodeModulePaths(P.dirname(n)).concat(module.paths);m._compile(source,n);return m.exports;}
function original(dir){const file=P.join(dir,'scripts/save-cross-tab.cjs'),b=fs.readFileSync(file);A.equal(sha(b),TEST);return b.toString()}
const originalAssert="assert.equal(paid.live.ledger,1);assert.equal(paid.shared.cash,paid.live.cash);assert.equal(paid.shared.bottle,true);";
function insertOne(s,x,y){A.equal(s.split(x).length,2,x);return s.replace(x,y)}
function instrumentOriginal(s){A.ok(s.split('\n')[34].includes(originalAssert));let q=insertOne(s,"'use strict';","'use strict';const q=global.__guardOldFault;");q=insertOne(q,"await hit(a,'ferryPrimary');await hit(a,'ferrySodaQuote');await hit(a,'ferrySodaCarry');","await hit(a,'ferryPrimary');await hit(a,'ferrySodaQuote');await q.arm(a,baseline.live.cash-180);await hit(a,'ferrySodaCarry');");
 q=insertOne(q,'  const paid=await snap(a);','  const paid=await snap(a);q.mark(paid);');
 q=insertOne(q,'  '+originalAssert,'  '+originalAssert+'await q.captureAtPaid(a);');
 q=insertOne(q,' }finally{await c.close()}',' }catch(e){await q.dump(c,e);throw e;}finally{await q.dump(c,null);await c.close()}');
 A.equal(q.split('\n').length,s.split('\n').length);A.ok(q.split('\n')[34].includes(originalAssert));return q}
async function originalNormal(b,dir){await moduleFrom(dir,original(dir))(b,390,844)}
async function oldFault(b,dir,kind,saveDir){
 let dump=null,paid=null,problem=null,atPaid=null;
 global.__guardOldFault={arm:(p,n)=>arm(p,kind,n),mark:p=>{paid=p;},captureAtPaid:async p=>{atPaid={fault:await p.evaluate(()=>window.__guardFault?.status()),storage:await snap(p)};},dump:async(c,e)=>{if(dump)return;const p=c.pages()[0];dump={paid,problem:e?String(e.stack||e):null,fault:await p.evaluate(()=>window.__guardFault?.status()),storage:await snap(p),idb:await idb(p)}}};
 try{await moduleFrom(dir,instrumentOriginal(original(dir)))(b,390,844)}catch(e){problem=String(e.stack||e)}finally{delete global.__guardOldFault;}
 textWrite(saveDir,'original-immediate-result',{kind,paid,problem,dump,atPaid});
 A.ok(problem&&/save-cross-tab.cjs:35:43/.test(problem),'original line35 fault did not reproduce');A.equal(paid.live.cash,29820);A.equal(paid.shared.cash,30000);A.equal(paid.live.ledger,1);A.equal(dump.fault.fired,1);
 return{originalAssertFailureRetained:true,paidLive29820:true,paidShared30000:true};
}
async function contextFor(b,dir,records){const doc=fs.readFileSync(P.join(dir,'index.html'));const c=await b.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});await c.addInitScript(()=>{const draw=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/i.test(k)?null:draw.call(this,k,...a)}});await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==ORIGIN){records.external.push(u.href);return r.abort()}if(u.pathname==='/junsei-simulator/__qa-seed/'||u.pathname==='/__qa-seed/')return r.fulfill({body:'<!doctype html>Isolated fixture',contentType:'text/html'});return r.fulfill({body:doc,contentType:'text/html; charset=utf-8'})});return c;}
function track(p,records){p.on('pageerror',e=>records.errors.push(e.message));p.on('requestfailed',r=>records.failed.push([r.url(),r.failure()?.errorText]))}
async function verifyLegacy(b,dir,kind,out){
 const r={kind,external:[],errors:[],failed:[],controlB:null};const c=await contextFor(b,dir,r);let a,other;
 try{
 a=await c.newPage();track(a,r);await boot(a,true);
 other=await c.newPage();track(other,r);await boot(other);
 await toQuote(a);const before=await snap(a),bb=await snap(other);textWrite(out,'before',{a:before,b:bb});A.equal(before.live.cash,30000);A.equal(bb.live.cash,30000);
 if(kind==='nullBackup')await a.evaluate(k=>localStorage.removeItem(k),bk);
 const pre=await snap(a);const priorBackup=pre.raw.lb,priorRaw=pre.raw.ls;A.ok(priorRaw);if(kind==='olderBackup')A.ok(pre.localBackup&&pre.localBackup.stamp<pre.local.stamp);
 if(kind==='backupInterleave'||kind==='headInterleave'){
  const target=kind==='backupInterleave'?bk:key;
  // Use the second browser tab itself as the controlled competing writer. It
  // writes a previously committed raw, not a fabricated financial amount.
  if(kind==='backupInterleave')A.notEqual(priorBackup,priorRaw,'requires distinguishable prior generation');
  await c.route('**/guard-r2-controlled-B-'+kind,async route=>{
   let done;try{done=await Promise.race([other.evaluate(({target,priorRaw})=>{const previous=localStorage.getItem(target);localStorage.setItem(target,priorRaw);return {ok:localStorage.getItem(target)===priorRaw,before:previous,after:localStorage.getItem(target),when:performance.timeOrigin+performance.now(),page:location.href}}, {target,priorRaw}),new Promise((_,rej)=>setTimeout(()=>rej(Error('second-tab writer timeout')),2500))]);}
   catch(e){done={ok:false,error:String(e.message)}}
   r.controlB=done;await route.fulfill({contentType:'application/json',body:JSON.stringify({ok:done.ok,when:done.when,error:done.error})});
  });
 }
 await arm(a,kind,29820);await hit(a,'ferrySodaCarry');
 const outcome=['throw','noop'].includes(kind)?'reject':['backupInterleave','headInterleave','backupUnreadable','headUnreadable'].includes(kind)?'uncertain':'success';
 await receipt(a).getByText(outcome==='reject'?cancelText:outcome==='uncertain'?uncertainText:payText).waitFor();
 const at=await snap(a),ob=await snap(other),f=await a.evaluate(()=>window.__guardFault.status());textWrite(out,'immediate',{at,ob,f,controlB:r.controlB});
 if(kind!=='nullBackup'&&kind!=='olderBackup')A.equal(f.fired,1);if(kind==='backupUnreadable'||kind==='headUnreadable')A.equal(f.readFault,true);
 if(kind==='backupInterleave'||kind==='headInterleave'){A.equal(r.controlB?.ok,true,'real second tab did not perform controlled write');A.equal(r.controlB.after,priorRaw);A.ok(f.events.some(e=>e.op==='controlled-real-B-storage-write'&&e.ack?.ok));}
 if(outcome==='reject'){
   sameAccount(at.live,30000,false,0);sameAccount(at.local,30000,false,0);sameAccount(at.session,30000,false,0);sameAccount(at.window,30000,false,0);A.equal(at.raw.lb,priorBackup);
   const late=await idb(a);sameAccount(JSON.parse(late.head)?{cash:JSON.parse(late.head).walletYen,bottle:!!JSON.parse(late.head).rpg?.islandLemonSoda,ledger:(JSON.parse(late.head).cashLedger||[]).filter(x=>x.delta===-180).length}:null,30000,false,0);
   A.equal(await a.evaluate(()=>window.__JUN_CORE.canReplaceSave()),true,'clean rejection may retry once');
   await hit(a,'ferrySodaQuote');await hit(a,'ferrySodaCarry');await receipt(a).getByText(payText).waitFor();let retry=await snap(a);sameAccount(retry.live,29820,true,1);sameAccount(retry.local,29820,true,1);textWrite(out,'retry-once',retry);
 } else if(outcome==='uncertain'){
   sameAccount(at.live,30000,false,0);A.equal(await a.evaluate(()=>window.__JUN_CORE.canReplaceSave()),false);A.equal(await a.evaluate(()=>window.__JUN_CORE.persist(true)),false);
   sameAccount(at.local,kind==='headInterleave'?30000:29820,kind!=='headInterleave',kind==='headInterleave'?0:1);
   if(kind==='backupInterleave')A.equal(at.raw.lb,priorRaw);
 } else{
   sameAccount(at.live,29820,true,1);sameAccount(at.local,29820,true,1);
   // Keep exact recovery generations rather than falsely assuming the legacy backup must be current.
   if(kind==='nullBackup'||kind==='olderBackup'){const committed=f.events.find(e=>e.op==='headCommittedAtHook');A.ok(committed);A.equal(committed.backupRaw,priorBackup);A.equal(f.events.filter(e=>e.op==='before'&&e.where==='local'&&e.key===bk&&/persistHousingReplacement/.test(e.stack||'')).length,0,'guard must never write shared backup');}
 }
 await a.waitForTimeout(2700);const late=await idb(a);textWrite(out,'later-idb',late);if(outcome!=='uncertain'){const d=JSON.parse(late.head);A.equal(d.walletYen,29820);A.equal(d.rpg.islandLemonSoda,true);A.equal(d.cashLedger.filter(x=>x.delta===-180).length,1);}await other.close();await a.reload();await loaded(a);const resumed=await snap(a);
 const expected=kind==='headInterleave'?30000:29820;sameAccount(resumed.live,expected,expected===29820,expected===29820?1:0);sameAccount(resumed.local,expected,expected===29820,expected===29820?1:0);textWrite(out,'actual-reload',resumed);
 // The immediate reload was recorded above. Observe the normally settling
 // writer's real four heads and four backup copies in a distinct delayed phase.
 await a.waitForTimeout(2700);
 const mirror=await G.awaitHead(a),again=await snap(a);
 sameAccount(again.live,expected,expected===29820,expected===29820?1:0);
 const heads=[mirror.local,mirror.session,mirror.profile?.latest,mirror.idb.head];
 const backups=[mirror.backup,mirror.sessionBackup,mirror.profile?.backup,mirror.idb.backup];
 A.ok(heads.every(x=>typeof x==='string'&&x===heads[0]),'post-reload all 4 heads exact');
 A.ok(backups.every(x=>typeof x==='string'&&x===backups[0]),'post-reload all 4 prior backups exact');
 const current=JSON.parse(heads[0]);A.equal(current.walletYen,expected);A.equal(!!current.rpg?.islandLemonSoda,expected===29820);A.equal(current.cashLedger.filter(x=>x.delta===-180).length,expected===29820?1:0);
 textWrite(out,'actual-reload-later-eight-mirrors',{snap:again,head:{ls:heads[0],ss:heads[1],window:heads[2],idb:heads[3]},backup:{ls:backups[0],ss:backups[1],window:backups[2],idb:backups[3]},sameHeadRaw:true,sameBackupRaw:true});
 A.deepEqual(r.external,[]);A.deepEqual(r.errors,[]);A.deepEqual(r.failed,[]);return {outcome,expectedAfterReload:expected,actualNativeClicks:true,controlledFault:true,postReloadEightRawExact:true};
 }finally{textWrite(out,'trace',r);await c.close();}
}
async function unavailableSingle(b,dir,out){
 const r={external:[],errors:[],failed:[]},c=await contextFor(b,dir,r);try{
 await c.addInitScript(({key,bk})=>{const o=Storage.prototype,g=o.getItem,s=o.setItem;const hit=(x,k)=>x===localStorage&&(k===key||k===bk);o.getItem=function(k){if(hit(this,k))throw new DOMException('controlled local unavailable','SecurityError');return g.apply(this,arguments)};o.setItem=function(k,v){if(hit(this,k))throw new DOMException('controlled local unavailable','SecurityError');return s.apply(this,arguments)}},{key,bk});
 const p=await c.newPage();track(p,r);await boot(p,true);await toQuote(p);const before=await snap(p);A.equal(before.localAvailable,false);A.equal(before.live.cash,30000);
 await hit(p,'ferrySodaCarry');await receipt(p).getByText(payText).waitFor();const after=await snap(p);A.equal(after.localAvailable,false);sameAccount(after.live,29820,true,1);sameAccount(after.session,29820,true,1);sameAccount(after.window,29820,true,1);textWrite(out,'unavailable-before-after',{before,after});await p.reload();await loaded(p);const got=await snap(p);sameAccount(got.live,29820,true,1);textWrite(out,'unavailable-reload',got);
 // The fault makes local storage deliberately unreadable; the other three
 // real writer mirrors must agree byte-for-byte after their ordinary autosave.
 await p.waitForTimeout(2700);
 let saved,db;for(let t=0;t<20;t++){saved=await snap(p);db=await idb(p);
   if(saved.raw.ss&&saved.raw.ss===saved.raw.w&&saved.raw.ss===db.head&&saved.raw.sb&&saved.raw.sb===saved.raw.wb&&saved.raw.sb===db.backup)break;
   await p.waitForTimeout(200);
 }
 A.equal(saved.localAvailable,false);sameAccount(saved.live,29820,true,1);
 A.ok(saved.raw.ss&&saved.raw.ss===saved.raw.w&&saved.raw.ss===db.head,'offline after reload 3 private heads exact');
 A.ok(saved.raw.sb&&saved.raw.sb===saved.raw.wb&&saved.raw.sb===db.backup,'offline after reload 3 private backups exact');
 const st=JSON.parse(db.head);A.equal(st.walletYen,29820);A.equal(st.rpg.islandLemonSoda,true);A.equal(st.cashLedger.filter(x=>x.delta===-180).length,1);
 textWrite(out,'unavailable-reload-later-three-mirrors',{snap:saved,idb:db,localUnavailable:true,exactPrivateHeads:true,exactPrivateBackups:true});
 A.deepEqual(r.external,[]);A.deepEqual(r.errors,[]);A.deepEqual(r.failed,[]);return{unavailableLegacyFallback:true,actualReload:true,postReloadPrivateThreeRawExact:true};
 }finally{textWrite(out,'trace',r);await c.close();}
}
async function strict(b,dir,out,baseRoot){
 const r={external:[],errors:[],failed:[]},c=await contextFor(b,dir,r);try{const E=require(P.join(baseRoot,'src/jun-finance-lifecycle-engine.js')),W=require(P.join(baseRoot,'src/free-save-gate.js')),F=require(P.join(baseRoot,'src/v5-finance-host.js'));
 const p=await c.newPage();track(p,r);const fixture=N.makeSeed(E,W,F),seed=await N.seed(p,ORIGIN,fixture,W,F,E);textWrite(out,'strict-fixture',seed.proof);
 await boot(p);await toQuote(p);const before=await G.snap(p);textWrite(out,'strict-before',await G.strictSave(p,'strict-before',before,seed.inert));A.equal(before.walletYen,130000);
 await hit(p,'ferrySodaCarry');await receipt(p).getByText(payText).waitFor();const after=await G.snap(p);A.equal(after.walletYen,129820);A.equal(after.rpg.islandLemonSoda,true);A.equal(after.cashLedger.filter(x=>x.delta===-180).length,1);A.deepEqual(E.validate(after),E.validate(before));textWrite(out,'strict-paid',await G.strictSave(p,'strict-paid',after,seed.inert));
 await p.reload();await loaded(p);const resumed=await G.snap(p);A.equal(resumed.walletYen,129820);A.equal(resumed.rpg.islandLemonSoda,true);A.deepEqual(E.validate(resumed),E.validate(before));textWrite(out,'strict-reload',await G.strictSave(p,'strict-reload',resumed,seed.inert));A.deepEqual(r.errors,[]);A.deepEqual(r.failed,[]);A.deepEqual(r.external,[]);return{strictMarkedV5EightMirror3:true,actualReload:true,FXPreserved:true};
 }finally{textWrite(out,'trace',r);await c.close();}
}
module.exports={instrumentOriginal,originalNormal,oldFault,verifyLegacy,unavailableSingle,strict};
