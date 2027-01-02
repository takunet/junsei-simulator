'use strict';
// Independent read-only raw oracle; no imports of runner or product.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto');
const K='junchan_gamble_rpg_v7::free_life_v1',B=K+'::backup',S='junsei_manual_save_slots_v1::free_life',SK='junchan_gamble_rpg_v7',LOCK='junsei.free.save.v1:'+K,PAY=/持ち物に1本入れました/;
const protectedKeys=new Set([K,B,S,S+'::backup',K+'::legacy-recovery-v1',SK,SK+'::backup','junsei.setouchi-card-lab.v1','junsei_local_diagnostics_v1','jun_guide_seen','om.harborPin.best.v1']);
const parse=x=>typeof x==='string'?JSON.parse(x):null,sha=x=>crypto.createHash('sha256').update(x).digest('hex'),norm=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),body=v=>{const x=JSON.parse(JSON.stringify(v));delete x.lastSavedAt;return norm(x)};
const account=(s,w,m,b,l)=>{A.equal(s?.walletYen,w);A.equal(s?.rpg?.medals,m);A.equal(!!s?.rpg?.islandLemonSoda,b);A.equal((s?.cashLedger||[]).filter(x=>x.delta===-180).length,l)};
function events(s){
 A.equal(s.trace.overflow,false);A.equal(s.trace.peerOverflow,false);A.ok(Array.isArray(s.trace.events)&&Array.isArray(s.trace.peer));
 for(const e of [...s.trace.events,...s.trace.peer]){
  A.ok(typeof e.doc==='string'&&typeof e.kind==='string'&&Number.isFinite(e.at)&&Number.isInteger(e.seq));
  for(const k of ['raw','before','readback','old'])if(typeof e[k]==='string'){A.equal(e[k+'Bytes'],Buffer.byteLength(e[k]));A.equal(e[k+'SHA256'],sha(e[k]))}
 }
 return s.trace.events
}
const mutation=e=>['local-clear-native','idb-clear'].includes(e.kind)||protectedKeys.has(e.key)&&['local-set-attempt','local-set-native','local-remove-native','idb-put','idb-put-success','idb-delete'].includes(e.kind);
function noLateMutation(es,at){A.equal(es.filter(e=>e.at>=at&&mutation(e)).length,0,'actual old native protected writer attempt after new marker')}
function lease(s){const h=s.locks?.held.filter(x=>x.name===LOCK);A.equal(h?.length,1);A.equal(h[0].mode,'exclusive');A.ok(h[0].clientId);return h[0].clientId}
function exact8(s){events(s);const r=s.raw,h=[r.ls,r.ss,r.w,r.idb],b=[r.lb,r.sb,r.wb,r.idbBackup];A.ok(h.every(x=>typeof x==='string'&&x===h[0]));A.ok(b.every(x=>typeof x==='string'&&x===b[0]));const q=parse(h[0]),prev=parse(b[0]);A.equal(q.version,5);A.equal(q.freeSaveHeadVersion,1);A.equal(body(q),body(s.live));A.equal(prev.version,6);A.equal(prev.format,'junsei:linked-free:previous-v5:1');A.ok(typeof prev.previousFreeV5==='string'&&parse(prev.previousFreeV5).lastSavedAt<q.lastSavedAt);return q}
const registration=['old-autosave-registered','old-beforeunload-registered','old-app-pagehide-registered'];
function oldEnv(s,active){
 const es=events(s),env=es.find(e=>e.kind==='environment');A.ok(env&&env.nativeLocksBefore===true&&env.locksNow===false);A.equal(s.oldFallback,true);A.equal(s.trace.locksNow,false);
 for(const k of registration)A.equal(es.filter(e=>e.kind===k).length,active?1:0);
 if(active){A.equal(es.find(e=>e.kind===registration[0]).delay,2500);A.equal(es.find(e=>e.kind===registration[0]).source,'()=>persistSave(false)');A.equal(es.find(e=>e.kind===registration[1]).source,'()=>persistSave(false)');A.ok(es.find(e=>e.kind===registration[2]).source.includes('persistSave(false)'))}
 else{A.equal(s.hasCore,false);A.equal(s.live,null);A.ok(s.blocked);A.equal(es.filter(mutation).length,0)}
}
function oldLife(es,doc,active,markerAt){
 const e=es.filter(x=>x.doc===doc);A.ok(e.some(x=>x.kind==='native-pagehide'&&x.trusted===true));
 if(active){
  const before=e.find(x=>x.kind==='old-beforeunload-native-start'&&x.trusted),end=e.find(x=>x.kind==='old-beforeunload-native-end'&&x.trusted&&x.result===false),hide=e.find(x=>x.kind==='old-app-pagehide-native-start'&&x.trusted),done=e.find(x=>x.kind==='old-app-pagehide-native-end'&&x.trusted);
  A.ok(before&&end&&hide&&done&&before.seq<end.seq&&hide.seq<done.seq&&end.seq<done.seq);
 }else{A.equal(e.filter(x=>registration.includes(x.kind)||/old-(beforeunload|app-pagehide|autosave)-native-(start|end)/.test(x.kind)).length,0)}
 noLateMutation(e,markerAt)
}
function strictOther(x,s){const a=x.fullMirrorOriginal,h=[a.ls,a.ss,a.window,a.idb],b=[a.lsBackup,a.ssBackup,a.windowBackup,a.idbBackup];A.ok(h.every(v=>typeof v==='string'&&v===h[0]));A.ok(b.every(v=>typeof v==='string'&&v===b[0]));for(const [k,v]of Object.entries(a))A.equal(x.fullMirrorSHA[k],sha(v));A.equal(body(parse(h[0])),body(s.live));A.equal(x.otherStoryAndCardsUnchanged,true);A.deepEqual(x.storyIDBOriginal,[x.inactiveOriginal.story,x.inactiveOriginal.storyBackup]);A.deepEqual(s.inert,{...x.inactiveOriginal,storyIDB:x.inactiveOriginal.story,storyIDBBackup:x.inactiveOriginal.storyBackup});return x.inactiveOriginal}
const plan=[{id:'A',oldFirst:true,fx:false,overlap:false},{id:'B',oldFirst:false,fx:false,overlap:false},{id:'C',oldFirst:true,fx:true,overlap:false},{id:'D',oldFirst:false,fx:true,overlap:false},{id:'E',oldFirst:true,fx:false,overlap:true}].map(x=>({...x,w:390,h:844}));
function verify(row,p,dir){
 A.equal(row.pass,true);A.equal(row.label,'mix-'+p.id);A.equal(row.id,p.id);A.equal(row.oldFirst,p.oldFirst);A.equal(row.fx,p.fx);A.equal(row.overlap,p.overlap);A.ok(Date.parse(row.endUTC)>=Date.parse(row.beginUTC));A.deepEqual(row.errors,[]);A.deepEqual(row.failed,[]);A.deepEqual(row.external,[]);A.ok(!fs.readdirSync(dir).some(n=>n.endsWith('-capture-error.json')||n.endsWith('-NG.json')));
 const load=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),s=n=>{const x=load(n);events(x);return x},png=n=>{const b=fs.readFileSync(P.join(dir,n+'.png'));A.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');A.ok(b.readUInt32BE(16)>=p.w)};
 const active=p.oldFirst&&!p.fx,cash=p.fx?130000:30000,old=active?s('old-unmarked-real-active'):s('old-initial-protected-before-core'),base=s('candidate-baseline-eight'),q=s('candidate-prequote-payment'),paid=s('candidate-paid-immediate'),paid8=s('candidate-paid-before-old-resumes-eight');
 oldEnv(old,active);if(active){A.equal(old.hasCore,true);account(old.live,30000,100,false,0);A.equal(parse(old.raw.ls).freeSaveHeadVersion,undefined);A.equal(old.raw.idb,old.raw.ls)}else png('old-initial-protected-before-core');
 const ownerLease=lease(base);account(exact8(base),cash,100,false,0);account(q.live,cash,100,false,0);account(paid.live,cash-180,100,true,1);account(parse(paid.raw.ls),cash-180,100,true,1);A.match(paid.receipt,PAY);A.ok(Number.isFinite(paid.observedAt)&&paid.idbAt>=paid.observedAt);A.ok(events(paid).some(e=>e.kind==='receipt-dom'&&PAY.test(e.text)&&e.at<=paid.observedAt));account(exact8(paid8),cash-180,100,true,1);A.equal(lease(paid8),ownerLease);
 const marker=events(base).find(e=>e.kind==='local-set-native'&&e.key===K&&parse(e.raw)?.freeSaveHeadVersion===1);A.ok(marker&&marker.readback===marker.raw);
 let stale;
 if(active){const timer=s('old-stale-after-natural-autosave'),d=load('old-stale-denied-real-bridges');stale=s('old-stale-after-denied-bridges');A.equal(timer.doc,old.doc);A.equal(stale.doc,old.doc);account(timer.live,30000,100,false,0);account(parse(timer.raw.ls),cash-180,100,true,1);A.ok(events(timer).some(e=>e.kind==='old-autosave-native-end'&&e.at>=d.foregroundAt&&e.result===false));A.deepEqual([d.persist,d.reset,d.slot,d.canReplace],[false,false,false,false]);A.match(d.importMessage,/別のタブで保存が進みました/);noLateMutation(events(stale),marker.at)}
 else{stale=s('old-after-payment-still-protected');A.equal(stale.doc,old.doc);oldEnv(stale,false);png('old-after-payment-still-protected')}
 const exit=s('candidate-after-native-old-exit'),after=s('candidate-after-old-exit-eight'),oldReload=s('old-no-lock-reloaded-protected'),post=s('candidate-after-old-reloaded-eight'),final=s('candidate-real-reload-final-eight');oldLife(exit.trace.peer,stale.doc,active,marker.at);
 for(const v of [after,post]){account(exact8(v),cash-180,100,true,1);A.equal(body(v.live),body(paid8.live));A.equal(lease(v),ownerLease);}
 A.notEqual(oldReload.doc,old.doc);oldEnv(oldReload,false);png('old-no-lock-reloaded-protected');account(parse(oldReload.raw.ls),cash-180,100,true,1);account(exact8(final),cash-180,100,true,1);A.notEqual(final.doc,base.doc);lease(final);
 if(p.id==='B'){const oldNormal=s('old-normal-reader-marked-exclusive-eight');A.equal(oldNormal.oldFallback,false);account(exact8(oldNormal),cash-180,100,true,1);lease(oldNormal)}
 if(p.fx){const states=[base,paid8,post,final],names=['fx-before-strict','fx-paid-strict','fx-after-old-strict','fx-final-strict'];const a=states.map((v,i)=>strictOther(load(names[i]),v));A.ok(base.live.junTradeV1.pending);for(let i=1;i<states.length;i++){A.deepEqual(states[i].live.junTradeV1,base.live.junTradeV1);A.deepEqual(a[i],a[0])}}
 const cand=events(post),peer=post.trace.peer.filter(x=>x.doc===stale.doc),all=[...events(stale),...peer],dedup=[...new Map(all.map(x=>[x.doc+':'+x.seq,x])).values()].sort((a,b)=>a.at-b.at);noLateMutation(dedup,marker.at);
 const migration=cand.find(e=>e.kind==='local-set-attempt'&&e.key===K&&parse(e.raw)?.freeSaveHeadVersion===1),paidSet=cand.find(e=>e.kind==='local-set-attempt'&&e.key===K&&parse(e.raw)?.walletYen===cash-180&&parse(e.raw)?.rpg?.islandLemonSoda===true),receipt=cand.find(e=>e.kind==='receipt-dom'&&PAY.test(e.text));A.ok(migration&&paidSet&&receipt);
 const callbacks=[];for(let i=0;i<dedup.length;i++)if(dedup[i].kind==='old-autosave-native-start'){const z=dedup.slice(i+1).find(e=>e.kind==='old-autosave-native-end');if(z)callbacks.push({start:dedup[i].at,end:z.at,result:z.result})}
 const windows=[{start:migration.at,end:marker.at},{start:paidSet.at,end:receipt.at}],overlap=callbacks.filter(x=>windows.some(y=>x.start<=y.end&&x.end>=y.start)),status=p.overlap?(overlap.length?'OBSERVED':'UNOBSERVED'):'not-designated-overlap';
 A.deepEqual(load('old-natural-overlap-observation'),{doc:stale.doc,callbacks,windows,overlap,status});if(p.overlap&&overlap.length)A.ok(overlap.every(x=>x.result===false),'old successful callback intersected protected critical window');
 return {label:row.label,verifiedNativeRaw:true,oldFallbackActive:active,overlap:status}
}
function selftest(){
 const env={kind:'environment',doc:'old',seq:1,at:1,nativeLocksBefore:true,locksNow:false},v={oldFallback:true,hasCore:false,live:null,blocked:'保護中',trace:{events:[env],peer:[],overflow:false,peerOverflow:false,locksNow:false}};oldEnv(v,false);
 const reg=registration.map((kind,i)=>({kind,doc:'old',seq:i+2,at:i+2,delay:2500,source:i===2?'()=>{persistSave(false)}':'()=>persistSave(false)'}));oldEnv({...v,hasCore:true,trace:{...v.trace,events:[env,...reg]}},true);
 const h=[{kind:'old-beforeunload-native-start',doc:'old',seq:5,at:5,trusted:true},{kind:'old-beforeunload-native-end',doc:'old',seq:6,at:6,trusted:true,result:false},{kind:'native-pagehide',doc:'old',seq:7,at:7,trusted:true},{kind:'old-app-pagehide-native-start',doc:'old',seq:8,at:8,trusted:true},{kind:'old-app-pagehide-native-end',doc:'old',seq:9,at:9,trusted:true}];oldLife(h,'old',true,4);oldLife([h[2]],'old',false,4);
 const neg=[()=>oldEnv({...v,hasCore:true},false),()=>oldEnv({...v,trace:{...v.trace,events:[env,...reg]}},false),()=>oldEnv({...v,trace:{...v.trace,events:[{...env,nativeLocksBefore:false}]}},false),()=>oldLife([h[2]],'old',true,4),()=>oldLife([{...h[2],trusted:false}],'old',false,4),()=>oldLife(h,'old',false,4),()=>oldLife([...h,{kind:'local-set-attempt',doc:'old',seq:10,at:10,key:K}],'old',true,4),()=>oldLife(h.map(e=>e.kind==='old-beforeunload-native-end'?{...e,result:true}:e),'old',true,4)];for(const f of neg)A.throws(f);A.equal(plan.length,5);console.log('MIXED5_RAW_STATIC_4_POSITIVE_8_NEGATIVE_NO_BROWSER')
}
if(process.argv[2]==='--self-check'){selftest();process.exit(0)}
try{const r=P.resolve(process.argv[2]),s=JSON.parse(fs.readFileSync(P.join(r,'summary.json')));A.equal(s.scope,'R3C_MIXED_OLD_FALLBACK_ACTUAL_NONMERGE');A.deepEqual(s.plan,plan);A.equal(s.rows.length,5);const results=s.rows.map((x,i)=>verify(x,plan[i],P.join(r,x.label)));console.log(JSON.stringify({allRequiredRawVerified:true,actualScope:5,naturalOverlap:results.find(x=>x.label==='mix-E').overlap,results},null,2))}catch(e){console.log(JSON.stringify({allRequiredRawVerified:false,error:String(e.stack||e)},null,2));process.exitCode=1}
