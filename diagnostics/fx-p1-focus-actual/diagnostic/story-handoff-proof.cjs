'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),{norm,previous}=require('./reload-proof.cjs'),{mirrored,fence}=require('./owner-raw-proof.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),four=x=>Array.isArray(x?.raw)&&x.raw.length===4&&x.raw.every(v=>typeof v==='string');
function proveStoryHandoff({before,story,trace,key,validate}){
 const issues=[],attempt=(label,fn)=>{try{return fn()}catch(e){issues.push({label,error:String(e.message||e)});return null}},bk=key+'::backup',rows=trace.filter(fence(before,story));
 const head=raw=>{A.equal(typeof raw,'string');const x=JSON.parse(raw);norm(x);validate(x);return x},phead=raw=>head(previous(raw,validate));
 attempt('old owner exact four mirror before navigation',()=>{A.ok(mirrored(before)&&four(story));A.ok(before.document<story.document&&before.ordinal===before.begin&&story.ordinal===story.begin&&story.ordinal===0)});
 let local=before.raw[0],back=before.raw[1],db=before.raw[2],dbBack=before.raw[3];
 const base=attempt('prior complete V5',()=>head(local));attempt('prior guarded backup',()=>phead(back));
 const knownHeads=new Set([local]),knownBacks=new Set([back]),generations=[];
 const ordered=new Set();let ord=before.ordinal;
 for(const r of rows){
  if(r.store==='observer'&&r.op==='pagehide')continue;
  attempt('strict old-document ownership and ordinal',()=>{A.equal(r.document,before.document,'Story/new document tried to write Free');A.ok(Number.isSafeInteger(r.ordinal)&&r.ordinal>ord&&!ordered.has(r.ordinal)&&r.at>=before.at&&r.at<=story.at);ord=r.ordinal;ordered.add(ord)});
  if(r.store==='ls'){
   if(r.op!=='set'){issues.push({label:'unexpected destructive LS',error:r.op});continue}
   if(r.key===bk){
    attempt('backup exact preceding owner head',()=>{const old=previous(r.raw,validate);if(r.raw!==back)A.equal(old,local)});
    back=r.raw;knownBacks.add(back)
   }else if(r.key===key){
    attempt('owner write full V5 normalization',()=>{const n=head(r.raw),prev=head(local);A.ok(base);A.deepEqual(norm(n),norm(base));A.ok(n.lastSavedAt>=prev.lastSavedAt);if(r.raw!==local)A.equal(previous(back,validate),local)});
    local=r.raw;knownHeads.add(local);generations.push({document:r.document,ordinal:r.ordinal,at:r.at,sha256:sha(r.raw),lastSavedAt:JSON.parse(r.raw).lastSavedAt})
   }else issues.push({label:'unexpected LS key',error:String(r.key)})
  }else if(r.store==='idb'){
   if(r.op!=='put'||![key,bk].includes(r.key)||!['issued','complete','abort'].includes(r.phase)){issues.push({label:'unexpected IDB op/key/phase',error:r.op+' '+r.key+' '+r.phase});continue}
   if(r.phase!=='complete')continue;
   if(r.key===key){attempt('IDB exact committed owner head',()=>A.ok(knownHeads.has(r.raw)));db=r.raw}
   else{attempt('IDB exact committed owner backup',()=>A.ok(knownBacks.has(r.raw)));dbBack=r.raw}
  }else issues.push({label:'unexpected observed store',error:String(r.store)})
 }
 attempt('all four actual raw values explained by prior plus strict owner replay',()=>A.deepEqual([local,back,db,dbBack],story.raw));
 for(const [i,raw] of [[0,story.raw[0]],[2,story.raw[2]]])attempt('actual head '+i+' identical except lastSavedAt',()=>{const x=head(raw);A.deepEqual(norm(x),norm(base));A.ok(x.lastSavedAt>=base.lastSavedAt)});
 for(const i of [1,3])attempt('actual guarded predecessor '+i,()=>{phead(story.raw[i]);A.ok(knownBacks.has(story.raw[i]));if(story.raw[i]!==before.raw[i])A.ok(knownHeads.has(previous(story.raw[i],validate)))});
 const storyWrites=rows.filter(r=>r.document===story.document&&['ls','idb'].includes(r.store));
 if(storyWrites.length)issues.push({label:'Story wrote Free',error:String(storyWrites.length)});
 return {pass:issues.length===0,issues,scope:'old Free owner writes after pre-read are attributed, Story writes Free zero; exact raw preserved even if unloading LS newer than last actual IDB commit',rawBefore:before.raw,rawStory:story.raw,hashes:{before:before.raw.map(sha),story:story.raw.map(sha)},oldDocument:before.document,storyDocument:story.document,storyWriteCount:storyWrites.length,storyMirror:{head:story.raw[0]===story.raw[2],backup:story.raw[1]===story.raw[3]},ownerGenerations:generations,rawChanged:before.raw.map((v,i)=>v!==story.raw[i]),knownOldOwnerWrites:rows,knownHeads:knownHeads.size,knownBackups:knownBacks.size};
}
module.exports={proveStoryHandoff,four};
