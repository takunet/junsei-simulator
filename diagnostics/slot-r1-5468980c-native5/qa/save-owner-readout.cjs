'use strict';
const A=require('node:assert/strict'),waitForSaveCore=require('./save-admission-ready.cjs');
const lock='junsei.free.save.v1:junchan_gamble_rpg_v7::free_life_v1';
function validate(q){A.equal(q.waitError,null);A.equal(q.evaluationError,null);A.equal(q.coreMode,'free');A.equal(q.admissionPresent,false);A.equal(q.blockedPresent,false);A.equal(q.held.length,1);A.equal(q.held[0].name,lock);A.equal(q.held[0].mode,'exclusive');A.ok(typeof q.held[0].clientId==='string'&&q.held[0].clientId.length>0);A.deepEqual(q.pending,[]);}
async function observe(p,record,name){
 let waitError=null,evaluationError=null,raw={};try{await waitForSaveCore(p)}catch(e){waitError=String(e.message||e)}
 try{raw=await p.evaluate(async key=>{const q=await navigator.locks.query();const rows=x=>x.filter(v=>v.name===key).map(v=>({name:v.name,mode:v.mode,clientId:v.clientId}));return {coreMode:window.__JUN_CORE?.mode??null,admissionPresent:!!document.getElementById('junFreeSaveAdmission'),blockedPresent:!!document.getElementById('junFreeSaveBlocked'),held:rows(q.held),pending:rows(q.pending)};},lock)}catch(e){evaluationError=String(e.message||e)}
 const q={waitError,evaluationError,...raw};record(name,q);validate(q);return q;
}
module.exports={observe,validate,lock};
