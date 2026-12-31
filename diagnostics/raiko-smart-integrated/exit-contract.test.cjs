'use strict';
const A=require('node:assert/strict'),fs=require('fs'),path=require('path'),{verifyExit}=require('./exit-contract.cjs');
const sample=JSON.parse(fs.readFileSync(path.join(__dirname,'real-rain-original.json'),'utf8'));let count=0;
const x=verifyExit(sample.before,sample.final);A.equal(x.kind,'umbrella');A.equal(x.delta,-500);count++;
const base=structuredClone(sample.before),plain=structuredClone(base);plain.rpg.hp=84;plain.rpg.timeSlot=1;plain.clockMin=780;plain.rpg.diary.unshift('DAY8 🌅 ゲームセンターで遊んだ (残り121メダル)');
A.equal(verifyExit(base,plain).kind,'none');count++;
function event(kind,text,mutate){const f=structuredClone(plain);f.rpg.diary.unshift('DAY8 ☀️ '+text);mutate(f);A.equal(verifyExit(base,f).kind,kind);count++;return f;}
event('found100','🪙 自販機の下で100円玉を拾った!! (+¥100)',f=>{f.walletYen+=100;f.cashLedger.push({day:8,delta:100,balance:f.walletYen})});
event('avoid','😰 リア充の同級生とすれ違い、目を逸らして早歩きで逃げた…(正気-9%)',f=>{f.sanity=91;f.addiction=13});
event('bronze','✨ パーカーのポケットから換金し忘れた特殊景品(銅¥200)を発見！',f=>f.heldPrizes.bronze200++);
event('bento','🍱 スーパーの半額弁当タイムに奇跡の勝利！(HP+10)',f=>f.rpg.hp=94);
event('coupon','🎟️ コンビニのレシートクーポンが当たった！ (+¥700)',f=>{f.walletYen+=700;f.cashLedger.push({day:8,delta:700,balance:f.walletYen})});
event('onigiri','🍙 隣のおばあちゃんがおにぎりをくれた（HP+8 / 正気+6%）',f=>{f.rpg.hp=92;f.sanity=100;f.addiction=8});
event('sns','📱 SNSで他人の「1kでLT5万発出たw」を見て脳が焼かれた(依存+6%)',f=>{f.sanity=96;f.addiction=16});
for(const mutate of [
 f=>{f.walletYen-=500;},f=>{f.walletYen-=500;f.cashLedger.push({day:8,delta:-500,balance:f.walletYen});},
 f=>{f.rpg.diary.unshift('DAY8 ☀️ ☔ 突然のゲリラ豪雨！ビニール傘代 (-¥499)');f.walletYen-=499;f.cashLedger.push({day:8,delta:-499,balance:f.walletYen});},
 f=>{f.rpg.diary.unshift('DAY9 ☀️ ☔ 突然のゲリラ豪雨！ビニール傘代 (-¥500)');f.walletYen-=500;f.cashLedger.push({day:8,delta:-500,balance:f.walletYen});},
 f=>{f.rpg.medals+=1;},f=>{f.clockMin=781;},f=>{f.rpg.hp-=1;},f=>{f.junTradeV1.cash+=1;},f=>{f.cashLedger.push({day:8,delta:0,balance:f.walletYen});},
 f=>{f.rpg.diary.unshift('DAY8 ☀️ 🎟️ コンビニのレシートクーポンが当たった！ (+¥800)');f.walletYen+=800;f.cashLedger.push({day:8,delta:800,balance:f.walletYen});}
]){const f=structuredClone(plain);mutate(f);A.throws(()=>verifyExit(base,f));count++}
A.equal(count,19);console.log('EXIT_CONTRACT19_OK: actual archived umbrella + baseline + existing whitelist + 10 forbidden changes; test-only oracle');
