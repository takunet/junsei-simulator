'use strict';
// Pure fixture for the independently written oracle, not real browser output.
const U=require('../native28/support.cjs'),J=require('./journal-oracle.cjs'),{A,K,B,sha}=U;
function fields(x){for(const [k,v]of Object.entries(x)){if(typeof v==='string'&&['raw','readback','head','backup'].includes(k)){x[k+'SHA256']=sha(v);x[k+'Bytes']=Buffer.byteLength(v)}}return x}
function model(){
 const body=(stamp,paid)=>JSON.stringify({version:5,lastSavedAt:stamp,walletYen:paid?29820:30000,rpg:{medals:100,...(paid?{islandLemonSoda:true}:{})},cashLedger:paid?[{delta:-180,balance:29820}]:[]});
 const h0=body(100,false),h1=body(200,false),h2=body(300,true),h3=body(400,true),pack=p=>JSON.stringify({version:6,format:'junsei:linked-free:previous-v5:1',previousFreeV5:p}),b0=pack(body(90,false)),b1=pack(h0),b2=pack(h1),b3=pack(h2);
 const ev=[];const push=(kind,at,x={})=>ev.push(fields({kind,at,...x}));
 function ls(at,k,v){push('journal-native-LS-set',at,{key:k,raw:v,readback:v})}
 function write(at,jid,h,b){push('journal-native-tx',at,{jid,db:'JunchanAutoSaveDB',mode:'readwrite',stores:['saves']});for(const [i,k,v]of [[1,B,b],[2,K,h]]){push('journal-native-put',at+i,{jid,rid:jid*10+i,key:k,raw:v});push('journal-put-success',at+i+.1,{jid,rid:jid*10+i,key:k,raw:v,result:k,trusted:true})}push('journal-complete',at+3,{jid,trusted:true})}
 ls(.1,B,b0);ls(.2,K,h0);ls(2,B,b1);ls(2.1,K,h1);write(3,1,h1,b1);ls(7,B,b2);ls(7.1,K,h2);push('optional-open-attempt',8,{head:h2,backup:b2});
 push('journal-native-tx',9,{jid:2,db:'JunchanAutoSaveDB',mode:'readwrite',stores:['saves']});push('optional-native-tx',9.1,{id:20,jid:2});push('journal-native-put',10,{jid:2,rid:21,key:B,raw:b2});push('controlled-fault',11,{name:'put-2'});push('journal-abort',12,{jid:2,trusted:true});push('optional-native-abort',12.1,{id:20,trusted:true});
 push('boundary-read-start',13,{oid:100,reason:'trusted-target-abort',target:20});push('boundary-read-open-success',14,{oid:100,trusted:true});push('boundary-read-native-tx',15,{oid:100,mode:'readonly'});push('boundary-read-get',16,{oid:100,rid:101,key:K});push('boundary-read-get',17,{oid:100,rid:102,key:B});push('boundary-read-get-success',18,{oid:100,rid:101,key:K,raw:h1,present:true,trusted:true});push('boundary-read-get-success',19,{oid:100,rid:102,key:B,raw:b1,present:true,trusted:true});push('boundary-read-complete',20,{oid:100,trusted:true});
 ls(21,B,b3);ls(21.1,K,h3);write(22,3,h3,b3);
 return [{idbObservedAt:1,raw:{idb:h0,idbBackup:b0,ls:h0,lb:b0}},{observedAt:30,idbObservedAt:31,mirror:{events:ev,overflow:false},raw:{idb:h3,idbBackup:b3,ls:h3,lb:b3},live:JSON.parse(h3)}]
}
function selfcheck(){
 const [b,s]=model(),x=J.verifyJournal(b,s);A.equal(x.summary.priorOrdinaryCommits,1);A.equal(x.summary.laterOrdinaryCommits,1);A.equal(x.prior.head,JSON.stringify({version:5,lastSavedAt:200,walletYen:30000,rpg:{medals:100},cashLedger:[]}));
 const negatives=[
  s=>{const x=s.mirror.events.find(e=>e.kind==='boundary-read-get-success'&&e.key===K);x.raw=s.raw.idb;fields(x)},
  s=>{s.mirror.events.find(e=>e.kind==='boundary-read-get-success').trusted=false},
  s=>{const a=s.mirror.events,idx=a.findIndex(e=>e.kind==='journal-complete'&&e.jid===3),v=a.splice(idx,1)[0];v.at=19.5;a.splice(a.findIndex(e=>e.kind==='boundary-read-complete'),0,v)},
  s=>{s.mirror.events.find(e=>e.kind==='journal-abort'&&e.jid===2).kind='journal-complete'},
  s=>{s.mirror.events=s.mirror.events.filter(e=>!(e.kind==='journal-native-put'&&e.jid===3&&e.key===K))},
  s=>{const x=s.mirror.events.findLast(e=>e.kind==='journal-native-LS-set'&&e.key===K),o=JSON.parse(x.raw);o.rpg.medals=101;x.raw=x.readback=JSON.stringify(o);fields(x);s.raw.ls=x.raw;s.live=o},
  s=>{s.raw.idb=s.raw.lb},
  s=>{s.mirror.events.find(e=>e.kind==='boundary-read-get-success'&&e.key===B).rid=777},
  s=>{s.mirror.events=s.mirror.events.filter(e=>e.kind!=='boundary-read-complete')},
  s=>{const x=s.mirror.events.find(e=>e.kind==='journal-put-success'&&e.jid===3&&e.key===K);x.raw=s.raw.lb;fields(x)},
  s=>{const bad=JSON.parse(s.raw.idb);bad.rpg.medals=101;const raw=JSON.stringify(bad);s.raw.idb=raw;for(const e of s.mirror.events.filter(x=>['journal-native-put','journal-put-success'].includes(x.kind)&&x.jid===3&&x.key===K)){e.raw=raw;fields(e)}}
 ];
 for(const f of negatives){const [b,s]=model();f(s);A.throws(()=>J.verifyJournal(b,s))}return negatives.length
}
module.exports={selfcheck};
if(require.main===module)console.log('pure journal valid1 invalid'+selfcheck());
