'use strict';
// Serialized into a real isolated Chromium document. Application calls the
// genuine browser API except the one explicitly armed native-boundary fault.
// Observer reads retain support.cjs's pre-hook originals.
function installMirrorFault({key,back,channel}){
 if(location.origin!=='http://localhost')return;
 const ip=IDBFactory.prototype,op=ip.open,dp=IDBDatabase.prototype,tx0=dp.transaction,tp=IDBTransaction.prototype,store0=tp.objectStore,abort0=tp.abort,sp=IDBObjectStore.prototype,cursor0=sp.openCursor,get0=sp.get,put0=sp.put;
 const result0=Object.getOwnPropertyDescriptor(IDBRequest.prototype,'result').get;
 const local=window.__r3diag,events=[],dbIDs=new WeakMap(),txIDs=new WeakMap(),requestIDs=new WeakMap(),journalIDs=new WeakMap(),ch=new BroadcastChannel(channel);
 const t=()=>performance.timeOrigin+performance.now(),raw=v=>typeof v==='string'?v:null;
 const emit=(kind,x={})=>{if(events.length<5000)events.push({kind,at:t(),...x});else overflow=true};let overflow=false,armed=null,serial=0,peer=false,seenStorage=false,ack=null,boundaryStarted=false;
 const state=()=>({events,armed,overflow,ack,seenStorage});
 const pa=v=>{try{const x=JSON.parse(v);return x?.walletYen===29820&&x.rpg?.islandLemonSoda===true&&(x.cashLedger||[]).filter(z=>z.delta===-180).length===1}catch{return false}};
 const source=()=>new Error().stack;
 function ensureFault(name,what){if(armed?.kind!==name||armed.fired)return false;armed.fired++;emit('controlled-fault',{name,what,stack:source()});if(['open','transaction'].includes(name))boundaryRead('setup-fault',null);return true}
 // Occurs in the actual fixture document at the target fault/abort event.
 // Only native readonly operations, no synthetic event or storage writes.
 function boundaryRead(reason,target){
  if(boundaryStarted)throw Error('duplicated boundary observer');boundaryStarted=true;const oid=++serial;emit('boundary-read-start',{oid,reason,target});
  let req;try{req=op.call(window.indexedDB,'JunchanAutoSaveDB',1)}catch(e){emit('boundary-read-error',{oid,error:String(e)});return}
  req.onupgradeneeded=e=>{emit('boundary-read-upgrade-refused',{oid,trusted:e.isTrusted});try{req.transaction.abort()}catch{}};
  req.onerror=e=>emit('boundary-read-error',{oid,trusted:e.isTrusted,error:req.error?.name});
  req.onblocked=e=>emit('boundary-read-blocked',{oid,trusted:e.isTrusted});
  req.onsuccess=e=>{const db=result0.call(req);emit('boundary-read-open-success',{oid,trusted:e.isTrusted});let tx;
   try{tx=tx0.call(db,'saves','readonly');emit('boundary-read-native-tx',{oid,mode:tx.mode});const st=store0.call(tx,'saves');
    for(const k of [key,back]){const q=get0.call(st,k),rid=++serial;emit('boundary-read-get',{oid,rid,key:k});q.addEventListener('success',ev=>{const v=result0.call(q);emit('boundary-read-get-success',{oid,rid,key:k,raw:raw(v),present:v!==undefined&&v!==null,trusted:ev.isTrusted})},{once:true});q.addEventListener('error',ev=>emit('boundary-read-get-error',{oid,rid,key:k,trusted:ev.isTrusted,error:q.error?.name}),{once:true});}
    tx.addEventListener('complete',ev=>{emit('boundary-read-complete',{oid,trusted:ev.isTrusted});db.close()},{once:true});tx.addEventListener('abort',ev=>{emit('boundary-read-abort',{oid,trusted:ev.isTrusted});db.close()},{once:true});
   }catch(ex){emit('boundary-read-error',{oid,error:String(ex)});try{tx?.abort()}catch{}db.close()}
  };
 }
 function journalTx(tx,db,stores,mode){
  if(db.name!=='JunchanAutoSaveDB'||mode!=='readwrite')return null;
  const jid=++serial;journalIDs.set(tx,jid);emit('journal-native-tx',{jid,db:db.name,mode,stores:Array.isArray(stores)?stores:[stores]});
  for(const e of ['complete','abort','error'])tx.addEventListener(e,x=>emit('journal-'+e,{jid,trusted:x.isTrusted}),{once:true});return jid;
 }
 function journalPut(store,args){
  const jid=journalIDs.get(store.transaction),v=args[0],k=args[1];const req=put0.apply(store,args);
  if(jid&&store.name==='saves'&&[key,back].includes(k)){const rid=++serial;emit('journal-native-put',{jid,rid,key:k,raw:raw(v)});
   req.addEventListener('success',e=>emit('journal-put-success',{jid,rid,key:k,raw:raw(v),result:result0.call(req),trusted:e.isTrusted}),{once:true});
   req.addEventListener('error',e=>emit('journal-put-error',{jid,rid,key:k,trusted:e.isTrusted,error:req.error?.name}),{once:true});
  }return req;
 }
 // A later ordinary save is legal. Record the exact shared head/backup
 // successfully written by the actual game, not merely a balance/stamp digest.
 const storageSet0=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){
  let shared=false;try{shared=this===window.localStorage}catch{}
  const ret=storageSet0.apply(this,arguments);
  if(shared&&[key,back].includes(k))emit('journal-native-LS-set',{key:k,raw:raw(v),readback:local.local(k)});
  return ret;
 };
 const fail=name=>new DOMException('R3c native mirror fixture '+name,'InvalidStateError');
 const read=()=>({head:local.local(key),backup:local.local(back)});
 function sendOrder(txid){if(armed.sent)return;const p=read();if(!pa(p.head)||typeof p.backup!=='string'||p.head===armed.prior)throw Error('order shared head not actual paid');armed.sent=true;emit('A-real-peer-request',{txid,...p,prior:armed.prior});ch.postMessage({kind:'write-restore',txid,head:p.head,backup:p.backup,prior:armed.prior})}
 ch.onmessage=e=>{
  const q=e.data;
  if(peer&&q?.kind==='write-restore'){
   try{
    const before=read();if(before.head!==q.head||before.backup!==q.backup)throw Error('peer receipt mismatch');
    localStorage.setItem(key,q.prior);const inter=read();localStorage.setItem(key,q.head);const after=read();
    ack={ok:inter.head===q.prior&&after.head===q.head&&before.backup===after.backup&&inter.backup===after.backup,txid:q.txid,before,inter,after,prior:q.prior};emit('B-native-write-restore',{...ack});ch.postMessage({kind:'ack',...ack})
   }catch(e){ack={ok:false,error:String(e)};emit('B-native-write-restore-error',ack);ch.postMessage({kind:'ack',...ack})}
  }else if(q?.kind==='ack'){ack=q;emit('A-native-peer-ack',{...q,kind:'A-native-peer-ack'})}
 };
 window.addEventListener('storage',e=>{
  if(e.key!==key)return;
  if(armed&&['event-before-terminal','terminal-before-event'].includes(armed.kind)){
   seenStorage=true;emit('A-native-storage-event',{trusted:e.isTrusted,oldRaw:e.oldValue,newRaw:e.newValue,area:e.storageArea===window.localStorage});
  }
 });
 function tracked(tx){return txIDs.get(tx)}
 function keepAlive(tx,id){
  let n=0;const deadline=t()+900;const st=store0.call(tx,'saves');
  const next=()=>{if(seenStorage||n>=350||t()>=deadline)return;try{const q=get0.call(st,key);n++;q.addEventListener('success',e=>{if(n===1)emit('native-keepalive-success',{id,trusted:e.isTrusted});next()},{once:true});q.addEventListener('error',()=>{}, {once:true})}catch(e){emit('keepalive-ended',{id,error:String(e)})}};
  next();emit('native-keepalive-start',{id});
 }
 ip.open=function(name,...rest){
  const st=source(),candidate=armed&&!armed.fired&&name==='JunchanAutoSaveDB'&&/\bmirrors\b/.test(st)&&pa(read().head);
  if(!candidate)return op.apply(this,arguments);
  emit('optional-open-attempt',{name,stack:st,...read()});
  if(ensureFault('open','IDBFactory.open'))throw fail('open');
  const req=op.apply(this,arguments),id=++serial;
  emit('optional-native-open',{id,name});
  req.addEventListener('success',e=>{const db=result0.call(req);dbIDs.set(db,id);emit('optional-open-success',{id,trusted:e.isTrusted,name:db.name})},{once:true});
  req.addEventListener('error',e=>emit('optional-open-error',{id,trusted:e.isTrusted,error:req.error?.name}),{once:true});
  return req;
 };
 dp.transaction=function(stores,mode,...rest){
  const oid=dbIDs.get(this),st=source(),required=armed?.kind==='required-tx'&&this.name==='JunchanAutoSaveDB'&&mode==='readwrite'&&/persistHousingReplacement/.test(st);
  if(required&&!armed.fired){emit('required-transaction-attempt',{name:this.name,mode,stores,stack:st});if(ensureFault('required-tx','required IDBDatabase.transaction'))throw fail('required-tx')}
  if(!oid||mode!=='readwrite'||!armed){const tx=tx0.apply(this,arguments);journalTx(tx,this,stores,mode);return tx;}
  emit('optional-transaction-attempt',{oid,mode,stores,stack:st});
  if(ensureFault('transaction','IDBDatabase.transaction'))throw fail('transaction');
  const tx=tx0.apply(this,arguments),jid=journalTx(tx,this,stores,mode),id=++serial;txIDs.set(tx,{id,oid,jid,cursors:0,puts:0});emit('optional-native-tx',{id,oid,jid,mode,stores});
  for(const k of ['complete','abort','error'])tx.addEventListener(k,e=>{emit('optional-native-'+k,{id,oid,trusted:e.isTrusted,error:tx.error?.name??null});if(k==='complete'&&armed.kind==='terminal-before-event')sendOrder(id);if(k==='abort'&&armed.fired&& !['event-before-terminal','terminal-before-event'].includes(armed.kind))boundaryRead('trusted-target-abort',id)},{once:true});
  if(armed.kind==='event-before-terminal'){keepAlive(tx,id);sendOrder(id)}
  return tx;
 };
 tp.objectStore=function(name){const x=tracked(this);if(x){emit('optional-store-attempt',{id:x.id,name});if(ensureFault('store','IDBTransaction.objectStore'))throw fail('store')}return store0.apply(this,arguments)};
 sp.openCursor=function(range,...rest){
  const x=tracked(this.transaction);if(!x)return cursor0.apply(this,arguments);const k=range?.lower??null,index=++x.cursors;emit('optional-cursor-attempt',{id:x.id,key:k,index});
  if(ensureFault('cursor-'+index,'IDBObjectStore.openCursor'))throw fail('cursor-'+index);
  const req=cursor0.apply(this,arguments),rid=++serial;requestIDs.set(req,rid);emit('optional-native-cursor',{id:x.id,rid,key:k,index});
  req.addEventListener('success',e=>{const c=result0.call(req);emit('optional-cursor-success',{id:x.id,rid,key:k,index,trusted:e.isTrusted,present:!!c,raw:raw(c?.value)})},{once:true});
  if(armed.kind==='result-read'&&index===1)Object.defineProperty(req,'result',{configurable:true,get(){if(ensureFault('result-read','native cursor result getter'))throw fail('result-read');return result0.call(this)}});
  return req;
 };
 sp.put=function(value,k,...rest){
  const x=tracked(this.transaction);if(!x)return journalPut(this,arguments);
  const index=++x.puts;emit('optional-put-attempt',{id:x.id,key:k,index,raw:raw(value)});
  if(ensureFault('put-'+index,'IDBObjectStore.put'))throw fail('put-'+index);
  const req=journalPut(this,arguments),rid=++serial;emit('optional-native-put',{id:x.id,rid,key:k,index,raw:raw(value)});
  req.addEventListener('success',e=>emit('optional-put-success',{id:x.id,rid,key:k,index,trusted:e.isTrusted,result:result0.call(req),raw:raw(value)}),{once:true});
  if(armed.kind==='native-abort'&&index===1&&ensureFault('native-abort','IDBTransaction.abort after native put request')){abort0.call(this.transaction);throw fail('native-abort')}
  return req;
 };
 window.__mirrorFault={arm(kind,prior){armed={kind,prior,fired:0,sent:false};emit('armed',{faultKind:kind,prior})},listen(){peer=true},status:state};
}
module.exports={installMirrorFault};
