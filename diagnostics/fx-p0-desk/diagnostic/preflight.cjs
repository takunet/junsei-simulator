'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const E=require('../../fx-market397-formal-247/build-output/on/src/jun-finance-lifecycle-engine.js'),{prepared,ordinaryNewsFixture,symList}=require('./p0-cases.cjs'),go=(s,c)=>E.applyReviewed(s,E.token(s.junTradeV1),c,c.type==='tick'?null:E.review(s,c)),z=s=>s.junTradeV1,F={version:5,gameMode:'free',day:21,walletYen:1500000,lifeSavings:220000,cashLedger:[],lastSavedAt:1};
const model=[];
for(const x of [{tag:'natural-shock-pocket',pair:'EUR/CHF',seed:550,steps:0,side:1},{tag:'news-and-reservation',pair:'USD/JPY',seed:23,side:-1},{tag:'landscape-gesture',pair:'GBP/JPY',seed:4,steps:80,side:1},{tag:'desktop-workbench',pair:'EUR/USD',seed:4,steps:80,side:1}]){
 let s=x.tag==='news-and-reservation'?ordinaryNewsFixture(E,F):prepared(E,F,x.seed,x.steps);const start=z(s).tick;s=go(s,{type:'open',pair:x.pair,side:x.side,size:100,lev:3});const pos=z(s).position;
 while(z(s).tick<(x.tag==='natural-shock-pocket'?E.START+40:start+1))s=go(s,{type:'tick'});
 A.equal(z(s).v,6);A.deepEqual(z(s).position,pos);
 const V=E.forAccount(z(s)),n=V.news(z(s).seed,z(s).tick);A.equal(n.indices.length,8);
 if(x.tag==='natural-shock-pocket'){A.equal(n.bulletin.event,'snb15');A.equal(n.bulletin.onset,E.START+40)}
 if(x.tag==='news-and-reservation'){A.equal(n.bulletin.event,'wti20');A.ok(symList(E,z(s),n).length>0)}
 if(x.tag==='landscape-gesture'||x.tag==='desktop-workbench')A.equal(n.bulletin,null);
 if(['news-and-reservation','desktop-workbench'].includes(x.tag)){
  let target=pos.side===1?pos.entry*2:Math.floor(pos.entry/2),cmd={type:'reserve',intent:'exit',kind:'limit',pair:pos.pair,side:-pos.side,size:pos.size,lev:pos.lev,position:pos.order,target,ttl:240};
  s=go(s,cmd);const old=z(s).pending;A.equal(old.target,target);s=go(s,{type:'tick'});A.equal(z(s).pending.id,old.id);
  s=go(s,{...cmd,type:'replace-reserve',target:target+(pos.side===1?1:-1),reserveId:old.id});A.equal(z(s).pending.id,old.id+1);
  s=go(s,{type:'cancel-reserve',reserveId:z(s).pending.id});A.equal(z(s).pending,null);
 }
 const prev=s;s=go(s,{type:'close'});const j=z(s).journal.at(-1);A.equal(j.kind,'close');A.equal(j.amount,E.forAccount(z(s)).pnl(z(s).seed,z(s).tick,pos,z(s).scenario));A.equal(s.walletYen,prev.walletYen);A.deepEqual(s.cashLedger,prev.cashLedger);A.deepEqual(E.validate(JSON.parse(JSON.stringify(s))),z(s));
 model.push({tag:x.tag,start,closeTick:z(s).tick,cash:z(s).cash,realized:j.amount,published:n.bulletin?.event??null});
}
const c=fs.readFileSync(__dirname+'/p0-cases.cjs','utf8'),r=fs.readFileSync(__dirname+'/p0-smoke.cjs','utf8');
A.ok(!/\.click\(\{\s*force\s*:\s*true|\.tap\(\{\s*force\s*:\s*true|dispatchEvent\(new Event|document\.(?:querySelector|getElementById)\([^)]*\)\.click\(/.test(c));
A.ok(c.includes('Input.dispatchTouchEvent')&&c.includes('window.__p0Native')&&c.includes('head/backup mirror did not converge')&&r.includes('expected')&&r.includes('actualHardware:false'));
console.log(JSON.stringify({model,scope:'actual Node product model on four synthetic fixtures only; neither Playwright nor product build executed',candidateHTMLSHA256:'121f7a731432bc0f6ff330e800a57dbfbdf5f036385a299bcb585a0674e3fc59',actualBrowser:false},null,2))
