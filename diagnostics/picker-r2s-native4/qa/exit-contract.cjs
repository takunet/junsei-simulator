'use strict';
// Independent read-only oracle of the existing official DAY8 09→13 closing
// path: openCenter() played close, advanceTimeSlot(), maybeTriggerRandomHappening().
// This is a test, never imported by product, and never predicts or forces RNG.
const A=require('node:assert/strict');
const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
function verifyExit(before,actual){
 A.equal(before.day,8);A.equal(before.rpg.timeSlot,0);A.equal(before.clockMin,540);A.ok(before.rpg.hp>6);
 A.ok(!Object.hasOwn(before.rpg,'townClockAt'),'unexpected different town clock route');
 const e=structuredClone(before);e.rpg.hp=clamp(e.rpg.hp-6);e.rpg.timeSlot=1;e.clockMin=780;
 const cabinet='DAY8 🌅 ゲームセンターで遊んだ (残り'+e.rpg.medals+'メダル)';
 const old=e.rpg.diary.slice();let event=e.rpg.diary[0],delta=0,kind='none';
 if(actual.rpg.diary[0]!==cabinet){
  A.equal(actual.rpg.diary[1],cabinet,'no exact game venue diary before event');
  A.ok(actual.rpg.diary[0]?.startsWith('DAY8 ☀️ '),'not the actual day/slot event');
  event=actual.rpg.diary[0].slice('DAY8 ☀️ '.length);
  const psyche=(s,a)=>{e.sanity=clamp(e.sanity+s);e.addiction=clamp(e.addiction+a)};
  let m;
  if(event==='🪙 自販機の下で100円玉を拾った!! (+¥100)'){delta=100;kind='found100';}
  else if(event==='👋 大手内定の元同級生と遭遇！堂々と挨拶できて自信がついた！(コミュ+2)'){
   A.ok(e.rpg.commu>=45);psyche(8,-2);e.rpg.commu=clamp(e.rpg.commu+2);e.rpg.social=clamp(e.rpg.social+2);kind='confidence';
  }else if(event==='😰 リア充の同級生とすれ違い、目を逸らして早歩きで逃げた…(正気-9%)'){
   A.ok(e.rpg.commu<45);psyche(-9,3);kind='avoid';
  }else if((m=event.match(/^☔ 突然のゲリラ豪雨！ビニール傘代 \(-¥(\d+)\)$/))){
   A.equal(Number(m[1]),Math.min(e.walletYen,500));delta=-Number(m[1]);kind='umbrella';
  }else if(event==='✨ パーカーのポケットから換金し忘れた特殊景品(銅¥200)を発見！'){
   e.heldPrizes.bronze200=(e.heldPrizes.bronze200||0)+1;kind='bronze';
  }else if(event==='🍱 スーパーの半額弁当タイムに奇跡の勝利！(HP+10)'){
   e.rpg.hp=clamp(e.rpg.hp+10);kind='bento';
  }else if((m=event.match(/^🎟️ コンビニのレシートクーポンが当たった！ \(\+¥(\d+)\)$/))){
   A.ok([300,400,500,600,700].includes(Number(m[1])));delta=Number(m[1]);kind='coupon';
  }else if(event==='🍙 隣のおばあちゃんがおにぎりをくれた（HP+8 / 正気+6%）'){
   e.rpg.hp=clamp(e.rpg.hp+8);psyche(6,-2);kind='onigiri';
  }else if(event==='📱 SNSで他人の「1kでLT5万発出たw」を見て脳が焼かれた(依存+6%)'){
   psyche(-4,6);kind='sns';
  }else A.fail('unidentified actual event: '+event);
  e.rpg.diary=[actual.rpg.diary[0],cabinet,...old].slice(0,42);
 }else{
  event=null;e.rpg.diary=[cabinet,...old].slice(0,42);
 }
 e.walletYen+=delta;
 if(delta!==0)e.cashLedger=[...e.cashLedger,{day:e.day,delta,balance:e.walletYen}];
 A.deepEqual(actual,e,'all post-exit state must equal exact existing venue close plus observed event');
 return {kind,event,delta,ledgerAdded:delta!==0,clock:[before.clockMin,actual.clockMin],day:actual.day,medals:actual.rpg.medals,wallet:[before.walletYen,actual.walletYen]};
}
module.exports={verifyExit};
