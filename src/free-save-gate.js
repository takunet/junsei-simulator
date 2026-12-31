/* Stage-1 FREE writer. Finance is deliberately NOT enabled. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.__JUN_FREE_WRITER_V1=api})(globalThis,function make(financeValidator,physicalValidator){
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
const marked=s=>s[MARK]===1||physicalMark(s);
const validLink=s=>{try{return !!financeValidator&&marked(s)&&financeValidator(s)===true}catch{return false}};
const physicalTransition=(a,b,mode)=>{try{return !physicalExt(a)&&!physicalExt(b)&&a?.[MARK]!==2&&b?.[MARK]!==2||!!physicalValidator&&physicalValidator.transition(a,b,mode)===true}catch{return false}};
const protectedRoot=s=>plain(s)&&(Number(s.version)>VER||(linked(s)&&!validLink(s))||(own(s,MARK)&&!marked(s))||(physicalExt(s)&&s[MARK]!==2));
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
function readIDB(win,key){return new Promise(resolve=>{try{if(!win.indexedDB)return resolve({available:false,rows:[]});const q=win.indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('saves'))q.result.createObjectStore('saves')};q.onerror=q.onblocked=()=>resolve({available:false,rows:[]});q.onsuccess=()=>{const db=q.result;let tx;try{tx=db.transaction('saves','readonly');const store=tx.objectStore('saves'),rows=[];for(const suffix of ['',back]){const req=store.openCursor(win.IDBKeyRange.only(key+suffix));req.onsuccess=()=>rows.push({source:'IDB'+suffix,present:!!req.result,raw:req.result?.value})}tx.oncomplete=()=>{db.close();resolve({available:true,rows})};tx.onerror=tx.onabort=()=>{db.close();resolve({available:false,rows:[]})}}catch{db.close();resolve({available:false,rows:[]})}}}catch{resolve({available:false,rows:[]})}})}
function plan(rows,strict,dbUnconfirmed=false){const data=rows.map(row=>{const u=/backup$/.test(row.source)?unpackBackup(row.raw):null;return u?{...row,raw:u.prior,guard:true,info:inspect(u.prior,u.prior!==null)}:{...row,info:inspect(row.raw,row.present)}}),head=data.find(x=>x.source==='local'),good=data.filter(x=>x.info.kind==='ok').sort((a,b)=>b.info.stamp-a.info.stamp),bad=data.filter(x=>x.info.kind==='broken'),marked=good.some(x=>x.info.marked);
 const mentionsProtected=x=>typeof x.raw==='string'&&(/"junTradeV1"|"junTradeLinkV1"|"junTradeTickWall"|"freeSaveHeadVersion"|"smartPhysicalV1"/.test(x.raw));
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
 let alive=true,reason='',seq=0,release=options.release||(()=>{}),pending=new Set(),last=head;
 const read=()=>{try{return win.localStorage.getItem(key)}catch{return undefined}};
 const stop=why=>{if(!alive)return;alive=false;reason=why;for(const t of pending)try{t.abort()}catch{}pending.clear();if(options.onStop)options.onStop(why)};
 const same=()=>{if(!alive)return false;if(read()!==last){stop('別の保存を検出したため停止');return false}return true};
 const gate={strict:true,initialRaw,
  get reason(){return reason},get alive(){return alive},get head(){return last},get revision(){return seq},get canTrade(){return alive&&!!financeValidator&&options.finance===true},get canPhysical(){return alive&&!!physicalValidator&&options.physical===true},
  canWrite:()=>same(),
  commit:(raw,mode)=>{if(!same())return false;const n=inspect(raw,true),o=inspect(last),old=get(win.localStorage,key+back);
   if(n.kind!=='ok'||!n.marked||!physicalTransition(o.kind==='ok'?o.body:null,n.body,mode)||(linked(n.body)&&!gate.canTrade)||!finite(n.stamp,1,Number.MAX_SAFE_INTEGER)||o.kind==='ok'&&n.stamp<=o.stamp||!old.available||!['ok','missing'].includes(backupInfo(old.raw,old.present).kind))return false;
   const prev=last,guarded=linked(n.body)||o.marked===true||!!unpackBackup(old.raw),previous=guarded?packPrevious(prev):prev;if(guarded&&(previous.length>MAX||packPrevious(raw).length>MAX))return false;let backed=false;try{if(previous!==null){win.localStorage.setItem(key+back,previous);backed=true;if(win.localStorage.getItem(key+back)!==previous)throw Error('backup-readback')}if(!same())return false;win.localStorage.setItem(key,raw)}catch{if(read()!==last)stop('保存結果を再確認してください');else if(backed){try{const store=win.localStorage;if(store.getItem(key+back)!==previous)throw Error();if(old.present)store.setItem(key+back,old.raw);else store.removeItem(key+back);if(store.getItem(key+back)!==(old.present?old.raw:null))throw Error()}catch{stop('元のバックアップを再確認してください')}}return false}
   if(read()!==raw){stop('確定結果が不明です。再読み込みしてください');return false}last=raw;seq++;
   if(options.mirror)try{options.mirror({gate,raw,previous,track:t=>{pending.add(t);const done=()=>pending.delete(t);t.addEventListener('complete',done,{once:true});t.addEventListener('abort',done,{once:true});t.addEventListener('error',done,{once:true})}})}catch{}
   return true},
  current:raw=>same()&&last===raw,
  stop,suspend:()=>{stop('画面を再読み込みして再開してください');release()}
 };return Object.freeze(gate)}
function readLegacyProtection(win,key){return storageRecords(win,key).some(x=>(inspect(x.raw,x.present).kind==='protected'||inspect(x.raw,x.present).marked))}
function mirrors(win,key,{gate,raw,previous,track}){
 const safe=(s,k)=>{const t=get(s,k);return t.available&&['ok','missing'].includes((k===key+back?backupInfo:inspect)(t.raw,t.present).kind)};
 try{const s=win.sessionStorage;if(gate.current(raw)&&safe(s,key)&&safe(s,key+back)){if(previous!==null)s.setItem(key+back,previous);s.setItem(key,raw)}}catch{}
 try{let p={story:{},free:{}};if(win.name.startsWith(prefix)){const obj=JSON.parse(win.name.slice(prefix.length));if(!plain(obj)||!plain(obj.free)||!plain(obj.story))throw Error('profile');p=obj}else if(win.name.startsWith('__JUN_SAVE__:'))p.story.latest=win.name.slice('__JUN_SAVE__:'.length);else if(win.name.startsWith('__JUN_SAVE_BACKUP__:'))p.story.backup=win.name.slice('__JUN_SAVE_BACKUP__:'.length);else if(win.name)throw Error('profile');
 if(gate.current(raw)&&['latest','backup'].every(k=>!own(p.free,k)||['ok','missing'].includes((k==='backup'?backupInfo:inspect)(p.free[k],true).kind))){if(previous!==null)p.free.backup=previous;p.free.latest=raw;win.name=prefix+JSON.stringify(p)}}catch{}
 try{if(!win.indexedDB||!gate.current(raw))return;const q=win.indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('saves'))q.result.createObjectStore('saves')};q.onsuccess=()=>{const db=q.result;if(!gate.current(raw)){db.close();return}const tx=db.transaction('saves','readwrite');track(tx);const store=tx.objectStore('saves'),rs=[store.openCursor(win.IDBKeyRange.only(key)),store.openCursor(win.IDBKeyRange.only(key+back))];let read=0;function stage(){if(++read!==2)return;if(!gate.current(raw)||rs.some((r,i)=>!['ok','missing'].includes((i?backupInfo:inspect)(r.result?.value,!!r.result).kind))){tx.abort();return}const h=inspect(rs[0].result?.value,!!rs[0].result);if(h.kind==='ok'&&(h.stamp>inspect(raw,true).stamp||h.stamp===inspect(raw,true).stamp&&!sameBody(h,inspect(raw,true)))){tx.abort();return}if(previous!==null)store.put(previous,key+back);store.put(raw,key)}rs.forEach(r=>r.onsuccess=stage);tx.addEventListener('complete',()=>db.close());tx.addEventListener('abort',()=>db.close());tx.addEventListener('error',()=>db.close())}}catch{}
}
function slotsProtected(raw,strict=false){if(raw===null)return false;try{const x=JSON.parse(raw);if(!plain(x)||x.version!==1||!Array.isArray(x.slots)||x.slots.length!==3)return strict||Number(x?.version)>1;return x.slots.some(e=>e!==null&&(!plain(e)||protectedRoot(e.data)||strict&&inspect(JSON.stringify(e.data),true).kind!=='ok'))}catch{return strict}}
function slotsAllowed(win,key,strict){try{const s=win.localStorage;return !slotsProtected(s.getItem(key),strict)&&!slotsProtected(s.getItem(key+back),strict)}catch{return false}}
function blockedPage(win,why,hasFinance=false,records=[]){const d=win.document,wrap=d.createElement('div');wrap.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#101d28;color:#e5eded;display:grid;place-content:center;padding:24px;font:16px/1.65 system-ui';const h=d.createElement('h2');h.textContent=why;const p=d.createElement('p');p.textContent=why.includes('確定結果')||why.includes('保存結果')?'共有保存の実際の確定状態を再読み込みして確認するまでは操作できません。':'この画面から追加保存は行いません。他のタブを閉じてから再読み込みできます。';const b=d.createElement('button');b.textContent='再読み込み';b.style.cssText='padding:12px;font:inherit';b.onclick=()=>win.location.reload();wrap.append(h,p,b);if(hasFinance){const exportBtn=d.createElement('button');exportBtn.textContent='共有保存の原文をエクスポート';exportBtn.onclick=()=>{const x=records.length?records.filter(r=>r.present):storageRecords(win,'junchan_gamble_rpg_v7::free_life_v1').filter(r=>r.present);if(!x.length)return;const body=JSON.stringify({format:'junsei-protected-raw-v1',records:x.map(r=>({source:r.source,present:r.present,valuePresent:r.raw!==undefined,raw:r.raw===undefined?null:r.raw}))});const href=win.URL.createObjectURL(new Blob([body],{type:'application/json'}));const a=d.createElement('a');a.href=href;a.download='junsei-free-protected.json';a.click();win.setTimeout(()=>win.URL.revokeObjectURL(href),1000)};wrap.append(exportBtn);const prev=records.filter(r=>r.present&&/backup$/.test(r.source)).map(r=>unpackBackup(r.raw)?.prior).find(r=>typeof r==='string');if(prev){const b=d.createElement('button');b.textContent='直前の自由生活V5を書き出す';b.onclick=()=>{const href=win.URL.createObjectURL(new Blob([prev],{type:'application/json'}));const a=d.createElement('a');a.href=href;a.download='junsei-previous-free-v5.json';a.click();win.setTimeout(()=>win.URL.revokeObjectURL(href),1000)};wrap.append(b)}}for(const node of Array.from(d.body.children))node.inert=true;d.body.append(wrap);b.focus();return wrap}
function bootstrap(win,key,boot){
 // Old unlinked Free screens expose the real game core before window.load. No saves
 // may run through this gate until all mirrors and the ordinary-tab lease are checked.
 const rows=storageRecords(win,key),local=rows.find(x=>x.source==='local'),seen=plan(rows,true);
 const clean=local?.present&&inspect(local.raw,true).kind==='ok'&&seen.ok&&!seen.legacy&&inspect(seen.raw,seen.raw!==null).marked!==true&&!readLegacyProtection(win,key);
 let future=false;try{future=rows.some(r=>r.present&&Number(JSON.parse(r.raw).version)>VER)&&rows.every(r=>{if(!r.present)return true;const s=JSON.parse(r.raw);return plain(s)&&!linked(s)&&!own(s,MARK)&&!own(s,'previousFreeV5')&&s.format!==GUARD})}catch{}
 if(future){boot(Object.freeze({strict:false,canTrade:false,canWrite:()=>false,slotsAllowed:()=>false}));return Promise.resolve()}
 let readableProfile=false;try{const name=win.name;if(typeof name==='string'){
  if(!name.startsWith(prefix))readableProfile=true;
  else {const profile=JSON.parse(name.slice(prefix.length));readableProfile=plain(profile)&&plain(profile.free)&&!own(profile.free,'latest')&&!own(profile.free,'backup');}
 }}catch{}
 const blank=readableProfile&&['local','local'+back,'session','session'+back].every(k=>rows.some(r=>r.source===k&&r.available===true&&!r.present))&&rows.every(r=>!r.present);
 if(!clean&&!blank)return afterAdmission(win,key,boot);
 let adoptInitial=null;
 let owner=null,checking=true,finish,soon=false,soonPhysical=false;const ready=new Promise(resolve=>finish=resolve);try{const supported=!!win.navigator.locks?.request&&!!win.indexedDB;soon=!!financeValidator&&supported;soonPhysical=!!physicalValidator&&supported}catch{}
 const view=Object.freeze({
  get initializing(){return checking},whenReady:()=>ready,
  bindEmptyView:blank?fn=>{adoptInitial=fn}:null,
  get strict(){return !!owner?.strict},get canTrade(){return !!owner?.canTrade},
  get canOfferFinance(){return checking?soon:!!owner?.canOfferFinance},get canOfferPhysical(){return checking?soonPhysical:!!owner?.canOfferPhysical},get canPhysical(){return !!owner?.canPhysical},
  get switching(){return checking||!!owner?.switching},get alive(){return !!owner?.alive},
  get head(){return owner?.head??null},get initialRaw(){return owner?.initialRaw??null},get revision(){return owner?.revision||0},get reason(){return owner?.reason||''},
  canWrite:()=>!checking&&!!owner?.canWrite(),commit:(x,mode)=>!checking&&!!owner?.commit(x,mode),slotsAllowed:k=>!!owner?.slotsAllowed(k),
  canQuoteHousing:()=>checking&&!readLegacyProtection(win,key),
  stop:x=>owner?.stop(x),promote:start=>owner?.promote?owner.promote(start):Promise.reject(Error('保存状態を再確認してください')),promotePhysical:start=>owner?.promotePhysical?owner.promotePhysical(start):Promise.reject(Error('保存状態を再確認してください'))
 });
 boot(view);
 return afterAdmission(win,key,(actual,recovered,unreadable)=>{
  if(blank&&unreadable){blockedPage(win,unreadable,true,storageRecords(win,key));return}
  if(!blank&&actual.strict){blockedPage(win,'金融連携済み保存を再読み込みしてください。',true,storageRecords(win,key));return}
  owner=actual;
  const raw=actual.strict?actual.initialRaw:recovered;
  if(blank&&typeof raw==='string'&&(!adoptInitial||!adoptInitial(raw))){
   owner=null;const why='端末に残った自由生活を読み込めません。元の保存は変更していません。';
   if(actual.strict)actual.stop(why);else blockedPage(win,why,true,storageRecords(win,key));
  }
 }).finally(()=>{checking=false;finish(!!owner)});
}
async function afterAdmission(win,key,boot){
 const local=()=>storageRecords(win,key),dbExists=()=>{try{return !!win.indexedDB}catch{return true}},state=async strict=>{const db=await readIDB(win,key),records=local().concat(db.rows);return {db,records,d:plan(records,strict,dbExists()&&!db.available)}};
 const marker=(p)=>inspect(p.raw,p.raw!==null).marked===true;
 function futureOnly(v){let found=false;for(const row of v.records){if(!row.present)continue;try{const s=JSON.parse(row.raw);if(!plain(s)||linked(s)||own(s,MARK)||s.format===GUARD||own(s,'previousFreeV5'))return false;if(Number(s.version)>VER)found=true;else if(inspect(row.raw,true).kind!=='ok')return false}catch{return false}}return found}
 function lockedLegacy(){boot(Object.freeze({strict:false,canTrade:false,canWrite:()=>false,slotsAllowed:()=>false}),null,'端末の新しい形式の保存を保護中です。')}
 function legacy(v){
  if(!v.d.ok&&futureOnly(v)){lockedLegacy();return}
  if(!v.d.ok){blockedPage(win,v.d.why,true,v.records);return}
  let kept=!v.d.preserve?.length;boot(Object.freeze({strict:false,canTrade:false,canWrite:()=>{if(readLegacyProtection(win,key))return false;if(!kept)kept=preserveLegacy(win,key,v.d.preserve);return kept},slotsAllowed:k=>slotsAllowed(win,k,false)}),v.records.map(r=>/backup$/.test(r.source)?backupInfo(r.raw,r.present):inspect(r.raw,r.present)).filter(x=>x.kind==='ok'&&!x.marked).sort((a,b)=>b.stamp-a.stamp)[0]?.raw)
 }
 let locks,canLock=false;try{locks=win.navigator.locks;canLock=!!locks?.request&&get(win.localStorage,key).available}catch{}if(!canLock){legacy(await state(false));return}
 const name='junsei.free.save.v1:'+key,other='ほかの自由生活の画面を閉じてから、この画面を再読み込みし、金融取引を開いてください。';
 function claim(mode){return new Promise((yes,no)=>{let done;try{done=locks.request(name,{mode,ifAvailable:true},lock=>{if(!lock){yes(null);return}let release;const hold=new Promise(r=>release=r);yes({end:()=>{release();return done}});return hold});done.catch(no)}catch(e){no(e)}})}
 let alive=true,moving=false,lease=null,gate=null,faulted=false;
 const blocked=(why,records)=>{if(!faulted&&alive){faulted=true;blockedPage(win,why,!!records,records||[])}};
 const leave=async()=>{const l=lease;lease=null;if(l)await l.end()};
 const take=async mode=>{const l=await claim(mode);if(!alive){if(l)await l.end();return false}lease=l;return !!l};
 win.addEventListener('pagehide',()=>{alive=false;if(gate)gate.suspend();void leave()},{once:true});
 win.addEventListener('pageshow',e=>{if(e.persisted)win.location.reload()});
 win.addEventListener('storage',e=>{if(gate&&(e.key===null||e.key===key))gate.canWrite()});
 const newGate=v=>createGate(win,key,v.d.head,v.d.raw,{finance:!!financeValidator&&(!dbExists()||v.db.available),physical:!!physicalValidator&&v.db.available,release:()=>{},mirror:x=>mirrors(win,key,x),onStop:why=>blocked(why,why.includes('バックアップ')?local():undefined)});
 let v;try{if(!await take('shared')){blocked('別のタブで自由生活をプレイ中');return}v=await state(true)}catch{await leave();if(alive)legacy(await state(false));return}
 if(!alive)return;if(!v.d.ok&&futureOnly(v)){lockedLegacy();return}if(!v.d.ok){blocked(v.d.why,v.records);await leave();return}
 if(marker(v.d)){
  // A finance-linked or already marked V5 must not fall back to a legacy writer.
  await leave();if(!await take('exclusive')){blocked('別のタブで自由生活をプレイ中');return}
  v=await state(true);if(!alive)return;if(!v.d.ok||!marker(v.d)){blocked(v.d.why||'共有保存の変更を確認してください',v.records);await leave();return}
  gate=newGate(v);boot(gate);return
 }
 if(v.d.legacy){legacy(v);return}
 // Concurrent ordinary Free-life windows retain the original optimistic writer and its storage fallbacks.
 // An exclusive lease is only acquired when someone actually asks for an account. No save is written while waiting.
 const offer=!!financeValidator&&v.db.available,offerPhysical=!!physicalValidator&&v.db.available;
 async function backToShared(){gate=null;await leave();if(!alive)return;if(!await take('shared')){blocked('別のタブで自由生活をプレイ中');return}if(readLegacyProtection(win,key))blocked('他の画面で金融連携が確定しました。再読み込みしてください。')}
 async function promote(start,physical=false){if(!alive||faulted||moving||gate||!(physical?offerPhysical:offer))throw Error(other);const prior=get(win.localStorage,key);if(!prior.available||readLegacyProtection(win,key))throw Error('元の自由生活を再読み込みしてください');
  moving=true;try{
   await leave();if(!await take('exclusive'))throw Error(other);
   const cur=await state(true);if(!alive||!cur.db.available||!cur.d.ok||cur.d.legacy||marker(cur.d)||cur.d.head!==prior.raw||cur.d.raw!==prior.raw)throw Error('保存状態が変わりました。元の自由生活を再読み込みしてください');
   gate=newGate(cur);const session=start(),body=inspect(gate.head,true).body;if(!gate.current(get(win.localStorage,key).raw)||!(physical?physicalMark(body):linked(body)))throw Error('共有保存の確定状態を再確認してください');return session
  }catch(e){
   const head=get(win.localStorage,key);if(gate&&(!gate.alive||!head.available||head.raw!==prior.raw)){blocked('共有保存の確定結果を再読み込みしてください');}
   else await backToShared();throw e
  }finally{moving=false}
 }
 const facade={get strict(){return !!gate},get canTrade(){return !!gate?.canTrade},get canOfferFinance(){return offer&&alive&&!faulted&&!moving&&!gate},get canOfferPhysical(){return offerPhysical&&alive&&!faulted&&!moving&&!gate},get canPhysical(){return !!gate?.canPhysical},get switching(){return moving&&!gate},get alive(){return gate?gate.alive:alive&&!faulted},get head(){return gate?.head??null},get initialRaw(){return gate?.initialRaw??null},get reason(){return gate?.reason||''},get revision(){return gate?.revision||0},canWrite:()=>gate?gate.canWrite():alive&&!faulted&&!moving&&!readLegacyProtection(win,key),commit:(raw,mode)=>!!gate?.commit(raw,mode),stop:why=>gate?gate.stop(why):blocked(why),slotsAllowed:k=>slotsAllowed(win,k,!!gate),promote:start=>promote(start,false),promotePhysical:start=>promote(start,true)};
 boot(Object.freeze(facade),v.d.raw)
}
return Object.freeze({inspect,plan,createGate,bootstrap,slotsAllowed,slotsProtected,protectedRoot,hasFinancialRecord:linked,withFinance:validator=>{if(typeof validator!=='function')throw Error('validator');return make(validator,physicalValidator)},withPhysical:validator=>{if(typeof validator?.head!=='function'||typeof validator?.transition!=='function')throw Error('validator');return make(financeValidator,validator)},mirrors,readIDB,preserveLegacy})
});

