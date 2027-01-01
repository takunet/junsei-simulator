'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]),qa=path.resolve(process.argv[3]);
const j=x=>JSON.parse(fs.readFileSync(x)),q=x=>j(path.join(qa,x)),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const E=require(root+'/new-on/src/jun-finance-lifecycle-engine.js'),H=require(root+'/new-on/src/v5-finance-host.js'),P=require('./fixtures.cjs'),Owner=require('./owner-raw-proof.cjs'),a=P.a;
const B=j(root+'/evidence/product-proof.json'),bind=j(root+'/evidence/binding.json'),summary=q('summary.json');
const scopes=[390,1365].flatMap(w=>['open','close','cancel'].map(k=>({id:'ticket-'+w+'-'+k,w,k})));
A.equal(summary.pass,true);A.equal(summary.passed,6);A.equal(summary.required,6);A.equal(summary.productTree,B.productTree);A.equal(summary.base,bind.officialCommit);A.equal(summary.sourceSHA,sha(fs.readFileSync(root+'/new-on/src/jun-trade-connected.html')));A.deepEqual(summary.externalEgress,[]);
let receipts=0;const cases=[];
for(const {id,w,k} of scopes){
 const r=q(id+'.json'),c=r.checks.realParentTicket,V=r.checks.v5,F=r.checks.initialFixture,records=c.channelTrace;
 A.equal(r.id,id);A.equal(r.width,w);A.equal(r.productTree,B.productTree);A.equal(r.pass,true);A.deepEqual(r.external,[]);A.deepEqual(r.pageErrors,[]);A.deepEqual(r.proxy,[]);
 for(let i=1;i<records.length;i++){A.equal(records[i].n,records[i-1].n+1);A.ok(records[i].at>=records[i-1].at)}
 const ev=name=>records.filter(x=>x.event===name),held=ev('held'),releases=ev('release'),req=ev('request').filter(x=>['open','close'].includes(x.kind));
 A.equal(held.length,1);A.equal(releases.length,1);A.equal(ev('expiry').length,0);
 const h=held[0],p=releases[0],prior=ev('request').find(x=>x.kind==='tick'&&x.id===h.id);
 A.ok(prior&&prior.n<h.n&&h.n<p.n&&p.at-h.at<8000);A.equal(h.id,p.id);A.deepEqual(h.out,p.out);A.deepEqual(h.owner,h.out);A.deepEqual(p.owner,h.owner);
 A.equal(a(c.before).seq,h.out.seq);A.equal(a(c.before).tick,h.out.tick);
 A.ok(c.whileHeld.some(x=>x.event==='held'&&x.n===h.n));A.ok(c.whileHeld.every(x=>x.n<p.n));
 const approvals=r.native.filter(x=>x.label==='approve');A.ok(approvals.length>=1);
 for(const v of r.native){A.ok(v.inside.hit&&!v.inside.disabled&&v.outer==='junTradeFrame'&&v.events.some(x=>x.trusted));A.ok(v.inside.w>=35.99&&v.inside.h>=35.99)}
 if(k==='cancel'){A.equal(req.length,0);A.equal(c.cancelled,true);A.equal(a(c.after).seq,a(c.before).seq);A.equal(r.checks.nativeTrades.length,0);}
 else {
  A.equal(req.length,1);A.ok(req[0].n>p.n);A.ok(c.refreshed.open&&c.refreshed.title.startsWith('更新：'));
  A.equal(approvals.length,c.explicitReviews.length+1);A.ok(c.explicitReviews.length>=1&&c.explicitReviews.length<=8);
  A.equal(r.checks.nativeTrades.length,1);A.equal(c.entry.kind,k);A.equal(a(c.after).seq,a(c.before).seq+1);
  const ack=ev('reply').find(x=>x.id===req[0].id&&x.kind===k&&x.ok);A.ok(ack&&ack.out.seq===a(c.after).seq&&ack.out.kind===k);receipts++;
 }
 const chain=Owner.verifyOwnerChain({before:F,after:V.before,trace:r.storageTrace,key:'junchan_gamble_rpg_v7::free_life_v1',validate:E.validate});A.ok(chain.pass,JSON.stringify(chain.issues));A.deepEqual(chain.hashes,r.checks.ownerChain.hashes);A.ok(Owner.mirrored(V.before)&&Owner.mirrored(V.after));
 const restored=JSON.parse(V.after.raw[0]);H.validateIntegrated(E,restored);A.deepEqual(V.restored,restored);
 let sim=JSON.parse(F.raw[0]);for(const cmd of r.checks.nativeTrades){sim=P.until(E,sim,cmd.tick);sim=P.go(E,sim,cmd.command);A.deepEqual(a(sim).journal.at(-1),cmd.entry);}
 sim=P.until(E,sim,a(restored).tick);A.deepEqual(a(sim),a(restored));A.equal(sim.walletYen,restored.walletYen);A.equal(sim.lifeSavings,restored.lifeSavings);A.deepEqual(sim.cashLedger,restored.cashLedger);
 cases.push({id,pass:true,authenticTickReplyHeldMs:p.at-h.at,explicitApprovals:approvals.length,transactionReceipts:req.length,ownerMirrorGenerations:chain.ownerGenerations.length});
}
A.equal(receipts,4);console.log(JSON.stringify({pass:true,productTree:B.productTree,required:6,verified:6,transactionReceipts:4,actualHardware:false,scope:'actual connected browser; one real response delay / case, separate from natural 14',cases},null,2));

