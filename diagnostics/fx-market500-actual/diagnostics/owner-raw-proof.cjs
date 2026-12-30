'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),{norm,previous}=require('./reload-proof.cjs'),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const mirrored=o=>Array.isArray(o?.raw)&&o.raw.length===4&&o.raw.every(x=>typeof x==='string')&&o.raw[0]===o.raw[2]&&o.raw[1]===o.raw[3];
function fence(before,after){return r=>Number.isFinite(r.at)&&r.at<=after.at&&Number.isSafeInteger(r.ordinal)&&r.ordinal>0&&(r.document>before.document||r.document===before.document&&r.ordinal>before.ordinal)&&(r.document<after.document||r.document===after.document&&r.ordinal<=after.ordinal)}
function verifyOwnerChain({before,after,trace,key,validate}){
 const issues=[],check=(label,f)=>{try{return f()}catch(e){issues.push({label,error:String(e.message||e)});return undefined}},backKey=key+'::backup',rawStages={before,after},rows=trace.filter(fence(before,after)),ignored=trace.filter(r=>!fence(before,after));
 check('strict 4 raw mirrors both ends',()=>{A.ok(mirrored(before)&&mirrored(after));A.ok(Number.isSafeInteger(before.ordinal)&&Number.isSafeInteger(after.ordinal));A.ok(after.document>before.document||after.document===before.document&&after.ordinal>=before.ordinal)});
 let local=before.raw[0],localBackup=before.raw[1];
 const head=(raw)=>{A.equal(typeof raw,'string');const x=JSON.parse(raw);norm(x);validate(x);return x},first=check('initial owner head',()=>head(local)),last=check('final head',()=>head(after.raw[0]));
 // Fixture is initial valid old V5, both raw slots equal after explicit seed.
 // Subsequent product backups must be guarded V5 predecessors. Existing guard,
 // if already present, is independently validated too.
 check('initial backup is recorded predecessor',()=>{if(localBackup===local)head(localBackup);else previous(localBackup,validate)});
 check('final guarded predecessor',()=>{const old=head(previous(after.raw[1],validate));A.ok(old.lastSavedAt<=last.lastSavedAt);A.equal(old.junTradeV1.seed,last.junTradeV1.seed);A.equal(old.junTradeV1.run,last.junTradeV1.run);A.ok(old.junTradeV1.tick<=last.junTradeV1.tick&&old.junTradeV1.rev<=last.junTradeV1.rev&&old.junTradeV1.seq<=last.junTradeV1.seq)});
 const heads=new Set([local]),backs=new Set([localBackup]),generations=[];
 // Each LS success is attributed to the actual document/ordinal owner.
 // Account state may legitimately advance while playing; it may not mutate
 // seed/run, regress epochs or conceal unexplained raw writes.
 for(const r of rows.filter(x=>x.store==='ls')){
  if(r.op!=='set'){issues.push({label:'unexpected destructive LS operation',error:r.op+' '+r.key});continue}
  if(r.key===backKey){
   check('backup exact immediately preceding owner head',()=>{const prev=previous(r.raw,validate);if(r.raw!==localBackup)A.equal(prev,local)});
   localBackup=r.raw;backs.add(r.raw);
  } else if(r.key===key){
   check('owner head generation',()=>{const prior=head(local),next=head(r.raw),p=prior.junTradeV1,n=next.junTradeV1;A.equal(n.seed,p.seed);A.equal(n.run,p.run);A.ok(next.lastSavedAt>=prior.lastSavedAt);A.ok(n.tick>=p.tick&&n.rev>=p.rev&&n.seq>=p.seq);if(r.raw!==local)A.equal(previous(localBackup,validate),local);
    generations.push({document:r.document,ordinal:r.ordinal,at:r.at,tick:n.tick,seq:n.seq,rev:n.rev,lastSavedAt:next.lastSavedAt,sha:hash(r.raw),epoch:n.marketEpoch??null})});
   local=r.raw;heads.add(r.raw);
  }else issues.push({label:'unscoped LS change',error:String(r.key)})
 }
 check('actual owner LS write replay matches final four raw',()=>{A.equal(local,after.raw[0]);A.equal(localBackup,after.raw[1])});
 const committed=[];
 for(const r of rows.filter(x=>x.store==='idb')){
  if(r.phase!=='complete')continue;
  check('IDB committed owner generation',()=>{A.equal(r.op,'put');if(r.key===key)A.ok(heads.has(r.raw),'unknown IDB head generation');else if(r.key===backKey)A.ok(backs.has(r.raw),'unknown IDB backup generation');else A.fail('unexpected IDB key')});
  committed.push(r);
 }
 for(const [i,k] of [[2,key],[3,backKey]])if(after.raw[i]!==before.raw[i])check('changed IDB final committed by owner '+k,()=>A.ok(committed.some(r=>r.key===k&&r.raw===after.raw[i])));
 check('changed head remains same original licensed game account',()=>{A.equal(first.junTradeV1.seed,last.junTradeV1.seed);A.equal(first.junTradeV1.run,last.junTradeV1.run);A.ok(last.junTradeV1.rev>=first.junTradeV1.rev);A.ok(last.junTradeV1.tick>=first.junTradeV1.tick)});
 return {pass:issues.length===0,scope:'full four raw initial old synthetic fixture versus closed migrated market; actual owner LS success and committed IDB attribution; guarded predecessor generations; full normalized no-time comparison reserved for reload',rawStages,hashes:{before:before.raw.map(hash),after:after.raw.map(hash)},ownerGenerations:generations,writeCounts:{ls:rows.filter(r=>r.store==='ls').length,idbCommitted:committed.length,idbAborts:rows.filter(r=>r.store==='idb'&&r.phase==='abort').length},actualFencedTrace:rows,ignored,issues};
}
module.exports={verifyOwnerChain,mirrored,fence};
