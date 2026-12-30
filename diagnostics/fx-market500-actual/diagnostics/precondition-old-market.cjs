'use strict';
/* Diagnostic-only fixture preconditioning. Uses the verified OLD game engine to create,
   deposit, open/reserve and tick a synthetic V5 save. No edit to account seed, tick,
   rev, position, journal, or epoch; only original creation seed is chosen. Browser
   naturally progresses real wall-clock from the old saved state after installation.
   No production account, real funds, or external endpoint. */
const A=require('node:assert/strict'),crypto=require('node:crypto');
const run='123456789012345678901234',R0=17280,SPAN=208;
const spec={
 'pc-397-500-ster49':{seed:872,pair:'GBP/USD',mode:'397',event:'ster49',width:1365,height:1050,video:true,fund:900000,side:1,qty:1000,lev:5,pending:'far-exit-limit',eventDirection:-1,expectedPnL:-1,endAfter:48},
 'phone-397-500-snbfloor11':{seed:630,pair:'EUR/CHF',mode:'397',event:'snbfloor11',width:390,height:844,video:true,fund:900000,side:1,qty:1000,lev:5,pending:'far-exit-limit',eventDirection:1,expectedPnL:1,endAfter:48},
 'lc-397-500-ster49':{seed:872,pair:'GBP/USD',mode:'397',event:'ster49',width:390,height:844,fund:120000,side:1,qty:10000,lev:25,pending:'shock-exit-stop',eventDirection:-1,lc:true,endAfter:5},
 'indirect-397-500-ash10':{seed:349,pair:'EUR/CHF',mode:'397',event:'ash10',width:780,height:360,fund:900000,side:1,qty:1000,lev:5,pending:'far-exit-limit',eventDirection:-1,endAfter:12,indirect:true},
 'compat-446-500':{seed:166,pair:'USD/JPY',mode:'446',event:'dollardef78',width:320,height:690,fund:900000,side:1,qty:1000,lev:5,pending:'far-exit-limit',eventDirection:1,expectedPnL:1,endAfter:12},
 'compat-397-446-500':{seed:618,pair:'EUR/CHF',mode:'397-446',width:390,height:844,fund:900000,side:1,qty:1000,lev:5,pending:'far-exit-limit'}
};
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),a=s=>s.junTradeV1,clone=structuredClone,
 action=(M,s,c)=>M.applyReviewed(s,M.token(a(s)),c,c.type==='tick'?null:M.review(s,c)),
 tick=(M,s)=>action(M,s,{type:'tick'}),
 until=(M,s,t)=>{while(a(s).tick<t)s=tick(M,s);A.equal(a(s).tick,t);return s;},
 quote=(M,s,p,t=a(s).tick)=>M.forAccount(a(s)).quote(a(s).seed,t,p,a(s).scenario);
function prepare({tag,old397,old446,candidate,tape,free}){
 const cfg=spec[tag];A.ok(cfg,tag);A.equal(candidate.marketCatalogueVersion,4);A.equal(old397.tapeCatalogueCount,397);A.equal(old446.marketCatalogueVersion,3);
 const start=candidate.START;A.equal(start,R0);A.equal(tape.slotSpan,SPAN);let old=cfg.mode==='446'?old446:old397;
 let s=old.create({...clone(free),walletYen:1500000,lifeSavings:220000,cashLedger:[]},cfg.seed,run);s=action(old,s,{type:'deposit',amount:cfg.fund});let boundary=start+SPAN,stages=[];
 if(cfg.mode==='397-446'){
  s=until(old397,s,boundary);s=tick(old446,s);old=old446;A.equal(a(s).marketEpoch.extension.alg,3);stages=[{alg:3,since:boundary}];boundary+=SPAN;
 }
 const baseAlg=cfg.mode==='446'?3:2,legacyEpochKey=stages.length?'extension2':'extension',seedTick=boundary-36;
 s=until(old,s,seedTick);
 s=action(old,s,{type:'open',pair:cfg.pair,side:cfg.side,size:cfg.qty,lev:cfg.lev});
 const h=a(s).position;A.ok(h);
 const q=quote(old,s,cfg.pair);
 const target=cfg.pending==='shock-exit-stop'?Math.floor(q.bid*.95):Math.ceil(q.ask*1.35);
 s=action(old,s,{type:'reserve',intent:'exit',kind:cfg.pending==='shock-exit-stop'?'stop':'limit',pair:cfg.pair,side:-cfg.side,size:cfg.qty,lev:cfg.lev,position:h.order,target,ttl:240});
 A.equal(a(s).tick,seedTick);A.equal(a(s).marketEpoch.alg,baseAlg);A.ok(a(s).pending&&a(s).position);
 A.equal(old.forAccount(a(s)).tapeCatalogueCount,stages.length||baseAlg===3?446:397);
 candidate.validate(clone(s));const oldRead=sha(s),startState=clone(s);
 const mix=tape.chainTape(cfg.seed,start,baseAlg,[...stages,{alg:4,since:boundary}]),n=mix.latestNews(boundary+117);
 if(cfg.event)A.equal(n.event,cfg.event);const onset=cfg.event?n.onset:null;
 if(cfg.event)A.ok(onset>=boundary+15&&onset<=boundary+60);
 // Independently replay the expected native transitions on a disposable clone.
 // NEVER pass this predicted future state to the browser. Initial fixture is below.
 const snapshots=[],last=cfg.event?onset+cfg.endAfter:boundary+4,checkpoints=new Set([seedTick,boundary-1,boundary,boundary+1,boundary+3,...(cfg.event?[onset-1,onset,onset+cfg.endAfter]:[])]);
 let pre,after,lc;
 for(let x=startState;;x=tick(candidate,x)){const z=a(x),v=candidate.forAccount(z),m=v.news(cfg.seed,z.tick),qq=quote(candidate,x,cfg.pair);
  if(checkpoints.has(z.tick))snapshots.push({tick:z.tick,rev:z.rev,seq:z.seq,epoch:clone(z.marketEpoch),pair:cfg.pair,quote:qq,news:m.bulletin,event:m.bulletin?.event??null,indices:m.indices,pnl:v.metrics(z).unrealized,position:clone(z.position),pending:clone(z.pending),cash:z.cash,debt:z.debt,realized:z.realized,journal:clone(z.journal),wallet:x.walletYen,bank:x.lifeSavings});
  if(z.tick<=boundary){A.equal(z.marketEpoch[legacyEpochKey],undefined);A.deepEqual(z.position,a(s).position);A.deepEqual(z.pending,a(s).pending);A.deepEqual(z.journal,a(s).journal)}
  if(z.tick===boundary+1){A.equal(z.marketEpoch[legacyEpochKey].alg,4);A.equal(z.marketEpoch[legacyEpochKey].since,boundary);A.deepEqual(z.position,a(s).position);A.deepEqual(z.pending,a(s).pending);A.deepEqual(z.journal,a(s).journal);A.deepEqual(z.marketEpoch,z.anchor.marketWitness);A.equal(v.marketCatalogueVersion,4)}
  if(onset!==null&&z.tick===onset-1)pre=qq;
  if(onset!==null&&z.tick===onset){after=qq;A.equal(m.bulletin.event,cfg.event);A.ok((after.mid-pre.mid)*cfg.eventDirection>0);A.ok(after.ask>after.bid);if(cfg.lc){lc=z.journal.at(-1);A.equal(lc.kind,'cut');A.equal(z.pending,null);A.equal(z.position,null);A.ok(z.debt>0);A.equal(z.journal.filter(j=>j.kind==='cut').length,1);A.ok(!z.journal.some(j=>j.kind==='reserve-close'))}else{A.equal(Math.sign(v.metrics(z).unrealized),cfg.expectedPnL??Math.sign(v.metrics(z).unrealized));A.deepEqual(z.position,a(s).position);A.deepEqual(z.pending,a(s).pending);A.deepEqual(z.journal,a(s).journal)}}
  A.equal(x.walletYen,s.walletYen);A.equal(x.lifeSavings,s.lifeSavings);if(z.tick>=last)break;
 }
 A.equal(sha(s),oldRead);const oldMarker=clone(a(s).marketEpoch);
 return {source:s,expected:{tag,cfg,start,boundary,seedTick,onset,mode:cfg.mode,oldMarker,legacyEpochKey,oldInitialSha:oldRead,oldHistory:{seq:a(s).seq,rev:a(s).rev,position:clone(a(s).position),pending:clone(a(s).pending),journal:clone(a(s).journal)},snapshots,pre,after,lc}};
}
module.exports={spec,prepare,sha};
