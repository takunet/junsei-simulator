'use strict';
// Serialized into a real isolated Chromium document. Application calls the
// genuine browser API except the one explicitly armed native-boundary fault.
// Observer reads retain support.cjs's pre-hook originals.
function installMirrorFault({key,back,channel}){
 if(location.origin!=='http://localhost')return;
 const ip=IDBFactory.prototype,op=ip.open,dp=IDBDatabase.prototype,tx0=dp.transaction,tp=IDBTransaction.prototype,store0=tp.objectStore,abort0=tp.abort,sp=IDBObjectStore.prototype,cursor0=sp.openCursor,get0=sp.get,put0=sp.put;
 const result0=Object.getOwnPropertyDescriptor(IDBRequest.prototype,'result').get;
 const local=window.__r3diag,events=[],dbIDs=new WeakMap(),txIDs=new WeakMap(),requestIDs=new WeakMap(),ch=new BroadcastChannel(channel);
 const t=()=>performance.timeOrigin+performance.now(),raw=v=>typeof v==='string'?v:null;
 const emit=(kind,x={})=>{if(events.length<1800)events.push({kind,at:t(),...x});else overflow=true};let overflow=false,armed=null,serial=0,peer=false,seenStorage=false,ack=null;
 const state=()=>({events,armed,overflow,ack,seenStorage});
 const pa=v=>{try{const x=JSON.parse(v);return x?.walletYen===29820&&x.rpg?.islandLemonSoda===true&&(x.cashLedger||[]).filter(z=>z.delta===-180).length===1}catch{return false}};
 const source=()=>new Error().stack;
 function ensureFault(name,what){if(armed?.kind!==name||armed.fired)return false;armed.fired++;emit('controlled-fault',{name,what,stack:source()});return true}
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
  if(!oid||mode!=='readwrite'||!armed)return tx0.apply(this,arguments);
  emit('optional-transaction-attempt',{oid,mode,stores,stack:st});
  if(ensureFault('transaction','IDBDatabase.transaction'))throw fail('transaction');
  const tx=tx0.apply(this,arguments),id=++serial;txIDs.set(tx,{id,oid,cursors:0,puts:0});emit('optional-native-tx',{id,oid,mode,stores});
  for(const k of ['complete','abort','error'])tx.addEventListener(k,e=>{emit('optional-native-'+k,{id,oid,trusted:e.isTrusted,error:tx.error?.name??null});if(k==='complete'&&armed.kind==='terminal-before-event')sendOrder(id)},{once:true});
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
  const x=tracked(this.transaction);if(!x)return put0.apply(this,arguments);
  const index=++x.puts;emit('optional-put-attempt',{id:x.id,key:k,index,raw:raw(value)});
  if(ensureFault('put-'+index,'IDBObjectStore.put'))throw fail('put-'+index);
  const req=put0.apply(this,arguments),rid=++serial;emit('optional-native-put',{id:x.id,rid,key:k,index,raw:raw(value)});
  req.addEventListener('success',e=>emit('optional-put-success',{id:x.id,rid,key:k,index,trusted:e.isTrusted,result:result0.call(req),raw:raw(value)}),{once:true});
  if(armed.kind==='native-abort'&&index===1&&ensureFault('native-abort','IDBTransaction.abort after native put request')){abort0.call(this.transaction);throw fail('native-abort')}
  return req;
 };
 window.__mirrorFault={arm(kind,prior){armed={kind,prior,fired:0,sent:false};emit('armed',{faultKind:kind,prior})},listen(){peer=true},status:state};
}
module.exports={installMirrorFault};
