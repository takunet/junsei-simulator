'use strict';
const U=require('./support.cjs'),N=require('./qa/natural.cjs'),F=require('./legacy-faults.cjs');
const {A,fs,P,G,K,B,S,O,sha,raw,canonical,elapsed,write,cleanBody,digest,account,marks,live,context,app,click,ownerReady,boot,spectacle,takeover,toQuote,pay,snap,capture,eight,fixture,seed}=U;
const MAIN='214b5829a455bee6fe786fda422f807f45c08986',TREE='7fd9168a2bd9bef29e769016bc5126ac4e4a9938',PROD='0e97e892d2319e31c762a740b5d0a44ec634e720',TEST='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065';
const expected={'old-on':'a1ba63d6f82cce24f71512901d1e6b70b18c3a8fc87a4bc9a588f171bc001ef4','old-off':null,'new-on':'36a6c8fd2fc0550f20e805f75dab19d000000076719bcd23f192a6b2a8da48a4','new-off':'700b2a55c74d62758b56243aab2f0d6c158bdb3ef175eda80b2c5cc0a2677375'};
const pinned=require('./actual-four.json');expected['old-off']=pinned.modes['old-off'].standaloneSHA;
const plan=[
 ...[[320,568],[390,844],[667,375],[1365,900]].map(([w,h])=>({kind:'ordinary',variant:'new-on',w,h})),
 {kind:'ordinary',variant:'new-off',w:390,h:844},
 {kind:'old-lease',w:390,h:844},
 {kind:'old-line35-throw',w:390,h:844},{kind:'old-line35-noop',w:390,h:844},
 {kind:'intentional-old-two-writer-NG',w:390,h:844},
 ...['headThrow','headNoop','B-head','B-backup'].map(kind=>({kind,w:390,h:844})),
 ...['legacy-v4','legacy-tie','legacy-future','private-late-recovery','partial-slot','transient-idb','idb-newer','private-newer','idb-tie','idb-ordinary-external','idb-payment-abort','idb-private-fail'].map(kind=>({kind,w:390,h:844})),
 {kind:'FX-marked',w:390,h:844},{kind:'Smart-paid-free-takeover',w:1365,h:900},{kind:'audio-online-normal-and-stop',w:390,h:844}
];
const PAY=/持ち物に1本入れました/,LOCK='junsei.free.save.v1:'+K;
function lease(s,mode){const locks=s.locks?.held.filter(x=>x.name===LOCK);A.equal(locks?.length,1);A.equal(locks[0].mode,mode);return locks[0].clientId}
async function released(p){await p.waitForFunction(async name=>!(await navigator.locks.query()).held.some(x=>x.name===name),LOCK,{timeout:12000})}
const silentFile=()=>{const n=1600,ab=new ArrayBuffer(44+n),v=new DataView(ab);const str=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i))};str(0,'RIFF');v.setUint32(4,36+n,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n,true);return new File([ab],'native-diagnostic-silence.wav',{type:'audio/wav'})};;
function noCore(s){A.equal(s?.hasCore,false)}
function body(s,c,b,l){account(s.live,c,b,l)}
function shared(s,c,b,l){account(JSON.parse(s.raw.ls),c,b,l)}
async function ordinary(c,ctx){
 const {w,variant,out}=ctx,a=await c.newPage(),b=await c.newPage();ctx.pages={a,b};
 await boot(a,w,true,variant);const before=await capture(a,out,'owner-before');body(before,30000,false,0);const ownerLease=lease(before,'exclusive');
 await spectacle(b,w,variant);await capture(b,out,'spectator-before');await spectacle(b,w,variant,'',true);const spectator=await capture(b,out,'spectator-after-reload-owner-active');noCore(spectator);A.equal(lease(spectator,'exclusive'),ownerLease);
 await b.screenshot({path:P.join(out,'spectator-actual.png'),animations:'disabled'});
 A.equal(spectator.trace.events.filter(x=>['storage-native-set','storage-remove','idb-put','idb-delete'].includes(x.kind)).length,0);
 await toQuote(a,w);await pay(a,w);const paid=await capture(a,out,'paid-immediate');body(paid,29820,true,1);shared(paid,29820,true,1);
 // Original line35 immediate account invariant, not a delayed substitute.
 A.equal(JSON.parse(paid.raw.ls).walletYen,paid.live.walletYen);A.equal(!!JSON.parse(paid.raw.ls).rpg.islandLemonSoda,true);
 await b.waitForFunction(k=>JSON.parse(window.__r3diag.local(k)||'null')?.walletYen===29820,K);
 const bPaid=await capture(b,out,'spectator-paid-native');noCore(bPaid);A.ok(bPaid.trace.events.some(x=>x.kind==='native-storage-event'&&x.trusted&&x.key===K&&x.next?.wallet===29820&&x.next?.ledger===1),'native B paid storage event missing');
 await eight(a,out,'paid-eight',1);
 await a.goto(O+'/__observer/');await b.waitForFunction(()=>window.__r3diag.status().events.some(x=>x.kind==='peer-native-pagehide'&&x.trusted),null,{timeout:10000});const left=await capture(b,out,'owner-native-pagehide-peer');A.ok(left.trace.events.some(x=>x.kind==='peer-native-pagehide'&&x.trusted));await released(b);await takeover(b,w);const resumed=await capture(b,out,'takeover-immediate');body(resumed,29820,true,1);shared(resumed,29820,true,1);A.notEqual(lease(resumed,'exclusive'),ownerLease);await eight(b,out,'takeover-eight',1);
 const third=await c.newPage();ctx.pages.third=third;await spectacle(third,w,variant);noCore(await capture(third,out,'third-spectator'));
 if(w===390&&variant==='new-on'){const story=await c.newPage();ctx.pages.story=story;const freeBefore=await eight(b,out,'before-independent-Story-eight',1);await story.goto(O+'/?mode=story&variant='+variant);await story.waitForFunction(()=>window.__JUN_CORE?.mode==='story');A.equal(await story.evaluate(()=>window.__JUN_CORE.persist(false)),true);const st=await capture(story,out,'independent-Story-writer');A.equal(st.coreMode,'story');A.ok(st.story.local);A.ok(st.live.gameMode===undefined||st.live.gameMode==='story');A.equal(canonical(cleanBody(JSON.parse(st.story.local))),canonical(cleanBody(st.live)));const freeAfter=await eight(b,out,'after-independent-Story-eight',1);body(freeAfter,29820,true,1);A.equal(canonical(cleanBody(freeAfter.live)),canonical(cleanBody(freeBefore.live)));}
 // Actual bridge writer routes on owner only; preserve the paid receipt first.
 A.equal(await b.evaluate(()=>window.__JUN_CORE.saveToSlot(1)),true);
 A.equal(await b.evaluate(()=>window.__JUN_CORE.getSaveSlots()[0].walletYen),29820);await capture(b,out,'owner-slot-saved');
 A.equal(await b.evaluate(()=>{const c=window.__JUN_CORE;return c.setSave({...c.getSave(),walletYen:31000})}),true);await capture(b,out,'owner-setsave-31000');
 A.equal(await b.evaluate(()=>window.__JUN_CORE.loadFromSlot(1)),true);body(await capture(b,out,'owner-slot-restored'),29820,true,1);
 A.equal(await b.evaluate(()=>window.__JUN_CORE.deleteSaveSlot(1)),true);await capture(b,out,'owner-slot-deleted');
 await b.evaluate(()=>window.__JUN_CORE.openDrawer('codex'));
 const code=await b.evaluate(()=>JSON.stringify({...window.__JUN_CORE.getSave(),walletYen:31000}));
 await b.locator('#saveCodeBox').fill(code);await b.locator('#loadCodeBtn').click();await b.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).walletYen===31000,K);
 await b.evaluate(()=>window.__JUN_CORE.closeDrawer());await capture(b,out,'owner-imported-31000');
 A.equal(await b.evaluate(()=>window.__JUN_CORE.resetKeepMeta({cash:30000,career:'student'})),true);const reset=await capture(b,out,'owner-manual-slot-import-reset');A.equal(reset.live.walletYen,30000);A.equal(reset.live.freeSaveHeadVersion,1);A.equal(JSON.parse(reset.raw.ls).walletYen,30000);
 return {width:w,variant,ownerOne:true,spectatorNoCore:true,paidImmediate:true,mirror8TwoPhases:true,takeoverActual:true,manualSlotImportReset:true};
}
async function oldLease(c,ctx){
 const {w,out}=ctx,a=await c.newPage(),b=await c.newPage();ctx.pages={a,b};
 await boot(a,w,true,'old-on');await a.waitForFunction(k=>typeof localStorage.getItem(k)==='string',K);A.equal(await a.evaluate(()=>window.__JUN_CORE.persist(false)),true);await a.waitForFunction(async name=>(await navigator.locks.query()).held.some(x=>x.name===name&&x.mode==='shared'),LOCK,{timeout:12000});const old=await capture(a,out,'old-unmarked');A.equal(JSON.parse(old.raw.ls).freeSaveHeadVersion,undefined);const oldOwner=lease(old,'shared');
 await spectacle(b,w);const stopped=await capture(b,out,'new-blocked-old-shared-lease');noCore(stopped);A.equal(lease(stopped,'shared'),oldOwner);A.equal(JSON.parse(stopped.raw.ls).freeSaveHeadVersion,undefined);
 A.equal(stopped.trace.events.filter(x=>x.kind==='storage-native-set'||x.kind==='idb-put').length,0);
 A.equal(await a.evaluate(()=>window.__JUN_CORE.persist(false)),true);
 const prior=await capture(a,out,'old-last-confirmed');await a.close();await released(b);await takeover(b,w);const newOwner=await eight(b,out,'migrated-eight',1);A.equal(newOwner.live.walletYen,prior.live.walletYen);A.notEqual(lease(newOwner,'exclusive'),oldOwner);A.equal(newOwner.live.freeSaveHeadVersion,1);A.equal(JSON.parse(newOwner.raw.ls).freeSaveHeadVersion,1);
 const third=await c.newPage();ctx.pages.third=third;await spectacle(third,w);
 const legacyReader=await c.newPage();ctx.pages.legacyReader=legacyReader;await legacyReader.goto(app('old-on'));
 // Exact old R11 blockedPage has no id; identify its actual top-level DOM.
 await legacyReader.waitForFunction(()=>Array.from(document.body.children).some(x=>x.style.zIndex==='2147483647'&&x.querySelector('h2')&&Array.from(x.querySelectorAll('button')).some(b=>b.textContent==='再読み込み')&&x.getBoundingClientRect().height>0),null,{timeout:16000});
 const legacyBlocked=await capture(legacyReader,out,'old-reader-blocked-by-new-exclusive');A.ok(legacyBlocked.blocked&&legacyBlocked.legacyBlockedDOM?.visible&&legacyBlocked.legacyBlockedDOM.inertSiblings);A.equal(legacyBlocked.legacyBlockedDOM.button,'再読み込み');A.match(legacyBlocked.legacyBlockedDOM.heading,/別のタブで自由生活をプレイ中/);A.equal(legacyBlocked.hasCore,false);A.equal(lease(legacyBlocked,'exclusive'),lease(newOwner,'exclusive'));A.equal(legacyBlocked.trace.events.filter(x=>x.kind==='storage-native-set'||x.kind==='idb-put').length,0);
 await legacyReader.screenshot({path:P.join(out,'old-reader-blocked-actual.png'),animations:'disabled'});const denied={canReplace:await legacyReader.evaluate(()=>window.__JUN_CORE?.canReplaceSave()??false),persist:await legacyReader.evaluate(()=>window.__JUN_CORE?.persist(false)??false)};A.deepEqual(denied,{canReplace:false,persist:false});write(out,'old-reader-denied-native-bridges',denied);
 await b.close();await third.close();await released(legacyReader);await legacyReader.reload();
 await legacyReader.waitForFunction(async name=>window.__JUN_CORE?.canReplaceSave()&&((await navigator.locks.query()).held.some(x=>x.name===name&&x.mode==='exclusive')),LOCK,{timeout:16000});
 await boot(legacyReader,w,false,'old-on','',false);const oldResumed=await eight(legacyReader,out,'old-reader-marked-exclusive-eight',1);A.equal(oldResumed.live.walletYen,newOwner.live.walletYen);lease(oldResumed,'exclusive');
 return {oldSharedLeaseDeniedMigration:true,oldWriterPreserved:true,migratedAfterRelease:true,marker1:true,oldReaderStrictOrBlocked:true};
}
async function faultLocal(c,ctx){
 const {kind,w,out}=ctx,a=await c.newPage(),b=await c.newPage();ctx.pages={a,b};
 await boot(a,w,true);await spectacle(b,w);await toQuote(a,w);const before=await capture(a,out,'before');
 const prior=kind==='B-head'?before.raw.ls:before.raw.lb;
 if(kind.startsWith('B-')){A.ok(prior);await b.evaluate(()=>window.__r3diag.listen());}
 await a.evaluate(({kind,prior})=>window.__r3diag.arm(kind,29820,prior),{kind,prior});
 await click(a,'ferrySodaCarry',w);
 // The explicit failure overlay is authoritative. Do not wait for a precise
 // error phrase under an inert old UI; always capture final original state.
 await marks(a).waitFor({timeout:16000});
 if(kind.startsWith('B-'))await b.waitForFunction(()=>window.__r3diag.status().ack?.ok===true,null,{timeout:8000});
 const at=await capture(a,out,'immediate-fault-final-A'),ob=await capture(b,out,'immediate-fault-final-B');A.ok(at&&ob);A.ok(at.blocked);A.equal(at.trace.armed.fired,1);A.doesNotMatch(at.receipt||'',PAY);
 A.equal(await a.evaluate(()=>window.__JUN_CORE.canReplaceSave()),false);A.equal(await a.evaluate(()=>window.__JUN_CORE.persist(false)),false);
 if(kind==='headThrow'||kind==='headNoop'){body(at,30000,false,0);shared(at,30000,false,0);A.equal(digest(at.raw.ss)?.wallet,30000);A.equal(digest(at.raw.w)?.wallet,30000)}
 else{
  const ack=ob.trace.ack;A.equal(ack.ok,true);A.equal(ack.after,prior);A.equal(ack.target,kind==='B-head'?K:B);A.equal(at.raw[kind==='B-head'?'ls':'lb'],prior);
  // Real external direct writer is not a normal B app; B has no Core.
  noCore(ob);A.ok(ob.trace.events.some(v=>v.kind==='B-native-write'&&v.ok));A.ok(at.trace.events.some(v=>v.kind==='native-storage-event'&&v.trusted&&v.key===ack.target),'actual A native event missing');
  A.ok(at.live.walletYen===30000||at.live.walletYen===29820);A.ok([0,1].includes(at.live.cashLedger.filter(v=>v.delta===-180).length));
 }
 await a.waitForTimeout(2700);const later=await capture(a,out,'after-autosave-interval');A.doesNotMatch(later.receipt||'',PAY);
 if(kind.startsWith('B-'))A.equal(later.raw[kind==='B-head'?'ls':'lb'],prior);
 await a.reload();await a.waitForFunction(()=>!!window.__JUN_CORE||!!document.getElementById('junFreeSaveBlocked'),null,{timeout:16000});const rr=await capture(a,out,'actual-reload-outcome');A.ok(rr.blocked||rr.hasCore);
 // Marked shared head regressed against newer private may correctly block
 // recovery. A successful re-entry must never invent a second debit.
 if(rr.hasCore){A.ok([30000,29820].includes(rr.live.walletYen));A.ok(rr.live.cashLedger.filter(x=>x.delta===-180).length<=1);A.equal(rr.live.walletYen,JSON.parse(rr.raw.ls).walletYen)}
 return {kind,noSuccessReceipt:true,originalBActualAck:kind.startsWith('B-')?ob.trace.ack:null,reloadBlocked:!!rr.blocked,finalEvidence:true};
}
async function candidateFixture(c,ctx){
 const {kind,w,out}=ctx,p=await c.newPage();ctx.pages.a=p;
 const main=raw(fixture(30000,100,null,kind==='legacy-v4'?4:5)),other=raw(fixture(29000,100));
 await seed(p,{local:kind==='legacy-future'?raw({...fixture(),version:9}):main,session:kind==='legacy-tie'?other:main,idb:kind==='legacy-future'?raw({...fixture(),version:9}):main});
 await p.goto(app());
 if(kind==='legacy-v4'){await ownerReady(p);const s=await eight(p,out,'legacy-normalized-marker1-eight',1);A.equal(s.live.version,5);A.equal(s.live.walletYen,30000);return {legacyActualMigration:true,marker1:true}}
 await marks(p).waitFor();const s=await capture(p,out,'legacy-protected');noCore(s);A.equal(s.raw.ls,kind==='legacy-future'?raw({...fixture(),version:9}):main);A.equal(s.trace.events.filter(v=>v.kind==='storage-native-set'||v.kind==='idb-put').length,0);return {protectedBeforeCore:true,sharedWrites:0};
}
async function privateCases(c,ctx){
 const {kind,w,out}=ctx,p=await c.newPage(),q=await c.newPage();ctx.pages={a:p,b:q};const base=raw(fixture(30000,100)),back=raw(fixture(30000,90));
 await seed(p,{local:base,session:base,idb:base,backup:back});await q.goto(O+'/__observer/');
 const mode=kind==='private-late-recovery'?'private':kind==='partial-slot'?'partial':'transient';await p.goto(app('new-on',mode));
 if(kind!=='private-late-recovery'){
  await marks(p).waitFor();const s=await capture(p,out,'no-lease-protected',false);noCore(s);A.equal(s.trace.events.filter(v=>v.kind==='idb-open'||v.kind==='idb-put'||v.kind==='storage-native-set').length,0);const observer=await capture(q,out,'underlying-unchanged');A.equal(observer.raw.ls,base);A.equal(observer.raw.idb,base);return {protectedBeforeCore:true,sharedWrites:0,idbOpens:0}
 }
 await boot(p,w,false,'new-on',mode,false);A.match(await p.locator('#junFreeOfflineSave').textContent(),/このタブ内のみ/);
 await toQuote(p,w);await pay(p,w);const s=await capture(p,out,'private-paid',false);body(s,29820,true,1);A.equal(digest(s.raw.ss).wallet,29820);A.equal(s.raw.ls,base);
 A.equal(await p.evaluate(()=>window.__JUN_CORE.saveToSlot(1)),false);A.equal(await p.evaluate(()=>window.__JUN_CORE.loadFromSlot(1)),false);
 const privateAudio=await p.evaluate(async src=>{const f=(new Function('return ('+src+')'))()();const z=window.__JUN_CORE.sfx;z.init();const name=await z.saveCustomAudio('rushBgm',f),cleared=await z.clearCustomAudio('rushBgm');return {name,cleared,hasDB:!!z.db}},silentFile.toString());A.equal(privateAudio.name,'native-diagnostic-silence.wav');A.equal(privateAudio.cleared,true);A.equal(privateAudio.hasDB,false);write(out,'private-memory-audio-no-IDB',privateAudio);
 A.equal(s.trace.events.filter(v=>v.kind==='idb-open'||v.kind==='idb-put'||v.kind==='storage-native-set'&&v.where==='local').length,0);
 await p.evaluate(()=>window.__r3diag.recovery());A.equal(await p.evaluate(()=>window.__JUN_CORE.persist(false)),false);await marks(p).waitFor();const final=await capture(p,out,'private-recovery-stop',false),observer=await capture(q,out,'underlying-unchanged');
 A.equal(observer.raw.ls,base);A.equal(observer.raw.idb,base);A.equal(final.trace.events.filter(v=>v.kind==='idb-open'||v.kind==='idb-put'||v.kind==='storage-native-set'&&v.where==='local').length,0);
 return {privatePaidOnce:true,lateRecoveryBlocked:true,sharedWrites:0,idbOpens:0,slotDenied:true};
}
async function leasedIDB(c,ctx){
 const {kind,w,out}=ctx,a=await c.newPage(),b=await c.newPage();ctx.pages={a,b};
 const seedHead=raw(fixture(kind==='private-newer'?25000:kind==='idb-newer'||kind==='idb-tie'?31000:30000,kind==='private-newer'?100:kind==='idb-newer'||kind==='idb-tie'?200:100));
 const privateRaw=raw(fixture(kind==='private-newer'?31000:kind==='idb-newer'||kind==='idb-tie'?25000:30000,kind==='private-newer'||kind==='idb-tie'?200:100)),backup=raw(fixture(30000,90));
 await seed(a,{session:privateRaw,idb:seedHead,backup});await b.goto(O+'/__observer/');await a.goto(app('new-on','idb'));
 if(kind==='idb-tie'){await marks(a).waitFor();noCore(await capture(a,out,'tie-blocked'));const obs=await capture(b,out,'tie-underlying');A.equal(obs.raw.idb,seedHead);return {sameStampDifferentBodyBlocked:true}}
 await ownerReady(a);const start=await capture(a,out,'admitted-before-UI');const cash=kind==='idb-newer'||kind==='private-newer'?31000:30000;A.equal(start.live.walletYen,cash);
 await boot(a,w,false,'new-on','idb',false);
 if(kind==='idb-ordinary-external'){
  const h=raw(fixture(29900,80)),bk=raw(fixture(28000,70));const ack=await b.evaluate(({h,bk})=>window.__r3diag.nativeIDBWrite(h,bk),{h,bk});A.equal(ack.nativeComplete,true);write(out,'external-native-IDB-ACK',ack);
  A.equal(await a.evaluate(()=>window.__JUN_CORE.persist(true)),true);await marks(a).waitFor();const s=await capture(a,out,'ordinary-shared-drift-stop'),obs=await capture(b,out,'external-preserved');A.equal(obs.raw.idb,h);A.equal(obs.raw.idbBackup,bk);A.ok(s.blocked);A.equal(await a.evaluate(()=>window.__JUN_CORE.persist(false)),false);return {privateBooleanTrue:true,nativeExternalHeadBackupPreserved:true}
 }
 await toQuote(a,w);const before=await capture(a,out,'payment-before');
 if(['idb-payment-abort','idb-private-fail','idb-newer','private-newer'].includes(kind))await a.evaluate(({kind,expected})=>window.__r3diag.arm(kind,expected),{kind:kind==='idb-payment-abort'?'idbAbort':kind==='idb-private-fail'?'privateThrow':'idbObserve',expected:cash-180});
 if(kind!=='idb-payment-abort')A.equal(await a.evaluate(()=>window.__r3diag.status().armed?.nameInstalled),true,'native window.name observation hook is required');
 if(kind==='idb-payment-abort'){await click(a,'ferrySodaCarry',w);await marks(a).waitFor();const s=await capture(a,out,'native-abort-final');body(s,30000,false,0);A.doesNotMatch(s.receipt||'',PAY);A.equal(s.trace.armed.fired,1);A.ok(s.trace.events.some(e=>e.kind==='fault-native-idb-abort'));A.ok(s.trace.events.some(e=>e.kind==='idb-abort'));const obs=await capture(b,out,'abort-observer');A.equal(digest(obs.raw.idb).wallet,30000);A.equal(digest(s.raw.ss).wallet,30000);return {nativeAbortNoReceiptNoDebit:true}}
 await pay(a,w);const s=await capture(a,out,'native-idb-confirmed-receipt');body(s,cash-180,true,1);A.equal(digest(s.raw.idb).wallet,cash-180);
 const ev=s.trace.events,receipt=ev.find(x=>x.kind==='receipt-dom'&&PAY.test(x.text));A.ok(receipt,'actual DOM receipt mutation missing');
 const pos=x=>ev.indexOf(x),beforeEvent=(x,y)=>{A.ok(x&&y&&pos(x)<pos(y)&&x.at<=y.at)};
 const arm=ev.find(x=>x.kind==='leased-IDB-proof-armed'),puts=ev.filter(x=>x.kind==='idb-put'&&x.db==='JunchanAutoSaveDB'&&x.key===K&&x.value?.wallet===cash-180&&x.value.ledger===1&&pos(x)>pos(arm)&&pos(x)<pos(receipt));A.equal(puts.length,1);const put=puts[0],backupPut=ev.find(x=>x.kind==='idb-put'&&x.id===put.id&&x.key===B),commit=ev.find(x=>x.kind==='idb-complete'&&x.id===put.id);A.ok(backupPut&&commit&&commit.trusted&&commit.mode==='readwrite');
 const head=put.raw,backupRaw=backupPut.raw;A.equal(head,s.raw.idb);A.equal(backupRaw,s.raw.idbBackup);
 const rawMatch=(x,v)=>{A.equal(x.present,true);A.equal(x.rawType,'string');A.equal(x.raw,v);A.equal(x.rawSHA256,sha(v));A.equal(x.rawBytes,Buffer.byteLength(v));};
 for(const q of [put,backupPut]){rawMatch(q,q.raw);const success=ev.find(x=>x.kind==='idb-put-success'&&x.request===q.request&&x.id===q.id);A.ok(success?.trusted);A.equal(success.resultKey,q.key);rawMatch(success,q.raw);beforeEvent(q,success);beforeEvent(success,commit)}
 const reads=ev.filter(x=>x.kind==='idb-tx'&&x.name==='JunchanAutoSaveDB'&&x.mode==='readonly'&&pos(x)>pos(commit)&&pos(x)<pos(receipt));A.equal(reads.length,2,'exactly two real authoritative readback transactions');
 const ends=[];
 for(const q of reads){const end=ev.find(x=>x.kind==='idb-complete'&&x.id===q.id);A.ok(end?.trusted);A.deepEqual(q.stores,['saves']);A.equal(ev.filter(x=>['idb-abort','idb-error','idb-get-error'].includes(x.kind)&&x.id===q.id).length,0);
  const get=ev.filter(x=>x.kind==='idb-get-success'&&x.id===q.id);A.equal(get.length,2);for(const [k,v] of [[K,head],[B,backupRaw]]){const success=get.find(x=>x.key===k),call=ev.find(x=>x.kind==='idb-get-call'&&x.id===q.id&&x.request===success?.request);A.ok(success?.trusted&&call);A.equal(success.store,'saves');A.equal(success.mode,'readonly');A.equal(success.db,'JunchanAutoSaveDB');A.equal(call.key,k);rawMatch(success,v);beforeEvent(q,call);beforeEvent(call,success);beforeEvent(success,end)}ends.push(end)}
 A.notEqual(reads[0].id,reads[1].id);beforeEvent(commit,reads[0]);beforeEvent(ends[1],receipt);
 const privateEvents=ev.filter(x=>pos(x)>pos(commit)&&pos(x)<pos(receipt)&&((x.where==='session'&&[K,B].includes(x.key)&&['storage-attempt','storage-native-set','fault-private-controlled'].includes(x.kind))||x.kind.startsWith('window-name-')));A.ok(privateEvents.length>=4);
 for(const q of privateEvents){beforeEvent(ends[0],q);beforeEvent(q,reads[1])}
 const sessionAttempt=privateEvents.find(x=>x.kind==='storage-attempt'&&x.key===K&&x.raw===head),windowAttempt=privateEvents.find(x=>x.kind==='window-name-attempt'&&x.raw===head);A.ok(sessionAttempt&&windowAttempt);rawMatch(sessionAttempt,head);rawMatch(windowAttempt,head);
 if(kind==='idb-private-fail'){const ses=privateEvents.find(x=>x.kind==='fault-private-controlled'&&x.key===K),win=privateEvents.find(x=>x.kind==='window-name-fault');A.ok(ses&&win);rawMatch(ses,head);rawMatch(win,head);beforeEvent(sessionAttempt,ses);beforeEvent(windowAttempt,win);A.ok(s.trace.armed.nameInstalled&&s.trace.armed.nameFault>=1&&s.trace.armed.fired>=1);A.equal(digest(s.raw.ss).wallet,30000);A.equal(digest(s.raw.w).wallet,30000)}
 else {const ses=privateEvents.find(x=>x.kind==='storage-native-set'&&x.key===K&&x.raw===head),win=privateEvents.find(x=>x.kind==='window-name-native-set'&&x.raw===head);A.ok(ses&&win);A.equal(ses.readback,head);A.equal(win.readback,head);beforeEvent(sessionAttempt,ses);beforeEvent(windowAttempt,win);A.equal(digest(s.raw.ss).wallet,cash-180);A.equal(s.raw.w,head)}
 write(out,'native-IDB-actual-ordered-proof',{commitTx:put.id,firstReadTx:reads[0].id,secondReadTx:reads[1].id,headSHA:sha(head),backupSHA:sha(backupRaw),firstComplete:ends[0].at,privateFirst:privateEvents[0].at,privateLast:privateEvents.at(-1).at,secondComplete:ends[1].at,receipt:receipt.at});
 await a.reload();await ownerReady(a);const re=await capture(a,out,'actual-IDB-reload');body(re,cash-180,true,1);A.equal(digest(re.raw.idb).wallet,cash-180);return {selectedNewest:cash,actualIDBReadbackBeforeReceipt:true,privateFailureConfirmed:kind==='idb-private-fail',ledgerOne:true,reload:true};
}
async function fx(c,ctx){
 const {w,out,baseRoot}=ctx,p=await c.newPage(),b=await c.newPage();ctx.pages={a:p,b};
 const E=require(P.join(baseRoot,'src/jun-finance-lifecycle-engine.js')),W=require(P.join(baseRoot,'src/free-save-gate.js')),H=require(P.join(baseRoot,'src/v5-finance-host.js'));
 const seed=await N.seed(p,O,N.makeSeed(E,W,H),W,H,E);write(out,'fixture-FX',seed.proof);
 await boot(p,w,false);await spectacle(b,w);const before=await eight(p,out,'FX-before-eight',1);write(out,'FX-before-strict-other-mirrors',await G.strictSave(p,'FX-before',cleanBody(before.live),seed.inert));A.equal(before.live.walletYen,130000);A.ok(E.validate(before.live).pending);
 await toQuote(p,w);await pay(p,w);const after=await eight(p,out,'FX-paid-eight',1);body(after,129820,true,1);A.deepEqual(E.validate(after.live),E.validate(before.live));A.deepEqual(after.story,before.story);write(out,'FX-paid-strict-other-mirrors',await G.strictSave(p,'FX-paid',cleanBody(after.live),seed.inert));
 await p.close();await takeover(b,w);const re=await eight(b,out,'FX-takeover-eight',1);body(re,129820,true,1);A.deepEqual(E.validate(re.live),E.validate(before.live));A.deepEqual(re.story,before.story);write(out,'FX-takeover-strict-other-mirrors',await G.strictSave(b,'FX-takeover',cleanBody(re.live),seed.inert));return {strictMarked8ThreePhases:true,pendingFXPreserved:true,storyCardsPreserved:true,takeover:true};
}
async function smart(c,ctx){
 const {w,out}=ctx,a=await c.newPage();ctx.pages={a};await boot(a,w,true);
 for(const id of ['navWarpBtn','locCenter'])await click(a,id,w);await a.locator('[data-tab="smart"]').click();
 const before=await capture(a,out,'Smart-before');const medals=before.live.rpg.medals;A.ok(medals>=20);
 await click(a,'gcSmartTrial',w);await click(a,'bellFree',w);await click(a,'bellBack',w);const free=await capture(a,out,'Smart-free-exit');A.equal(free.live.rpg.medals,medals);A.equal(free.live.walletYen,before.live.walletYen);
 await click(a,'gcSmartPaid',w);await click(a,'bellTimed',w);await a.waitForFunction(()=>!!window.__JUN_CORE.smartPhysicalStatus().active);
 const active=await a.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus());A.equal(active.balance,medals-20);const id=active.active.id;A.ok(id);
 // Same real readiness/PC keyboard path as official arcade-roundtrip.cjs.
 const button=a.locator('#bellShoot');await a.locator('#bellShoot[aria-disabled="false"]').waitFor({timeout:16000});await button.scrollIntoViewIfNeeded();await button.focus();
 await a.waitForFunction(()=>document.activeElement?.id==='bellShoot'&&document.activeElement.getAttribute('aria-disabled')==='false',null,{timeout:16000});
 const ready=await a.evaluate(()=>{const b=document.querySelector('#bellShoot');return {disabled:b.getAttribute('aria-disabled'),pressed:b.getAttribute('aria-pressed'),focus:document.activeElement===b,at:performance.now(),text:b.textContent,left:document.querySelector('#bellLeft').textContent}});A.deepEqual([ready.disabled,ready.pressed,ready.focus,ready.left],['false','false',true,'10']);write(out,'Smart-native-ready',ready);
 await button.press('Space',{delay:420});
 await a.waitForFunction(()=>window.__JUN_CORE.smartPhysicalStatus().active?.checkpoint.events.some(x=>x.kind==='release'),null,{timeout:15000});
 await a.locator('#bellLeft').filter({hasText:/^9$/}).waitFor({timeout:12000});
 const launch=await capture(a,out,'Smart-real-input-launch'),key=launch.trace.events.filter(x=>x.kind==='smart-native-key');A.equal(key.length,2);A.deepEqual(key.map(x=>x.type),['keydown','keyup']);A.ok(key.every(x=>x.trusted&&x.key===' '&&x.code==='Space'&&x.target==='bellShoot'&&!x.repeat));A.equal(key[0].disabled,'false');A.ok(key[1].eventTime-key[0].eventTime>=400);A.ok(launch.trace.events.some(x=>x.kind==='smart-native-aria'&&x.attr==='aria-pressed'&&x.pressed==='true'&&x.at>=key[0].at&&x.at<=key[1].at));const launched=await a.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus());A.equal(launched.active.id,id);A.equal(launched.active.checkpoint.events.filter(x=>x.kind==='press').length,1);A.equal(launched.active.checkpoint.events.filter(x=>x.kind==='release').length,1);A.equal(launched.active.checkpoint.ledger.consumed,1);write(out,'Smart-native-launch-state',launched);
 A.equal(await a.evaluate(()=>window.__JUN_CORE.resetKeepMeta()),false);A.equal(await a.evaluate(()=>window.__JUN_CORE.saveToSlot(1)),false);
 await a.evaluate(()=>window.__JUN_CORE.openDrawer('codex'));const activeImport=await a.evaluate(()=>JSON.stringify(window.__JUN_CORE.getSave()));await a.locator('#saveCodeBox').fill(activeImport);await a.locator('#loadCodeBtn').click();A.match(await a.locator('#saveMsg').textContent(),/検証|遊技途中|保護|復元できません/);await a.evaluate(()=>window.__JUN_CORE.closeDrawer());await eight(a,out,'Smart-active-eight',2);write(out,'Smart-active-native-status',await a.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus()));
 const b=await c.newPage();ctx.pages.b=b;await spectacle(b,w);await a.close();await takeover(b,w,true);
 const re=await b.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus());write(out,'Smart-resume-native-status',re);A.equal(re.active.id,id);A.equal(re.balance,medals-20);A.equal(re.active.checkpoint.events.filter(x=>x.kind==='release').length,1);A.equal(re.active.checkpoint.ledger.consumed,1);
 if(!await b.locator('#bellFinish').isVisible()){await b.locator('[data-tab="smart"]').click();await click(b,'gcSmartPaid',w)}
 await click(b,'bellFinish',w);await b.locator('#bellSummary').getByText(/投入 20枚/).waitFor({timeout:120000});
 const result=await b.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus());A.equal(result.active,null);A.equal(result.last.id,id);A.equal(result.last.cost,20);A.equal(result.balance,medals-20+result.last.amount);A.equal(result.last.kind,'played');
 const paid=await eight(b,out,'Smart-paid-once-eight',2);A.equal(paid.live.rpg.medals,result.balance);A.equal(paid.live.walletYen,before.live.walletYen);write(out,'Smart-receipt',result);
 await b.reload();await boot(b,w,false,'new-on','',false);const settledAgain=await b.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus());write(out,'Smart-after-actual-reload-status',settledAgain);A.equal(settledAgain.active,null);A.deepEqual(settledAgain.last,result.last);A.equal(settledAgain.balance,result.balance);const afterReload=await eight(b,out,'Smart-after-settlement-reload-eight',2);A.equal(afterReload.live.rpg.medals,result.balance);A.equal(afterReload.live.walletYen,before.live.walletYen);
 return {freeMedalWalletUnchanged:true,paidDebit20:true,nativeLaunch:true,sameIdTakeover:true,settlementOnce:true,actualPostSettlementReload:true};
}
async function audio(c,ctx){
 const {w,out}=ctx,a=await c.newPage(),b=await c.newPage();ctx.pages={a,b};await boot(a,w,true);await spectacle(b,w);await a.waitForFunction(()=>!!window.__JUN_CORE?.sfx.db);

 // Transfer the test fixture source only (a silent PCM wave; no external media).
 const result=await a.evaluate(async src=>{const f=(new Function('return ('+src+')'))()();const s=window.__JUN_CORE.sfx;s.init();const name=await s.saveCustomAudio('rushBgm',f);const before=await window.__r3diag.nativeIDB('DopaminePachinkoAudioDB','customAudio',['rushBgm']);const cleared=await s.clearCustomAudio('rushBgm');const after=await window.__r3diag.nativeIDB('DopaminePachinkoAudioDB','customAudio',['rushBgm']);return {name,cleared,beforeName:before.values?.rushBgm?.name,beforeBytes:before.values?.rushBgm?.data?.byteLength,after:after.values?.rushBgm??null}},silentFile.toString());
 A.equal(result.beforeName,'native-diagnostic-silence.wav');A.ok(result.beforeBytes>44);A.equal(result.cleared,true);A.equal(result.after,null);write(out,'audio-native-save-delete',result);const before=await capture(a,out,'audio-before-stop');A.ok(before.trace.events.some(x=>x.kind==='idb-put'&&x.db==='DopaminePachinkoAudioDB'));
 await a.evaluate(src=>{const f=(new Function('return ('+src+')'))()(),orig=f.arrayBuffer.bind(f);let release;const held=new Promise(r=>release=r);f.arrayBuffer=async()=>{window.__audioWait=true;await held;return orig()};window.__audioRelease=release;window.__audioResult=window.__JUN_CORE.sfx.saveCustomAudio('rushBgm',f).then(()=>({ok:true}),e=>({ok:false,error:String(e)}));},silentFile.toString());
 await a.waitForFunction(()=>window.__audioWait===true);
 // Native second-tab write changes the backup bytes only, with a genuine
 // storage event and no synthetic dispatch.
 const prior=before.raw.ls,ack=await b.evaluate(({key,prior})=>{const old=localStorage.getItem(key);localStorage.setItem(key,prior);return {after:localStorage.getItem(key),old,ok:localStorage.getItem(key)===prior}}, {key:B,prior});A.equal(ack.ok,true);A.notEqual(ack.old,ack.after);await marks(a).waitFor();const countBefore=await a.evaluate(()=>window.__r3diag.status().events.filter(x=>x.kind==='idb-put'&&x.db==='DopaminePachinkoAudioDB').length);
 const stopped=await a.evaluate(async()=>{window.__audioRelease();return window.__audioResult});A.equal(stopped.ok,false);const after=await capture(a,out,'audio-after-real-stop');A.equal(after.trace.events.filter(x=>x.kind==='idb-put'&&x.db==='DopaminePachinkoAudioDB').length,countBefore);A.ok(after.trace.events.some(x=>x.kind==='native-storage-event'&&x.trusted&&x.key===B));write(out,'audio-B-native-ack',ack);return {actualNativeAudioSaveDelete:true,realBConflictStopsInFlightFile:true,newAudioWritesAfterStop:0};
}
async function execute(browser,products,dirs,baseRoot,out){
 const rows=[];const save=()=>write(out,'summary',{scope:'R3C_EXCLUSIVE_OWNER_ACTUAL_NONMERGE',plan,rows});
 for(const [i,p]of plan.entries()){
  const label=String(i+1).padStart(2,'0')+'-'+p.kind+'-'+p.w+(p.variant?'-'+p.variant:''),sub=P.join(out,label);fs.mkdirSync(sub);
  const r={label,...p,beginUTC:elapsed(),errors:[],failed:[],external:[]},ctx={...p,out:sub,baseRoot,pages:{}};let c;
  try{
   const observedBrowser={newContext:async(...args)=>{const x=await browser.newContext(...args);x.on('page',page=>{page.on('pageerror',e=>r.errors.push({page:page.url(),error:e.message}));page.on('requestfailed',q=>r.failed.push({url:q.url(),error:q.failure()?.errorText}));page.on('request',q=>{const u=new URL(q.url());if(/^https?:$/.test(u.protocol)&&u.origin!==O)r.external.push(q.url())})});return x}};
   if(p.kind.startsWith('old-line35-'))r.result=await F.oldFault(observedBrowser,dirs['old-on'],p.kind.split('-').at(-1),sub);
   else if(p.kind==='intentional-old-two-writer-NG'){
    let err=null;try{await F.originalNormal(observedBrowser,dirs['new-on'])}catch(e){err=String(e.stack||e)}write(sub,'original-new-contract-expected-NG',{originalSHA:TEST,error:err,originalPass:false});A.ok(err&&/titleContinueBtn/.test(err)&&/Timeout/i.test(err),'original two-writer contract unexpectedly passed');r.result={originalPass:false,expectedIntentionalContractMismatch:true};
   }else{
    c=await context(browser,products,p.w,p.h,label,r);
    const map={'ordinary':ordinary,'old-lease':oldLease,'headThrow':faultLocal,'headNoop':faultLocal,'B-head':faultLocal,'B-backup':faultLocal,'legacy-v4':candidateFixture,'legacy-tie':candidateFixture,'legacy-future':candidateFixture,'private-late-recovery':privateCases,'partial-slot':privateCases,'transient-idb':privateCases,'idb-newer':leasedIDB,'private-newer':leasedIDB,'idb-tie':leasedIDB,'idb-ordinary-external':leasedIDB,'idb-payment-abort':leasedIDB,'idb-private-fail':leasedIDB,'FX-marked':fx,'Smart-paid-free-takeover':smart,'audio-online-normal-and-stop':audio};
    r.result=await map[p.kind](c,ctx);A.deepEqual(r.external,[]);A.deepEqual(r.errors,[]);A.deepEqual(r.failed,[]);
   }
   A.deepEqual(r.external,[]);A.deepEqual(r.errors,[]);A.deepEqual(r.failed,[]);r.pass=true;
  }catch(e){r.pass=false;r.error=String(e.stack||e)}
  finally{
   for(const [name,page]of Object.entries(ctx.pages))await capture(page,sub,'finally-'+name,!['private-late-recovery','partial-slot','transient-idb'].includes(p.kind));
   if(c)await c.close();r.endUTC=elapsed();rows.push(r);save();console.log(JSON.stringify(r));
  }
 }
 A.equal(rows.length,plan.length);A.equal(rows.filter(r=>r.pass).length,plan.length,'native actual NG preserved');
}
if(process.argv[2]==='--self-check'){
 const b=fs.readFileSync(process.argv[3]);A.equal(sha(b),TEST);A.ok(b.toString().split('\n')[34].includes('assert.equal(paid.shared.cash,paid.live.cash)'));A.equal(plan.length,28);A.equal(new Set(plan.map(x=>[x.kind,x.w,x.variant].join(':'))).size,28);A.equal(pinned.officialMain,MAIN);A.equal(pinned.officialTree,TREE);A.equal(pinned.modes['new-on'].productTree,PROD);console.log('R3C_NATIVE_STATIC_PLAN28_OLD_ORIGINAL_LINE35_EXACT_NO_BROWSER');process.exit(0)
}
A.equal(process.argv[2],'--actual');A.equal(process.env.GITHUB_ACTIONS,'true');A.equal(process.env.GUARD_R3C_NATIVE_GO,MAIN+':'+PROD);
const productRoot=P.resolve(process.argv[3]),baseRoot=P.resolve(process.argv[4]),out=P.resolve(process.argv[5]),bound=JSON.parse(fs.readFileSync(P.join(productRoot,'bound.json')));A.equal(bound.main,MAIN);A.equal(bound.currentTree,TREE);A.equal(bound.all4Exact,true);
const products={},dirs={};for(const k of Object.keys(expected)){dirs[k]=P.join(productRoot,k);products[k]=fs.readFileSync(P.join(dirs[k],'index.html'));A.equal(sha(products[k]),expected[k]);A.equal(bound.modes[k].standaloneSHA,expected[k]);}
fs.mkdirSync(out);
(async()=>{const browser=await require('playwright').chromium.launch();try{await execute(browser,products,dirs,baseRoot,out)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
