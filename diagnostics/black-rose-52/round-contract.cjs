'use strict';
// Independent assertion model for the existing product rules, not a new game engine.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const SUIT=['スペード','ハート','ダイヤ','クラブ'],RANK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const face=label=>{
 const m=/^(スペード|ハート|ダイヤ|クラブ)の(A|[2-9]|10|J|Q|K)$/.exec(label);assert(m,'unknown card label: '+label);
 return {suit:m[1],rank:m[2],red:['ハート','ダイヤ'].includes(m[1]),pips: ['J','Q','K'].includes(m[2])?2:m[2]==='A'?1:Number(m[2]),points:m[2]==='A'?1: ['10','J','Q','K'].includes(m[2])?0:Number(m[2])};
};
const total=a=>a.reduce((v,c)=>v+face(c).points,0)%10;
function expectDeal(draws,side,bet){
 assert(['player','banker','tie'].includes(side));assert(Number.isSafeInteger(bet)&&bet>0);
 const p=draws.slice(0,2),b=draws.slice(2,4);assert.equal(p.length,2);assert.equal(b.length,2);let i=4;
 const a=total(p),d=total(b);
 // Deliberately match the existing simulator's simplified third-card rule.
 if(a<8&&d<8){if(a<=5)p.push(draws[i++]);if(d<=5)b.push(draws[i++]);}
 assert.equal(i,draws.length,'unused or missing actual draws');assert(p.every(Boolean)&&b.every(Boolean));
 const pPts=total(p),bPts=total(b),winner=pPts===bPts?'tie':pPts>bPts?'player':'banker';
 const payout=winner===side?Math.round(bet*{player:2,banker:1.95,tie:8}[winner]):0;
 return {p,b,pPts,bPts,winner,payout,net:payout-bet,draws:i,randomDraws:i*2};
}
function fromVisible(p,b,side,bet) {
 const a=[...p.slice(0,2),...b.slice(0,2),...p.slice(2),...b.slice(2)],m=expectDeal(a,side,bet);
 assert.deepEqual(m.p,p,'player order');assert.deepEqual(m.b,b,'banker order');return m;
}
function assertEconomy(before,after,m){
 assert.equal(after.wallet-before.wallet,m.net,'wallet net for 1 accepted hand');
 assert.equal(after.casinoProfit-before.casinoProfit,m.net,'casino accumulated profit');
 assert.equal(after.casinoHands-before.casinoHands,1,'one actual hand');
 assert.equal(after.day,before.day,'play does not advance day');
 assert.equal(after.timeSlot,before.timeSlot,'play does not advance street time');
 for(const k of ['lifeSavings','debt','balls','sand','finance','heldPrizes'])assert.deepEqual(after[k],before[k],k);
 const old=before.ledger||[],want=m.net?[...old,{day:before.day,delta:m.net,balance:after.wallet}].slice(-24):old;
 assert.deepEqual(after.ledger,want,'exact wallet ledger for this accepted hand');
 assert.match(after.diary[0],new RegExp(m.payout?'裏カジノ・バカラ勝利':'裏カジノ・バカラ敗北'));
}
const label=(s,r)=>SUIT[s]+'の'+r;
const V=[
 ['player-natural','player',[[0,'A'],[1,'8'],[2,'K'],[3,'7']],9,7,2000],
 ['banker-natural','banker',[[2,'2'],[3,'4'],[0,'9'],[1,'Q']],6,9,1950],
 ['tie-natural','tie',[[0,'7'],[1,'A'],[2,'3'],[3,'5']],8,8,8000],
 ['both-third-loss','banker',[[0,'2'],[3,'3'],[1,'J'],[2,'4'],[1,'6'],[3,'6']],1,0,0],
 ['player-third-loss','tie',[[3,'5'],[0,'K'],[2,'4'],[1,'3'],[2,'8']],3,7,0],
 ['banker-third-loss','player',[[3,'10'],[0,'6'],[1,'A'],[2,'4'],[1,'2']],6,7,0]
];
function check(){
 const rows=[];for(const [name,side,c,p,b,payout]of V){
  const draws=c.map(([s,r])=>label(s,r)),m=expectDeal(draws,side,1000);
  assert.equal(m.pPts,p);assert.equal(m.bPts,b);assert.equal(m.payout,payout);
  assert.deepEqual(fromVisible(m.p,m.b,side,1000),m);
  const before={wallet:19000,casinoProfit:0,casinoHands:0,day:1,timeSlot:0,ledger:[],diary:[]};
  const after={...before,wallet:before.wallet+m.net,casinoProfit:m.net,casinoHands:1,ledger:[{day:1,delta:m.net,balance:before.wallet+m.net}],diary:['DAY1 裏カジノ・バカラ'+(m.payout?'勝利':'敗北')]};
  assertEconomy(before,after,m);assert.throws(()=>assertEconomy(before,{...after,wallet:after.wallet+1},m));assert.throws(()=>assertEconomy(before,{...after,casinoHands:2},m));assert.throws(()=>assertEconomy(before,{...after,ledger:[]},m));
  rows.push({name,side,...m,fixtureRolls:c.flatMap(([s,r])=>[(s+.5)/4,(RANK.indexOf(r)+.5)/13])});
 }
 assert.equal(new Set(V.flatMap(r=>r[2].map(x=>x[1]))).size,13,'all ranks in deterministic fixtures');
 assert.equal(new Set(V.flatMap(r=>r[2].map(x=>x[0]))).size,4,'all suits in deterministic fixtures');
 return {scope:'Pure independent expected-value and rejection fixtures, NOT actual browser',all13Ranks:true,all4Suits:true,rejectsWrongWalletHandLedger:18,rows};
}
if(require.main===module)console.log(JSON.stringify(check(),null,2));
module.exports={face,total,expectDeal,fromVisible,assertEconomy,V,check};
