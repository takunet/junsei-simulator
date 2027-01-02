'use strict';
// Raw-file acceptance oracle. No imports of the test runner or mutable app.
// This is a static diagnostic candidate until the exact official run exists.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto');
const K='junchan_gamble_rpg_v7::free_life_v1',B=K+'::backup',LOCK='junsei.free.save.v1:'+K,PAY=/持ち物に1本入れました/,TEST='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065';
const parse=v=>typeof v==='string'?JSON.parse(v):null;
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const norm=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const body=v=>{const x=JSON.parse(JSON.stringify(v));delete x.lastSavedAt;return norm(x)};
const account=(s,w,b,l)=>{A.equal(s?.walletYen,w);A.equal(!!s?.rpg?.islandLemonSoda,b);A.equal((s?.cashLedger||[]).filter(v=>v.delta===-180).length,l)};
const trace=s=>{A.equal(s.trace.overflow,false);A.ok(Array.isArray(s.trace.events));A.ok(s.trace.events.every(v=>typeof v.kind==='string'&&Number.isFinite(v.at)));return s.trace.events};
const local=s=>parse(s.raw.ls);
function readOnly(s){A.equal(s.hasCore,false);A.equal(s.live,null);A.match(s.blocked,/閲覧のみ/);A.equal(trace(s).filter(x=>['storage-native-set','storage-remove','idb-put','idb-delete'].includes(x.kind)).length,0)}
function lease(s,mode){const held=s.locks?.held.filter(x=>x.name===LOCK);A.equal(held?.length,1);A.equal(held[0].mode,mode);return held[0].clientId}
function noShared(s){A.equal(trace(s).filter(v=>v.kind==='idb-open'||v.kind==='idb-put'||v.kind==='idb-delete'||v.kind==='storage-native-set'&&v.where==='local').length,0)}
function exactEight(s,marker){
 const r=s.raw,heads=[r.ls,r.ss,r.w,r.idb],backs=[r.lb,r.sb,r.wb,r.idbBackup];A.ok(heads.every(v=>typeof v==='string'&&v===heads[0]));A.ok(backs.every(v=>typeof v==='string'&&v===backs[0]));
 const h=parse(heads[0]),b=parse(backs[0]);A.equal(h.version,5);A.equal(h.freeSaveHeadVersion,marker);A.equal(body(h),body(s.live));A.equal(b.version,6);A.equal(b.format,'junsei:linked-free:previous-v5:1');A.ok(typeof b.previousFreeV5==='string');A.ok(parse(b.previousFreeV5).lastSavedAt<h.lastSavedAt);trace(s);return h
}
function strictOther(v,s){const m=v.fullMirrorOriginal,h=[m.ls,m.ss,m.window,m.idb],b=[m.lsBackup,m.ssBackup,m.windowBackup,m.idbBackup];A.ok(h.every(x=>typeof x==='string'&&x===h[0]));A.ok(b.every(x=>typeof x==='string'&&x===b[0]));for(const [k,v0]of Object.entries(m))A.equal(v.fullMirrorSHA[k],sha(v0));A.equal(body(parse(h[0])),body(s.live));A.equal(v.otherStoryAndCardsUnchanged,true);A.deepEqual(v.storyIDBOriginal,[v.inactiveOriginal.story,v.inactiveOriginal.storyBackup]);return v.inactiveOriginal}
// Independent native request/result oracle. It does not consume the runner's
// high-level result flags; each raw event is rehashed and tied to a real
// transaction, request and trusted completion. Observer g0 reads are absent.
function verifyActualIDBPayment(s,cash,kind,claimed){
 const ev=trace(s),ix=e=>ev.indexOf(e),order=(x,y)=>{A.ok(x&&y&&ix(x)<ix(y)&&x.at<=y.at,'actual native event order')};
 const unique=(items,msg)=>{A.equal(items.length,1,msg);return items[0]};
 const rawExact=(e,v)=>{A.equal(typeof v,'string');A.equal(e.present,true);A.equal(e.rawType,'string');A.equal(e.raw,v);A.equal(e.rawBytes,Buffer.byteLength(v,'utf8'));A.equal(e.rawSHA256,sha(v));return v};
 const arm=unique(ev.filter(e=>e.kind==='leased-IDB-proof-armed'),'instrumentation after fixture admission'),receipt=ev.find(e=>e.kind==='receipt-dom'&&PAY.test(e.text));A.ok(receipt,'first observed real DOM receipt');
 A.equal(arm.expected,cash-180);A.equal(arm.armKind,kind==='idb-private-fail'?'privateThrow':'idbObserve');order(arm,receipt);
 const scope=e=>ix(e)>ix(arm)&&ix(e)<ix(receipt);
 const paid=unique(ev.filter(e=>scope(e)&&e.kind==='idb-put'&&e.db==='JunchanAutoSaveDB'&&e.key===K&&e.value?.wallet===cash-180&&e.value.ledger===1),'one actual payment put');A.ok(Number.isInteger(paid.id)&&Number.isInteger(paid.request));
 const begin=unique(ev.filter(e=>e.kind==='idb-tx'&&e.id===paid.id),'commit transaction');A.equal(begin.name,'JunchanAutoSaveDB');A.equal(begin.mode,'readwrite');A.deepEqual(begin.stores,['saves']);order(arm,begin);
 const end=unique(ev.filter(e=>e.kind==='idb-complete'&&e.id===paid.id),'actual commit terminal');A.equal(end.trusted,true);A.equal(end.mode,'readwrite');A.equal(end.name,'JunchanAutoSaveDB');order(begin,end);order(end,receipt);
 const goodTxn=(tx,mode)=>{
  A.ok(Number.isInteger(tx.id));A.equal(tx.name,'JunchanAutoSaveDB');A.equal(tx.mode,mode);A.deepEqual(tx.stores,['saves']);
  const term=unique(ev.filter(e=>e.kind==='idb-complete'&&e.id===tx.id),'terminal per transaction');A.equal(term.trusted,true);A.equal(term.mode,mode);A.equal(term.name,tx.name);order(tx,term);
  A.equal(ev.filter(e=>e.id===tx.id&&['idb-abort','idb-error','idb-get-error','idb-put-error'].includes(e.kind)).length,0);
  return term
 };
 const pair=(tx,mode,wanted)=>{
  const term=goodTxn(tx,mode),calls=ev.filter(e=>e.kind==='idb-get-call'&&e.id===tx.id),results=ev.filter(e=>e.kind==='idb-get-success'&&e.id===tx.id);A.equal(calls.length,2);A.equal(results.length,2);A.equal(new Set(calls.map(e=>e.request)).size,2);
  const values={};
  for(const k of [K,B]){
   const call=unique(calls.filter(e=>e.key===k),'actual get key'),success=unique(results.filter(e=>e.key===k&&e.request===call.request),'actual result for same native request');A.ok(Number.isInteger(call.request));A.equal(success.trusted,true);
   for(const e of [call,success]){A.equal(e.db,'JunchanAutoSaveDB');A.equal(e.store,'saves');A.equal(e.mode,mode);A.equal(e.id,tx.id)}
   const value=wanted?wanted[k]:success.raw;values[k]=rawExact(success,value);order(tx,call);order(call,success);order(success,term)
  }
  return {values,term,results}
 };
 const old=pair(begin,'readwrite',null),commitPuts=ev.filter(e=>e.kind==='idb-put'&&e.id===paid.id);A.equal(commitPuts.length,2);
 const backup=unique(commitPuts.filter(e=>e.key===B),'native rotated backup put');A.equal(backup.raw,old.values[K],'actual previous committed head becomes backup');
 const committed={[K]:rawExact(paid,paid.raw),[B]:rawExact(backup,backup.raw)};A.notEqual(committed[K],committed[B]);account(parse(committed[K]),cash-180,true,1);A.equal(s.raw.idb,committed[K]);A.equal(s.raw.idbBackup,committed[B]);
 A.equal(new Set(commitPuts.map(e=>e.request)).size,2);
 for(const p of commitPuts){
  A.ok(Number.isInteger(p.request));A.equal(p.db,'JunchanAutoSaveDB');A.equal(p.store,'saves');A.equal(p.mode,'readwrite');for(const x of old.results)order(x,p);
  const success=unique(ev.filter(e=>e.kind==='idb-put-success'&&e.id===p.id&&e.request===p.request&&e.key===p.key),'real successful write request');
  A.equal(success.trusted,true);A.equal(success.resultKey,p.key);A.equal(success.db,p.db);A.equal(success.store,p.store);A.equal(success.mode,p.mode);rawExact(success,committed[p.key]);order(p,success);order(success,end)
 }
 const ro=ev.filter(e=>e.kind==='idb-tx'&&e.name==='JunchanAutoSaveDB'&&e.mode==='readonly'&&ix(e)>ix(end)&&ix(e)<ix(receipt));A.equal(ro.length,2,'two explicit readback transactions only');A.equal(new Set([begin.id,...ro.map(e=>e.id)]).size,3);
 const first=pair(ro[0],'readonly',committed),second=pair(ro[1],'readonly',committed);order(end,ro[0]);order(first.term,ro[1]);order(second.term,receipt);
 for(const r of [...first.results,...second.results])A.notEqual(r.id,begin.id);
 const privateEvents=ev.filter(e=>ix(e)>ix(end)&&ix(e)<ix(receipt)&&((e.where==='session'&&[K,B].includes(e.key)&&['storage-attempt','storage-native-set','fault-private-controlled'].includes(e.kind))||e.kind.startsWith('window-name-')));A.ok(privateEvents.length>=4);
 for(const e of privateEvents){order(first.term,e);order(e,ro[1]);if(typeof e.raw==='string')rawExact(e,e.raw)}
 const sessionAttempt=unique(privateEvents.filter(e=>e.kind==='storage-attempt'&&e.key===K),'session payment attempt'),windowAttempt=unique(privateEvents.filter(e=>e.kind==='window-name-attempt'),'window payment attempt');rawExact(sessionAttempt,committed[K]);rawExact(windowAttempt,committed[K]);
 if(kind==='idb-private-fail'){
  const se=unique(privateEvents.filter(e=>e.kind==='fault-private-controlled'&&e.key===K),'real controlled session failure'),we=unique(privateEvents.filter(e=>e.kind==='window-name-fault'),'real controlled window failure');rawExact(se,committed[K]);rawExact(we,committed[K]);order(sessionAttempt,se);order(windowAttempt,we);
  A.equal(privateEvents.filter(e=>e.kind==='storage-native-set'&&e.key===K||e.kind==='window-name-native-set').length,0);A.ok(s.trace.armed.nameInstalled&&s.trace.armed.nameFault>=1&&s.trace.armed.fired>=1);
 }else{
  const se=unique(privateEvents.filter(e=>e.kind==='storage-native-set'&&e.key===K),'native session paid head'),we=unique(privateEvents.filter(e=>e.kind==='window-name-native-set'),'native window paid head');
  for(const e of [se,we]){rawExact(e,committed[K]);A.equal(e.readback,committed[K]);A.equal(e.readbackSHA256,sha(committed[K]));A.equal(e.readbackBytes,Buffer.byteLength(committed[K],'utf8'))}
  order(sessionAttempt,se);order(windowAttempt,we);A.equal(privateEvents.filter(e=>e.kind==='fault-private-controlled'||e.kind==='window-name-fault').length,0);A.equal(s.raw.ss,committed[K]);A.equal(s.raw.w,committed[K]);
 }
 const observed={commitTx:paid.id,firstReadTx:ro[0].id,secondReadTx:ro[1].id,headSHA:sha(committed[K]),backupSHA:sha(committed[B]),firstComplete:first.term.at,privateFirst:privateEvents[0].at,privateLast:privateEvents.at(-1).at,secondComplete:second.term.at,receipt:receipt.at};A.deepEqual(claimed,observed);return observed
}
function captureNamesOK(kind,names){return !names.some(n=>n.endsWith('-capture-error.json')||(n.endsWith('-NG.json')&&!(kind==='intentional-old-two-writer-NG'&&n==='original-new-contract-expected-NG.json')))}
function storyCore(s){A.equal(s.coreMode,'story');A.equal(s.hasCore,true);A.ok(s.live.gameMode===undefined||s.live.gameMode==='story');const st=parse(s.story.local);A.ok(st&&(st.gameMode===undefined||st.gameMode==='story'));A.equal(body(st),body(s.live));return st}
function legacyBlocked(s){A.equal(s.hasCore,false);A.ok(s.blocked);const d=s.legacyBlockedDOM;A.ok(d?.visible&&d.inertSiblings&&d.buttonHeight>=44);A.equal(d.button,'再読み込み');A.equal(d.zIndex,'2147483647');A.match(d.heading,/別のタブで自由生活をプレイ中/);A.equal(trace(s).filter(x=>x.kind==='storage-native-set'||x.kind==='idb-put').length,0)}
function smartInput(s,ready,launched){
 A.deepEqual([ready.disabled,ready.pressed,ready.focus,ready.left],['false','false',true,'10']);A.ok(Number.isFinite(ready.at));const ev=trace(s),key=ev.filter(x=>x.kind==='smart-native-key');A.equal(key.length,2);A.deepEqual(key.map(x=>x.type),['keydown','keyup']);A.ok(key.every(x=>x.trusted&&x.key===' '&&x.code==='Space'&&x.target==='bellShoot'&&!x.repeat));A.equal(key[0].disabled,'false');A.ok(key[0].eventTime>=ready.at&&key[1].eventTime-key[0].eventTime>=400&&key[1].at>key[0].at);
 A.ok(ev.some(x=>x.kind==='smart-native-aria'&&x.attr==='aria-pressed'&&x.pressed==='true'&&x.at>=key[0].at&&x.at<=key[1].at));
 const cp=launched.active.checkpoint;A.equal(cp.events.filter(x=>x.kind==='press').length,1);A.equal(cp.events.filter(x=>x.kind==='release').length,1);A.equal(cp.ledger.consumed,1);A.equal(s.live.rpg.smartPhysicalV1.active.id,launched.active.id);A.equal(s.live.rpg.smartPhysicalV1.active.checkpoint.events.filter(x=>x.kind==='release').length,1);A.equal(s.live.rpg.smartPhysicalV1.active.checkpoint.ledger.consumed,1)
}
const expected=[
 ...[[320,568],[390,844],[667,375],[1365,900]].map(([w,h])=>({kind:'ordinary',variant:'new-on',w,h})),
 {kind:'ordinary',variant:'new-off',w:390,h:844},{kind:'old-lease',w:390,h:844},{kind:'old-line35-throw',w:390,h:844},{kind:'old-line35-noop',w:390,h:844},{kind:'intentional-old-two-writer-NG',w:390,h:844},
 ...['headThrow','headNoop','B-head','B-backup','legacy-v4','legacy-tie','legacy-future','private-late-recovery','partial-slot','transient-idb','idb-newer','private-newer','idb-tie','idb-ordinary-external','idb-payment-abort','idb-private-fail'].map(kind=>({kind,w:390,h:844})),
 {kind:'FX-marked',w:390,h:844},{kind:'Smart-paid-free-takeover',w:1365,h:900},{kind:'audio-online-normal-and-stop',w:390,h:844}];
const label=(p,i)=>String(i+1).padStart(2,'0')+'-'+p.kind+'-'+p.w+(p.variant?'-'+p.variant:'');
function verifyLane(row,p,dir){
 const load=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),s=n=>{const v=load(n);trace(v);return v};
 A.equal(row.pass,true);A.equal(row.kind,p.kind);A.equal(row.w,p.w);A.equal(row.h,p.h);A.equal(row.variant,p.variant);A.ok(Date.parse(row.endUTC)>=Date.parse(row.beginUTC));for(const k of ['errors','failed','external'])A.deepEqual(row[k],[]);
 A.ok(captureNamesOK(p.kind,fs.readdirSync(dir)),'required raw capture failed');
 if(p.kind==='ordinary'){
  const a=s('owner-before'),b=s('spectator-before'),b2=s('spectator-after-reload-owner-active'),paid=s('paid-immediate'),bp=s('spectator-paid-native'),leave=s('owner-native-pagehide-peer'),take=s('takeover-immediate'),third=s('third-spectator'),end=s('owner-manual-slot-import-reset');
  account(a.live,30000,false,0);readOnly(b);readOnly(b2);readOnly(bp);readOnly(third);A.equal(lease(a,'exclusive'),lease(b2,'exclusive'));A.notEqual(lease(a,'exclusive'),lease(take,'exclusive'));
  const shot=fs.readFileSync(P.join(dir,'spectator-actual.png'));A.equal(shot.subarray(0,8).toString('hex'),'89504e470d0a1a0a');A.ok(shot.readUInt32BE(16)>=p.w);
  account(paid.live,29820,true,1);account(local(paid),29820,true,1);A.match(paid.receipt,PAY);A.ok(Number.isFinite(paid.observedAt)&&paid.idbObservedAt>=paid.observedAt);A.ok(trace(bp).some(x=>x.kind==='native-storage-event'&&x.trusted&&x.key===K&&x.next?.wallet===29820&&x.next?.ledger===1));A.ok(trace(leave).some(x=>x.kind==='peer-native-pagehide'&&x.trusted));
  account(exactEight(s('paid-eight'),1),29820,true,1);account(take.live,29820,true,1);account(local(take),29820,true,1);account(exactEight(s('takeover-eight'),1),29820,true,1);
  const slot=s('owner-slot-saved'),changed=s('owner-setsave-31000'),restored=s('owner-slot-restored'),deleted=s('owner-slot-deleted'),imported=s('owner-imported-31000');A.equal(parse(slot.slots.head).slots[0].data.walletYen,29820);A.equal(changed.live.walletYen,31000);A.equal(local(changed).walletYen,31000);account(restored.live,29820,true,1);account(local(restored),29820,true,1);A.equal(parse(deleted.slots.head).slots[0],null);A.equal(imported.live.walletYen,31000);A.equal(local(imported).walletYen,31000);A.equal(end.live.walletYen,30000);A.equal(local(end).walletYen,30000);A.equal(end.live.freeSaveHeadVersion,1);
  A.ok(trace(end).some(x=>x.kind==='storage-native-set'&&x.where==='local'&&x.key==='junsei_manual_save_slots_v1::free_life'));
  if(p.w===390&&p.variant==='new-on'){const l=s('before-independent-Story-eight'),r=s('after-independent-Story-eight'),q=s('independent-Story-writer');storyCore(q);A.equal(body(exactEight(l,1)),body(exactEight(r,1)))}
 }else if(p.kind==='old-lease'){
  const a=s('old-unmarked'),b=s('new-blocked-old-shared-lease'),old=s('old-last-confirmed'),newer=s('migrated-eight');A.equal(local(a).freeSaveHeadVersion,undefined);readOnly(b);A.equal(lease(a,'shared'),lease(b,'shared'));A.notEqual(lease(a,'shared'),lease(newer,'exclusive'));A.equal(local(b).freeSaveHeadVersion,undefined);A.equal(exactEight(newer,1).walletYen,old.live.walletYen);const blocked=s('old-reader-blocked-by-new-exclusive'),resumed=s('old-reader-marked-exclusive-eight');legacyBlocked(blocked);A.equal(lease(blocked,'exclusive'),lease(newer,'exclusive'));const oldShot=fs.readFileSync(P.join(dir,'old-reader-blocked-actual.png'));A.equal(oldShot.subarray(0,8).toString('hex'),'89504e470d0a1a0a');A.ok(oldShot.readUInt32BE(16)>=p.w);A.deepEqual(load('old-reader-denied-native-bridges'),{canReplace:false,persist:false});A.equal(exactEight(resumed,1).walletYen,newer.live.walletYen);lease(resumed,'exclusive');
 }else if(p.kind.startsWith('old-line35-')){
  const v=load('original-immediate-result');A.match(v.problem,/save-cross-tab.cjs:35:43/);A.equal(v.paid.live.cash,29820);A.equal(v.paid.live.bottle,true);A.equal(v.paid.live.ledger,1);A.equal(v.paid.shared.cash,30000);A.equal(v.dump.fault.fired,1);A.equal(v.kind,p.kind.split('-').at(-1));
 }else if(p.kind==='intentional-old-two-writer-NG'){
  const v=load('original-new-contract-expected-NG');A.equal(v.originalSHA,TEST);A.equal(v.originalPass,false);A.match(v.error,/titleContinueBtn/);A.match(v.error,/Timeout/i);A.equal(row.result.expectedIntentionalContractMismatch,true);
 }else if(['headThrow','headNoop','B-head','B-backup'].includes(p.kind)){
  const before=s('before'),a=s('immediate-fault-final-A'),b=s('immediate-fault-final-B'),late=s('after-autosave-interval'),re=s('actual-reload-outcome');A.ok(a.blocked);A.doesNotMatch(a.receipt||'',PAY);A.doesNotMatch(late.receipt||'',PAY);A.equal(a.trace.armed.fired,1);readOnly(b);
  if(p.kind.startsWith('B-')){const k=p.kind==='B-head'?'ls':'lb',target=k==='ls'?K:B,ack=b.trace.ack;A.equal(ack.ok,true);A.equal(ack.target,target);A.notEqual(ack.before,ack.after);A.equal(ack.after,before.raw[k]);A.equal(a.raw[k],ack.after);A.equal(late.raw[k],ack.after);A.ok(trace(b).some(x=>x.kind==='B-native-write'&&x.ok));A.ok(trace(a).some(x=>x.kind==='native-storage-event'&&x.trusted&&x.key===target))}
  else{account(a.live,30000,false,0);account(local(a),30000,false,0);account(parse(a.raw.ss),30000,false,0);account(parse(a.raw.w),30000,false,0);A.ok(trace(a).some(x=>x.kind==='fault-head-controlled'&&x.type===p.kind))}
  A.ok(re.blocked||re.hasCore);if(re.hasCore){A.ok([30000,29820].includes(re.live.walletYen));A.equal(local(re).walletYen,re.live.walletYen);A.ok((re.live.cashLedger||[]).filter(x=>x.delta===-180).length<=1)}
 }else if(p.kind==='legacy-v4'){
  A.equal(exactEight(s('legacy-normalized-marker1-eight'),1).walletYen,30000)
 }else if(['legacy-tie','legacy-future'].includes(p.kind)){
  const x=s('legacy-protected');A.equal(x.hasCore,false);A.ok(x.blocked);A.equal(trace(x).filter(v=>v.kind==='storage-native-set'||v.kind==='idb-put').length,0);A.equal(local(x).version,p.kind==='legacy-future'?9:5);if(p.kind==='legacy-tie')A.equal(parse(x.raw.ss).walletYen,29000);
 }else if(p.kind==='private-late-recovery'){
  const x=s('private-paid'),y=s('private-recovery-stop'),q=s('underlying-unchanged');account(x.live,29820,true,1);account(parse(x.raw.ss),29820,true,1);account(parse(q.raw.ls),30000,false,0);account(parse(q.raw.idb),30000,false,0);A.equal(x.raw.ls,q.raw.ls);A.ok(y.blocked);noShared(x);noShared(y);A.match(x.offline,/このタブ内のみ/);const audio=load('private-memory-audio-no-IDB');A.equal(audio.name,'native-diagnostic-silence.wav');A.equal(audio.cleared,true);A.equal(audio.hasDB,false)
 }else if(['partial-slot','transient-idb'].includes(p.kind)){
  const x=s('no-lease-protected'),y=s('underlying-unchanged');A.equal(x.hasCore,false);A.ok(x.blocked);noShared(x);account(parse(y.raw.ls),30000,false,0);account(parse(y.raw.idb),30000,false,0)
 }else if(p.kind==='idb-tie'){
  const x=s('tie-blocked'),y=s('tie-underlying');A.equal(x.hasCore,false);A.ok(x.blocked);A.equal(parse(y.raw.idb).walletYen,31000);A.equal(parse(x.raw.ss).walletYen,25000)
 }else if(p.kind==='idb-ordinary-external'){
  const x=s('ordinary-shared-drift-stop'),y=s('external-preserved'),ack=load('external-native-IDB-ACK');A.ok(x.blocked);A.equal(ack.nativeComplete,true);A.equal(parse(y.raw.idb).walletYen,29900);A.equal(parse(y.raw.idbBackup).walletYen,28000);A.equal(x.raw.idb,y.raw.idb);A.equal(x.raw.idbBackup,y.raw.idbBackup)
 }else if(p.kind==='idb-payment-abort'){
  const x=s('native-abort-final'),y=s('abort-observer');A.ok(x.blocked);account(x.live,30000,false,0);account(parse(x.raw.ss),30000,false,0);account(parse(y.raw.idb),30000,false,0);A.doesNotMatch(x.receipt||'',PAY);A.equal(x.trace.armed.fired,1);const fault=trace(x).find(v=>v.kind==='fault-native-idb-abort');A.ok(fault&&trace(x).some(v=>v.kind==='idb-abort'&&v.id===fault.id));
 }else if(['idb-newer','private-newer','idb-private-fail'].includes(p.kind)){
  const a=s('admitted-before-UI'),x=s('native-idb-confirmed-receipt'),y=s('actual-IDB-reload'),before=s('payment-before'),cash=p.kind==='idb-private-fail'?30000:31000;account(a.live,cash,false,0);account(x.live,cash-180,true,1);account(parse(x.raw.idb),cash-180,true,1);account(y.live,cash-180,true,1);account(parse(y.raw.idb),cash-180,true,1);A.match(x.receipt,PAY);
  verifyActualIDBPayment(x,cash,p.kind,load('native-IDB-actual-ordered-proof'));
  if(p.kind==='idb-private-fail'){A.equal(x.raw.ss,before.raw.ss);A.equal(x.raw.w,before.raw.w)}
  else account(parse(x.raw.ss),cash-180,true,1);
 }else if(p.kind==='FX-marked'){
  const dirs=['FX-before','FX-paid','FX-takeover'],ss=dirs.map(n=>s(n+'-eight')),heads=ss.map(v=>exactEight(v,1)),inert=dirs.map((n,i)=>strictOther(load(n+'-strict-other-mirrors'),ss[i]));account(heads[0],130000,false,0);account(heads[1],129820,true,1);account(heads[2],129820,true,1);A.ok(heads[0].junTradeV1.pending);for(let i=1;i<3;i++){A.deepEqual(heads[i].junTradeV1,heads[0].junTradeV1);A.deepEqual(inert[i],inert[0])}
 }else if(p.kind==='Smart-paid-free-takeover'){
  const a=s('Smart-before'),free=s('Smart-free-exit'),active=exactEight(s('Smart-active-eight'),2),paid=exactEight(s('Smart-paid-once-eight'),2),result=load('Smart-receipt'),first=load('Smart-active-native-status'),resume=load('Smart-resume-native-status'),launched=load('Smart-native-launch-state'),afterStatus=load('Smart-after-actual-reload-status'),afterRaw=exactEight(s('Smart-after-settlement-reload-eight'),2);smartInput(s('Smart-real-input-launch'),load('Smart-native-ready'),launched);A.equal(free.live.rpg.medals,a.live.rpg.medals);A.equal(free.live.walletYen,a.live.walletYen);A.equal(active.rpg.medals,a.live.rpg.medals-20);A.equal(first.active.id,launched.active.id);A.equal(first.active.id,resume.active.id);A.equal(active.rpg.smartPhysicalV1.active.id,first.active.id);A.equal(paid.rpg.smartPhysicalV1.last.id,result.last.id);A.equal(first.active.checkpoint.events.filter(v=>v.kind==='release').length,1);A.equal(resume.active.checkpoint.events.filter(v=>v.kind==='release').length,1);A.equal(resume.active.checkpoint.ledger.consumed,1);A.equal(result.active,null);A.equal(result.last.id,first.active.id);A.equal(result.last.cost,20);A.equal(result.last.kind,'played');A.equal(result.balance,a.live.rpg.medals-20+result.last.amount);A.equal(paid.rpg.medals,result.balance);A.equal(paid.walletYen,a.live.walletYen);A.equal(afterStatus.active,null);A.deepEqual(afterStatus.last,result.last);A.equal(afterStatus.balance,result.balance);A.equal(afterRaw.rpg.medals,result.balance);A.equal(afterRaw.walletYen,a.live.walletYen);A.deepEqual(afterRaw.rpg.smartPhysicalV1.last,paid.rpg.smartPhysicalV1.last)
 }else if(p.kind==='audio-online-normal-and-stop'){
  const z=load('audio-native-save-delete'),a=s('audio-before-stop'),b=s('audio-after-real-stop'),ack=load('audio-B-native-ack');A.equal(z.beforeName,'native-diagnostic-silence.wav');A.ok(z.beforeBytes>44);A.equal(z.cleared,true);A.equal(z.after,null);A.ok(b.blocked);A.ok(trace(b).some(x=>x.kind==='native-storage-event'&&x.trusted&&x.key===B));A.equal(ack.ok,true);A.notEqual(ack.old,ack.after);A.equal(b.raw.lb,ack.after);const audio=v=>trace(v).filter(x=>x.kind==='idb-put'&&x.db==='DopaminePachinkoAudioDB');A.ok(audio(a).length>0);A.equal(audio(b).length,audio(a).length);for(const v of audio(a))A.ok(trace(a).some(x=>x.kind==='idb-complete'&&x.id===v.id))
 }else throw Error('unhandled lane '+p.kind);
 return {label:row.label,kind:p.kind,verifiedRaw:true};
}
function summary(root){const x=JSON.parse(fs.readFileSync(P.join(root,'summary.json')));A.equal(x.scope,'R3C_EXCLUSIVE_OWNER_ACTUAL_NONMERGE');A.deepEqual(x.plan,expected);A.equal(x.rows.length,expected.length);A.deepEqual(x.rows.map(r=>r.label),expected.map(label));const result=x.rows.map((r,i)=>verifyLane(r,expected[i],P.join(root,r.label)));return {scope:x.scope,actualRunOnly:true,rawLanes:result.length,oldOriginalNGExplicit:3,allRawVerified:true,result}}
function modelIDB(privateFail=false){
 const cash=30000,head=JSON.stringify({version:5,walletYen:cash-180,rpg:{islandLemonSoda:true},cashLedger:[{delta:-180}]}),back=JSON.stringify({version:5,walletYen:cash,rpg:{},cashLedger:[]}),older=JSON.stringify({version:5,walletYen:cash-50,rpg:{},cashLedger:[]});
 const events=[];let time=0,req=0;const push=(kind,x={})=>{const e={kind,at:++time,...x};events.push(e);return e},raw=v=>({present:true,rawType:'string',raw:v,rawBytes:Buffer.byteLength(v),rawSHA256:sha(v)}),readback=v=>({readback:v,readbackBytes:Buffer.byteLength(v),readbackSHA256:sha(v)});
 const begin=(id,mode)=>push('idb-tx',{id,name:'JunchanAutoSaveDB',mode,stores:['saves']}),end=(id,mode)=>push('idb-complete',{id,name:'JunchanAutoSaveDB',mode,trusted:true});
 const read=(id,mode,key,v)=>{const c={id,db:'JunchanAutoSaveDB',mode,store:'saves',key,request:++req};push('idb-get-call',c);push('idb-get-success',{...c,trusted:true,...raw(v)})};
 const put=(id,key,v,value)=>{const c={id,db:'JunchanAutoSaveDB',mode:'readwrite',store:'saves',key,request:++req};push('idb-put',{...c,value,...raw(v)});push('idb-put-success',{...c,resultKey:key,trusted:true,...raw(v)})};
 push('leased-IDB-proof-armed',{armKind:privateFail?'privateThrow':'idbObserve',expected:cash-180});begin(1,'readwrite');read(1,'readwrite',K,back);read(1,'readwrite',B,older);put(1,B,back,{});put(1,K,head,{wallet:cash-180,ledger:1});end(1,'readwrite');
 begin(2,'readonly');read(2,'readonly',K,head);read(2,'readonly',B,back);const first=end(2,'readonly');
 const firstPrivate=push('storage-attempt',{where:'session',key:B,...raw(back)});push('storage-native-set',{where:'session',key:B,...raw(back),...readback(back)});
 push('storage-attempt',{where:'session',key:K,...raw(head)});push(privateFail?'fault-private-controlled':'storage-native-set',{where:'session',key:K,...raw(head),...(privateFail?{}:readback(head))});
 push('window-name-attempt',raw(head));const lastPrivate=push(privateFail?'window-name-fault':'window-name-native-set',{...raw(head),...(privateFail?{}:readback(head))});
 begin(3,'readonly');read(3,'readonly',K,head);read(3,'readonly',B,back);const second=end(3,'readonly');const receipt=push('receipt-dom',{text:'持ち物に1本入れました'});
 const claimed={commitTx:1,firstReadTx:2,secondReadTx:3,headSHA:sha(head),backupSHA:sha(back),firstComplete:first.at,privateFirst:firstPrivate.at,privateLast:lastPrivate.at,secondComplete:second.at,receipt:receipt.at};
 return {cash,kind:privateFail?'idb-private-fail':'idb-newer',s:{trace:{events,overflow:false,armed:{nameInstalled:true,nameFault:privateFail?1:0,fired:privateFail?1:0}},raw:{idb:head,idbBackup:back,ss:privateFail?back:head,w:privateFail?back:head}},claimed,head,back,older}
}
function idbSelfCheck(){
 const check=m=>verifyActualIDBPayment(m.s,m.cash,m.kind,m.claimed);check(modelIDB());check(modelIDB(true));
 const neg=[
  m=>{const e=m.s.trace.events.find(x=>x.kind==='idb-get-success'&&x.id===3&&x.key===K);e.id=77}, // unrelated readonly result
  m=>{const e=m.s.trace.events.find(x=>x.kind==='idb-get-success'&&x.id===3&&x.key===B);e.raw=m.older;e.rawSHA256=sha(e.raw);e.rawBytes=Buffer.byteLength(e.raw)},
  m=>{m.s.trace.events.find(x=>x.kind==='idb-get-success'&&x.id===2&&x.key===K).rawSHA256='0'.repeat(64)},
  m=>{const e=m.s.trace.events;const i=e.findIndex(x=>x.kind==='idb-tx'&&x.id===3);const j=e.findIndex(x=>x.kind==='window-name-native-set');const [x]=e.splice(i,1);e.splice(j,0,x);e.forEach((x,i)=>x.at=i+1)},
  m=>{const e=m.s.trace.events;const i=e.findIndex(x=>x.kind==='idb-complete'&&x.id===2);const j=e.findIndex(x=>x.kind==='storage-attempt'&&x.key===B);const [x]=e.splice(i,1);e.splice(j,0,x);e.forEach((x,i)=>x.at=i+1)},
  m=>{m.s.trace.events.filter(x=>x.id===3).forEach(x=>x.id=2)},
  m=>{m.s.trace.events.find(x=>x.kind==='idb-get-success'&&x.id===2&&x.key===B).trusted=false},
  m=>{m.s.trace.events.find(x=>x.kind==='idb-get-call'&&x.id===2&&x.key===K).request=999},
  m=>{m.s.trace.events.find(x=>x.kind==='idb-complete'&&x.id===3).kind='idb-error'},
  m=>{m.s.trace.events.find(x=>x.kind==='idb-put-success'&&x.id===1&&x.key===K).resultKey=B},
  m=>{m.s.trace.events.find(x=>x.kind==='window-name-fault').kind='window-name-native-set'}
 ];
 for(let i=0;i<neg.length;i++){const x=modelIDB(i===10);neg[i](x);A.throws(()=>check(x),'IDB native pair/order negative accepted '+i)}return neg.length
}
function correctedGateSelfCheck(){
 const makeStory=()=>{const x={version:5,walletYen:3500,lastSavedAt:12};return {hasCore:true,coreMode:'story',live:x,story:{local:JSON.stringify(x)}}};storyCore(makeStory());
 A.ok(captureNamesOK('intentional-old-two-writer-NG',['original-new-contract-expected-NG.json']));A.ok(!captureNamesOK('ordinary',['original-new-contract-expected-NG.json']));A.ok(!captureNamesOK('intentional-old-two-writer-NG',['unrelated-NG.json']));A.ok(!captureNamesOK('intentional-old-two-writer-NG',['foo-capture-error.json']));
 const makeLegacy=()=>({hasCore:false,blocked:'別のタブで自由生活をプレイ中',legacyBlockedDOM:{heading:'別のタブで自由生活をプレイ中',button:'再読み込み',visible:true,inertSiblings:true,buttonHeight:50,zIndex:'2147483647'},trace:{events:[],overflow:false}});legacyBlocked(makeLegacy());
 const makeSmart=()=>{const cp={events:[{kind:'press'},{kind:'release'}],ledger:{consumed:1}},active={id:'s01',checkpoint:cp};return {s:{live:{rpg:{smartPhysicalV1:{active}}},trace:{overflow:false,events:[{kind:'smart-native-key',type:'keydown',key:' ',code:'Space',target:'bellShoot',trusted:true,repeat:false,at:1000,eventTime:100,disabled:'false'},{kind:'smart-native-aria',attr:'aria-pressed',pressed:'true',at:1001},{kind:'smart-native-key',type:'keyup',key:' ',code:'Space',target:'bellShoot',trusted:true,repeat:false,at:1420,eventTime:520}]}},ready:{disabled:'false',pressed:'false',focus:true,left:'10',at:99},launched:{active}}};const good=makeSmart();smartInput(good.s,good.ready,good.launched);
 const neg=[()=>storyCore({...makeStory(),coreMode:'free'}),()=>{const v=makeStory();v.story.local=JSON.stringify({...v.live,walletYen:3499});storyCore(v)},()=>{const v=makeStory();v.live.gameMode='free';storyCore(v)},()=>legacyBlocked({...makeLegacy(),hasCore:true}),()=>{const v=makeLegacy();v.legacyBlockedDOM.visible=false;legacyBlocked(v)},()=>{const v=makeLegacy();v.trace.events=[{kind:'idb-put',at:1}];legacyBlocked(v)},()=>{const v=makeSmart();v.ready.disabled='true';smartInput(v.s,v.ready,v.launched)},()=>{const v=makeSmart();v.s.trace.events[0].trusted=false;smartInput(v.s,v.ready,v.launched)},()=>{const v=makeSmart();v.s.trace.events[0].eventTime=10;smartInput(v.s,v.ready,v.launched)},()=>{const v=makeSmart();v.s.trace.events[2].eventTime=130;smartInput(v.s,v.ready,v.launched)},()=>{const v=makeSmart();v.launched.active.checkpoint.events=[];smartInput(v.s,v.ready,v.launched)},()=>{const v=makeSmart();v.launched.active.checkpoint.ledger.consumed=2;smartInput(v.s,v.ready,v.launched)}];for(const fn of neg)A.throws(fn);return neg.length+3
}
if(process.argv[2]==='--self-check'){
 const base={version:5,freeSaveHeadVersion:1,lastSavedAt:200,walletYen:29820,rpg:{islandLemonSoda:true},cashLedger:[{delta:-180}]},head=JSON.stringify(base),prior=JSON.stringify({...base,lastSavedAt:100,walletYen:30000}),backup=JSON.stringify({version:6,format:'junsei:linked-free:previous-v5:1',previousFreeV5:prior}),x={live:base,raw:{ls:head,ss:head,w:head,idb:head,lb:backup,sb:backup,wb:backup,idbBackup:backup},trace:{events:[],overflow:false}};A.equal(exactEight(x,1).walletYen,29820);account(base,29820,true,1);const neg=[()=>exactEight({...x,raw:{...x.raw,idb:prior}},1),()=>exactEight({...x,raw:{...x.raw,sb:null}},1),()=>exactEight({...x,live:{...base,walletYen:30000}},1),()=>exactEight({...x,trace:{events:[],overflow:true}},1),()=>exactEight(x,2),()=>account(base,30000,true,1),()=>readOnly({hasCore:true,live:null,blocked:'閲覧のみ',trace:{events:[],overflow:false}}),()=>noShared({trace:{events:[{kind:'idb-open',at:1}],overflow:false}})];for(const f of neg)A.throws(f);A.equal(expected.length,28);A.equal(new Set(expected.map(label)).size,28);const idbNeg=idbSelfCheck(),fixedNeg=correctedGateSelfCheck();console.log('R3C_RAW_VERIFIER_STATIC_28_PLAN_1_POSITIVE_8_NEGATIVE_PLUS_IDB_2_POSITIVE_'+idbNeg+'_NEGATIVE_PLUS_CORRECTED_4_POSITIVE_'+fixedNeg+'_NEGATIVE_NO_BROWSER');process.exit(0)
}
try{console.log(JSON.stringify(summary(P.resolve(process.argv[2])),null,2))}catch(e){console.log(JSON.stringify({allRawVerified:false,error:String(e.stack||e)},null,2));process.exitCode=1}
