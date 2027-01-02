'use strict';
const U=require('../native28/support.cjs'),{A,K,B,sha}=U;
const copy=x=>({...x}),ordered=(ev,a,b)=>A.ok(a&&b&&ev.indexOf(a)<ev.indexOf(b)&&a.at<=b.at,'actual native event order');
const unique=(ev,k,f=()=>true)=>{const rows=ev.filter(e=>e.kind===k&&f(e));A.equal(rows.length,1,k+' unique');return rows[0]};
const trust=e=>{A.equal(e.trusted,true);return e};
const rawCheck=(v,k='raw')=>{A.equal(typeof v[k],'string');A.equal(v[k+'Bytes'],Buffer.byteLength(v[k]));A.equal(v[k+'SHA256'],sha(v[k]));return v[k]};
function verifyJournal(b,s){
 const ev=s.mirror.events;A.equal(s.mirror.overflow,false);
 const op=unique(ev,'optional-open-attempt'),fault=unique(ev,'controlled-fault'),abort=ev.filter(x=>x.kind==='optional-native-abort'),target=ev.find(x=>x.kind==='optional-native-tx');
 A.ok(abort.length<=1);const terminal=abort.length?trust(abort[0]):fault;if(abort.length){A.equal(abort[0].id,target.id);A.equal(ev.filter(x=>x.kind==='optional-native-complete'&&x.id===target.id).length,0);ordered(ev,fault,terminal)}
 else A.ok(['open','transaction'].includes(fault.name));
 const start=unique(ev,'boundary-read-start'),opened=trust(unique(ev,'boundary-read-open-success',x=>x.oid===start.oid)),tx=unique(ev,'boundary-read-native-tx',x=>x.oid===start.oid),end=trust(unique(ev,'boundary-read-complete',x=>x.oid===start.oid));
 A.equal(start.reason,abort.length?'trusted-target-abort':'setup-fault');A.equal(start.target,abort.length?target.id:null);A.equal(tx.mode,'readonly');ordered(ev,terminal,start);ordered(ev,start,opened);ordered(ev,opened,tx);ordered(ev,tx,end);
 A.equal(ev.filter(x=>x.kind.startsWith('boundary-read-')&&(/error|blocked|abort|upgrade-refused/.test(x.kind))).length,0);
 const readPair={};for(const k of [K,B]){
  const q=unique(ev,'boundary-read-get',x=>x.oid===start.oid&&x.key===k),a=trust(unique(ev,'boundary-read-get-success',x=>x.oid===start.oid&&x.rid===q.rid));A.equal(a.key,k);A.equal(a.present,true);ordered(ev,tx,q);ordered(ev,q,a);ordered(ev,a,end);readPair[k]=rawCheck(a);
 }
 A.equal(ev.filter(x=>x.kind==='boundary-read-get-success'&&x.oid===start.oid).length,2);
 // Validate actual application readwrite transaction journal independently of
 // the runner's summary and request IDs in the separate target hook.
 const all=new Map();
 for(const x of ev.filter(x=>x.kind==='journal-native-tx')){A.ok(!all.has(x.jid));A.equal(x.db,'JunchanAutoSaveDB');A.equal(x.mode,'readwrite');all.set(x.jid,{tx:x,puts:[],done:null})}
 for(const x of ev.filter(x=>x.kind==='journal-native-put')){const z=all.get(x.jid);A.ok(z);A.ok([K,B].includes(x.key));ordered(ev,z.tx,x);rawCheck(x);z.puts.push(x)}
 for(const [jid,z]of all){const t=ev.filter(x=>['journal-complete','journal-abort'].includes(x.kind)&&x.jid===jid);A.ok(t.length<=1);if(!t.length)continue;z.done=trust(t[0]);ordered(ev,z.tx,z.done);
  if(z.done.kind==='journal-complete'){const errs=ev.filter(x=>x.kind==='journal-put-error'&&x.jid===jid);A.equal(errs.length,0);for(const p of z.puts){const v=trust(unique(ev,'journal-put-success',x=>x.jid===jid&&x.rid===p.rid));A.equal(v.key,p.key);A.equal(v.result,p.key);A.equal(rawCheck(v),rawCheck(p));ordered(ev,p,v);ordered(ev,v,z.done)}}
 }
 if(target){const z=all.get(target.jid);A.ok(z&&z.done?.kind==='journal-abort');A.equal(z.done.trusted,true);A.equal(z.puts.length, ['put-2','native-abort'].includes(fault.name)?1:0);A.equal(z.puts.filter(x=>x.key===K).length,0);A.ok(z.done.at<=terminal.at);if(z.puts.length)A.equal(z.puts[0].key,B)}
 const base={head:b.raw.idb,backup:b.raw.idbBackup};A.equal(typeof base.head,'string');A.equal(typeof base.backup,'string');A.equal(base.head,b.raw.ls);A.equal(base.backup,b.raw.lb);A.ok(b.idbObservedAt<=op.at&&op.at<=terminal.at&&end.at<=s.idbObservedAt);
 // Authoritative LS generations are exact actual native set and readback.
 // A successful unrelated IDB write with matching self-readback is not authority.
 const lsAll=ev.filter(x=>x.kind==='journal-native-LS-set'&&x.at<=s.idbObservedAt);
 for(const w of lsAll){A.equal(rawCheck(w),rawCheck(w,'readback'));A.ok([K,B].includes(w.key))}
 const ls=lsAll.filter(w=>w.at<=s.observedAt);A.ok(ls.length>=2);
 const beforeEvent=e=>lsAll.filter(w=>ev.indexOf(w)<ev.indexOf(e));
 const paidHead=beforeEvent(op).findLast(x=>x.key===K),paidBackup=beforeEvent(op).findLast(x=>x.key===B);A.ok(paidHead&&paidBackup);A.equal(paidHead.raw,rawCheck(op,'head'));A.equal(paidBackup.raw,rawCheck(op,'backup'));
 const body=v=>U.canonical(U.cleanBody(JSON.parse(v)));
 function validPrevious(head,backup,preceding){
  const h=JSON.parse(head),v=JSON.parse(backup);A.equal(v.version,6);A.equal(v.format,'junsei:linked-free:previous-v5:1');A.equal(typeof v.previousFreeV5,'string');
  if(preceding!==null)A.equal(v.previousFreeV5,preceding);
  else {A.equal(head,base.head);A.equal(backup,base.backup);}
  const prev=JSON.parse(v.previousFreeV5);A.equal(prev.version,5);A.ok(Number.isFinite(prev.lastSavedAt)&&Number.isFinite(h.lastSavedAt)&&prev.lastSavedAt<h.lastSavedAt);
 }
 function precedingHead(h){
  const older=lsAll.filter(w=>w.key===K&&ev.indexOf(w)<ev.indexOf(h)).at(-1);
  if(older)return older.raw;
  // Only the observed complete baseline can be used when no earlier native
  // generation was captured. A new generation cannot guess its predecessor.
  if(h.raw===base.head)return null;
  A.ok(h.at>b.idbObservedAt);return base.head;
 }
 validPrevious(paidHead.raw,paidBackup.raw,precedingHead(paidHead));
 U.account(JSON.parse(paidHead.raw),29820,true,1);A.equal(body(paidHead.raw),U.canonical(U.cleanBody(s.live)));
 A.equal(ls.findLast(x=>x.key===K)?.raw,s.raw.ls);A.equal(ls.findLast(x=>x.key===B)?.raw,s.raw.lb);
 for(const x of lsAll.filter(x=>x.key===K&&ev.indexOf(x)>ev.indexOf(paidHead))){U.account(JSON.parse(x.raw),29820,true,1);A.equal(body(x.raw),body(paidHead.raw))}
 const commits=[...all.values()].filter(z=>z.done?.kind==='journal-complete'&&z.done.at>b.idbObservedAt&&z.done.at<=s.idbObservedAt&&z.puts.length).sort((a,b)=>ev.indexOf(a.done)-ev.indexOf(b.done));
 const before=commits.filter(z=>ev.indexOf(z.done)<ev.indexOf(terminal)),inter=commits.filter(z=>ev.indexOf(z.done)>ev.indexOf(terminal)&&ev.indexOf(z.done)<ev.indexOf(end));A.equal(inter.length,0,'target boundary must be observed before any later commit');
 function advance(pair,z){
  A.equal(z.puts.length,2);A.equal(new Set(z.puts.map(x=>x.key)).size,2);const h=z.puts.find(x=>x.key===K),bk=z.puts.find(x=>x.key===B);A.ok(h&&bk);
  const lh=beforeEvent(z.tx).findLast(x=>x.key===K),lb=beforeEvent(z.tx).findLast(x=>x.key===B);
  if(!lh||!lb){A.ok(z.tx.at<=b.idbObservedAt,'new write lacks native authoritative LS generation');A.equal(h.raw,base.head);A.equal(bk.raw,base.backup);validPrevious(h.raw,bk.raw,null)}
  else {
   const putFirst=z.puts[0];A.equal(h.raw,lh.raw);A.equal(bk.raw,lb.raw);A.equal(beforeEvent(putFirst).findLast(x=>x.key===K)?.raw,h.raw);A.equal(beforeEvent(putFirst).findLast(x=>x.key===B)?.raw,bk.raw);
   validPrevious(h.raw,bk.raw,precedingHead(lh));
  }
  if(before.includes(z)){A.ok(ev.indexOf(z.done)<ev.indexOf(op));U.account(JSON.parse(h.raw),30000,false,0);A.equal(body(h.raw),body(base.head))}
  else {A.ok(ev.indexOf(z.done)>ev.indexOf(end));U.account(JSON.parse(h.raw),29820,true,1);A.equal(body(h.raw),body(paidHead.raw))}
  return {head:h.raw,backup:bk.raw}
 }
 const pre=before.reduce(advance,copy(base));A.deepEqual({head:readPair[K],backup:readPair[B]},pre,'raw fault-boundary pair exact predecessor');
 const current=commits.reduce(advance,copy(base));A.deepEqual({head:s.raw.idb,backup:s.raw.idbBackup},current,'snapshot must follow fully observed terminal commits only');
 const head=paidHead,backup=paidBackup;
 return {prior:pre,current,targetHead:head.raw,targetBackup:backup.raw,summary:{boundary:end.oid,targetTerminalAt:terminal.at,boundaryCompleteAt:end.at,priorHeadSHA:sha(pre.head),priorBackupSHA:sha(pre.backup),observedHeadSHA:sha(readPair[K]),observedBackupSHA:sha(readPair[B]),currentHeadSHA:sha(current.head),currentBackupSHA:sha(current.backup),priorOrdinaryCommits:before.length,laterOrdinaryCommits:commits.length-before.length,targetPaidSHA:sha(head.raw),actualSharedSHA:sha(s.raw.ls)}};
}
module.exports={verifyJournal};
