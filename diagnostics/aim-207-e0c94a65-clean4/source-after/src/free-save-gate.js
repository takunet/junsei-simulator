/* Stage-1 FREE writer. Finance is deliberately NOT enabled. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.__JUN_FREE_WRITER_V1=api})(globalThis,function make(financeValidator,physicalValidator,normalValidator){
'use strict';
const MAX=2*1024*1024,VER=5,MARK='freeSaveHeadVersion',EXT='junTradeV1',back='::backup',prefix='__JUN_PROFILES_V1__:';
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const stable=v=>JSON.stringify(v,(_k,x)=>plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
function sameBody(a,b){if(a.kind!=='ok'||b.kind!=='ok')return false;if(a.marked||b.marked)return stable(a.body)===stable(b.body);
 const legacy=x=>{x=JSON.parse(JSON.stringify(x));if(Array.isArray(x.cashLedger)&&!x.cashLedger.length)delete x.cashLedger;const c=x.rpg?.onomichi;if(plain(c)&&Object.keys(c).every(k=>['basket','album','visits'].includes(k))&&Array.isArray(c.basket)&&!c.basket.length&&Array.isArray(c.album)&&!c.album.length&&c.visits===0)delete x.rpg.onomichi;return stable(x)};return legacy(a.body)===legacy(b.body)}
const finite=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const linked=s=>plain(s)&&[EXT,'junTradeLinkV1','junTradeTickWall'].some(k=>own(s,k));
const physicalExt=s=>plain(s)&&plain(s.rpg)&&own(s.rpg,'smartPhysicalV1');
const physicalMark=s=>{try{return s[MARK]===2&&!!physicalValidator&&physicalValidator.head(s)===true}catch{return false}};
const normalExt=s=>plain(s)&&plain(s.rpg)&&own(s.rpg,'aimJunchanV1');
const physicalView=s=>s?.[MARK]===3?{...s,[MARK]:physicalExt(s)?2:1}:s;
const normalMark=s=>{try{return s[MARK]===3&&!!normalValidator&&normalValidator.head(s)===true&&(!physicalExt(s)||physicalMark(physicalView(s)))}catch{return false}};
const marked=s=>s[MARK]===1||physicalMark(s)||normalMark(s);
const validLink=s=>{try{return !!financeValidator&&marked(s)&&financeValidator(s)===true}catch{return false}};
const physicalTransition=(a,b,mode)=>{try{a=physicalView(a);b=physicalView(b);return !physicalExt(a)&&!physicalExt(b)&&a?.[MARK]!==2&&b?.[MARK]!==2||!!physicalValidator&&physicalValidator.transition(a,b,mode?.physicalMode??mode)===true}catch{return false}};
const normalTransition=(a,b,mode)=>{try{return !normalExt(a)&&!normalExt(b)&&a?.[MARK]!==3&&b?.[MARK]!==3||!!normalValidator&&normalValidator.transition(a,b,mode)===true}catch{return false}};
const protectedRoot=s=>plain(s)&&(Number(s.version)>VER||(linked(s)&&!validLink(s))||(own(s,MARK)&&!marked(s))||(physicalExt(s)&&s[MARK]!==2&&s[MARK]!==3)||(normalExt(s)&&s[MARK]!==3));
function inspect(raw,present=raw!==null&&raw!==undefined){
 if(!present)return {kind:'missing'};
 if(typeof raw!=='string'||!raw||raw.length>MAX)return {kind:'broken'};
 try{const s=JSON.parse(raw);if(protectedRoot(s))return {kind:'protected'};if(!plain(s)||s.gameMode!=='free'||!own(s,'day')||(!own(s,'walletYen')&&!own(s,'balls')&&!own(s,'totalSpins')))return {kind:'broken'};
 if(own(s,MARK)&&(!finite(s.version,VER,VER)||!finite(s.lastSavedAt,1,Number.MAX_SAFE_INTEGER)||!finite(s.day,1,1000000)||!finite(s.walletYen,0,1e12)||!finite(s.lifeSavings,0,1e12)))return {kind:'broken'};
 const stamp=Number(s.lastSavedAt??0);if(!finite(stamp,0,Number.MAX_SAFE_INTEGER))return {kind:'broken'};return {kind:'ok',stamp,body:s,raw,marked:marked(s)}}
 catch{return {kind:'broken'}}}
// Keep the authoritative game+finance head V5. An older game already refuses writes
// if its backup has a future version; the envelope retains the exact previous V5 text.
const GUARD='junsei:linked-free:previous-v5:1';
function packPrevious(raw){return JSON.stringify({version:6,format:GUARD,previousFreeV5:raw})}
function unpackBackup(raw){if(typeof raw!=='string'||raw.length>MAX)return null;try{const x=JSON.parse(raw);if(!plain(x)||x.format!==GUARD||x.version!==6||Object.keys(x).length!==3||!own(x,'previousFreeV5'))return null;const prior=x.previousFreeV5;if(prior!==null&&(typeof prior!=='string'||inspect(prior,true).kind!=='ok'))return null;return {prior}}catch{return null}}
const backupInfo=(raw,present)=>{const u=unpackBackup(raw);return u?inspect(u.prior,u.prior!==null):inspect(raw,present)};
function get(storage,key){try{const raw=storage.getItem(key);return {available:true,present:raw!==null,raw}}catch{return {available:false,present:false,raw:undefined}}}
function fromProfiles(win){try{if(!win.name.startsWith(prefix))return [];const p=JSON.parse(win.name.slice(prefix.length)),f=p.free;if(!f)return [];return ['latest','backup'].filter(k=>own(f,k)).map(k=>({source:'window.'+k,present:true,raw:f[k]}))}catch{return []}}
function storageRecords(win,key){const rows=[];for(const [prop,tag] of [['localStorage','local'],['sessionStorage','session']])try{for(const suffix of ['',back]){const x=get(win[prop],key+suffix);rows.push({...x,source:tag+suffix})}}catch{}return rows.concat(fromProfiles(win))}
function readIDB(win,key,allowed=()=>true,track=null){return new Promise(resolve=>{
 let finished=false,pendingTx=null;const timer=win.setTimeout(()=>{try{pendingTx?.abort()}catch{}unavailable()},3000);const done=x=>{if(!finished){finished=true;clearTimeout(timer);resolve(x)}},unavailable=()=>done({available:false,rows:[]});
 try{if(!allowed()||!win.indexedDB)return unavailable();const q=win.indexedDB.open('JunchanAutoSaveDB',1);
  q.onupgradeneeded=()=>{pendingTx=q.transaction;if(finished||!allowed()||(track&&!track(q.transaction))){try{q.transaction?.abort()}catch{}return unavailable()}if(!q.result.objectStoreNames.contains('saves'))q.result.createObjectStore('saves')};
  q.onerror=q.onblocked=unavailable;
  q.onsuccess=()=>{const db=q.result;if(finished||!allowed()){db.close();return unavailable()}let tx;try{
   tx=db.transaction('saves','readonly');pendingTx=tx;if(track&&!track(tx)){db.close();return unavailable()}
   const store=tx.objectStore('saves'),rows=[];for(const suffix of ['',back]){const req=store.openCursor(win.IDBKeyRange.only(key+suffix));req.onsuccess=()=>rows.push({source:'IDB'+suffix,present:!!req.result,raw:req.result?.value})}
   tx.oncomplete=()=>{db.close();if(allowed()&&rows.length===2&&new Set(rows.map(r=>r.source)).size===2)done({available:true,rows});else unavailable()};tx.onabort=()=>{db.close();unavailable()};tx.onerror=()=>{try{tx.abort()}catch{}};
  }catch{db.close();unavailable()}}
 }catch{unavailable()}
})}
function plan(rows,strict,dbUnconfirmed=false){const data=rows.map(row=>{const u=/backup$/.test(row.source)?unpackBackup(row.raw):null;return u?{...row,raw:u.prior,guard:true,info:inspect(u.prior,u.prior!==null)}:{...row,info:inspect(row.raw,row.present)}}),head=data.find(x=>x.source==='local'),good=data.filter(x=>x.info.kind==='ok').sort((a,b)=>b.info.stamp-a.info.stamp),bad=data.filter(x=>x.info.kind==='broken'),marked=good.some(x=>x.info.marked);
 const mentionsProtected=x=>typeof x.raw==='string'&&(/"junTradeV1"|"junTradeLinkV1"|"junTradeTickWall"|"freeSaveHeadVersion"|"smartPhysicalV1"|"aimJunchanV1"/.test(x.raw));
 if(data.some(x=>x.info.kind==='protected')||bad.some(mentionsProtected))return {ok:false,why:'金融または新形式の保存を保護中'};
 if(data.some(r=>r.guard)&&!(strict&&head?.info.marked))return {ok:false,why:'金融保護中の直前V5があります。再読み込みまたは書き出しで復旧してください'};
 if(!strict&&marked)return {ok:false,why:'確定済み共有保存を旧書込方式で変更できません'};
 if(dbUnconfirmed&&(!head?.present||marked))return {ok:false,why:'保存先の状態を確認できません。再読み込みしてください'};
 if(strict&&!head?.available)return {ok:false,why:'共有保存が利用できません'};
 if(bad.length){if(marked||!good.length||bad.some(x=>x.raw!==undefined&&x.raw!==null&&typeof x.raw!=='string'))return {ok:false,why:'破損した保存を保護中。復旧操作が必要です'};
  const recover=bad.map(x=>({source:x.source,valuePresent:x.raw!==undefined,raw:x.raw===undefined?null:x.raw}));return {ok:true,legacy:true,preserve:recover}}
 if(!strict||dbUnconfirmed)return {ok:true,legacy:true};
 if(marked&&!head.info.marked&&head.present)return {ok:false,why:'共有保存の旧形式への差し戻しを保護中'};
 if(marked&&!head.present&&good[0]?.info.marked!==true)return {ok:false,why:'正規保存より新しい旧形式候補を保護中'};
 if(head.info.kind==='ok'&&head.info.marked){if(good.some(x=>x.info.stamp>head.info.stamp||x.info.stamp===head.info.stamp&&!sameBody(x.info,head.info)))return {ok:false,why:'共有保存より新しい復旧候補を保護中'};return {ok:true,raw:head.raw,head:head.raw}}
 if(good.length&&good.some(x=>x.info.stamp===good[0].info.stamp&&!sameBody(x.info,good[0].info)))return {ok:false,why:'同時保存の異なる候補を保護中'};
 return {ok:true,raw:good[0]?.raw??null,head:head.present?head.raw:null}}
function preserveLegacy(win,key,rows){if(!rows?.length)return true;try{const s=win.localStorage,k=key+'::legacy-recovery-v1',raw=JSON.stringify({version:1,records:rows}),old=s.getItem(k);if(old!==null)return old===raw;s.setItem(k,raw);return s.getItem(k)===raw}catch{return false}}
function createGate(win,key,head,initialRaw,options={}){
 let alive=true,reason='',seq=0,release=options.release||(()=>{}),pending=new Set(),last=head,beforeLeave=null,onFreeze=null,suspendRequested=false,released=false;
 const read=k=>{try{return get(win.localStorage,k)}catch{return {available:false,raw:undefined}}};
 let lastBackup=read(key+back).raw;
 if(own(options,'initialBackup'))lastBackup=options.initialBackup;
 const stop=why=>{if(!alive)return;alive=false;reason=why;for(const t of pending)try{t.abort()}catch{}try{onFreeze?.()}catch{}if(options.onStop)options.onStop(why)};
 const releaseWhenTerminal=()=>{if(suspendRequested&&!pending.size&&!released){released=true;release()}};
 const track=t=>{
  if(!alive||!same()||(options.trackLease&&!options.trackLease(t))){try{t?.abort()}catch{}return false}
  if(pending.has(t))return true;
  pending.add(t);const done=()=>{pending.delete(t);releaseWhenTerminal()};
  t.addEventListener('complete',done,{once:true});t.addEventListener('abort',done,{once:true});return true;
 };
 const exact=(k,raw)=>{const r=read(k);return r.available&&r.raw===raw};
 const same=()=>{if(!alive)return false;if(!exact(key,last)||!exact(key+back,lastBackup)){stop('別の共有保存またはバックアップを検出しました。再読み込みしてください');return false}return true};
 const gate={strict:true,initialRaw,
  get reason(){return reason},get alive(){return alive},get head(){return last},get backup(){return lastBackup},get revision(){return seq},get canTrade(){return alive&&!!financeValidator&&options.finance===true},get canPhysical(){return alive&&!!physicalValidator&&options.physical===true},get canNormalSlot(){return alive&&!!normalValidator&&options.normalSlot===true},
  canWrite:()=>same(),trackIDB:track,bindBeforeLeave:fn=>{beforeLeave=fn},bindOnStop:fn=>{onFreeze=fn},flushBeforeLeave:()=>{if(same())beforeLeave?.()},
  observe:e=>{try{if(e.isTrusted!==false&&e.storageArea===win.localStorage&&(e.key===null||e.key===key||e.key===key+back))stop('別の画面で共有保存が更新されました。再読み込みしてください')}catch{stop('共有保存の確定結果を再読み込みしてください')}},
  commit:(raw,mode)=>{if(!same())return false;const n=inspect(raw,true),o=inspect(last),old=read(key+back);
   if(n.kind!=='ok'||!n.marked||!physicalTransition(o.kind==='ok'?o.body:null,n.body,mode)||!normalTransition(o.kind==='ok'?o.body:null,n.body,mode)||(normalExt(n.body)&&!gate.canNormalSlot)||(linked(n.body)&&!gate.canTrade)||!finite(n.stamp,1,Number.MAX_SAFE_INTEGER)||o.kind==='ok'&&n.stamp<=o.stamp||!old.available||!['ok','missing'].includes(backupInfo(old.raw,old.present).kind))return false;
   // The lifetime exclusive lease covers all cooperating app writers. Keep the
   // selected committed recovery candidate on first ordinary migration.
   const prev=seq===0&&!o.marked&&typeof initialRaw==='string'?initialRaw:last;
   const previous=prev===null?null:packPrevious(prev);
   if(previous!==null&&(previous.length>MAX||packPrevious(raw).length>MAX))return false;
   // On the ordinary unmarked -> marked transition, commit the authoritative
   // head before the guarded backup. A failed first head write must not leave
   // a V6 envelope over an unmarked head (which could also denote a finance
   // rollback). Existing marked/financial commits retain backup-first order.
   const firstOrdinary=!o.marked&&n.body[MARK]===1&&!linked(n.body);
   const writeBackup=expectedHead=>{
    if(previous===null)return true;
    if(!exact(key,expectedHead)||!exact(key+back,lastBackup))return false;
    try{win.localStorage.setItem(key+back,previous)}catch{}
    if(!exact(key+back,previous)||!exact(key,expectedHead))return false;
    lastBackup=previous;return true;
   };
   if(!firstOrdinary&&!writeBackup(last)){stop('バックアップの確定結果を再読み込みしてください');return false}
   if(!same())return false;
   try{win.localStorage.setItem(key,raw)}catch{}
   // No compensating shared write: even an unexpected direct/old writer's
   // head or backup must never be overwritten by an uncertain rollback.
   if(!exact(key,raw)||!exact(key+back,lastBackup)){stop('共有保存の確定結果を再読み込みしてください');return false}
   if(firstOrdinary&&!writeBackup(raw)){stop('バックアップの確定結果を再読み込みしてください');return false}
   if(!exact(key,raw)||!exact(key+back,lastBackup)){stop('共有保存の確定結果を再読み込みしてください');return false}
   last=raw;seq++;
   if(options.mirror)try{options.mirror({gate,raw,previous,track})}catch{}
   return same()},
  current:raw=>same()&&last===raw,
  receiptCurrent:(raw,backup,revision)=>same()&&last===raw&&lastBackup===backup&&seq===revision,
  stop,suspend:()=>{suspendRequested=true;stop('画面を再読み込みして再開してください');releaseWhenTerminal()}
 };return Object.freeze(gate)}
function readLegacyProtection(win,key){return storageRecords(win,key).some(x=>(inspect(x.raw,x.present).kind==='protected'||inspect(x.raw,x.present).marked))}
function mirrors(win,key,{gate,raw,previous,track}){
 const safe=(s,k)=>{const t=get(s,k);return t.available&&['ok','missing'].includes((k===key+back?backupInfo:inspect)(t.raw,t.present).kind)};
 try{const s=win.sessionStorage;if(gate.current(raw)&&safe(s,key)&&safe(s,key+back)){if(previous!==null)s.setItem(key+back,previous);s.setItem(key,raw)}}catch{}
 try{let p={story:{},free:{}};if(win.name.startsWith(prefix)){const obj=JSON.parse(win.name.slice(prefix.length));if(!plain(obj)||!plain(obj.free)||!plain(obj.story))throw Error('profile');p=obj}else if(win.name.startsWith('__JUN_SAVE__:'))p.story.latest=win.name.slice('__JUN_SAVE__:'.length);else if(win.name.startsWith('__JUN_SAVE_BACKUP__:'))p.story.backup=win.name.slice('__JUN_SAVE_BACKUP__:'.length);else if(win.name)throw Error('profile');
 if(gate.current(raw)&&['latest','backup'].every(k=>!own(p.free,k)||['ok','missing'].includes((k==='backup'?backupInfo:inspect)(p.free[k],true).kind))){if(previous!==null)p.free.backup=previous;p.free.latest=raw;win.name=prefix+JSON.stringify(p)}}catch{}
 // IndexedDB is only a secondary mirror on this strict shared-LS path.
 // Its asynchronous callbacks can throw after the surrounding open() try
 // has returned. Stop/abort this mirror alone; do not undo a committed head
 // or change the authoritative receipt/lease-terminal contract.
 try{
  if(!win.indexedDB||!gate.current(raw))return;
  const q=win.indexedDB.open('JunchanAutoSaveDB',1);
  q.onupgradeneeded=()=>{
   try{
    if(!gate.current(raw)||!q.transaction||!track(q.transaction)){try{q.transaction?.abort()}catch{}return}
    if(!q.result.objectStoreNames.contains('saves'))q.result.createObjectStore('saves');
   }catch(_){try{q.transaction?.abort()}catch{}}
  };
  q.onsuccess=()=>{
   let db,tx;
   const close=()=>{try{db?.close()}catch{}};
   const abort=()=>{try{tx?.abort()}catch{}close()};
   try{
    db=q.result;if(!gate.current(raw)){close();return}
    tx=db.transaction('saves','readwrite');
    if(!track(tx)){close();return}
    tx.addEventListener('complete',close);tx.addEventListener('abort',close);tx.addEventListener('error',close);
    const store=tx.objectStore('saves'),rs=[store.openCursor(win.IDBKeyRange.only(key)),store.openCursor(win.IDBKeyRange.only(key+back))];let read=0;
    function stage(){
     if(++read!==2)return;
     try{
      if(!gate.current(raw)||rs.some((r,i)=>!['ok','missing'].includes((i?backupInfo:inspect)(r.result?.value,!!r.result).kind))){abort();return}
      const h=inspect(rs[0].result?.value,!!rs[0].result);
      if(h.kind==='ok'&&(h.stamp>inspect(raw,true).stamp||h.stamp===inspect(raw,true).stamp&&!sameBody(h,inspect(raw,true)))){abort();return}
      if(previous!==null)store.put(previous,key+back);store.put(raw,key);
     }catch(_){abort()}
    }
    rs.forEach(r=>r.onsuccess=stage);
   }catch(_){abort()}
  };
 }catch{}
}
function slotsProtected(raw,strict=false){if(raw===null)return false;try{const x=JSON.parse(raw);if(!plain(x)||x.version!==1||!Array.isArray(x.slots)||x.slots.length!==3)return strict||Number(x?.version)>1;return x.slots.some(e=>e!==null&&(!plain(e)||protectedRoot(e.data)||strict&&inspect(JSON.stringify(e.data),true).kind!=='ok'))}catch{return strict}}
function slotsAllowed(win,key,strict){try{const s=win.localStorage;return !slotsProtected(s.getItem(key),strict)&&!slotsProtected(s.getItem(key+back),strict)}catch{return false}}
function blockedPage(win,why,hasFinance=false,records=[],spectator=null){const d=win.document,wrap=d.createElement('div');wrap.id='junFreeSaveBlocked';wrap.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#101d28;color:#e5eded;display:grid;place-content:center;padding:24px;font:16px/1.65 system-ui';const h=d.createElement('h2');h.textContent=why;const p=d.createElement('p');p.textContent=why.includes('確定結果')||why.includes('保存結果')?'共有保存の実際の確定状態を再読み込みして確認するまでは操作できません。':'この画面から追加保存は行いません。他のタブを閉じてから再読み込みできます。';const b=d.createElement('button');b.textContent=spectator?'操作を引き継ぐ（再読み込み）':'再読み込み';b.style.cssText='padding:12px;font:inherit';b.onclick=()=>win.location.reload();wrap.append(h,p);if(spectator){const snapshot=d.createElement('p');snapshot.id='junFreeReadOnlySnapshot';snapshot.textContent=spectator;wrap.append(snapshot)}wrap.append(b);if(hasFinance){const exportBtn=d.createElement('button');exportBtn.textContent='共有保存の原文をエクスポート';exportBtn.onclick=()=>{const x=records.length?records.filter(r=>r.present):storageRecords(win,'junchan_gamble_rpg_v7::free_life_v1').filter(r=>r.present);if(!x.length)return;const body=JSON.stringify({format:'junsei-protected-raw-v1',records:x.map(r=>({source:r.source,present:r.present,valuePresent:r.raw!==undefined,raw:r.raw===undefined?null:r.raw}))});const href=win.URL.createObjectURL(new Blob([body],{type:'application/json'}));const a=d.createElement('a');a.href=href;a.download='junsei-free-protected.json';a.click();win.setTimeout(()=>win.URL.revokeObjectURL(href),1000)};wrap.append(exportBtn);const prev=records.filter(r=>r.present&&/backup$/.test(r.source)).map(r=>unpackBackup(r.raw)?.prior).find(r=>typeof r==='string');if(prev){const b=d.createElement('button');b.textContent='直前の自由生活V5を書き出す';b.onclick=()=>{const href=win.URL.createObjectURL(new Blob([prev],{type:'application/json'}));const a=d.createElement('a');a.href=href;a.download='junsei-previous-free-v5.json';a.click();win.setTimeout(()=>win.URL.revokeObjectURL(href),1000)};wrap.append(b)}}for(const node of Array.from(d.body.children))node.inert=true;d.body.append(wrap);for(const type of ['keydown','keyup','pointerdown','pointerup','click','input','change'])win.addEventListener(type,e=>{if(!wrap.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}else if(type==='keydown'||type==='keyup')e.stopImmediatePropagation()},{capture:true});b.focus();return wrap}
function bootstrap(win,key,boot){
 // No game script, timers, bridges or mutable UI exist before admission.
 const d=win.document,old=Array.from(d.body.children).map(node=>[node,node.inert]);
 const loading=d.createElement('div');loading.id='junFreeSaveAdmission';loading.setAttribute('role','status');loading.textContent='自由生活の保存を確認しています…';
 loading.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#101d28;color:#e5eded;display:grid;place-content:center;font:16px system-ui';
 old.forEach(([node])=>{node.inert=true});d.body.append(loading);
 let finished=false;const finish=restore=>{if(finished)return;finished=true;loading.remove();if(restore)old.forEach(([node,inert])=>{node.inert=inert})};
 return afterAdmission(win,key,boot,finish).catch(()=>{finish(false);if(!d.getElementById('junFreeSaveBlocked'))blockedPage(win,'保存候補を確認できません。再読み込みしてください',true,storageRecords(win,key))});
}
async function afterAdmission(win,key,boot,finish){
 const local=()=>storageRecords(win,key),dbExists=()=>{try{return !!win.indexedDB}catch{return true}};
 const state=async strict=>{const db=await readIDB(win,key,()=>alive&&!!lease&&!faulted,trackLeaseTxn),records=local().concat(db.rows);return {db,records,d:plan(records,strict,dbExists()&&!db.available)}};
 const localState=()=>{const rows=local();return ['local','local'+back].map(k=>rows.find(r=>r.source===k))};
 const localAbsent=()=>localState().every(r=>!r?.available);
 const localReady=()=>localState().every(r=>r?.available);
 // Partial key denial is not a private-storage environment. Include every
 // direct shared local persistence key used by the Free build.
 const sharedKeys=[key,key+back,'junsei_manual_save_slots_v1::free_life','junsei_manual_save_slots_v1::free_life'+back,key+'::legacy-recovery-v1','junsei_local_diagnostics_v1','jun_guide_seen','om.harborPin.best.v1'];
 const allSharedAbsent=()=>sharedKeys.every(k=>{try{return !get(win.localStorage,k).available}catch{return true}});
 const privateAccess=rows=>{
  const s=['session','session'+back].map(k=>rows.find(r=>r.source===k)?.available===true);
  let partial=s[0]!==s[1],winAvailable=false;
  try{const name=win.name;if(typeof name!=='string')partial=true;else if(name.startsWith(prefix)){
   const obj=JSON.parse(name.slice(prefix.length));
   if(!plain(obj)||['free','story'].some(k=>own(obj,k)&&(!plain(obj[k])||['latest','backup'].some(n=>own(obj[k],n)&&(typeof obj[k][n]!=='string'||obj[k][n].length>MAX)))))partial=true;
   else winAvailable=true;
  }else if(!name||name.startsWith('__JUN_SAVE__:')||name.startsWith('__JUN_SAVE_BACKUP__:'))winAvailable=true;
  else partial=true;
  }catch{try{if(typeof win.name==='string')partial=true}catch{}}
  return {partial,available:s.every(Boolean)||winAvailable};
 };


 let locks;try{locks=win.navigator.locks}catch{}
 const name='junsei.free.save.v1:'+key;
 let alive=true,lease=null,gate=null,faulted=false,offline=false,offlinePrivate=false,offlineBeforeLeave=null,offlineOnStop=null;
 const leaseTransactions=new Map();
 function trackLeaseTxn(tx){
  if(!tx||!alive||!lease||faulted){try{tx?.abort()}catch{}return false}
  if(leaseTransactions.has(tx))return true;
  let terminal;const donePromise=new Promise(r=>terminal=r);leaseTransactions.set(tx,donePromise);
  const done=()=>{if(leaseTransactions.delete(tx))terminal()};
  for(const e of ['complete','abort'])tx.addEventListener(e,done,{once:true});return true
 }
 function abortLeaseTransactions(){for(const tx of leaseTransactions.keys())try{tx.abort()}catch{}}
 function drainLeaseTransactions(){
  if(!leaseTransactions.size)return Promise.resolve(true);
  const waiting=[...leaseTransactions.values()];
  return new Promise(resolve=>{let finished=false;const timer=win.setTimeout(()=>{finished=true;resolve(false)},3000);
   Promise.all(waiting).then(()=>{if(!finished){finished=true;clearTimeout(timer);resolve(leaseTransactions.size===0)}})
  });
 }

 const blocked=(why,records,spectator)=>{if(!faulted&&alive){faulted=true;abortLeaseTransactions();if(offline)try{offlineOnStop?.()}catch{}finish(false);blockedPage(win,why,!!records,records||[],spectator)}};
 function spectate(){
  const row=local().find(x=>x.source==='local'),info=inspect(row?.raw,row?.present);
  const snap=info.kind==='ok'?'閲覧のみ · 保存時点 DAY '+info.body.day+(Number.isFinite(info.body.walletYen)?' ／ 財布 ¥'+info.body.walletYen.toLocaleString('ja-JP'):''):'閲覧のみ · 現在の保存を確認できません';
  blocked('別のタブで自由生活をプレイ中',null,snap);
 }
 function claim(){return new Promise((yes,no)=>{let done;try{done=locks.request(name,{mode:'exclusive',ifAvailable:true},lock=>{if(!lock){yes(null);return}let release;const hold=new Promise(r=>release=r);yes({end:()=>{release();return done}});return hold});done.catch(no)}catch(e){no(e)}})}
 const leave=async()=>{
  const l=lease;if(!l)return true;
  abortLeaseTransactions();
  // abort() can throw once committing; an error event is not terminal.
  // Hold the lease rather than permit another live page to become owner
  // while the actual transaction has not finished. UA document disposal
  // may release it independently; admission still reads the actual IDB.
  if(!await drainLeaseTransactions())return false;
  if(lease===l){lease=null;await l.end()}return true;
 };
 win.addEventListener('pagehide',()=>{try{if(gate)gate.flushBeforeLeave();else if(offline&&!faulted)offlineBeforeLeave?.()}finally{alive=false;abortLeaseTransactions();if(gate)gate.suspend();void leave()}},{once:true});
 win.addEventListener('pageshow',e=>{if(e.persisted)win.location.reload()});
 win.addEventListener('storage',e=>{if(gate)gate.observe(e);else if(offline&&(!allSharedAbsent()||(offlinePrivate&&dbExists())))blocked('共有保存が利用可能になりました。再読み込みしてください',local())});
 async function legacyOffline(){
  const privateOnly=!lease;
  // No lease means absolutely no shared IndexedDB read/transaction, even
  // if its first open would fail. Only a structurally missing API is private.
  if(!allSharedAbsent()||(privateOnly&&dbExists())){blocked('共有保存の排他を確認できません。再読み込みしてください',local());await leave();return}
  const records=privateOnly?local():null;
  const v=privateOnly?{records,d:plan(records,false,false)}:await state(false);
  if(!alive)return;
  if(!allSharedAbsent()||!v.d.ok||(privateOnly&&dbExists())){blocked(v.d.why||'共有保存の排他を確認できません。再読み込みしてください',v.records);await leave();return}
  // Only genuine localStorage inaccessibility keeps the previous private/IDB
  // fallback. Never silently downgrade an accessible shared profile.
  if(v.d.preserve?.length){blocked('破損した保存を保護中。復旧操作が必要です',v.records);await leave();return}
  // plan(false) keeps the legacy private contract, but admission must
  // select one complete candidate across every available mirror first.
  const good=v.records.map(r=>/backup$/.test(r.source)?backupInfo(r.raw,r.present):inspect(r.raw,r.present)).filter(x=>x.kind==='ok'&&!x.marked).sort((a,b)=>b.stamp-a.stamp);
  if(good.length&&good.some(x=>x.stamp===good[0].stamp&&!sameBody(x,good[0]))){blocked('同時保存の異なる候補を保護中。再読み込みしてください',v.records);await leave();return}
  const initialRaw=good[0]?.raw??null,idbShared=!privateOnly&&v.db?.available===true;
  const access=privateAccess(v.records);if(access.partial||(!idbShared&&!access.available)){blocked('保存候補の一部を確認できません。再読み込みしてください',v.records);await leave();return}
  const idbValue=source=>{const row=v.records.find(r=>r.source===source);return row?.present?row.raw:null};
  const idbSnapshot=idbShared?Object.freeze({head:idbValue('IDB'),backup:idbValue('IDB'+back)}):null;
  offline=true;offlinePrivate=!idbShared;
  const badge=win.document.createElement('div');badge.id='junFreeOfflineSave';badge.setAttribute('role','status');badge.textContent=privateOnly?'単独保存モード：このタブ内のみ（共有保存・手動スロット不可）':'単独保存モード：共有localStorageは利用できません';
  badge.style.cssText='position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:100000;background:#3f2b16;color:#fff;padding:4px 10px;font:12px system-ui;pointer-events:none';
  const view=Object.freeze({strict:false,offline:true,privateOnly,initialRaw,idbShared,idbSnapshot,canTrade:false,canPhysical:false,canNormalSlot:false,get alive(){return alive&&!faulted},
   canWrite:()=>{if(!alive||faulted)return false;const access=privateAccess(local());if(!allSharedAbsent()||(dbExists()!==idbShared)||access.partial||(!idbShared&&!access.available)||readLegacyProtection(win,key)){blocked('共有保存が変更されました。再読み込みしてください',local());return false}return true},
   bindBeforeLeave:fn=>{offlineBeforeLeave=fn},bindOnStop:fn=>{offlineOnStop=fn},trackIDB:tx=>{if(privateOnly||!idbShared){try{tx?.abort()}catch{}return false}return trackLeaseTxn(tx)},stop:why=>blocked(why,local()),slotsAllowed:k=>!privateOnly&&slotsAllowed(win,k,false)});
  finish(true);boot(view);win.document.body.append(badge);
 }
 if(!locks?.request){if(localAbsent())return legacyOffline();blocked('安全な共有保存のロックを利用できません。再読み込みしてください',local());return}
 try{lease=await claim()}catch{if(localAbsent())return legacyOffline();blocked('安全な共有保存のロックを利用できません。再読み込みしてください',local());return}
 if(!alive){await leave();return}
 if(!lease){spectate();return}
 if(localAbsent())return legacyOffline();
 if(!localReady()){blocked('共有保存の一部を確認できません。再読み込みしてください',local());await leave();return}
 let v;try{v=await state(true)}catch{blocked('保存候補を確認できません。再読み込みしてください',local());await leave();return}
 if(!alive)return;
 if(!v.d.ok||v.d.legacy||!localReady()){blocked(v.d.why||'保存候補の復旧が必要です。再読み込みまたは書き出しで確認してください',v.records);await leave();return}
 const backup=v.records.find(r=>r.source==='local'+back);
 let h,bb;try{h=get(win.localStorage,key);bb=get(win.localStorage,key+back)}catch{blocked('共有保存が利用できません。再読み込みしてください',v.records);await leave();return}
 if(!h.available||!backup?.available||!bb.available||h.raw!==v.d.head||bb.raw!==backup.raw){blocked('共有保存が変わりました。再読み込みしてください',v.records);await leave();return}
 gate=createGate(win,key,v.d.head,v.d.raw,{initialBackup:backup.raw,trackLease:trackLeaseTxn,finance:!!financeValidator&&(!dbExists()||v.db.available),physical:!!physicalValidator&&v.db.available,normalSlot:!!normalValidator&&v.db.available,release:()=>{},mirror:x=>mirrors(win,key,x),onStop:why=>blocked(why,local())});
 if(!gate.canWrite())return;
 // The core normalizes old V5 using its original reader, then commits the
 // existing ordinary marker before exposing any interactive gameplay.
 finish(true);try{boot(gate)}catch{gate.stop('保存状態の画面反映を確認できません。再読み込みしてください')}
}
return Object.freeze({inspect,plan,createGate,bootstrap,slotsAllowed,slotsProtected,protectedRoot,hasFinancialRecord:linked,withFinance:validator=>{if(typeof validator!=='function')throw Error('validator');return make(validator,physicalValidator,normalValidator)},withPhysical:validator=>{if(typeof validator?.head!=='function'||typeof validator?.transition!=='function')throw Error('validator');return make(financeValidator,validator,normalValidator)},withNormalSlot:validator=>{if(typeof validator?.head!=='function'||typeof validator?.transition!=='function')throw Error('validator');return make(financeValidator,physicalValidator,validator)},mirrors,readIDB,preserveLegacy})
});

