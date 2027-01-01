'use strict';const A=require('node:assert/strict');
const free={version:5,gameMode:'free',day:21,clockMin:540,walletYen:1500000,lifeSavings:220000,junDebt:3300,consumer1Debt:100,consumer2Debt:200,yamikinDebt:300,settledDebt:400,rentArrears:500,balls:92,sandCreditYen:1700,heldPrizes:{gold5000:1,silver1000:2,bronze200:3},cashLedger:[],lastSavedAt:1,sanity:75,addiction:25,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:48,hp:93,commu:60,social:60,timeSlot:0,prologueSeen:true,diary:['隔離検証 fixture'],parlorHeat:90,arrestCount:0,halowsRank:2}};
const run='123456789012345678901234',a=s=>s.junTradeV1,copy=x=>JSON.parse(JSON.stringify(x)),go=(E,s,c)=>E.applyReviewed(s,E.token(a(s)),c,c.type==='tick'?null:E.review(s,c)),tick=(E,s)=>go(E,s,{type:'tick'}),until=(E,s,d)=>{A.ok(d>=a(s).tick&&d-a(s).tick<100000);while(a(s).tick<d)s=tick(E,s);return s};
const start=(E,seed)=>E.create(copy(free),seed,run);
const link=(s,wall=Math.floor(Date.now()/1000)-1)=>({...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:wall,lastSavedAt:1234567});
function legacy(O,E,alg){let s=start(O,14+alg);s=tick(O,s);
 // Explicit imported historical fixture; both old and new validators certify it.
 if(alg<4){s=until(O,s,17402);const v=a(s),legacyMarker={alg,since:17401,seq:0,rev:17401-O.START,nativeAt:2,seed:v.seed,run:v.run};v.marketEpoch=copy(legacyMarker);v.anchor.marketWitness=copy(legacyMarker);O.validate(s)}
 s=go(O,s,{type:'deposit',amount:600000});s=until(O,s,alg===4?17432:17589);O.validate(s);E.validate(s);
 A.equal(E.forAccount(a(s)).regularVersion,1);return link(s)
}
function fixedUI(E,seed=7){let s=until(E,start(E,seed),17622);s=go(E,s,{type:'deposit',amount:600000});E.validate(s);return link(s)}
function collision(E){const due=17772,seed=14;let s=until(E,start(E,seed),due-28);s=go(E,s,{type:'deposit',amount:600000});const n=E.forAccount(a(until(E,s,due))).news(seed,due);A.equal(n.regular.dueTick,due);A.equal(n.bulletin.tick,due);A.notEqual(n.regular.key,n.bulletin.key);return {fixture:link(s),due,keys:[n.regular.key,n.bulletin.key]}}
function midnight(E){const due=Math.ceil((Math.floor((E.EPOCH+20860*E.STEP+32400)/86400)+1)*86400-32400-E.EPOCH)/E.STEP;A.equal(due,20880);let s=until(E,start(E,7),due-28);s=go(E,s,{type:'deposit',amount:600000});return {fixture:link(s),due}}
function financial(E,kind){
 const due=17612,seed=7,initial=due-28;let s=until(E,start(E,seed),initial),obs=until(E,s,due),m=E.forAccount(a(obs)),pre=E.forAccount(a(s));A.equal(m.regularRecord(due).type,'us-payroll');A.notEqual(m.regularRecord(due).forecast,m.regularRecord(due).actual);
 const pair='USD/JPY',qs=Array.from({length:due-initial+1},(_,i)=>m.quote(seed,initial+i,pair)),q=qs.at(-1),past=qs.slice(0,-1);
 const side=q.ask>Math.max(...past.map(x=>x.ask))?1:q.bid<Math.min(...past.map(x=>x.bid))?-1:0;A.notEqual(side,0,'native crossing fixture requires first threshold at due');
 const target=side===1?q.ask:q.bid;
 if(kind==='entry'){s=go(E,s,{type:'deposit',amount:500000});s=go(E,s,{type:'reserve',intent:'entry',kind:'stop',pair,side,size:1000,lev:3,position:null,target,ttl:80})}
 else {const heldSide=-side,size=kind==='cut'?10000:1000,lev=kind==='cut'?25:3,pos=pre.estimate(seed,initial,pair,heldSide,size,lev);
  const marks=Array.from({length:due-initial},(_,i)=>m.pnl(seed,initial+i,pos)),worst=Math.min(...marks),need=pos.margin-worst;A.ok(m.pnl(seed,due,pos)<worst);
  s=go(E,s,{type:'deposit',amount:kind==='cut'?need:500000});s=go(E,s,{type:'open',pair,side:heldSide,size,lev});s=go(E,s,{type:'reserve',intent:'exit',kind:'stop',pair,side,size,lev,position:a(s).position.order,target,ttl:80})
 }
 const before=until(E,s,due-1),after=tick(E,before);A.ok(a(before).pending);A.equal(a(before).seq,a(s).seq);A.equal(a(after).journal.at(-1).kind,kind==='entry'?'reserve-open':kind==='cut'?'cut':'reserve-close');A.equal(a(after).journal.at(-1).tick,due);A.equal(a(after).seq,a(before).seq+1);A.equal(a(after).pending,null);return {fixture:link(s),due,expected:a(after).journal.at(-1),prior:a(before),result:a(after),key:m.regularRecord(due).key}
}
module.exports={free,run,a,copy,go,tick,until,start,link,legacy,fixedUI,collision,midnight,financial};
