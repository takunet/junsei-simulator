'use strict';
const U=require('../native28/support.cjs'),{A,fs,P,K,B,sha,account}=U,PAY=/持ち物に1本入れました/;const J=require('./journal-oracle.cjs');
const expected=['prior-transaction','open','transaction','store','cursor-1','cursor-2','result-read','put-1','put-2','native-abort','event-before-terminal','terminal-before-event','required-tx','private-no-access'];
const scope=expected.map(id=>({id,mode:id==='prior-transaction'?'prior-on':'new-on',kind:id==='prior-transaction'?'transaction':id,oldControl:id==='prior-transaction'}));
const lane=x=>({id:x.id,mode:x.mode,kind:x.kind,oldControl:x.oldControl});
function requiredFinalNames(names){A.equal(names.filter(n=>n==='finally-a.json').length,1);A.equal(names.filter(n=>n==='finally-b.json').length,1);A.equal(names.filter(n=>n.endsWith('-capture-error.json')||n.endsWith('-NG.json')).length,0)}
function exactSharedLive(s){A.equal(typeof s.raw.ls,'string');A.equal(s.raw.ls,JSON.stringify(s.live));}
const read=(root,n)=>JSON.parse(fs.readFileSync(P.join(root,n+'.json'),'utf8'));
function seq(ev,a,b){A.ok(a&&b&&ev.indexOf(a)<ev.indexOf(b)&&a.at<=b.at,'native event order');}
function checkHash(x){if(!x||typeof x!=='object')return;for(const [k,v]of Object.entries(x)){if(typeof v==='string'&&['raw','readback','head','backup','prior','oldRaw','newRaw'].includes(k)&&v.startsWith('{')){A.equal(x[k+'SHA256'],sha(v));A.equal(x[k+'Bytes'],Buffer.byteLength(v));}else if(v&&typeof v==='object')checkHash(v)}}
function trace(s){A.equal(s.mirror.overflow,false);A.equal(s.trace.overflow,false);checkHash(s.mirror);const ev=s.mirror.events;A.ok(ev.every((e,i)=>Number.isFinite(e.at)&&(i===0||e.at>=ev[i-1].at)));return ev}
function one(ev,k,p=()=>true){const x=ev.filter(e=>e.kind===k&&p(e));A.equal(x.length,1,k+' count');return x[0]}
function trusted(e){A.equal(e.trusted,true);return e}
function exactPaid(s,receipt=true){exactSharedLive(s);account(s.live,29820,true,1);account(JSON.parse(s.raw.ls),29820,true,1);A.equal(s.raw.ss,s.raw.ls);A.equal(s.raw.w,s.raw.ls);A.equal(s.raw.lb,s.raw.sb);A.equal(s.raw.lb,s.raw.wb);if(receipt){A.match(s.receipt||'',PAY);A.equal(s.trace.events.filter(e=>e.kind==='receipt-dom'&&PAY.test(e.text)).length,1)}else{A.doesNotMatch(s.receipt||'',PAY);A.equal(s.trace.events.filter(e=>e.kind==='receipt-dom'&&PAY.test(e.text)).length,0)}}
function optional(id,b,s,witness){
 const ev=trace(s),journal=J.verifyJournal(b,s);A.deepEqual(journal.summary,witness);const kind=id==='prior-transaction'?'transaction':id,arm=one(ev,'armed'),op=one(ev,'optional-open-attempt'),fault=one(ev,'controlled-fault',e=>e.name===kind);A.equal(arm.faultKind,kind);A.equal(s.mirror.armed.fired,1);A.match(op.stack,/\bmirrors\b/);seq(ev,arm,op);seq(ev,op,fault);
 A.equal(arm.prior,b.raw.ls);A.equal(op.head,journal.targetHead);A.equal(op.backup,journal.targetBackup);exactPaid(s);A.equal(s.raw.idb,journal.current.head);A.equal(s.raw.idbBackup,journal.current.backup);
 if(kind==='open'){A.equal(ev.filter(e=>e.kind==='optional-native-open').length,0);return}
 const open=one(ev,'optional-native-open'),opened=trusted(one(ev,'optional-open-success',e=>e.id===open.id)),attempt=one(ev,'optional-transaction-attempt',e=>e.oid===open.id);seq(ev,op,open);seq(ev,open,opened);seq(ev,opened,attempt);seq(ev,attempt,fault);
 if(kind==='transaction'){A.equal(ev.filter(e=>e.kind==='optional-native-tx').length,0);return}
 const tx=one(ev,'optional-native-tx',e=>e.oid===open.id),abort=trusted(one(ev,'optional-native-abort',e=>e.id===tx.id));A.equal(tx.mode,'readwrite');seq(ev,attempt,tx);seq(ev,tx,fault);seq(ev,fault,abort);A.equal(ev.filter(e=>e.kind==='optional-native-complete'&&e.id===tx.id).length,0);
 const st=one(ev,'optional-store-attempt',e=>e.id===tx.id);seq(ev,tx,st);
 if(kind==='store'){seq(ev,st,fault);A.equal(ev.filter(e=>e.kind==='optional-native-cursor').length,0);return}
 const cursorAttempts=ev.filter(e=>e.kind==='optional-cursor-attempt'&&e.id===tx.id);
 const nc=ev.filter(e=>e.kind==='optional-native-cursor'&&e.id===tx.id);
 A.equal(cursorAttempts[0].key,K);seq(ev,st,cursorAttempts[0]);
 if(kind==='cursor-1'){A.equal(cursorAttempts.length,1);A.equal(nc.length,0);seq(ev,cursorAttempts[0],fault);return;}
 A.equal(cursorAttempts.length,2);A.equal(cursorAttempts[1].key,B);A.equal(nc[0].key,K);seq(ev,cursorAttempts[0],nc[0]);seq(ev,nc[0],cursorAttempts[1]);
 if(kind==='cursor-2'){A.equal(nc.length,1);seq(ev,cursorAttempts[1],fault);return;}
 A.equal(nc.length,2);A.equal(nc[1].key,B);seq(ev,cursorAttempts[1],nc[1]);
 const cs=nc.map(q=>trusted(one(ev,'optional-cursor-success',e=>e.id===tx.id&&e.rid===q.rid)));
 for(const [i,q]of nc.entries()){seq(ev,q,cs[i]);A.equal(cs[i].key,q.key);A.equal(cs[i].raw,i===0?journal.prior.head:journal.prior.backup);}
 if(kind==='result-read'){seq(ev,cs[0],fault);seq(ev,cs[1],fault);A.equal(ev.filter(e=>e.kind==='optional-put-attempt').length,0);return}
 const puts=ev.filter(e=>e.kind==='optional-put-attempt'&&e.id===tx.id),native=ev.filter(e=>e.kind==='optional-native-put'&&e.id===tx.id);
 A.equal(puts[0].key,B);A.equal(puts[0].raw,journal.targetBackup);seq(ev,cs[1],puts[0]);
 if(kind==='put-1'){A.equal(puts.length,1);A.equal(native.length,0);seq(ev,puts[0],fault);return}
 A.equal(native.length,1);A.equal(native[0].key,B);A.equal(native[0].raw,journal.targetBackup);seq(ev,puts[0],native[0]);
 if(kind==='put-2'){A.equal(puts.length,2);A.equal(puts[1].key,K);A.equal(puts[1].raw,journal.targetHead);seq(ev,native[0],puts[1]);seq(ev,puts[1],fault)}
 else{A.equal(kind,'native-abort');A.equal(puts.length,1);seq(ev,native[0],fault)}
}
function order(kind,b,s,peer,later){
 const ev=trace(s),be=trace(peer),arm=one(ev,'armed'),tx=one(ev,'optional-native-tx'),r=one(ev,'A-real-peer-request'),wr=one(be,'B-native-write-restore'),ack=one(ev,'A-native-peer-ack'),events=ev.filter(e=>e.kind==='A-native-storage-event');
 A.equal(arm.prior,b.raw.ls);A.equal(r.txid,tx.id);A.equal(wr.txid,tx.id);A.equal(ack.txid,tx.id);A.equal(wr.ok,true);A.equal(ack.ok,true);A.equal(wr.prior,b.raw.ls);A.deepEqual(wr.before,{head:s.raw.ls,backup:s.raw.lb,headSHA256:sha(s.raw.ls),headBytes:Buffer.byteLength(s.raw.ls),backupSHA256:sha(s.raw.lb),backupBytes:Buffer.byteLength(s.raw.lb)});A.equal(wr.inter.head,b.raw.ls);A.equal(wr.after.head,s.raw.ls);A.equal(wr.inter.backup,s.raw.lb);A.equal(wr.after.backup,s.raw.lb);A.equal(r.head,s.raw.ls);A.equal(r.backup,s.raw.lb);A.equal(events.length,2);for(const e of events){trusted(e);A.equal(e.area,true)}A.equal(events[0].oldRaw,s.raw.ls);A.equal(events[0].newRaw,b.raw.ls);A.equal(events[1].oldRaw,b.raw.ls);A.equal(events[1].newRaw,s.raw.ls);A.ok(r.at<=wr.at&&wr.at<=ack.at);seq(ev,r,events[0]);seq(ev,events[0],events[1]);exactPaid(s,false);A.ok(s.blocked);exactSharedLive(later);A.equal(later.raw.ls,s.raw.ls);A.equal(later.raw.lb,s.raw.lb);A.doesNotMatch(later.receipt||'',PAY);
 if(kind==='event-before-terminal'){const aborted=trusted(one(ev,'optional-native-abort',e=>e.id===tx.id));seq(ev,tx,r);seq(ev,events[0],aborted);A.equal(ev.filter(x=>x.kind==='optional-native-complete').length,0);trusted(one(ev,'native-keepalive-success',e=>e.id===tx.id));A.equal(s.raw.idb,b.raw.idb);A.equal(s.raw.idbBackup,b.raw.idbBackup)}
 else {const end=trusted(one(ev,'optional-native-complete',e=>e.id===tx.id));seq(ev,tx,end);seq(ev,end,r);seq(ev,end,events[0]);A.equal(ev.filter(x=>x.kind==='optional-native-abort').length,0);A.equal(s.raw.idb,s.raw.ls);A.equal(s.raw.idbBackup,s.raw.lb);const puts=ev.filter(e=>e.kind==='optional-put-success'&&e.id===tx.id);A.equal(puts.length,2);for(const [k,v]of [[K,s.raw.ls],[B,s.raw.lb]]){const q=trusted(puts.find(e=>e.key===k));A.equal(q.raw,v);seq(ev,q,end)}}
}
function offline(id,b,s){
 const ev=trace(s);if(id==='required-tx'){const f=one(ev,'controlled-fault',e=>e.name===id),a=one(ev,'required-transaction-attempt');A.match(a.stack,/persistHousingReplacement/);seq(ev,a,f);account(s.live,30000,false,0);A.equal(U.canonical(U.cleanBody(s.live)),U.canonical(U.cleanBody(b.live)));A.doesNotMatch(s.receipt||'',PAY);A.ok(s.blocked);for(const k of ['ss','w','idb','idbBackup'])A.equal(s.raw[k],b.raw[k]);A.equal(ev.filter(e=>e.kind==='optional-native-open').length,0)}
 else {account(s.live,29820,true,1);account(JSON.parse(s.raw.ss),29820,true,1);A.equal(s.raw.ss,s.raw.w);A.equal(s.raw.ss,JSON.stringify(s.live));A.equal(s.raw.ls,null);A.equal(s.raw.lb,null);A.match(s.receipt||'',PAY);A.equal(s.trace.events.filter(e=>['idb-open','idb-tx','idb-put','idb-delete'].includes(e.kind)).length,0);A.equal(ev.filter(e=>e.kind==='optional-native-open').length,0)}
}
function verify(root){const summary=read(root,'summary'),rows=summary.rows,Arows=[];const errors=[];A.deepEqual(summary.plan,scope);A.deepEqual(rows.map(lane),scope);A.equal(summary.priorNegativeSeparate,true);
 for(const p of rows){try{A.equal(p.pass,true);A.deepEqual(p.external,[]);A.deepEqual(p.failed,[]);if(p.id==='prior-transaction'){A.equal(p.errors.length,1);A.match(p.errors[0].error,/R3c native mirror fixture transaction/)}else A.deepEqual(p.errors,[]);
 const r=P.join(root,p.id);requiredFinalNames(fs.readdirSync(r));const fa=read(r,'finally-a'),fb=read(r,'finally-b');trace(fa);trace(fb);A.ok(fa.hasCore===true);A.equal(fb.hasCore,false);A.ok(Number.isFinite(Date.parse(p.beginUTC))&&Number.isFinite(Date.parse(p.endUTC))&&Date.parse(p.endUTC)>=Date.parse(p.beginUTC));const reload=read(r,'actual-reload');if(!['required-tx','private-no-access'].includes(p.id)){exactSharedLive(reload);exactSharedLive(fa);}
 if(['required-tx','private-no-access'].includes(p.id)){const b=read(r,'offline-before'),s=read(r,p.id==='required-tx'?'required-failed-no-debit':'private-only-paid');offline(p.id,b,s);account(reload.live,p.id==='required-tx'?30000:29820,p.id!=='required-tx',p.id==='required-tx'?0:1)}
 else if(['event-before-terminal','terminal-before-event'].includes(p.id)){order(p.id,read(r,'before-eight'),read(r,'after-order-A'),read(r,'after-order-B'),read(r,'stopped-after-autosave'));account(reload.live,29820,true,1);account(JSON.parse(reload.raw.ls),29820,true,1)}
 else {optional(p.id,read(r,'before-eight'),read(r,'paid-fault-immediate'),read(r,'native-target-boundary-witness'));const q=read(r,'second-buy-native-button');A.ok(q.count===0||q.count===1);if(q.count===0){A.equal(q.visible,false);A.equal(q.enabled,false)}A.equal(q.clicked,q.visible&&q.enabled);const second=read(r,'second-attempt-or-disabled');exactSharedLive(second);account(second.live,29820,true,1);account(JSON.parse(second.raw.ls),29820,true,1);account(reload.live,29820,true,1);account(JSON.parse(reload.raw.ls),29820,true,1)}
 Arows.push({id:p.id,strict:true,originalPriorProductNegative:p.id==='prior-transaction'})
 }catch(e){Arows.push({id:p.id,strict:false,error:String(e.stack||e)});errors.push(p.id)}}
 console.log(JSON.stringify({strict:Arows.filter(x=>x.strict).length,total:14,errors,rows:Arows,priorNegativePreserved:true,noUniversalCASClaim:true},null,2));return errors.length?1:0;
}
function orderModels(){
 // Pure synthetic verifier fixtures only; never used in the actual runner.
 const prior=JSON.stringify({version:5,lastSavedAt:100,walletYen:30000,rpg:{},cashLedger:[]}),paid=JSON.stringify({version:5,lastSavedAt:200,walletYen:29820,rpg:{islandLemonSoda:true},cashLedger:[{delta:-180}]}),back=JSON.stringify({version:6,previousFreeV5:prior}),oldBack=JSON.stringify({version:5,lastSavedAt:90});
 const dig=x=>{if(x&&typeof x==='object')for(const [k,v]of Object.entries(x)){if(typeof v==='string'&&['raw','readback','head','backup','prior','oldRaw','newRaw'].includes(k)&&v.startsWith('{')){x[k+'SHA256']=sha(v);x[k+'Bytes']=Buffer.byteLength(v);}else if(v&&typeof v==='object')dig(v)}return x};
 const event=(kind,at,fields={})=>({kind,at,...fields}),t={overflow:false,events:[]},base={raw:{ls:prior,idb:prior,idbBackup:oldBack}},pair={head:paid,backup:back},change={ok:true,txid:19,prior,before:{...pair},inter:{head:prior,backup:back},after:{...pair}};
 function fixture(early){
  const ev=[event('armed',1,{prior}),event('optional-native-tx',2,{id:19})];
  if(early)ev.push(event('A-real-peer-request',3,{txid:19,...pair}),event('native-keepalive-success',4,{id:19,trusted:true}));
  else ev.push(event('optional-put-success',3,{id:19,key:B,raw:back,trusted:true}),event('optional-put-success',4,{id:19,key:K,raw:paid,trusted:true}),event('optional-native-complete',5,{id:19,trusted:true}),event('A-real-peer-request',6,{txid:19,...pair}));
  ev.push(event('A-native-storage-event',7,{trusted:true,area:true,oldRaw:paid,newRaw:prior}),event('A-native-storage-event',8,{trusted:true,area:true,oldRaw:prior,newRaw:paid}));
  if(early)ev.push(event('optional-native-abort',9,{id:19,trusted:true}));ev.push(event('A-native-peer-ack',10,change));
  const s={mirror:dig({overflow:false,events:ev}),trace:t,raw:{ls:paid,ss:paid,w:paid,lb:back,sb:back,wb:back,idb:early?prior:paid,idbBackup:early?oldBack:back},receipt:'',blocked:'再読み込み',live:JSON.parse(paid)};
  const peer={mirror:dig({overflow:false,events:[event('B-native-write-restore',early?5:6.5,change)]}),trace:t};
  return [early?'event-before-terminal':'terminal-before-event',base,s,peer,{raw:{ls:paid,lb:back},receipt:'',live:JSON.parse(paid)}]
 }
 order(...fixture(true));order(...fixture(false));
 const negatives=[
  x=>{x[2].mirror.events.find(e=>e.kind==='A-native-storage-event').trusted=false;},
  x=>{x[2].mirror.events.find(e=>e.kind==='optional-native-abort').id=20;},
  x=>{x[2].mirror.events.find(e=>e.kind==='A-real-peer-request').head=prior;},
  x=>{x[2].raw.idb=paid;},
  x=>{x[2].receipt='持ち物に1本入れました';},
  x=>{x[3].mirror.events[0].ok=false;}
 ];
 for(const f of negatives){const x=fixture(true);f(x);A.throws(()=>order(...x))}
 const late=fixture(false);late[2].mirror.events.find(e=>e.kind==='optional-native-complete').at=9;A.throws(()=>order(...late));
 return 7
}
if(process.argv[2]==='--self-check'){
 const ev=[{kind:'a',at:1,trusted:true},{kind:'b',at:2,trusted:true}];seq(ev,ev[0],ev[1]);trusted(ev[0]);A.throws(()=>seq(ev,ev[1],ev[0]));A.throws(()=>trusted({...ev[0],trusted:false}));A.throws(()=>one([...ev,ev[0]],'a'));
 const s='{"x":1}';checkHash({raw:s,rawSHA256:sha(s),rawBytes:Buffer.byteLength(s)});A.throws(()=>checkHash({raw:s,rawSHA256:sha('wrong'),rawBytes:Buffer.byteLength(s)}));A.throws(()=>checkHash({raw:s,rawSHA256:sha(s),rawBytes:999}));
 A.equal(expected.length,14);requiredFinalNames(['finally-a.json','finally-b.json']);A.throws(()=>requiredFinalNames(['finally-a.json']));A.throws(()=>requiredFinalNames(['finally-a.json','finally-b.json','finally-b-capture-error.json']));const full={live:{walletYen:30000,rpg:{medals:100}},raw:{ls:JSON.stringify({walletYen:30000,rpg:{medals:100}})}};exactSharedLive(full);A.throws(()=>exactSharedLive({...full,live:{...full.live,rpg:{medals:101}}}));A.throws(()=>A.deepEqual(scope.map((x,i)=>i===1?{...x,mode:'prior-on'}:x),scope));const n=orderModels(),j=require('./journal-model.cjs').selfcheck();A.equal(j,11);console.log('STATIC independent fault oracle sequence/trusted/count/digest negative5; both native-order oracle pure valid2 rejected'+n+'; final-capture/scope/full-body negative4; journal baseline/rollback/later-commit pure positive1 rejected11; no browser');process.exit(0)
}
try{process.exitCode=verify(process.argv[2])}catch(e){console.error(e);process.exitCode=1}
