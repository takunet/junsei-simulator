/* Stage-1 FREE writer. Finance is deliberately NOT enabled. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.__JUN_FREE_WRITER_V1=api})(globalThis,function make(financeValidator){
'use strict';
const MAX=2*1024*1024,VER=5,MARK='freeSaveHeadVersion',EXT='junTradeV1',back='::backup',prefix='__JUN_PROFILES_V1__:';
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const stable=v=>JSON.stringify(v,(_k,x)=>plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
function sameBody(a,b){if(a.kind!=='ok'||b.kind!=='ok')return false;if(a.marked||b.marked)return stable(a.body)===stable(b.body);
 const legacy=x=>{x=JSON.parse(JSON.stringify(x));if(Array.isArray(x.cashLedger)&&!x.cashLedger.length)delete x.cashLedger;const c=x.rpg?.onomichi;if(plain(c)&&Object.keys(c).every(k=>['basket','album','visits'].includes(k))&&Array.isArray(c.basket)&&!c.basket.length&&Array.isArray(c.album)&&!c.album.length&&c.visits===0)delete x.rpg.onomichi;return stable(x)};return legacy(a.body)===legacy(b.body)}
const finite=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const linked=s=>plain(s)&&[EXT,'junTradeLinkV1','junTradeTickWall'].some(k=>own(s,k));
const validLink=s=>{try{return !!financeValidator&&s[MARK]===1&&financeValidator(s)===true}catch{return false}};
const protectedRoot=s=>plain(s)&&(Number(s.version)>VER||(linked(s)&&!validLink(s))||(own(s,MARK)&&s[MARK]!==1));
function inspect(raw,present=raw!==null&&raw!==undefined){
 if(!present)return {kind:'missing'};
 if(typeof raw!=='string'||!raw||raw.length>MAX)return {kind:'broken'};
 try{const s=JSON.parse(raw);if(protectedRoot(s))return {kind:'protected'};if(!plain(s)||s.gameMode!=='free'||!own(s,'day')||(!own(s,'walletYen')&&!own(s,'balls')&&!own(s,'totalSpins')))return {kind:'broken'};
 if(own(s,MARK)&&(!finite(s.version,VER,VER)||!finite(s.lastSavedAt,1,Number.MAX_SAFE_INTEGER)||!finite(s.day,1,1000000)||!finite(s.walletYen,0,1e12)||!finite(s.lifeSavings,0,1e12)))return {kind:'broken'};
 const stamp=Number(s.lastSavedAt??0);if(!finite(stamp,0,Number.MAX_SAFE_INTEGER))return {kind:'broken'};return {kind:'ok',stamp,body:s,raw,marked:s[MARK]===1}}
 catch{return {kind:'broken'}}}
function get(storage,key){try{const raw=storage.getItem(key);return {available:true,present:raw!==null,raw}}catch{return {available:false,present:false,raw:undefined}}}
function fromProfiles(win){try{if(!win.name.startsWith(prefix))return [];const p=JSON.parse(win.name.slice(prefix.length)),f=p.free;if(!f)return [];return ['latest','backup'].filter(k=>own(f,k)).map(k=>({source:'window.'+k,present:true,raw:f[k]}))}catch{return []}}
function storageRecords(win,key){const rows=[];for(const [prop,tag] of [['localStorage','local'],['sessionStorage','session']])try{for(const suffix of ['',back]){const x=get(win[prop],key+suffix);rows.push({...x,source:tag+suffix})}}catch{}return rows.concat(fromProfiles(win))}
function readIDB(win,key){return new Promise(resolve=>{try{if(!win.indexedDB)return resolve({available:false,rows:[]});const q=win.indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('saves'))q.result.createObjectStore('saves')};q.onerror=q.onblocked=()=>resolve({available:false,rows:[]});q.onsuccess=()=>{const db=q.result;let tx;try{tx=db.transaction('saves','readonly');const store=tx.objectStore('saves'),rows=[];for(const suffix of ['',back]){const req=store.openCursor(win.IDBKeyRange.only(key+suffix));req.onsuccess=()=>rows.push({source:'IDB'+suffix,present:!!req.result,raw:req.result?.value})}tx.oncomplete=()=>{db.close();resolve({available:true,rows})};tx.onerror=tx.onabort=()=>{db.close();resolve({available:false,rows:[]})}}catch{db.close();resolve({available:false,rows:[]})}}}catch{resolve({available:false,rows:[]})}})}
function plan(rows,strict,dbUnconfirmed=false){const data=rows.map(row=>({...row,info:inspect(row.raw,row.present)})),head=data.find(x=>x.source==='local'),good=data.filter(x=>x.info.kind==='ok').sort((a,b)=>b.info.stamp-a.info.stamp),bad=data.filter(x=>x.info.kind==='broken'),marked=good.some(x=>x.info.marked);
 const mentionsProtected=x=>typeof x.raw==='string'&&(/"junTradeV1"|"junTradeLinkV1"|"junTradeTickWall"|"freeSaveHeadVersion"/.test(x.raw));
 if(data.some(x=>x.info.kind==='protected')||bad.some(mentionsProtected))return {ok:false,why:'金融または新形式の保存を保護中'};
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
 let alive=true,reason='',seq=0,release=options.release||(()=>{}),pending=new Set(),last=head;
 const read=()=>{try{return win.localStorage.getItem(key)}catch{return undefined}};
 const stop=why=>{if(!alive)return;alive=false;reason=why;for(const t of pending)try{t.abort()}catch{}pending.clear();if(options.onStop)options.onStop(why)};
 const same=()=>{if(!alive)return false;if(read()!==last){stop('別の保存を検出したため停止');return false}return true};
 const gate={strict:true,initialRaw,
  get reason(){return reason},get alive(){return alive},get head(){return last},get revision(){return seq},get canTrade(){return alive&&!!financeValidator&&options.finance===true},
  canWrite:()=>same(),
  commit:raw=>{if(!same())return false;const n=inspect(raw,true),o=inspect(last),old=get(win.localStorage,key+back);
   if(n.kind!=='ok'||!n.marked||(linked(n.body)&&!gate.canTrade)||!finite(n.stamp,1,Number.MAX_SAFE_INTEGER)||o.kind==='ok'&&n.stamp<=o.stamp||!old.available||!['ok','missing'].includes(inspect(old.raw,old.present).kind))return false;
   const previous=last;try{if(previous!==null){win.localStorage.setItem(key+back,previous);if(win.localStorage.getItem(key+back)!==previous)return false}if(!same())return false;win.localStorage.setItem(key,raw)}catch{if(read()!==last)stop('保存結果を再確認してください');return false}
   if(read()!==raw){stop('確定結果が不明です。再読み込みしてください');return false}last=raw;seq++;
   if(options.mirror)try{options.mirror({gate,raw,previous,track:t=>{pending.add(t);const done=()=>pending.delete(t);t.addEventListener('complete',done,{once:true});t.addEventListener('abort',done,{once:true});t.addEventListener('error',done,{once:true})}})}catch{}
   return true},
  current:raw=>same()&&last===raw,
  stop,suspend:()=>{stop('画面を再読み込みして再開してください');release()}
 };return Object.freeze(gate)}
function readLegacyProtection(win,key){return storageRecords(win,key).some(x=>(inspect(x.raw,x.present).kind==='protected'||inspect(x.raw,x.present).marked))}
function mirrors(win,key,{gate,raw,previous,track}){
 const safe=(s,k)=>{const t=get(s,k);return t.available&&['ok','missing'].includes(inspect(t.raw,t.present).kind)};
 try{const s=win.sessionStorage;if(gate.current(raw)&&safe(s,key)&&safe(s,key+back)){if(previous!==null)s.setItem(key+back,previous);s.setItem(key,raw)}}catch{}
 try{let p={story:{},free:{}};if(win.name.startsWith(prefix)){const obj=JSON.parse(win.name.slice(prefix.length));if(!plain(obj)||!plain(obj.free)||!plain(obj.story))throw Error('profile');p=obj}else if(win.name.startsWith('__JUN_SAVE__:'))p.story.latest=win.name.slice('__JUN_SAVE__:'.length);else if(win.name.startsWith('__JUN_SAVE_BACKUP__:'))p.story.backup=win.name.slice('__JUN_SAVE_BACKUP__:'.length);else if(win.name)throw Error('profile');
 if(gate.current(raw)&&['latest','backup'].every(k=>!own(p.free,k)||['ok','missing'].includes(inspect(p.free[k],true).kind))){if(previous!==null)p.free.backup=previous;p.free.latest=raw;win.name=prefix+JSON.stringify(p)}}catch{}
 try{if(!win.indexedDB||!gate.current(raw))return;const q=win.indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('saves'))q.result.createObjectStore('saves')};q.onsuccess=()=>{const db=q.result;if(!gate.current(raw)){db.close();return}const tx=db.transaction('saves','readwrite');track(tx);const store=tx.objectStore('saves'),rs=[store.openCursor(win.IDBKeyRange.only(key)),store.openCursor(win.IDBKeyRange.only(key+back))];let read=0;function stage(){if(++read!==2)return;if(!gate.current(raw)||rs.some(r=>!['ok','missing'].includes(inspect(r.result?.value,!!r.result).kind))){tx.abort();return}const h=inspect(rs[0].result?.value,!!rs[0].result);if(h.kind==='ok'&&(h.stamp>inspect(raw,true).stamp||h.stamp===inspect(raw,true).stamp&&!sameBody(h,inspect(raw,true)))){tx.abort();return}if(previous!==null)store.put(previous,key+back);store.put(raw,key)}rs.forEach(r=>r.onsuccess=stage);tx.addEventListener('complete',()=>db.close());tx.addEventListener('abort',()=>db.close());tx.addEventListener('error',()=>db.close())}}catch{}
}
function slotsProtected(raw,strict=false){if(raw===null)return false;try{const x=JSON.parse(raw);if(!plain(x)||x.version!==1||!Array.isArray(x.slots)||x.slots.length!==3)return strict||Number(x?.version)>1;return x.slots.some(e=>e!==null&&(!plain(e)||protectedRoot(e.data)||strict&&inspect(JSON.stringify(e.data),true).kind!=='ok'))}catch{return strict}}
function slotsAllowed(win,key,strict){try{const s=win.localStorage;return !slotsProtected(s.getItem(key),strict)&&!slotsProtected(s.getItem(key+back),strict)}catch{return false}}
function blockedPage(win,why,hasFinance=false,records=[]){const d=win.document,wrap=d.createElement('div');wrap.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#101d28;color:#e5eded;display:grid;place-content:center;padding:24px;font:16px/1.65 system-ui';const h=d.createElement('h2');h.textContent=why;const p=d.createElement('p');p.textContent=why.includes('確定結果')||why.includes('保存結果')?'共有保存の実際の確定状態を再読み込みして確認するまでは操作できません。':'この画面から追加保存は行いません。他のタブを閉じてから再読み込みできます。';const b=d.createElement('button');b.textContent='再読み込み';b.style.cssText='padding:12px;font:inherit';b.onclick=()=>win.location.reload();wrap.append(h,p,b);if(hasFinance){const exportBtn=d.createElement('button');exportBtn.textContent='共有保存の原文をエクスポート';exportBtn.onclick=()=>{const x=records.length?records.filter(r=>r.present):storageRecords(win,'junchan_gamble_rpg_v7::free_life_v1').filter(r=>r.present);if(!x.length)return;const body=JSON.stringify({format:'junsei-protected-raw-v1',records:x.map(r=>({source:r.source,present:r.present,valuePresent:r.raw!==undefined,raw:r.raw===undefined?null:r.raw}))});const href=win.URL.createObjectURL(new Blob([body],{type:'application/json'}));const a=d.createElement('a');a.href=href;a.download='junsei-free-protected.json';a.click();win.setTimeout(()=>win.URL.revokeObjectURL(href),1000)};wrap.append(exportBtn)}for(const node of Array.from(d.body.children))node.inert=true;d.body.append(wrap);b.focus();return wrap}
async function bootstrap(win,key,boot){const local=()=>storageRecords(win,key),dbExists=()=>{try{return !!win.indexedDB}catch{return true}};
 const legacyBoot=(p,records)=>{if(!p.ok){blockedPage(win,p.why,true,records);return null}let preserved=!p.preserve?.length,active=true;const legacyGate={strict:false,canTrade:false,canWrite:()=>{if(!active||readLegacyProtection(win,key))return false;if(!preserved)preserved=preserveLegacy(win,key,p.preserve);return preserved},slotsAllowed:key=>slotsAllowed(win,key,false)};boot(Object.freeze(legacyGate));return ()=>{active=false}};
 const legacy=async()=>{const db=await readIDB(win,key),records=local().concat(db.rows),p=plan(records,false,dbExists()&&!db.available);legacyBoot(p,records)};
 let supports=false;try{supports=!!win.navigator.locks?.request&&get(win.localStorage,key).available}catch{}if(!supports)return legacy();
 let entered=false;try{await win.navigator.locks.request('junsei.free.save.v1:'+key,{ifAvailable:true,mode:'exclusive'},async lock=>{
  entered=true;if(!lock){blockedPage(win,'別のタブで自由生活をプレイ中');return}
  const db=await readIDB(win,key),records=local().concat(db.rows),decision=plan(records,true,dbExists()&&!db.available);if(!decision.ok){blockedPage(win,decision.why,true,records);return}
  let release;const holding=new Promise(r=>release=r);
  if(decision.legacy){const revoke=legacyBoot(decision,records);if(!revoke)return;win.addEventListener('pagehide',()=>{revoke();release()},{once:true});win.addEventListener('pageshow',e=>{if(e.persisted)win.location.reload()});await holding;return}
  const gate=createGate(win,key,decision.head,decision.raw,{release,finance:!!financeValidator&&(!dbExists()||db.available),mirror:x=>mirrors(win,key,x),onStop:why=>blockedPage(win,why)});
  boot(gate);
  win.addEventListener('storage',e=>{if(e.key===null||e.key===key)gate.canWrite()});
  win.addEventListener('pagehide',()=>gate.suspend(),{once:true});
  win.addEventListener('pageshow',e=>{if(e.persisted)win.location.reload()});
  await holding;
 })}catch{if(!entered)return legacy();blockedPage(win,'自由生活の排他保存を開始できません')}}
return Object.freeze({inspect,plan,createGate,bootstrap,slotsAllowed,slotsProtected,protectedRoot,hasFinancialRecord:linked,withFinance:validator=>{if(typeof validator!=='function')throw Error('validator');return make(validator)},mirrors,readIDB,preserveLegacy})
});

